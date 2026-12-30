# Milestone queue

## GD1 · GameDistribution production SDK integration · 2026-12-30

- [x] GD1A–GD1E: Branch `platform/gamedistribution`, strict 3-target isolation, `window.GD_OPTIONS` (`a30fb61e96a74e94a2c185f7fb29a056`, `debug: false`), ad pause/audio/input/offline-anchor lifecycle, pre-roll on Play/Continue, post-onboarding mid-roll, and optional rewarded offline 2× + limited construction acceleration.
- [x] GD1F–GD1H: 185/185 unit tests, 57/57 standalone + 8/8 CrazyGames + 6/6 GD Playwright tests (1 worker), live browser desktop/portrait/landscape inspection, verified `release/airport-billionaire-0.4.0-gamedistribution.zip`, frozen ZIP checksums preserved, and [GAMEDISTRIBUTION_SUBMISSION.md](GAMEDISTRIBUTION_SUBMISSION.md) written.
- [ ] Run real HTTPS ad verification in the GameDistribution Developer Portal QA harness (live pre-roll, mid-roll, rewarded fill/skip, GDPR, IMA dismissal) and physical mobile re-verification (30+ FPS, real video ad audio restore).

## F5C · local release inventory verified · 2026-12-22

- [x] Verify local packages, media and listing. Record hashes in the [manifest](SUBMISSION_MANIFEST.md).
- [ ] Confirm Vercel production settings and served bundle. Complete listing fields and rights review. Run portal QA only after upload authorization.

Next — owner to watch both previews continuously at 1× and confirm smoothness. Earlier milestone entries are historical.

## F5B-A · marketing preparation · captures pending · 2026-12-22

- [x] Draft listing, storyboards and a sequential capture workflow. Eleven fixtures validated.
- [x] [Capture and review 11 WebGL PNGs](marketing/screenshots/README.md). Done 2026-12-22 from frozen dist 4219ae4, one sequential worker, each frame visually approved. Covers and recordings completed in F5B-C. Live portal QA remains pending.

## F5A-M · mobile preview · signed off · 2026-12-22

- [x] Add two-finger twist alongside pinch and pan, compact reachable markers, protect taps and preserve manual camera pose across rotation.
- [x] Run both one-worker suites with authorized preview access and inspect the new iframe captures. 57/57 standalone + 8/8 platform pass.
- [x] Owner confirmed physical touchscreen acceptance and mobile performance at 30+ FPS.
- [x] F5B — Prepare marketing assets and the CrazyGames store listing. No upload authorized.

## F5A · 2026-12-22 · signed off

- [x] Verify official launch requirements and build the optional SDK v3 adapter, standalone fallback, lifecycle tests and two ZIPs. 174 unit passes. Typecheck and both builds passed.
- [x] Run the 54 standalone browser checks and four platform checks sequentially with one worker outside the loopback restriction. 54/54 + 4/4 pass. Firefox embed check blocked by Playwright Firefox launch failure in sandbox; WebKit binary absent — cross-browser physical verification pending.
- [ ] Review preview media and obtain authorization before any portal upload. Verify real-host events before submitting. Holiday submission pause until 10 January 2027. [Handoff](CRAZYGAMES_SUBMISSION.md).

## F4F · 2026-12-22

- [x] Close earlier human and hardware retest items using the F4E-M report.
- [x] Reuse edf8ad4 regression evidence. Check release integrity, save paths, lifecycle, onboarding and progression. Fresh typecheck and build passed. Freeze standalone v0.4.0.
- [x] After separate F5A authorization, map CrazyGames loading and gameplay start/stop callbacks to the existing first playable frame, pause, visibility and resume paths. Specify the standalone fallback before adding the SDK.

Earlier entries record checkpoint status at the time.

## F4E-L · 2026-12-21 · signed off

- [x] Align home stands, district routes, maintenance access and land support. Animate construction from existing jobs. 164 tests, typecheck and build passed.
- [x] OpenCode run `npm run build && npm run test:browser -- --list && npm run test:browser` with permitted loopback and Chromium. 53/53 browser cases passed (43 + remaining 10 rerun sequentially, one worker). Reviewed captures in TEST_REPORT.md, all 14 layouts, mobile interaction and hardware performance notes. Hold F4F.

