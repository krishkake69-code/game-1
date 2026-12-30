import {describe,it,expect,vi} from 'vitest'
import {
  createGameDistribution,
  GD_GAME_ID,
  GD_MIDROLL_COOLDOWN_MS,
  GD_SDK_URL,
  type GDOptions,
  type GDSDK
} from '../src/platform/gamedistribution'
import {decode,initial,tick} from '../src/simulation/airport'
import {
  accelerateBuild,
  advanceBuilding,
  beginBuild,
  BUILD_ACCEL_TICKS,
  canAccelerateBuild,
  jobAt,
  validBuilding
} from '../src/simulation/building'
import {collectAway,markTime,returnFromBreak} from '../src/simulation/offline'
import {KEY,load,save} from '../src/platform/save'

function createMockHost() {
  let options: GDOptions | undefined
  let showAdBehavior: (type?: string) => Promise<void> = async () => {}
  let preloadBehavior: (type?: string) => Promise<void> = async () => {}
  const calls: string[] = []

  const sdk: GDSDK = {
    AdType: {Interstitial: 'interstitial', Display: 'display', Rewarded: 'rewarded'},
    showAd(type?: string) {
      calls.push(type ? `show:${type}` : 'show:interstitial')
      return showAdBehavior(type)
    },
    preloadAd(type?: string) {
      calls.push(`preload:${type ?? 'default'}`)
      return preloadBehavior(type)
    }
  }

  const loadScript = vi.fn(async (opts: GDOptions) => {
    options = opts
    return true
  })

  return {
    sdk,
    calls,
    loadScript,
    getOptions: () => options,
    emit(name: string, extra?: {message?: string; status?: string}) {
      options?.onEvent({name, ...extra})
    },
    setShowAd(fn: (type?: string) => Promise<void>) {
      showAdBehavior = fn
    },
    setPreload(fn: (type?: string) => Promise<void>) {
      preloadBehavior = fn
    }
  }
}

