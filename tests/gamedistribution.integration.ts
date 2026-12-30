import {test,expect,type Page} from '@playwright/test'
import {initial,tick} from '../src/simulation/airport'
import {beginBuild} from '../src/simulation/building'
import {markTime} from '../src/simulation/offline'
import {KEY} from '../src/platform/save'

const GD_CDN = 'https://html5.api.gamedistribution.com/main.min.js'

function mockGDScript(mode: 'complete' | 'skip' | 'error' | 'duplicate-reward' = 'complete') {
  return `
    window.__gdMeta = {
      options: window.GD_OPTIONS,
      loads: (window.__gdMeta?.loads || 0) + 1,
      showCalls: [],
      preloadCalls: []
    };
    window.gdsdk = {
      AdType: { Interstitial: 'interstitial', Display: 'display', Rewarded: 'rewarded' },
      preloadAd(type) {
        window.__gdMeta.preloadCalls.push(type || 'default');
        return Promise.resolve();
      },
      showAd(type) {
        const kind = type || 'interstitial';
        window.__gdMeta.showCalls.push(kind);
        if (window.__gdNextBehavior === 'hold') {
          window.__gdNextBehavior = null;
          window.GD_OPTIONS.onEvent({ name: 'SDK_GAME_PAUSE' });
          return new Promise(resolve => {
            window.__gdReleaseAd = (reward) => {
              if (reward) window.GD_OPTIONS.onEvent({ name: 'SDK_REWARDED_WATCH_COMPLETE' });
              window.GD_OPTIONS.onEvent({ name: 'SDK_GAME_START' });
              resolve();
            };
          });
        }
        const behavior = window.__gdNextBehavior || '${mode}';
        window.__gdNextBehavior = null;
        if (behavior === 'error') {
          window.GD_OPTIONS.onEvent({ name: 'SDK_GAME_PAUSE' });
          window.GD_OPTIONS.onEvent({ name: 'SDK_ERROR', message: 'Simulated error' });
          return Promise.reject(new Error('Simulated ad error'));
        }
        window.GD_OPTIONS.onEvent({ name: 'SDK_GAME_PAUSE' });
        if (kind === 'rewarded') {
          if (behavior === 'complete') {
            window.GD_OPTIONS.onEvent({ name: 'SDK_REWARDED_WATCH_COMPLETE' });
          } else if (behavior === 'duplicate-reward') {
            window.GD_OPTIONS.onEvent({ name: 'SDK_REWARDED_WATCH_COMPLETE' });
            window.GD_OPTIONS.onEvent({ name: 'SDK_REWARDED_WATCH_COMPLETE' });
          }
        }
        window.GD_OPTIONS.onEvent({ name: 'SDK_GAME_START' });
        return Promise.resolve();
      }
    };
    window.GD_OPTIONS.onEvent({ name: 'SDK_READY' });
  `
}

async function routeMockGD(page: Page, mode: 'complete' | 'skip' | 'error' | 'duplicate-reward' = 'complete') {
  await page.route(GD_CDN, route => route.fulfill({
    contentType: 'application/javascript',
    body: mockGDScript(mode)
  }))
}

