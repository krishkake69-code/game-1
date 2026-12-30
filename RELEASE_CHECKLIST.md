# Release Checklist — Airport Billionaire v0.4.0

## GD1 · GameDistribution release candidate · 2026-12-30

- [x] Isolated `platform/gamedistribution` branch, official GD SDK (`a30fb61e96a74e94a2c185f7fb29a056`, `debug: false`), pre-roll, post-onboarding mid-roll, and two optional rewarded placements.
- [x] Verified 185/185 unit tests, 57/57 standalone + 8/8 CrazyGames + 6/6 GD browser tests, live desktop/portrait/landscape browser inspection, and `release/airport-billionaire-0.4.0-gamedistribution.zip` (SHA-256 `e1d261f27f79cd1cc021f13822671d7a7755e554a6963aa2c3d7ec3bb3195e50`). Frozen standalone and CrazyGames ZIPs unchanged.
- [ ] Verify live HTTPS ads, GDPR flow, and IMA dismissal in the GameDistribution Developer Portal QA environment.
- [ ] Re-verify physical mobile devices (Android/iOS gestures, fullscreen, audio restore after real video ads, ≥30 FPS) and obtain separate owner submission approval. See [GAMEDISTRIBUTION_SUBMISSION.md](GAMEDISTRIBUTION_SUBMISSION.md).

## F5C · local release inventory verified · 2026-12-22

- [x] Verify [manifest](SUBMISSION_MANIFEST.md), ZIP hashes, media metadata and listing controls.
- [ ] Obtain owner confirmation of smooth playback, asset rights and final metadata.
- [ ] Confirm hosted Vercel uses standalone dist.
- [ ] Obtain upload permission, perform live portal QA and obtain separate submission approval. Keep the holiday pause until 10 January 2027.

Next — owner to watch both previews continuously at 1× and confirm smoothness. Earlier milestone entries are historical.

## F5A-M · automated and physical acceptance complete

- [x] Retain 4202724 evidence for 179/179 unit, 57/57 standalone and 8/8 platform checks, typecheck, both builds and both verified archives.
- [x] Verify portrait and short landscape frames, HUD clearance and touch targets in Chromium.
- [x] Record [owner-confirmed physical acceptance](PLAYTEST.md) including phone gestures, fullscreen, retained saves and 30+ FPS.
- [ ] Verify live portal SDK handshake, lifecycle, host mute, loading and preview-specific controls with authorization.

## F5A · Basic Launch candidates · 2026-12-22

- [x] SDK-free standalone and optional v3 builds separated. Both retain local saves and v0.4.0. No monetization, cloud migration or login.
- [x] Unit tests 174/174, typecheck, two production builds and ZIP inventory checks passed. Local ZIP files and exact sizes are in the [submission guide](CRAZYGAMES_SUBMISSION.md).
- [x] Browser verification completed sequentially with one worker: 57/57 standalone + 8/8 platform cases pass (F5A-M). Firefox embed blocked by Playwright Firefox launch failure in sandbox; WebKit binary absent — cross-browser physical verification pending.
- [ ] Confirm real SDK events, host mute, mobile behavior and platform download timing in authorized preview. Mandatory listing media is prepared and verified (three covers + two 18s previews, F5B-C); release approval and upload remain pending. Holiday submission pause until 10 January 2027. No external submission yet.

The F4F decision below covers the previously accepted standalone runtime only.

## F4F · 2026-12-22 · accepted for standalone use

**Code freeze in effect.** No release blockers identified. The signed-off runtime at edf8ad4 remains unchanged. No deployment or portal approval is implied.