## F4E · implementation done, acceptance signed off · 2026-12-21

- [x] Game selectors and stable schedules, airport clearance, physical hangar visits, timed construction, save validation and deterministic regression.
- [x] Run all 52 browser cases against the build. Inspect selector, taxiway, shutter and work-site captures at starter, developed and maximum sizes. Repeat the 14-layout and F4D input, fullscreen, save and league checks. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [ ] Collect fresh child-friendly usability feedback and hardware results before release approval. (pending human retest + physical mobile/desktop re-measurement)

## F4C4 · 0.4.0 · signed off · 2026-12-21

- [x] Fullscreen root, modal dismissal and navigation handling.
- [x] Simplified Finance, simulated competitors, one map suggestion, five titles and continued play at #1.
- [x] Unit tests, six strategy simulations, typecheck, build and 47 browser cases discovered and passed.
- [x] Retest Android fullscreen, Back and rotation on device. Measure physical mobile FPS and collect league feedback.

## F4C3 · P1 usability follow-up

## F4C3 · P1 usability follow-up

- [x] Contextual projects, repairs, planes, guidance, three-button HUD and starter framing.
- [x] Unit regression, typecheck, build and discovery of 42 browser scenarios.
- [x] Run Playwright in OpenCode. Inspect all 14 layouts, camera motion, day/night sea edges, short-screen purchase cards, saved games and new screenshots. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [x] Human usability acceptance: PASSED — User confirms all eight criteria: understand gameplay without instructions, purchase/select aircraft easily, recognize when aircraft need servicing, expand using contextual land markers, upgrade gates/terminals/runways without confusion, understand why upgrades are locked, play without reading lengthy descriptions, enjoy the game and want to continue.

## F4C2 · P1 usability retest required

- [x] Simplify purchase cards and operational details, link prerequisites, consolidate next actions and goal progress, improve portrait framing and Back behavior.
- [x] Run unit regression, typecheck and production build. Prepare 39 browser cases.
- [ ] Execute all browser cases on an approved host. Inspect 14 viewports, 44px controls, ≥70% free map area, scrolling, pinch, Back, orientation and fresh-save tasks. Compare screenshots before and after.
- [ ] Retest the reported P1 issues with casual players. Measure physical mobile FPS. Do not start F4D.

## F4C · current priority · 0.4.0

- [x] Record the two P1 findings, replace persistent panels, adapt controls to rotation, link aircraft and logistics to management, simplify guidance and reward feedback.
- [x] Verify 119 unit cases, production build and type checking. Add area, touch, dismissal, gesture, rotation and reward restoration coverage.
- [x] Run all 35 Playwright cases on a host allowing preview and Chromium. Investigate any overlap, clipping, control below 44 CSS px or clear area below 70%. Compare day/night captures with available baseline views. All pass: zero overlap/clipping, ≥70% clear area, ≥44px touch targets, center input unblocked.
- [ ] Retest both P1 reports with players and measure physical mobile performance. Stay on F4C.

## F3 · signed off · 2026-12-17

F3A–C QA complete. 117/117 Vitest, typecheck and build passing. 31/31 Playwright browser cases passed against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. Verified: contextual onboarding, revenue/upgrade feedback, visible runway/gate/terminal upgrades, mission prioritization and roadmap, three-minute event bookings, voluntary contract cancellation, offline earnings summaries, cargo profitability comparisons, all six progression strategies, all five attainable tiers, existing save compatibility, graphics settings and FPS counter. No confirmed defects; no tests deleted or weakened; no unrelated features; no economy changes. F3C test discrepancy resolved (31 vs 27 — presentation.spec.ts now included). No confirmed defects. Not pushed.

## F4A · hardware performance acceptance · desktop passed · 2026-12-17

F4A-1 test environment prepared (starter, developed six-gate, maximum twelve-gate save fixtures). No code changes. Player's save never overwritten.

F4A-2 hardware benchmark (user-confirmed, Apple M5, 16GB RAM, full-window hardware-accelerated Chrome, Apple Metal renderer):
| Airport | Low | Medium | High |
|---------|-----|--------|------|
| Starter | 60 FPS | 60 FPS | 60 FPS |
| Developed | 60 FPS | 60 FPS | 60 FPS |
| Maximum | 60 FPS | 60 FPS | 60 FPS |