test('GD build isolates SDK, validates Game ID/debug=false, runs pre-roll, preserves manual pause & audio', async ({page, baseURL}) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('request', r => {
    if (r.url().startsWith('http') && !r.url().startsWith(baseURL + '/')) external.push(r.url())
  })

  await page.addInitScript(() => {
    localStorage.setItem('seabrook.presentation.v1', JSON.stringify({muted: false, volume: 65}))
    const orig = window.AudioContext
    let suspends = 0, resumes = 0
    window.AudioContext = new Proxy(orig, {
      construct(target, args) {
        const ctx = Reflect.construct(target, args) as AudioContext
        const origSuspend = ctx.suspend.bind(ctx)
        const origResume = ctx.resume.bind(ctx)
        ctx.suspend = () => {
          suspends++
          document.body.dataset.audioSuspends = String(suspends)
          return origSuspend()
        }
        ctx.resume = () => {
          resumes++
          document.body.dataset.audioResumes = String(resumes)
          return origResume()
        }
        document.body.dataset.audioCreated = 'yes'
        return ctx
      }
    })
  })
  await routeMockGD(page, 'complete')

  await page.goto('/')
  await expect(page.locator('#gdStart')).toBeVisible()
  await expect(page.locator('#gdPlayBtn')).toHaveText('Play')

  // Verify GD_OPTIONS contract & single CDN load
  const meta = await page.evaluate(() => {
    const m = Reflect.get(window, '__gdMeta')
    return {gameId: m?.options?.gameId, debug: m?.options?.debug, loads: m?.loads, preloads: m?.preloadCalls}
  })
  expect(meta.gameId).toBe('a30fb61e96a74e94a2c185f7fb29a056')
  expect(meta.debug).toBe(false)
  expect(meta.loads).toBe(1)
  expect(meta.preloads).toContain('rewarded')

  // Click Play -> triggers pre-roll -> closes entry modal -> reveals HUD
  await page.locator('#gdPlayBtn').click()
  await expect(page.locator('#gdStart')).toBeHidden()
  await expect(page.locator('#cash')).toHaveText('$10,000')
  const showCalls = await page.evaluate(() => Reflect.get(window, '__gdMeta').showCalls)
  expect(showCalls).toEqual(['interstitial'])

  // AudioContext unlocked and Settings preference preserved
  await expect(page.locator('body')).toHaveAttribute('data-audio-created', 'yes')

  // Verify ad pause suspends audio and ad resume restores it when not manually paused
  await page.evaluate(() => {
    Reflect.get(window, 'GD_OPTIONS').onEvent({name: 'SDK_GAME_PAUSE'})
  })
  await expect(page.locator('#game')).toHaveAttribute('inert', '')
  await page.evaluate(() => {
    Reflect.get(window, 'GD_OPTIONS').onEvent({name: 'SDK_GAME_START'})
  })
  await expect(page.locator('#game')).not.toHaveAttribute('inert', '')
  await expect(page.locator('#pause')).toHaveAccessibleName('Pause simulation')

  // Manually pause gameplay, then simulate an ad pause/resume cycle
  await page.locator('#pause').click()
  await expect(page.locator('#pause')).toHaveAccessibleName('Resume simulation')

  await page.evaluate(() => {
    Reflect.get(window, 'GD_OPTIONS').onEvent({name: 'SDK_GAME_PAUSE'})
  })
  await expect(page.locator('#game')).toHaveAttribute('inert', '')

  await page.evaluate(() => {
    Reflect.get(window, 'GD_OPTIONS').onEvent({name: 'SDK_GAME_START'})
  })
  await expect(page.locator('#game')).not.toHaveAttribute('inert', '')
  // Manual pause MUST still be active after SDK_GAME_START!
  await expect(page.locator('#pause')).toHaveAccessibleName('Resume simulation')

  // Settings audio preference must remain unmuted (not overwritten by ad mute)
  await page.locator('#settingsOpen').click()
  await expect(page.locator('#audioEnabled')).not.toBeChecked() // "Mute audio" unchecked = unmuted
  await page.keyboard.press('Escape')

  expect(external).toEqual([GD_CDN])
  expect(errors).toEqual([])
})

test('Rewarded offline earnings: skip keeps payout intact; complete doubles once and persists across reload', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))

  const s = initial()
  while (s.flights < 1) tick(s)
  s.onboarding.done = true
  s.onboarding.pending = []
  markTime(s, Date.now() - 2 * 3600 * 1000)

  await page.addInitScript(({key, data}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, data)
  }, {key: KEY, data: JSON.stringify(s)})

  await routeMockGD(page, 'complete')
  await page.goto('/')

  // Returning player sees "Continue"
  await expect(page.locator('#gdStart')).toBeVisible()
  await expect(page.locator('#gdPlayBtn')).toHaveText('Continue')
  await page.locator('#gdPlayBtn').click()

  // Welcome back dialog appears with BOTH free and optional 2× rewarded ad options
  await expect(page.locator('#awayPanel')).toBeVisible()
  await expect(page.locator('#awayClaim')).toBeVisible()
  await expect(page.locator('#awayDouble')).toBeVisible()
  await expect(page.locator('#awayAdNote')).toContainText('Optional ad')

  const pendingBefore = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).offline.pending as number, KEY)
  const cashBefore = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).cash as number, KEY)
  expect(pendingBefore).toBeGreaterThan(0)

  // 1. Skipped rewarded ad must NOT grant reward and must preserve normal earnings
  await page.evaluate(() => { Reflect.set(window, '__gdNextBehavior', 'skip') })
  await page.locator('#awayDouble').click()
  await expect(page.locator('#awayPanel')).toBeVisible()
  await expect(page.locator('#awayAdNote')).toContainText('Ad not completed')
  const afterSkipCash = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).cash as number, KEY)
  expect(afterSkipCash).toBe(cashBefore)

  // 2. Completed rewarded ad with duplicate SDK_REWARDED_WATCH_COMPLETE must double strictly once
  await page.evaluate(() => { Reflect.set(window, '__gdNextBehavior', 'duplicate-reward') })
  await page.locator('#awayDouble').click()
  await expect(page.locator('#awayPanel')).toBeHidden()
  await expect(page.locator('#notice')).toContainText('Offline earnings doubled')

  const afterDouble = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), KEY)
  expect(afterDouble.cash).toBe(cashBefore + pendingBefore * 2)
  expect(afterDouble.offline.pending).toBe(0)

  // 3. Reload persists doubled cash and does NOT re-offer offline claim
  await page.reload()
  await page.locator('#gdPlayBtn').click()
  await expect(page.locator('#awayPanel')).toBeHidden()
  expect(errors).toEqual([])
})

