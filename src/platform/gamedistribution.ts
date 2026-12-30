// GameDistribution HTML5 SDK adapter. Kept isolated from simulation and rendering.

export const GD_GAME_ID = 'a30fb61e96a74e94a2c185f7fb29a056'
export const GD_SDK_URL = 'https://html5.api.gamedistribution.com/main.min.js'
export const GD_SCRIPT_ID = 'gamedistribution-jssdk'
export const GD_MIDROLL_COOLDOWN_MS = 180_000

export interface GDEvent {
  name: string
  message?: string
  status?: string
}

export interface GDSDK {
  AdType?: { Interstitial?: string; Display?: string; Rewarded?: string }
  showAd(type?: string): Promise<void>
  preloadAd?(type?: string): Promise<void>
  cancelAd?(): void
}

export interface GDOptions {
  gameId: string
  debug?: boolean
  onEvent: (event: GDEvent) => void
}

export interface GDPrivacyState {
  trackingOptOut: boolean
  targetingOptOut: boolean
  thirdPartyConsent: boolean | null
}

export interface AdOutcome {
  shown: boolean
  rewarded: boolean
  reason?: 'not_ready' | 'busy' | 'cooldown' | 'unavailable' | 'skipped' | 'error'
}

export interface GDCallbacks {
  onPause: () => void
  onResume: () => void
  onReadyChange?: (ready: boolean) => void
  onPrivacyChange?: (privacy: GDPrivacyState) => void
}

export interface GDAdapterOptions {
  gameId?: string
  now?: () => number
  midrollCooldownMs?: number
  initTimeoutMs?: number
  adTimeoutMs?: number
  getSDK?: () => GDSDK | undefined
  loadScript?: (options: GDOptions) => Promise<boolean>
}

type GDWindow = Window & {
  GD_OPTIONS?: GDOptions
  gdsdk?: GDSDK
}

interface ActiveAd {
  kind: 'interstitial' | 'rewarded'
  sawPause: boolean
  rewarded: boolean
  settled: boolean
  onReward?: () => void
  resolve: (outcome: AdOutcome) => void
  timer?: ReturnType<typeof setTimeout>
  grace?: ReturnType<typeof setTimeout>
}

function defaultGetSDK(): GDSDK | undefined {
  return typeof window !== 'undefined' ? (window as GDWindow).gdsdk : undefined
}

function defaultLoadScript(options: GDOptions): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false)
  }
  ;(window as GDWindow).GD_OPTIONS = options
  if (document.getElementById(GD_SCRIPT_ID)) {
    return Promise.resolve(true)
  }
  return new Promise(resolve => {
    const script = document.createElement('script')
    script.id = GD_SCRIPT_ID
    script.src = GD_SDK_URL
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    const first = document.getElementsByTagName('script')[0]
    if (first?.parentNode) first.parentNode.insertBefore(script, first)
    else document.head.append(script)
  })
}