- [x] Reused OpenCode 164/164 unit, 53/53 browser, 14 layouts and reconciled 72-hour simulation results.
- [x] F4E-M user acceptance covers aircraft parking, roads, construction, simple gameplay, Apple M5 at approximately 60 FPS and physical mobile at 30+ FPS.
- [x] Reviewed onboarding, flight settlement, construction, servicing, Tycoon League, save recovery, offline rewards, presentation settings and pause/resume.
- [x] Fresh sequential typecheck and production build passed. All local dependencies resolve, title and version match, Three.js notice included. No exposed secrets or unwanted diagnostic defaults found in targeted review.
- [x] Standalone package totals 821,834 bytes. Initial assets total 239,581 gzip bytes. Three.js remains 505,475 bytes raw, 129,329 gzip. Default Vite warning retained.

Chromium coverage does not establish Firefox or WebKit compatibility. Device-specific thermal endurance remains unmeasured. The game requires WebGL 2 and uses origin-local saves. See [test evidence](TEST_REPORT.md) and [human acceptance](PLAYTEST.md).

After separate F5A authorization, map CrazyGames loading and gameplay start/stop callbacks to the existing first playable frame, pause, visibility and resume paths. Specify the standalone fallback before adding the SDK.

## F4E-L · 2026-12-21 · signed off

**Release hold lifted.** Unit, typecheck, production build and both 72-hour simulations passed.
- [x] Re-run 53 browser tests with permitted loopback. Review actual WebGL movement and site sequences, fullscreen, selectors, HUD clearance and 44 px controls across 14 viewports. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [x] F4E-M user report accepted for human and physical checks. No separate simultaneous-job benchmark supplied.

## F4E revalidation · signed off · 2026-12-21

- [x] 156 unit tests, typecheck, production build, two 72-hour reconciliations, timed level 5 and Tycoon League rank #1.
- [x] Run all 52 browser cases on an authorized preview host. Check the 14 responsive sizes, 44 px targets, fullscreen entry and exit, Back, focus, saved schedules, plan assignments and world actions. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [x] Inspect taxi paths, vegetation, shutter travel, construction and timers. Recheck reloads, repeated approval attempts and offline rewards on throwaway saves.
- [x] Human and hardware follow-up completed in F4E-M.

## F4E browser evidence
- `npm run test:browser`: 52/52 cases pass against `vite preview` (Chromium/SwiftShader). Bundle 235.38 kB gzip total (HTML, CSS, both JS chunks). Mock renderer scene counts unchanged (36/66/110 batches; 26,160/34,734/55,558 triangles). No hardware FPS re-measured for F4E — SwiftShader is not hardware GPU.
- Confirmed defects fixed: selector detached during live refresh (deferred rebuild while open); selector closed prematurely on dialog scroll (reposition instead of close); Settings Graphics selector hidden by `.settingsOnly` rule (exempted `#choiceList`).

## F4D historical verification
- `npm test`: 143/143 unit tests pass across 27 files (fullscreen transitions, external exit/rejection, live v6 migration at three airport sizes, flight settlement across rank thresholds, asset valuation, capped growth, offline time, permanent titles).
- `npm run typecheck`: passes, 0 errors.
- `npm run build`: passes (794.21 kB raw / 229.03 kB gzip).
- `npm run test:browser`: 47/47 cases pass against `vite preview`.
- 72-hour mixed soak reconciled 10,288 flights, 312,192 passengers, 73,034 tonnes, 1,681 deliveries, 636 repairs through hourly save reloads.

- Historical F4D package measured 794.21 kB raw and 229.03 kB gzip. The SwiftShader sample recorded 117 draw calls, 68,066 triangles and about 71 ms per frame on the software renderer.

## Existing saves compatibility
- v6 saves seed a missing or invalid leagueBest from the current validated airport without replaying milestones.
- Save/reload verified during active flights, construction, aircraft maintenance, and browser refresh/tab closure.
- No duplicated rewards, aircraft, purchases, negative/invalid balances, or unintended progression loss.
- Corrupted/incomplete saves handled; invalid numeric values rejected.

## Production build instructions
1. `npm run build` (typechecks first, then Vite build to `dist/`).
2. `npm run preview -- --port 4173 --host 127.0.0.1` to serve production assets locally.
3. Never overwrite the user's existing `localStorage` save during testing.