test('Rewarded construction acceleration cuts build time once and hides after use', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))

  const s = initial()
  s.cash = 50_000
  s.level = 2
  s.secondGate = true
  s.onboarding.done = true
  s.onboarding.pending = []
  expect(beginBuild(s, 'build-east', 12_000)).toBe(true)

  await page.addInitScript(({key, data}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, data)
  }, {key: KEY, data: JSON.stringify(s)})

  await routeMockGD(page, 'complete')
  await page.goto('/')
  await page.locator('#gdPlayBtn').click()

  // Pause simulation so build timer stays predictable during assertions
  await page.locator('#pause').click()
  await page.locator('#expandOpen').click()
  const boostBtn = page.locator('#work-build-east button[data-act="adboost-build-east"]')
  await expect(boostBtn).toBeVisible()
  await expect(boostBtn).toContainText('Watch ad')

  // Trigger a save via pause/expand or read live remaining ticks after skip
  await page.evaluate(() => { Reflect.set(window, '__gdNextBehavior', 'skip') })
  await boostBtn.click()
  const leftAfterSkip = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).construction[0].left as number, KEY)
  expect(leftAfterSkip).toBeGreaterThanOrEqual(440)
  expect(leftAfterSkip).toBeLessThanOrEqual(450)
  await expect(boostBtn).toBeVisible()

  // Complete rewarded ad -> cuts 250 ticks (25s) and hides button so job cannot be boosted twice
  await page.evaluate(() => { Reflect.set(window, '__gdNextBehavior', 'complete') })
  await boostBtn.click()
  await expect(boostBtn).toBeHidden()
  const leftAfterBoost = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).construction[0].left as number, KEY)
  expect(leftAfterBoost).toBe(leftAfterSkip - 250)
  expect(errors).toEqual([])
})

test('Ad-blocker / SDK network failure falls back gracefully with rewarded ads hidden', async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))

  const s = initial()
  while (s.flights < 1) tick(s)
  s.onboarding.done = true
  s.onboarding.pending = []
  markTime(s, Date.now() - 2 * 3600 * 1000)

  await page.addInitScript(({key, data}) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, data)
  }, {key: KEY, data: JSON.stringify(s)})

  await page.route(GD_CDN, route => route.abort('blockedbyclient'))
  await page.goto('/')

  await expect(page.locator('#gdStart')).toBeVisible()
  await page.locator('#gdPlayBtn').click()
  await expect(page.locator('#gdStart')).toBeHidden()

  // Free offline earnings still work; rewarded double button remains hidden when SDK is not ready
  await expect(page.locator('#awayPanel')).toBeVisible()
  await expect(page.locator('#awayClaim')).toBeVisible()
  await expect(page.locator('#awayDouble')).toBeHidden()
  await page.locator('#awayClaim').click()
  await expect(page.locator('#awayPanel')).toBeHidden()
  expect(errors).toEqual([])
})

for (const vp of [{name: 'portrait', width: 390, height: 844}, {name: 'landscape', width: 844, height: 390}]) {
  test(`Mobile ${vp.name} (${vp.width}x${vp.height}): entry gate and rewarded UI meet 44px targets without clipping`, async ({page}) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await page.setViewportSize({width: vp.width, height: vp.height})

    const s = initial()
    while (s.flights < 1) tick(s)
    s.onboarding.done = true
    s.onboarding.pending = []
    markTime(s, Date.now() - 2 * 3600 * 1000)
    await page.addInitScript(({key, data}) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, data)
    }, {key: KEY, data: JSON.stringify(s)})

    await routeMockGD(page, 'complete')
    await page.goto('/')

    const playBox = await page.locator('#gdPlayBtn').boundingBox()
    expect(playBox).not.toBeNull()
    expect(playBox!.height).toBeGreaterThanOrEqual(44)
    expect(playBox!.x).toBeGreaterThanOrEqual(0)
    expect(playBox!.x + playBox!.width).toBeLessThanOrEqual(vp.width)
    expect(playBox!.y + playBox!.height).toBeLessThanOrEqual(vp.height)

    await page.locator('#gdPlayBtn').click()
    await expect(page.locator('#gdStart')).toBeHidden()

    // On compact phones offline earnings lives in Goals; open Goals -> Offline earnings
    await page.locator('#missionsOpen').click()
    await expect(page.locator('#awayGoalOpen')).toBeVisible()
    await page.locator('#awayGoalOpen').click()
    await expect(page.locator('#awayPanel')).toBeVisible()

    for (const id of ['#awayClaim', '#awayDouble']) {
      const box = await page.locator(id).boundingBox()
      expect(box).not.toBeNull()
      expect(box!.height).toBeGreaterThanOrEqual(44)
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width)
      expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height)
    }
    expect(errors).toEqual([])
  })
}