describe('GameDistribution SDK adapter', () => {
  it('configures exact Game ID, disables debug, loads once, and handles SDK_READY + GDPR events', async () => {
    const host = createMockHost()
    const onPause = vi.fn()
    const onResume = vi.fn()
    const onReadyChange = vi.fn()
    const onPrivacyChange = vi.fn()

    const gd = createGameDistribution({
      getSDK: () => host.sdk,
      loadScript: host.loadScript
    })

    const first = gd.initialize({onPause, onResume, onReadyChange, onPrivacyChange})
    expect(gd.initialize({onPause, onResume})).toBe(first)
    await Promise.resolve()

    const opts = host.getOptions()!
    expect(opts.gameId).toBe(GD_GAME_ID)
    expect(opts.gameId).toBe('a30fb61e96a74e94a2c185f7fb29a056')
    expect(opts.debug).toBe(false)
    expect(GD_SDK_URL).toBe('https://html5.api.gamedistribution.com/main.min.js')
    expect(host.loadScript).toHaveBeenCalledOnce()

    host.emit('SDK_READY')
    expect(await first).toBe(true)
    expect(gd.isReady()).toBe(true)
    expect(onReadyChange).toHaveBeenCalledWith(true)
    expect(host.calls).toContain('preload:rewarded')

    host.emit('SDK_GDPR_TRACKING')
    host.emit('SDK_GDPR_TARGETING')
    host.emit('SDK_GDPR_THIRD_PARTY', {status: 'denied'})
    expect(gd.getPrivacy()).toEqual({
      trackingOptOut: true,
      targetingOptOut: true,
      thirdPartyConsent: false
    })
    host.emit('SDK_GDPR_THIRD_PARTY', {status: 'granted'})
    expect(gd.getPrivacy().thirdPartyConsent).toBe(true)
    expect(onPrivacyChange).toHaveBeenCalledTimes(4)
  })

  it('deduplicates pause/resume, blocks overlapping ads, and enforces pre-roll/mid-roll cooldown', async () => {
    let clock = 1_000_000
    const host = createMockHost()
    const onPause = vi.fn()
    const onResume = vi.fn()

    const gd = createGameDistribution({
      now: () => clock,
      midrollCooldownMs: GD_MIDROLL_COOLDOWN_MS,
      getSDK: () => host.sdk,
      loadScript: host.loadScript
    })

    const init = gd.initialize({onPause, onResume})
    await Promise.resolve()
    host.emit('SDK_READY')
    await init

    host.setShowAd(async () => {
      host.emit('SDK_GAME_PAUSE')
      host.emit('SDK_GAME_PAUSE') // duplicate pause ignored
    })

    const preRoll = gd.showPreRoll()
    await Promise.resolve()
    expect(gd.isAdActive()).toBe(true)
    expect(onPause).toHaveBeenCalledTimes(1)

    // Overlapping request must be rejected without calling SDK again
    expect(await gd.showMidRoll()).toEqual({shown: false, rewarded: false, reason: 'busy'})
    expect(await gd.showRewarded(vi.fn())).toEqual({shown: false, rewarded: false, reason: 'busy'})

    host.emit('SDK_GAME_START')
    host.emit('SDK_GAME_START') // duplicate resume ignored
    expect(await preRoll).toEqual({shown: true, rewarded: false})
    expect(onResume).toHaveBeenCalledTimes(1)
    expect(gd.isAdActive()).toBe(false)

    // Pre-roll cannot loop
    expect(await gd.showPreRoll()).toEqual({shown: false, rewarded: false, reason: 'cooldown'})

    // Mid-roll blocked until cooldown passes
    expect(gd.canShowMidRoll()).toBe(false)
    expect(await gd.showMidRoll()).toEqual({shown: false, rewarded: false, reason: 'cooldown'})

    clock += GD_MIDROLL_COOLDOWN_MS
    expect(gd.canShowMidRoll()).toBe(true)

    host.setShowAd(async () => {
      host.emit('SDK_GAME_PAUSE')
      host.emit('SDK_GAME_START')
    })
    expect(await gd.showMidRoll()).toEqual({shown: true, rewarded: false})
    expect(onPause).toHaveBeenCalledTimes(2)
    expect(onResume).toHaveBeenCalledTimes(2)
  })

  it('grants rewarded ad strictly once on SDK_REWARDED_WATCH_COMPLETE and never on skip, error, or spurious event', async () => {
    const host = createMockHost()
    const onPause = vi.fn()
    const onResume = vi.fn()

    const gd = createGameDistribution({
      getSDK: () => host.sdk,
      loadScript: host.loadScript
    })

    // Unavailable before SDK_READY
    const preReward = vi.fn()
    expect(await gd.showRewarded(preReward)).toEqual({shown: false, rewarded: false, reason: 'not_ready'})
    expect(preReward).not.toHaveBeenCalled()

    const init = gd.initialize({onPause, onResume})
    await Promise.resolve()
    host.emit('SDK_READY')
    await init

    // Spurious reward event outside an ad is ignored
    host.emit('SDK_REWARDED_WATCH_COMPLETE')

    // Skipped rewarded ad (no SDK_REWARDED_WATCH_COMPLETE)
    host.setShowAd(async () => {
      host.emit('SDK_GAME_PAUSE')
      host.emit('SDK_GAME_START')
    })
    const skippedReward = vi.fn()
    expect(await gd.showRewarded(skippedReward)).toEqual({
      shown: true,
      rewarded: false,
      reason: 'skipped'
    })
    expect(skippedReward).not.toHaveBeenCalled()

    // Completed rewarded ad with duplicate SDK_REWARDED_WATCH_COMPLETE callbacks
    host.setShowAd(async () => {
      host.emit('SDK_GAME_PAUSE')
      host.emit('SDK_REWARDED_WATCH_COMPLETE')
      host.emit('SDK_REWARDED_WATCH_COMPLETE')
      host.emit('SDK_GAME_START')
    })
    const earnedReward = vi.fn()
    expect(await gd.showRewarded(earnedReward)).toEqual({
      shown: true,
      rewarded: true,
      reason: undefined
    })
    expect(earnedReward).toHaveBeenCalledTimes(1)
  })

  it('recovers gracefully from ad blocker, SDK_ERROR, rejected showAd, no-fill, and startup timeout without mutating saves', async () => {
    vi.useFakeTimers()
    try {
      const state = initial()
      for (let i = 0; i < 60; i++) tick(state)
      const writes = vi.fn()
      const serialized = JSON.stringify(state)
      vi.stubGlobal('localStorage', {
        getItem: (key: string) => (key === KEY ? serialized : null),
        setItem: writes
      })

      // 1. Blocked script load
      const blocked = createGameDistribution({
        getSDK: () => undefined,
        loadScript: async () => false
      })
      expect(await blocked.initialize({onPause: vi.fn(), onResume: vi.fn()})).toBe(false)
      expect(blocked.isReady()).toBe(false)
      expect(await blocked.showPreRoll()).toEqual({shown: false, rewarded: false, reason: 'not_ready'})

      // 2. Startup timeout
      const slowHost = createMockHost()
      const slow = createGameDistribution({
        initTimeoutMs: 500,
        getSDK: () => slowHost.sdk,
        loadScript: slowHost.loadScript
      })
      const slowInit = slow.initialize({onPause: vi.fn(), onResume: vi.fn()})
      await vi.advanceTimersByTimeAsync(500)
      expect(await slowInit).toBe(false)

      // 3. SDK_ERROR mid-ad and showAd rejection recover cleanly
      const host = createMockHost()
      const onPause = vi.fn()
      const onResume = vi.fn()
      const gd = createGameDistribution({
        getSDK: () => host.sdk,
        loadScript: host.loadScript
      })
      const init = gd.initialize({onPause, onResume})
      await Promise.resolve()
      host.emit('SDK_READY')
      await init

      host.setShowAd(async () => {
        host.emit('SDK_GAME_PAUSE')
        host.emit('SDK_ERROR', {message: 'No fill'})
      })
      const rewardA = vi.fn()
      expect(await gd.showRewarded(rewardA)).toEqual({shown: false, rewarded: false, reason: 'error'})
      expect(rewardA).not.toHaveBeenCalled()
      expect(gd.isAdActive()).toBe(false)
      expect(onResume).toHaveBeenCalledTimes(1)

      host.setShowAd(async () => {
        throw new Error('Ad blocked')
      })
      const rewardB = vi.fn()
      expect(await gd.showRewarded(rewardB)).toEqual({shown: false, rewarded: false, reason: 'unavailable'})
      expect(rewardB).not.toHaveBeenCalled()
      expect(gd.isAdActive()).toBe(false)

      // 4. Frequency-capped silent resolve (no SDK_GAME_PAUSE)
      host.setShowAd(async () => {})
      expect(await gd.showRewarded(vi.fn())).toEqual({shown: false, rewarded: false, reason: 'unavailable'})
      expect(gd.isAdActive()).toBe(false)

      // Save remains untouched and valid
      const restored = load()
      expect(restored).toEqual(state)
      expect(save(restored)).toBe(true)
      expect(writes).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })
})

describe('GameDistribution simulation reward helpers', () => {
  it('doubles eligible offline earnings strictly once and protects against unintended ad-duration earnings', () => {
    const s = initial()
    // Run until at least one flight completes so overnightRate > 0
    while (s.flights < 1) tick(s)
    const startMs = 1_700_000_000_000
    markTime(s, startMs)
    // Player away for 2 hours
    returnFromBreak(s, startMs + 2 * 3600 * 1000)
    const eligible = s.offline?.pending ?? 0
    expect(eligible).toBeGreaterThan(0)

    // Watching a 90s ad refreshes anchor via markTime without changing pending or adding extra offline earnings
    markTime(s, startMs + 2 * 3600 * 1000 + 90_000)
    returnFromBreak(s, startMs + 2 * 3600 * 1000 + 90_000)
    expect(s.offline?.pending).toBe(eligible)

    const cashBefore = s.cash
    const doubled = collectAway(s, 2)
    expect(doubled).toBe(eligible * 2)
    expect(s.cash).toBe(cashBefore + eligible * 2)
    expect(s.book.recent[0].label).toBe('Offline operations · 2× ad bonus')

    // Duplicate collection returns 0
    expect(collectAway(s, 2)).toBe(0)
    expect(collectAway(s)).toBe(0)
    expect(s.cash).toBe(cashBefore + eligible * 2)
  })

  it('accelerates construction safely within valid save bounds and completes on the next unblocked tick', () => {
    const s = initial()
    s.cash = 50_000
    s.level = 2
    s.secondGate = true
    expect(beginBuild(s, 'build-east', 12_000)).toBe(true)
    const job = jobAt(s, 'build-east')!
    expect(job.left).toBe(450)
    expect(canAccelerateBuild(s, 'build-east')).toBe(true)

    const saved = accelerateBuild(s, 'build-east', BUILD_ACCEL_TICKS)
    expect(saved).toBe(250)
    expect(job.left).toBe(200)
    expect(validBuilding(s)).toBe(true)

    // Round-trip save validation passes with accelerated build timer
    const reloaded = decode(structuredClone(s))
    expect(reloaded).not.toBeNull()
    expect(jobAt(reloaded!, 'build-east')?.left).toBe(200)

    // Short build caps cleanly at left = 1 tick so advanceBuilding completes it normally
    const s2 = initial()
    s2.cash = 10_000
    expect(beginBuild(s2, 'hall', 3500)).toBe(true)
    expect(jobAt(s2, 'hall')?.left).toBe(200)
    const savedHall = accelerateBuild(s2, 'hall', BUILD_ACCEL_TICKS)
    expect(savedHall).toBe(199)
    expect(jobAt(s2, 'hall')?.left).toBe(1)
    expect(validBuilding(s2)).toBe(true)
    advanceBuilding(s2)
    expect(jobAt(s2, 'hall')).toBeUndefined()
    expect(s2.level).toBe(2)

    // Very short job (<5s) is not eligible for ad acceleration
    const s3 = initial()
    s3.cash = 10_000
    expect(beginBuild(s3, 'room-A-0-kiosk-0', 1600)).toBe(true)
    expect(jobAt(s3, 'room-A-0-kiosk-0')?.left).toBe(40)
    expect(canAccelerateBuild(s3, 'room-A-0-kiosk-0')).toBe(false)
  })
})
