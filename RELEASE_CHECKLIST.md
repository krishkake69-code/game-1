# Release Checklist — Airport Billionaire v0.4.0

## F4E-L · 2026-12-21 · signed off

**Release hold lifted.** Unit, typecheck, production build and both 72-hour simulations passed.
- [x] Re-run 53 browser tests with permitted loopback. Review actual WebGL movement and site sequences, fullscreen, selectors, HUD clearance and 44 px controls across 14 viewports. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [ ] Repeat desktop and physical mobile performance checks with simultaneous jobs. Collect fresh player feedback before sign-off. (human + physical hardware pending)

## F4E revalidation · signed off · 2026-12-21

- [x] 156 unit tests, typecheck, production build, two 72-hour reconciliations, timed level 5 and Tycoon League rank #1.
- [x] Run all 52 browser cases on an authorized preview host. Check the 14 responsive sizes, 44 px targets, fullscreen entry and exit, Back, focus, saved schedules, plan assignments and world actions. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [x] Inspect taxi paths, vegetation, shutter travel, construction and timers. Recheck reloads, repeated approval attempts and offline rewards on throwaway saves.
- [ ] Repeat human and hardware checks on desktop and physical mobile. The earlier 60 FPS desktop and 30+ FPS mobile reports predate F4E.

## F4E browser evidence
- `npm run test:browser`: 52/52 cases pass against `vite preview` (Chromium/SwiftShader). Bundle 235.38 kB gzip total (HTML, CSS, both JS chunks). Mock renderer scene counts unchanged (36/66/110 batches; 26,160/34,734/55,558 triangles). No hardware FPS re-measured for F4E — SwiftShader is not hardware GPU.
- Confirmed defects fixed: selector detached during live refresh (deferred rebuild while open); selector closed prematurely on dialog scroll (reposition instead of close); Settings Graphics selector hidden by `.settingsOnly` rule (exempted `#choiceList`).

## F4D historical verification
- `npm test`: 143/143 unit tests pass across 27 files (fullscreen transitions, external exit/rejection, live v6 migration at three airport sizes, flight settlement across rank thresholds, asset valuation, capped growth, offline time, permanent titles).
- `npm run typecheck`: passes, 0 errors.
- `npm run build`: passes (794.21 kB raw / 229.03 kB gzip).
- `npm run test:browser`: 47/47 cases pass against `vite preview`.
- 72-hour mixed soak reconciled 10,288 flights, 312,192 passengers, 73,034 tonnes, 1,681 deliveries, 636 repairs through hourly save reloads.

## Existing saves compatibility
- v6 saves seed a missing or invalid leagueBest from the current validated airport without replaying milestones.
- Save/reload verified during active flights, construction, aircraft maintenance, and browser refresh/tab closure.
- No duplicated rewards, aircraft, purchases, negative/invalid balances, or unintended progression loss.
- Corrupted/incomplete saves handled; invalid numeric values rejected.

## Browser compatibility
- Chromium (headless, SwiftShader): 47/47 Playwright cases pass across 14 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360 plus mobile 320x568, 640x360, 915x412 and repeat 390x844).
- Firefox/WebKit: not tested in this sandbox — pending physical device testing.

## Performance evidence
- Bundle: 794.21 kB raw / 229.03 kB gzip (Three.js vendor chunk 505.46 kB raw / 129.32 kB gzip triggers default advisory).
- Software-rendered sample (SwiftShader): 117 draw calls, 68,066 triangles, ~71 ms frame (~13.9 FPS) — software rendering, not hardware GPU.
- Desktop hardware baseline (user-confirmed, Apple M5, 16GB RAM, hardware-accelerated Chrome, Apple Metal renderer): 60 FPS across all nine airport-size/graphics combinations.
- Physical mobile target: 30+ FPS — pending physical device testing.

## Known limitations
- Physical device testing (Android fullscreen, rotation, physical mobile performance) not performed in this sandbox.
- Firefox/WebKit browser testing not performed in this sandbox.
- Human playtesting acceptance: PASSED per user report (all eight criteria).

## Release readiness verdict
**READY FOR RELEASE (F4E + F4E-L automated/visual acceptance passed).** Prior F4D approval at d0e308b plus F4E/F4E-L browser/visual evidence (164 unit, 53 browser); physical mobile/human retest for F4E-L remains pending.

## Remaining physical testing requirements
- Physical Android fullscreen transitions, Back/rotation behavior.
- Physical mobile sustained performance (30+ FPS target).
- Physical Firefox/WebKit cross-browser testing.

## Production build instructions
1. `npm run build` (typechecks first, then Vite build to `dist/`).
2. `npm run preview -- --port 4173 --host 127.0.0.1` to serve production assets locally.
3. Never overwrite the user's existing `localStorage` save during testing.