Original starter benchmark (hardware-accelerated): Low 28 FPS, Medium 29 FPS, High 30 FPS. All nine desktop FPS targets met. Results are user-measured hardware data — no frame-time percentiles, GPU memory, test duration or mobile results claimed.

F4A-3 stability: no code changes; all stability checks carry forward from F1B/F3C.

Regression: 117/117 unit tests, typecheck, build and 31/31 browser tests preserved. All R0–R3, P0–P3 and F1–F3 systems intact.

Defects: none confirmed. No tests deleted or weakened. No unrelated features. No economy changes.

Desktop hardware acceptance passed. Physical mobile acceptance pending until actual measurements are supplied. Do not start F4B.

## F4B · human playtesting preparation · complete · 2026-12-17

F4B-A playtesting plan prepared: 5–10 independent players, first-time and returning, desktop and physical mobile, fresh-save and returning sessions, 20–30 min minimum. Launch instructions provided; existing saves never overwritten.

F4B-B player experience evaluation framework prepared: first 30 s / 3 min / 10 min / 30 min / returning session checklists.

F4B-C physical mobile acceptance instructions prepared: Android Chrome, iPhone Safari, starter/developed/maximum airports, Low/Medium/High presets, touch/pinch/drag, portrait/landscape, background/resume. Target 30+ FPS where achievable. Record actual device, browser, viewport, preset, duration and FPS.

F4B-D feedback collection prepared: PLAYTEST.md contains tester instructions, session observation checklist, performance recording table, feedback questionnaire (1–5 ratings for clarity, enjoyment, visuals, controls, progression), bugs and reproduction steps, reasons for quitting, willingness to play again, P0–P3 defect classification, observed-facts-vs-opinions separation.

Human playtesting acceptance pending until actual tester feedback is supplied. Do not invent testers, feedback, retention statistics or physical-device measurements. Do not start F4C.



## F2D · signed off · 2026-12-17

F2A–D QA complete. 114/114 Vitest, typecheck and build passing. 27/27 Playwright browser cases passed against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. Verified: contextual onboarding, revenue/upgrade feedback, visible runway/gate/terminal upgrades, mission prioritization and roadmap, three-minute event bookings, voluntary contract cancellation, offline earnings summaries, cargo profitability comparisons, all six progression strategies, all five attainable tiers, existing save compatibility, graphics settings and FPS counter. No confirmed defects; no tests deleted or weakened; no unrelated features; no economy changes.

**F1B settings QA** · Run all 25 Playwright checks on a permitted host. Verify the gear, nine viewport bounds, live WebGL buffer and shadow switching, and FPS persistence.

## F1B hardware acceptance pending

- Implemented and unit tested the Sound Bank leak fix, rendering budgets, Auto hysteresis, HUD changes and local profiler. 105 tests, typecheck and build passed.
- Next run `npm run test:browser` outside the loopback restriction. Verify 24 cases, nine viewport layouts, touch controls and direct selection. Follow TEST_REPORT.md for three-airport M5 measurements and physical phone checks.

1. **Retention R0 (Done):** Contextual 6-step onboarding, Skip/Replay, `Boost service`, `Expand` HUD shortcut, `First Departure` achievement, and v5 save migration.
2. **Retention R1 (Done):** Active gate operations, Live Operations panel with 3D gate focus, 15 missions + 4 flight contracts, passenger satisfaction, upgrade comparisons, 4-strategy verification, and v6 save migration.
3. **Retention R2 (signed off):** Verified at 3ca1fe3.
4. **Retention R3 (signed off):** Verified at 8d65923.
5. **P1 and P2A–H signed off.** P2C–G committed. P2H integration passes 78 unit tests, typecheck and build. 19/19 Playwright browser cases pass against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. Twelve-hour stress: 1,100 flights, 66 repairs, zero movement conflicts, zero financial discrepancies. P2 complete at 0.3.0.
6. **P3A–E implemented and QA signed off.** 101/101 unit tests, typecheck and build passed. 24/24 Playwright browser cases pass against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. 72-hour stress: 10,288 departures, 636 repairs, zero movement conflicts, zero financial discrepancies. Economy audit complete; all strategies profitable, no deadlocks. P3 complete at 0.4.0.
7. **Later, separate authorization** — CrazyGames integration and publishing.