export function createGameDistribution(config: GDAdapterOptions = {}) {
  const gameId = config.gameId ?? GD_GAME_ID
  const now = config.now ?? (() => Date.now())
  const midrollCooldownMs = config.midrollCooldownMs ?? GD_MIDROLL_COOLDOWN_MS
  const initTimeoutMs = config.initTimeoutMs ?? 3000
  const adTimeoutMs = config.adTimeoutMs ?? 90_000
  const getSDK = config.getSDK ?? defaultGetSDK
  const loadScript = config.loadScript ?? defaultLoadScript

  let startup: Promise<boolean> | undefined
  let callbacks: GDCallbacks | undefined
  let sdkReady = false
  let adPaused = false
  let preRollAttempted = false
  let lastAdEndedAt = -Infinity
  let rewardedPreloaded = false
  let activeAd: ActiveAd | null = null
  let resolveInit: ((ready: boolean) => void) | undefined

  const privacy: GDPrivacyState = {
    trackingOptOut: false,
    targetingOptOut: false,
    thirdPartyConsent: null
  }

  function rewardedType(): string {
    return getSDK()?.AdType?.Rewarded ?? 'rewarded'
  }

  function emitPause() {
    if (adPaused) return
    adPaused = true
    try {
      callbacks?.onPause()
    } catch {
      /* Protect SDK callback boundary. */
    }
  }

  function emitResume() {
    if (!adPaused) return
    adPaused = false
    try {
      callbacks?.onResume()
    } catch {
      /* Protect SDK callback boundary. */
    }
  }

  function settleActive(outcome: AdOutcome) {
    const current = activeAd
    if (!current || current.settled) return
    current.settled = true
    if (current.timer) clearTimeout(current.timer)
    if (current.grace) clearTimeout(current.grace)
    activeAd = null
    if (outcome.shown) lastAdEndedAt = now()
    emitResume()
    current.resolve(outcome)
  }

  async function preloadRewarded(): Promise<boolean> {
    const sdk = getSDK()
    if (!sdkReady || typeof sdk?.preloadAd !== 'function') return false
    try {
      await sdk.preloadAd(rewardedType())
      rewardedPreloaded = true
      return true
    } catch {
      rewardedPreloaded = false
      return false
    }
  }

  function handleEvent(event: GDEvent | undefined) {
    if (!event || typeof event.name !== 'string') return
    switch (event.name) {
      case 'SDK_READY': {
        if (!sdkReady) {
          sdkReady = true
          try {
            callbacks?.onReadyChange?.(true)
          } catch {
            /* Keep SDK event handler resilient. */
          }
          void preloadRewarded()
        }
        resolveInit?.(true)
        resolveInit = undefined
        break
      }
      case 'SDK_GAME_PAUSE': {
        if (activeAd) activeAd.sawPause = true
        emitPause()
        break
      }
      case 'SDK_GAME_START': {
        if (activeAd) {
          const wasRewarded = activeAd.kind === 'rewarded'
          const granted = activeAd.rewarded
          settleActive({
            shown: true,
            rewarded: granted,
            reason: wasRewarded && !granted ? 'skipped' : undefined
          })
          if (wasRewarded) void preloadRewarded()
        } else {
          emitResume()
        }
        break
      }
      case 'SDK_REWARDED_WATCH_COMPLETE': {
        if (activeAd && activeAd.kind === 'rewarded' && !activeAd.settled && !activeAd.rewarded) {
          activeAd.rewarded = true
          try {
            activeAd.onReward?.()
          } catch {
            /* Never allow a UI error to break SDK settlement. */
          }
        }
        break
      }
      case 'SDK_ERROR': {
        rewardedPreloaded = false
        if (activeAd) {
          settleActive({
            shown: false,
            rewarded: activeAd.rewarded,
            reason: 'error'
          })
        } else {
          emitResume()
        }
        if (!sdkReady) {
          resolveInit?.(false)
          resolveInit = undefined
        }
        break
      }
      case 'SDK_GDPR_TRACKING': {
        privacy.trackingOptOut = true
        try {
          callbacks?.onPrivacyChange?.({ ...privacy })
        } catch {
          /* Ignore listener errors. */
        }
        break
      }
      case 'SDK_GDPR_TARGETING': {
        privacy.targetingOptOut = true
        try {
          callbacks?.onPrivacyChange?.({ ...privacy })
        } catch {
          /* Ignore listener errors. */
        }
        break
      }
      case 'SDK_GDPR_THIRD_PARTY': {
        privacy.thirdPartyConsent = event.status === 'granted'
        try {
          callbacks?.onPrivacyChange?.({ ...privacy })
        } catch {
          /* Ignore listener errors. */
        }
        break
      }
      default:
        break
    }
  }

  function isReady(): boolean {
    return sdkReady && typeof getSDK()?.showAd === 'function'
  }

  function isAdActive(): boolean {
    return adPaused || activeAd !== null
  }

  function canShowMidRoll(): boolean {
    return isReady() && !isAdActive() && now() - lastAdEndedAt >= midrollCooldownMs
  }

  function runAd(kind: 'interstitial' | 'rewarded', onReward?: () => void): Promise<AdOutcome> {
    if (isAdActive()) {
      return Promise.resolve({ shown: false, rewarded: false, reason: 'busy' })
    }
    const sdk = getSDK()
    if (!sdkReady || typeof sdk?.showAd !== 'function') {
      return Promise.resolve({ shown: false, rewarded: false, reason: 'not_ready' })
    }
    return new Promise<AdOutcome>(resolve => {
      const request: ActiveAd = {
        kind,
        sawPause: false,
        rewarded: false,
        settled: false,
        onReward,
        resolve
      }
      activeAd = request
      request.timer = setTimeout(() => {
        if (activeAd === request && !request.settled) {
          settleActive({
            shown: request.sawPause,
            rewarded: request.rewarded,
            reason: request.rewarded ? undefined : 'error'
          })
        }
      }, adTimeoutMs)

      let invocation: Promise<void> | undefined
      try {
        invocation = kind === 'rewarded' ? sdk.showAd(rewardedType()) : sdk.showAd()
      } catch {
        settleActive({ shown: false, rewarded: false, reason: 'unavailable' })
        return
      }

      Promise.resolve(invocation).then(
        () => {
          if (activeAd !== request || request.settled) return
          if (!request.sawPause && !adPaused) {
            // SDK frequency control or no-fill resolved without displaying an ad.
            settleActive({ shown: false, rewarded: request.rewarded, reason: 'unavailable' })
            return
          }
          // Give SDK_GAME_START a short window to arrive after showAd() resolves.
          request.grace = setTimeout(() => {
            if (activeAd === request && !request.settled) {
              settleActive({
                shown: request.sawPause,
                rewarded: request.rewarded,
                reason: kind === 'rewarded' && !request.rewarded ? 'skipped' : undefined
              })
            }
          }, 250)
        },
        () => {
          if (activeAd === request && !request.settled) {
            settleActive({
              shown: false,
              rewarded: request.rewarded,
              reason: 'unavailable'
            })
          }
        }
      )
    })
  }

  function initialize(nextCallbacks: GDCallbacks): Promise<boolean> {
    if (startup) return startup
    callbacks = nextCallbacks
    startup = new Promise<boolean>(resolve => {
      let finished = false
      const done = (ready: boolean) => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolveInit = undefined
        resolve(ready)
      }
      resolveInit = done
      const timer = setTimeout(() => done(sdkReady), initTimeoutMs)
      const options: GDOptions = {
        gameId,
        debug: false,
        onEvent: handleEvent
      }
      void loadScript(options)
        .then(ok => {
          if (!ok && !sdkReady) done(false)
        })
        .catch(() => {
          if (!sdkReady) done(false)
        })
    })
    return startup
  }

  return {
    gameId,
    initialize,
    isReady,
    isAdActive,
    isRewardedPreloaded: () => rewardedPreloaded,
    canShowMidRoll,
    getPrivacy: (): GDPrivacyState => ({ ...privacy }),
    preloadRewarded,
    showPreRoll(): Promise<AdOutcome> {
      if (preRollAttempted) {
        return Promise.resolve({ shown: false, rewarded: false, reason: 'cooldown' })
      }
      preRollAttempted = true
      return runAd('interstitial')
    },
    showMidRoll(): Promise<AdOutcome> {
      if (!canShowMidRoll()) {
        const reason = !isReady() ? 'not_ready' : isAdActive() ? 'busy' : 'cooldown'
        return Promise.resolve({ shown: false, rewarded: false, reason })
      }
      return runAd('interstitial')
    },
    showRewarded(onReward: () => void): Promise<AdOutcome> {
      return runAd('rewarded', onReward)
    },
    _handleEvent: handleEvent
  }
}

export type GameDistributionAdapter = ReturnType<typeof createGameDistribution>
