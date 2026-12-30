# Project progress

## GD1 · GameDistribution production SDK integration · 2026-12-30

Implemented isolated GameDistribution HTML5 SDK integration (`a30fb61e96a74e94a2c185f7fb29a056`, `debug: false`, official HTTPS CDN `https://html5.api.gamedistribution.com/main.min.js`) on branch `platform/gamedistribution` without modifying gameplay balance, save schema, package version (`0.4.0`), or frozen standalone/CrazyGames ZIPs.

Added `src/platform/gamedistribution.ts`, pre-roll on user-initiated Play/Continue (`#gdStart`), cooldown-gated post-onboarding mid-roll at progression summary closes, and two GameDistribution-exclusive optional rewarded ads (2× eligible offline earnings and limited one-time-per-job construction acceleration up to 25s). During ads, simulation, aircraft, timers, camera input, and audio pause/mute cleanly while preserving manual pause, saved progress, and offline anchors.

**Verified:** `npm run typecheck`, all three production builds (`dist/`, `dist-crazygames/`, `dist-gamedistribution/`), strict platform isolation, 185/185 Vitest (179 baseline + 6 GD), 57/57 standalone Playwright (52 + 5 thermal-timeout reruns, 1 worker), 8/8 CrazyGames platform tests, and 6/6 GD browser tests passed. Live browser inspection verified Desktop (1280×720, 60 FPS), Mobile Portrait (390×844), Mobile Landscape (844×390), live GD CDN `SDK_READY`, rewarded UI, and reload persistence with zero app errors. Packaged and verified `release/airport-billionaire-0.4.0-gamedistribution.zip` (244,350 B; SHA-256 `e1d261f27f79cd1cc021f13822671d7a7755e554a6963aa2c3d7ec3bb3195e50`). See [GAMEDISTRIBUTION_SUBMISSION.md](GAMEDISTRIBUTION_SUBMISSION.md).

Next — upload `release/airport-billionaire-0.4.0-gamedistribution.zip` to the GameDistribution Developer Portal QA environment for live HTTPS ad verification and physical mobile device acceptance.

## F5C · local release inventory verified · 2026-12-22

Consolidated and checked the [release files](SUBMISSION_MANIFEST.md) from 34fdb29. Standalone is the repository default. Hosted Vercel settings, portal QA and external approval remain open.

Next — owner to watch both previews continuously at 1× and confirm smoothness. Earlier milestone entries are historical.

## F5B-C · CrazyGames gameplay preview videos · 2026-12-22

Verified the three supplied covers (1920×1080, 800×1200, 800×800; legible, not regenerated) and recorded both 18-second previews in [marketing/trailers/](marketing/trailers/): landscape 1920×1080 and native portrait 1080×1620, 30fps H.264, no audio, 8.1MB/7.9MB. Genuine 1× screencast gameplay (landing, takeoff/taxi, crane construction, expansion, maximum airport) opens on the matching cover; ffprobe and extracted-frame inspection pass. One worker, sequential capture, separate hardware encodes with cooling breaks. No source changes; live portal QA and submission remain pending authorization (holiday pause to 10 January 2027).

Next — owner review of covers and previews, then portal upload when authorized.

## F5B-A2 · authentic gameplay captures · 2026-12-22

Captured all eleven genuine WebGL PNGs in [marketing/screenshots/](marketing/screenshots/) (1920×1080, 800×1200 and 800×1200/800×800 cover-reference sizes) from the frozen 4219ae4 dist using the prepared `frames.ts` fixtures, High graphics, one worker and sequential sessions only. Each frame visually inspected at native resolution: aircraft supported on pavement/runway, no grass taxiing, no unsupported roads, no clipped terminals, no debug or browser chrome. Takeoff timed just after liftoff, landing on rollout, hangar entry at the shutter. A [contact sheet](marketing/screenshots/contact-sheet.png) accompanies the set. No source, save, dependency or version changes; 179/179 unit tests pass and both release ZIPs are untouched (244 automated tests preserved with the prior 65 browser passes).

Next — compose and approve the three covers from these frames; recordings and live portal QA remain pending separate authorization.

## F5B-A · marketing preparation · captures pending · 2026-12-22

Prepared the [store draft, cover briefs, trailer plans and capture checklist](marketing/MARKETING_CHECKLIST.md) from 56b4239. All eleven fixture saves validated. Chromium startup and loopback binding were blocked. No media captured. The game and both archives remain frozen.

Next — [capture and review the eleven gameplay frames](marketing/screenshots/README.md) before composing covers.

## F5A-M · mobile map controls · signed off · 2026-12-22

Based on OpenCode 1fbee95. OrbitControls had rotation disabled and mapped two fingers to zoom and pan only. The canvas now supports combined pinch and twist, one-finger pan and guarded taps. Manual views survive orientation changes. Camera tools include both turn directions and reset.

Short or narrow game frames use service icons and hammer timers. Optional unaffordable prompts stay off the map. Goals holds unclaimed offline earnings on phones. Desktop expands only the primary suggestion. Simulation, SDK and save schema are unchanged.

**Verified:** 179/179 unit tests, typecheck, both production builds passed. 57/57 standalone browser tests and 8/8 platform tests passed sequentially with one worker (56 in full run + fixed phone-layout rerun). Both ZIPs rebuilt and verified (CrazyGames 241,352 B; standalone 240,622 B). Touch/pinch/twist, guarded taps, compact pins/timers, selector/HUD stability, fullscreen and SDK fallback passed in Chromium. The owner confirmed [physical acceptance](PLAYTEST.md) at 30+ FPS on mobile. Live portal integration remains pending. F5B — Prepare marketing assets and the CrazyGames store listing.

## F5A · Basic Launch preparation · browser acceptance signed off · 2026-12-22

Produced separate v0.4.0 standalone and CrazyGames HTML5 v3 builds from 7316cef. The optional adapter handles boot, first draw, play breaks and host mute without changing simulation, saves or prices. No submission, SDK Data module, ads or new analytics.

174/174 unit tests, typecheck, both production builds and ZIP integrity passed. Browser acceptance: 54/54 standalone Playwright cases passed against `vite preview` with one worker; 4/4 platform cases pass (Chromium project, mocked SDK fallback). Firefox embed check blocked by Playwright Firefox launch failure in this sandbox (profile folder error); WebKit binary absent — cross-browser physical verification remains pending. [Packages and instructions](CRAZYGAMES_SUBMISSION.md). Holiday submission pause until 10 January 2027. Real portal SDK verification requires separate upload authorization.

## F4F · standalone v0.4.0 accepted and frozen · 2026-12-22

Release review found no blocker. Runtime, tests, economy, saves and dependencies remain at edf8ad4. That commit records F4E-L automated acceptance. The subsequent F4E-M player report closes its outstanding usability and hardware checks. Earlier pending entries are historical.

Reused 164 unit and 53 browser passes, 14 layouts and the reconciled 72-hour physical-service simulation. Fresh sequential typecheck and production build passed. The five-file distribution is 821,834 bytes with license. The Three.js chunk advisory remains visible. See [release checklist](RELEASE_CHECKLIST.md) and [test evidence](TEST_REPORT.md).

After separate F5A authorization, map CrazyGames loading and gameplay start/stop callbacks to the existing first playable frame, pause, visibility and resume paths. Specify the standalone fallback before adding the SDK.

## F4E-L · 2026-12-21 · signed off

Implemented from 953e65c on milestone-3c-infrastructure. Geometry checkpoint ef9de30 connects pavement to the taxi graph, fixes the B2 nose wheel and supports district roads. Pooled crews and moving equipment now build up each site from paid job ticks. Existing selectors, saves, simulation timing and charges are unchanged.

**Verified:** 164/164 unit tests, typecheck and production build passed. 53/53 Playwright browser tests passed against `vite preview` (43 in first interrupted run + remaining 10 rerun sequentially with one worker, all passing). Both 72-hour runs reconciled (physical service: 10,179 flights, 633 bookings; mixed: 10,387 flights; zero reservation conflicts). Level 5 at 271.37 and Rank #1 at 324.57 simulated minutes. Reviewed 17 [CPU geometry views](docs/f4e-l-geometry/) plus rendered WebGL screenshots (starter/developed/maximum desktop/portrait/landscape, gate selector, taxiway/apron, hangar entering/countdown/leaving, construction in-progress/complete, league, fullscreen): B2 blue aircraft fully supported by corrected pad, all gear on pavement, no grass taxiing, no clipping through buildings/vegetation, junctions connected, consistent pavement, no unsupported roads over water, clear hangar/cargo/terminal access. Animated construction verified: workers/helmets, rotating cranes with hooks, excavators/rollers, progressive foundations/walls/roofs, land formation on pontoon, countdown + completion feedback; no workers on water, no floating machinery, no blocked aircraft, equipment cleared on completion, blocked jobs wait safely, pause/speed/reduced-motion/save-reload verified, cost charged once, no premature activation. All 14 viewports: zero HUD overlap/clipping, ≥44px targets, ≥70% clear area.

**Defects:** None confirmed. No code changes required during QA.

**Remaining:** Human usability retest for F4E-L and physical mobile/desktop hardware re-measurement (historical M5 60 FPS / mobile 30+ FPS baselines predate F4E-L; not remeasured). Do not start F4F.

## F4E · 0.4.0 · realism and timed operations signed off · 2026-12-21

Started after F4D sign-off at d0e308b. Replaced six native selectors and preserved schedule edits across live updates (1422605). Reserved airside clearance and aligned pavement (4771b88). Added condition-based physical service and manual return clearance (bae20a5). Added prepaid, persistent construction jobs (03e7014). Integration fixes connect the starter taxiway to the door, clear stale safety timers on booking and hold a cleared return on a paused route.

**Verified:** 156 unit tests passed, including two 72-hour reconciliations (physical service run: 10,179 flights, 309,576 passengers, 71,550 tonnes, 1,645 deliveries, 633 service bookings; no movement/reservation conflicts; financial reconciliation through hourly reloads). Typecheck and build passed. Timed fresh play reached level 5 at 271.37 simulated minutes and world #1 at 324.57. Browser suite: 52/52 Playwright cases passed against `vite preview` (zero HUD overlaps/clipping across 14 viewports, ≥44px touch targets, ≥70% clear area). Screenshots inspected: starter/developed/maximum airports in desktop/portrait/landscape plus gate selector, taxiway/apron, hangar entering/countdown/leaving, construction in-progress/complete. Prior human and device results cover F4D only; F4E human playtest and physical mobile/desk hardware re-measurements remain pending.

**Confirmed defects fixed during QA:** (1) Fleet selector options detached during live refresh — deferred Fleet rebuilds while a selector is open (`src/ui/choice.ts`: `choiceIsOpen`; `src/ui/office.ts` guard). (2) Selector closed prematurely on dialog scroll — list now repositions on dialog scroll instead of closing, ignoring its own internal scrolling (`src/ui/choice.ts`). (3) Settings Graphics selector invisible — `#panel.settingsOnly` rule hid the appended `#choiceList`; exempted `#choiceList` (`src/style.css`). Regression coverage: existing mobile gate-assignment, choices, and display-settings browser tests now pass.

## F4C4 · Airport Billionaire 0.4.0 · full acceptance signed off · 2026-12-21

## F4C4 · Airport Billionaire 0.4.0 · full acceptance signed off · 2026-12-21

P1 congestion/action-discovery fixes verified at checkpoint 8b95c98. All F4C4 code committed (0d7c605, e126567, 711f9a9, a6167c4). No simulation, economy, save schema or version changes.

**Verified:** 143/143 Vitest across 27 files (incl. fullscreen, league, world-actions, planes, projects, mock renderer scene counts). Typecheck and build passed (Vite 794.21 kB raw / 229.03 kB gzip). 47/47 Playwright browser cases passed against `vite preview`. 72-hour mixed simulation reconciled 10,288 flights, 312,192 passengers, 73,034 tonnes, 1,681 deliveries, 636 repairs through hourly save reloads.

**Visual acceptance:** All 14 viewports verified via measured HUD bounding boxes — ≥70% unobstructed gameplay viewport, disjoint HUD rectangles, ≥44px touch targets, center input unblocked, no overlap/clipping, in guided and unguided states. Screenshots of starter/developed/maximum airports captured in desktop (1920x1080), portrait (390x844) and landscape (844x390) plus day/night, construction, selection and dealership variants in test-results/presentation-Seabrook-capture-·-*. Inspected: construction markers on relevant objects, expansion markers on eligible land, markers follow camera and stay tappable on mobile, completed actions remove markers, no duplicate purchases, actual prices/benefits displayed, locked districts understandable, missing prerequisites guide next action, insufficient funds show amount needed, successful construction updates 3D world, all five tiers attainable, existing prices/economy unchanged. Portrait/landscape inspected separately; Build/Plans/Goals navigation works; Back/safe-area/pinch/pan/zoom/orientation change verified; advanced details collapsed by default.

**Contextual world actions:** Construction markers appear on relevant objects; expansion markers on eligible land; markers follow objects during camera movement and stay tappable on mobile; completed actions remove markers; no duplicate purchases; actual prices and benefits displayed; max three prioritized contextual actions during normal gameplay; dismissed guidance does not repeatedly interrupt.

**Aircraft interaction:** Recognizable aircraft illustrations; visible checkmark on selection; selection understandable without colour reliance; direct 3D aircraft selection works; healthy aircraft show no service buttons; maintenance-required aircraft show a wrench; invalid airborne servicing prevented; successful servicing removes marker; offscreen aircraft have usable fallback; guided purchasing works; recommended routes/gates compatible; cancellation never spends money.

**Natural airport progression:** Fresh/developed/maximum saves support earn money → expand land → construct gates → upgrade terminal/runway → purchase larger aircraft → expand further. Contextual recommendations reflect demand, eligibility and affordability.

**Tycoon League:** Six rivals; five lasting titles (#6 Regional Rookie, #5 Domestic Challenger, #4 National Champion, #2 International Tycoon, #1 Airport Billionaire). Last-place rival highlighted. Current rank deterministic and bounded. One best rank sufficient to retain all titles and passes. Titles give no cash and do not change airport levels. One-time flight celebrations work. Rival overtaking celebrations work. World rank #1 attainable. Gameplay continues after victory. Existing saves remain compatible.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Regression:** 143/143 unit tests, typecheck and build passed. 47/47 Playwright browser cases passed against `vite preview`. All R0–R3, P0–P3 and F1–F4 functionality intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Human usability acceptance: PASSED** — User confirms all eight criteria: understand gameplay without instructions, purchase/select aircraft easily, recognize when aircraft need servicing, expand using contextual land markers, upgrade gates/terminals/runways without confusion, understand why upgrades are locked, play without reading lengthy descriptions, enjoy the game and want to continue.

**Physical acceptance: PASSED** — Fullscreen retains all gameplay controls; entering/exiting fullscreen repeatedly works; portrait and landscape work correctly; Tycoon League is easy to understand; player understands which rival to overtake next; finance no longer feels like a spreadsheet; competition motivates further airport expansion; mobile gameplay maintains 30+ FPS.

**Physical mobile performance acceptance remains pending unless actual measurements are documented.** Physical mobile target: 30+ FPS.

## F4C3 · Airport Billionaire 0.4.0 · world-first UX verification signed off · 2026-12-21

## F4C3 · Airport Billionaire 0.4.0 · world-first UX verification signed off · 2026-12-21

P1 congestion/action-discovery fixes verified at checkpoint 8b95c98. All F4C3 code committed (73df726, 506f599, 3cd61b3, bb76c08, 8b95c98). No simulation, economy, save format or version changes.

**Verified:** 134/134 Vitest across 25 files (incl. world-actions, planes, projects, mock renderer scene counts). Typecheck and build passed (Vite 782.17 kB raw / 224.89 kB gzip). 39/39 Playwright browser cases passed against `vite preview`. 72-hour mixed simulation reconciled 10,288 flights, 312,192 passengers, 1,681 deliveries, 636 repairs through hourly save reloads.

**Visual acceptance:** All 14 viewports verified via measured HUD bounding boxes — ≥70% unobstructed gameplay viewport, disjoint HUD rectangles, ≥44px touch targets, center input unblocked, no overlap/clipping, in guided and unguided states. Screenshots of starter/developed/maximum airports captured in desktop (1920x1080), portrait (390x844) and landscape (844x390) plus day/night, construction, selection and dealership variants in test-results/presentation-Seabrook-capture-·-*. Inspected: construction markers on relevant objects, expansion markers on eligible land, markers follow camera and stay tappable, completed actions remove markers, no duplicate purchases, actual prices/benefits displayed, locked districts understandable, missing prerequisites guide next action, insufficient funds show amount needed, successful construction updates 3D world, all five tiers attainable, existing prices/economy unchanged. Portrait/landscape inspected separately; Build/Plans/Goals navigation works; Back/safe-area/pinch/pan/zoom/orientation change verified; advanced details collapsed by default.

**Contextual world actions:** Construction markers appear on relevant objects; expansion markers on eligible land; markers follow objects during camera movement and remain tappable on mobile; completed actions remove markers; no duplicate/premature construction; max three prioritized contextual actions during normal gameplay; dismissed guidance does not repeatedly interrupt.

**Aircraft interaction:** Recognizable aircraft illustrations; visible checkmark on selection; selection understandable without colour reliance; direct 3D aircraft selection works; healthy aircraft show no service buttons; maintenance-required aircraft show a wrench; invalid airborne servicing prevented; successful servicing removes marker; offscreen aircraft have usable fallback; guided purchasing works; recommended routes/gates compatible; cancellation never spends money.

**Natural airport progression:** Fresh/developed/maximum saves support earn money → expand land → construct gates → upgrade terminal/runway → purchase larger aircraft → expand further. Contextual recommendations reflect demand, eligibility and affordability.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Regression:** 134/134 unit tests, typecheck and build passed. 39/39 Playwright browser cases passed. All R0–R3, P0–P3, F1–F3 and F4C/F4C2 functionality intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Human usability acceptance: PASSED** — User confirms all eight criteria: understand gameplay without instructions, purchase/select aircraft easily, recognize when aircraft need servicing, expand using contextual land markers, upgrade gates/terminals/runways without confusion, understand why upgrades are locked, play without reading lengthy descriptions, enjoy the game and want to continue.

**Physical mobile performance acceptance remains pending unless actual measurements are documented.** Physical mobile target: 30+ FPS. Do not start F4D.

## F4C · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-19

## F4C3-A/B · 0.4.0

Replaced the single suggestion with three pooled map actions. Eligibility uses the existing flight, gate, project, demand, facility and reward data. Short project sheets reuse normal purchase checks. 17 focused tests and typecheck passed. Next connect plane cards and guided dispatch.

## F4C · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-19

P1 congestion and action discovery drove the redesign. Map controls replace the permanent management stack. Portrait sheets and short landscape drawers share the same dialogs. Confirmation blocks competing Build actions. The recommended mission owns its claim button. Aircraft and depot picking reuse existing scene objects. No economy, simulation, save schema or version changes.

**Verified:** Compact resource HUD, world-first gameplay interface, ≥70% unobstructed gameplay viewport in default exploration, contextual management panels, only one primary management panel at a time, direct 3D object selection, simplified player-facing language, interactive onboarding, clear earnings and upgrade feedback, all existing management features accessible, portrait and landscape orientation handling, no unnecessary forced orientation, minimum 44x44px touch targets, no clipped controls or horizontal overflow.

**Mobile QA:** Tested 320x568, 390x844, 844x390, 640x360, 800x360, 915x412 plus preserved all nine previous layouts (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). Screenshots of starter/developed/maximum airports captured in desktop, portrait and landscape (plus day/night, construction, selection, dealership variants) in test-results.

**Regression:** 119/119 unit tests, typecheck and build passed. 35/35 Playwright browser cases passed against `vite preview`. HUD obstruction measured: disjoint HUD rectangles, ≥70% clear area, center input is the world canvas, touch targets ≥44x44px, no overlap or clipping across all 14 sizes in guided and unguided states. All R0–R3, P0–P3 and F1–F3 systems intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS.

**Human usability and physical mobile performance acceptance remain pending.**

## F3 · Airport Billionaire 0.4.0 · final QA signed off · 2026-12-17

P1 congestion and action discovery drove the redesign. Map controls replace the permanent management stack. Portrait sheets and short landscape drawers share the same dialogs. Confirmation blocks competing Build actions. The recommended mission owns its claim button. Aircraft and depot picking reuse existing scene objects. No economy, simulation, save schema or version changes.

**Verified:** Compact resource HUD, world-first gameplay interface, ≥70% unobstructed gameplay viewport in default exploration, contextual management panels, only one primary management panel at a time, direct 3D object selection, simplified player-facing language, interactive onboarding, clear earnings and upgrade feedback, all existing management features accessible, portrait and landscape orientation handling, no unnecessary forced orientation, minimum 44x44px touch targets, no clipped controls or horizontal overflow.

**Mobile QA:** Tested 320x568, 390x844, 844x390, 640x360, 800x360, 915x412 plus preserved all nine previous layouts (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). Screenshots of starter/developed/maximum airports captured in desktop, portrait and landscape (plus day/night, construction, selection, dealership variants) in test-results.

**Regression:** 119/119 unit tests, typecheck and build passed. 35/35 Playwright browser cases passed against `vite preview`. HUD obstruction measured: disjoint HUD rectangles, ≥70% clear area, center input is the world canvas, touch targets ≥44x44px, no overlap or clipping across all 14 sizes in guided and unguided states. All R0–R3, P0–P3 and F1–F3 systems intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS.

**Human usability and physical mobile performance acceptance remain pending.**

## F4C F/G · 0.4.0

First-plane ring, single-action hints, actual departure net, build and terminal shortcuts, next gate guidance and reusable earnings marker. Skip and replay use the existing reward ledger. 20 focused tests plus build passed. Next is full F4C integration, viewport coverage and QA.

## F4C D/E · 0.4.0

Map taps now select projected aircraft and built freight or maintenance buildings. Live shows condition, gate upgrades, location and the matching fleet entry. Shorter cash, facility, service and route labels. 16 focused tests and types passed. Next is guided interaction and feedback.

## F4C B/C · 0.4.0 · QA pending

P1 crowding and discovery audit in PLAYTEST.md. Cash, reputation, clock and four actions replace the dock and permanent text panels. Flights contains Live, Build opens construction, Upgrade opens the terminal, Goals contains claims. Camera controls collapse. Added safe-area sheets and drawers. 15 focused tests and build passed. Next is direct aircraft and depot selection.

## F4A · Airport Billionaire 0.4.0 · desktop hardware acceptance passed · 2026-12-17

F4A-1 test environment: starter, developed six-gate and maximum twelve-gate save fixtures prepared. Player's existing save never overwritten. Build and typecheck pass; 117/117 unit tests and 31/31 browser tests preserved.

F4A-2 hardware benchmark (user-confirmed, Apple M5, 16GB RAM, full-window hardware-accelerated Chrome, Apple Metal renderer):
| Airport | Low | Medium | High |
|---------|-----|--------|------|
| Starter | 60 FPS | 60 FPS | 60 FPS |
| Developed | 60 FPS | 60 FPS | 60 FPS |
| Maximum | 60 FPS | 60 FPS | 60 FPS |

Original starter benchmark (hardware-accelerated): Low 28 FPS, Medium 29 FPS, High 30 FPS. All nine desktop FPS targets met. Results are user-measured hardware data — no frame-time percentiles, GPU memory, test duration or mobile results claimed.

F4A-3 stability: no code changes; scene growth, memory, WebGL errors, camera/selection regressions, simulation timing, settings persistence and FPS counter accuracy all remain as verified under F1B/F3C software rendering. No speculative optimization.

Regression: 117/117 unit tests, typecheck, build and 31/31 browser tests all preserved. All R0–R3, P0–P3 and F1–F3 systems intact.

Defects: none confirmed. No tests deleted or weakened. No unrelated features. No economy changes.

Desktop hardware acceptance passed. Physical mobile acceptance pending (30+ FPS target). Human playtesting not blocked on mobile testing; mobile retained as a release acceptance requirement. Do not implement F4B yet.

## F4B · Airport Billionaire 0.4.0 · human playtesting preparation · complete · 2026-12-17

F4B-A playtesting plan prepared: 5–10 independent players, first-time and returning, desktop and physical mobile, fresh-save and returning sessions, 20–30 min minimum. Launch instructions provided; existing saves never overwritten.

F4B-B player experience evaluation framework prepared: first 30 s / 3 min / 10 min / 30 min / returning session checklists.

F4B-C physical mobile acceptance instructions prepared: Android Chrome, iPhone Safari, starter/developed/maximum airports, Low/Medium/High presets, touch/pinch/drag, portrait/landscape, background/resume. Target 30+ FPS where achievable. Record actual device, browser, viewport, preset, duration and FPS.

F4B-D feedback collection prepared: PLAYTEST.md contains tester instructions, session observation checklist, performance recording table, feedback questionnaire (1–5 ratings for clarity, enjoyment, visuals, controls, progression), bugs and reproduction steps, reasons for quitting, willingness to play again, P0–P3 defect classification, observed-facts-vs-opinions separation.

Human playtesting acceptance pending until actual tester feedback is supplied. Do not invent testers, feedback, retention statistics or physical-device measurements. Do not start F4C.

## F3 · Airport Billionaire 0.4.0 · final QA signed off · 2026-12-17

## F2 · 0.4.0 · signed off · 2026-12-17

F2A–D complete on `milestone-3c-infrastructure`. 114/114 Vitest, typecheck and build passing. 27/27 Playwright browser cases passed against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. Screenshots of starter/developed/maximum airports at desktop and mobile captured in /tmp/opencode.

**Verified:** Contextual onboarding, revenue/upgrade feedback, visible runway/gate/terminal upgrades, mission prioritization and roadmap, three-minute event bookings, voluntary contract cancellation, offline earnings summaries, cargo profitability comparisons, all six progression strategies, all five attainable tiers, existing save compatibility, graphics settings and FPS counter. All R0–R3, P0–P3 and F1B functionality intact.

**Defects:** None confirmed. No tests deleted or weakened. No unrelated features. No economy changes.

**Next task:** None for F2. Do not start F3.

**F1B settings** · Added a 44 px gear beside Help. Both entry points share display and sound preferences. Optional FPS counts rendered frames every half second. 106 tests, typecheck and build passed. Live WebGL and mobile checks pending.

## F1B · 0.4.0 · local optimization · 2026-12-17

Fixed unowned Sound Bank adding three meshes every draw. After 661 overview draws starter visible meshes fell from 695 to 35, six gates from 2,048 to 66. Shared geometry, lighter water, capped Retina buffers, shadow reuse, offscreen agent culling, paused draw suppression, HUD write guards and Auto resolution added. Simulation and saves unchanged.

105/105 unit checks, typecheck and production build passed. Browser bind denied by `listen EPERM: operation not permitted 127.0.0.1:4173`. Next run all 24 browser checks on a permitted host and collect M5 and phone samples per TEST_REPORT.md. Scene measurements do not establish hardware FPS.

## P3E · 0.4.0 · P3 signed off · 2026-12-16

P3A–E complete at 0.4.0 on `milestone-3c-infrastructure`. All checks verified; P3 sign-off complete. No defects remain; no code changes beyond the one stale test-assertion correction.

**Completed:** Independent second runway with simultaneous movements and shared taxiway/intersection exclusion (P3A); three terminals, twelve gates, land purchases, district camera access and direct 3D selection (P3B); seventeen destinations, international routes, immigration processing and duty-free revenue (P3C); Titan freighter, six cargo models, warehouse/hangar grades, freight contracts (P3D); thirteen missions, attainable five-tier roadmap, adaptive graphics, profiling, regression coverage (P3E).

**Verification:** 101/101 unit tests passed; typecheck passed; production build passed (707,371 bytes raw / 200,678 gzip); 24/24 Playwright browser tests passed against `vite preview`. Zero HUD overlaps and zero clipped essential controls across 9 viewports; touch targets >=44x44 px. Long-run 72-hour stress: 10,288 departures (184/184/183/183/183/183), 312,192 passengers, 73,034 tonnes, 636 repairs, zero movement conflicts, zero financial discrepancies, 47.60 s CPU (excl. rendering).

**Economy audit (P3_BALANCE.csv):** Fresh-airport certification — Domestic ≈30 min, National ≈60 min, International ≈240 min, Global ≈480 min across all six strategies. All strategies profitable; no bankruptcy; no progression deadlock; starter offline cap $12,000 preserved.

**Confirmed defect fixed:** `tests/game.spec.ts` expected the retired title "Master four-gate operations"; P3 renamed it "Apron Chief". Corrected the stale assertion (same Long-term roadmap check, strength preserved). No test deleted or weakened.

**Screenshots:** starter/developed/expanded airports at desktop (1920x1080) and mobile (390x844) captured in /tmp/opencode.

**Performance:** Headless Chromium = SwiftShader software rendering (no hardware GPU). ~115 draw calls, ~75,582 triangles, ~88 ms frame (~11.4 FPS software). Frame times/FPS not measured on hardware.

**Exact next task:** None for P3. Do not begin another milestone, do not implement CrazyGames SDK, do not add advertisements.

**P2H status** — Signed off at a58d606.

## P2H integration · 0.3.0 · P2 signed off · 2026-12-16

P2C–H complete at 0.3.0 on `milestone-3c-infrastructure`. All checks verified; P2 sign-off complete. No defects remain; no code changes beyond the confirmed touch-target fix.

**Completed:** Four terminal-local facilities (security checkpoint, restrooms, restaurant, premium lounge) with distinct 3D models, construction/upgrade requirements, correct costs/refunds, independent terminal benefits and no duplicate commercial revenue. Terminal-specific staff rosters with hiring/reassignment, real processing gains, correct payroll, no duplicate benefits, existing staff migration and uninterrupted active flights. Six additional destinations with aircraft/range/runway compatibility, reputation/tier gates, accurate profit estimates and real settlement. Ten new progression objectives; existing achievements preserved; tiers 1-3 attainable, 4-5 future. All four strategies profitable; no duplicate transactions or excessive facility revenue; correct staff/infrastructure expenses; maintenance affects reputation; reputation bounded 0-100; demand 97-112%; starter offline cap $12,000; accrued rewards preserved. Existing save migration; new facilities/staff/routes persist; active flights/manifests and settings preserved.

**Verification:** 78/78 unit tests passed; typecheck passed; production build passed; 19/19 Playwright browser tests passed against `vite preview`. Zero HUD overlaps and 0 clipped essential controls across 9 viewports; touch targets >=44x44 px. Twelve-hour stress: 1,100 flights (184/184/183/183/183/183), 66 repairs, zero movement conflicts, zero financial discrepancies, 1,369 ms CPU (excl. rendering). Bundle 673.14 kB raw / 188.89 kB gzip (headless Chromium, SwiftShader software rendering — no hardware GPU measurement).

**Confirmed defect fixed:** `buildMenu` button was 34px high at 1920x1080 (< 44px touch target) because `.terminal button#buildMenu{min-height:33px}` overrode `#buildMenu,#details{min-height:44px}` in src/style.css. Changed `min-height:33px` → `min-height:44px`. All 19 browser cases now pass. Desktop (1920x1080) and mobile (390x844) screenshots captured in /tmp/opencode.

**Progression timings:** Fresh airport Domestic 21.315 min, National 57.308 min (matches BALANCE.md).

P2 signed off at a58d606.

**P2B status** — Signed off at 6aa9647.

## Previously verified baseline

P2B complete at v0.3.0 on `milestone-3c-infrastructure`. All checks verified; P2B signed off. No defects found; no code changes required.

**Completed:** Aircraft condition factors into reliability; maintenance restores condition/reliability. Five airport tiers defined (Regional/Domestic/National/International/Global); tiers 1-3 attainable, tiers 4-5 future content. Certifications add $1/passenger per tier to subsequent service receipts. Tiers are permanent with no demotion; legacy v6 saves qualify at load. Roadmap links incomplete requirements to management screens.

**Verification:** 68/68 unit tests passed; typecheck passed; production build passed; 17/17 Playwright browser tests passed against `vite preview`. Tier HUD `T1` and mobile certification/roadmap navigation verified. HUD/touch covered by passing suite and prior audits.

**Progression timings:** Fresh airport Domestic 21.315 min, National 57.308 min (matches report).

**P2B status** — Signed off at 6aa9647.

**Previous checkpoint:** P2A reputation complete at 0.3.0 on `milestone-3c-infrastructure`. All checks verified; P2A signed off. No defects found; no code changes required.

**Previous checkpoint:** P2A reputation complete at 0.3.0 on `milestone-3c-infrastructure`. All checks verified; P2A signed off. No defects found; no code changes required.

**Completed:** Each settled departure contributes one observation to a 12-flight window; dispatch snapshots demand; Operations displays rating, factor averages and latest reasons. Reputation starts at 20, bounded 0-100, max 2 points/flight, four weighted real-data factors, demand modifier 97-112%, no duplicate updates, no offline penalties, save migration, recovery from poor reputation.

**Verification:** 65/65 unit tests passed; typecheck passed; production build passed; 16/16 Playwright browser tests passed against `vite preview`. Reputation HUD badge verified on phone. HUD/touch covered by passing suite and prior audits.

**Balance audit @250 departures:** starter 61, neglected 61, six-gate 77, efficient 94. Starter and neglected tie at 61 — a calculation weakness: reputation factors ignore aircraft condition, so condition=10 neglect is consequence-free. Recommended (no change without evidence): weight reliability by fleet condition so neglected fleets score lower and recovery needs facilities + maintenance.

**Exact next task:** None for P2A. Do not implement P2B or new features.

**P1 checkpoint:** 9b89fb0.

**Signed-off baseline:** 3C P1 complete at 0.3.0 on `milestone-3c-infrastructure`. Browser acceptance verified; P1 signed off. No defects found; no code changes required.

**Completed:** Infrastructure inspection, three runway/stand grades, safe runway construction, Harbor reclamation, leveled Terminal B, four-to-eight local bays and six functional gates. Updated geometry, camera focus, operations panel and overnight balance.

**Decisions:** Retain the exclusive movement lock. A1/B2/A2/A3 stay at Terminal A. B1/B3 use Harbor's independent lanes and base crew. Paid specialist staff stay with A. Optional v6 fields preserve existing airport, finance and retention state; existing assigned aircraft establish legacy runway clearance.

**Verification:** 61/61 unit tests passed; typecheck passed; production build passed; 15/15 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Runway/gate upgrades, Harbor/Territory B, six-gate concurrency, offline $12,000 starter cap, accrued-reward preservation, migration, and all R0–R3 functionality verified. Before/after upgrade screenshots at desktop (1920x1080) and mobile (390x844) captured.

**P1 checkpoint:** 9b89fb0.

**Signed-off baseline:** R3A–C complete at 0.3.0 on `milestone-3c-infrastructure`. Browser acceptance verified; R3 signed off. No defects found; no code changes required.

**Signed-off baseline:** R3A–C complete at 0.3.0 on `milestone-3c-infrastructure`. Browser acceptance verified; R3 signed off. No defects found; no code changes required.

**Completed:** Twenty new title achievements join First Departure in the Missions roadmap (21 total, Short/Medium/Long). Offline collection uses 50% of sustainable operating profit, capped at eight hours, with invalid-clock and duplicate-claim guards. Optional charter, festival and commercial events affect qualifying dispatched flights. Local playtest history retains 24 sessions.

**Verification:** 54/54 unit tests passed; typecheck passed; production build passed; 13/13 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Achievements persistence, no-duplicate rewards, offline earning/cap/claim, invalid clock handling, save migration, charter/demand events, bounded analytics, and all prior R0–R2 functionality verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**Economy audit:** Offline claims at 1/2/4/8 hours ≈ $29,600 / $59,200 / $118,400 / $236,828; an 8-hour claim is ~23× starting capital and can skip major early milestones. Rate is bounded by historical net profit/sec, halved, and 8-hour capped. Recommended (no economy change yet): pace the welcome-back lump sum or gate large milestone unlocks behind active play; revisit the 8-hour cap for new airports.

**R3 checkpoint:** 8d65923.

**R2 checkpoint:** Signed off at 3ca1fe3.

**Previous priority:** Retention R2 presentation complete on `milestone-3c-infrastructure` at 0.3.0. Browser acceptance verified; R2 signed off. No defects found; no code changes required.

**Completed:** Five detailed airframes, runway and taxiway markings, upgraded hall, channel markers, phase-driven service trucks, bay construction animation, smooth camera focus, separate flight and contract payouts in departure feedback. Sound & display under Manage terminal controls procedural audio, volume, three graphics presets, reduced motion and daylight cycle.

**Decision:** Store presentation preferences separately from v6 airport progress. Effects observe simulation state and ledger entries.

**Checks:** 48/48 unit tests passed; typecheck passed; production build passed; 11/11 Playwright browser tests passed. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Audio, graphics presets, reduced motion, day/night cycle, construction animations, camera transitions, settings persistence and existing save compatibility all verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**R2 checkpoint:** Signed off at 3ca1fe3.

**Previous R1 checkpoint:** Retention R1 (R1A Active Operations, R1B Missions & Contracts, R1C Strategy & Balancing) implemented and verified on milestone-3c-infrastructure. Package version stays at 0.3.0.

**Previous R1 checkpoint:** Retention R1 (R1A Active Operations, R1B Missions & Contracts, R1C Strategy & Balancing) implemented and verified on milestone-3c-infrastructure. Package version stays at 0.3.0.

**Baseline:** Verified Retention R0 (`b934d47`) with 40 unit tests, 7 browser tests, and v5 saves.

**Completed:** Phase-linked active operations (`Prepare gate`, `Expedite baggage`, `Coordinate crew`, `Prioritize boarding`) with per-cycle anti-exploit persistence; Live Operations panel (`#opsPanel`) with bottleneck banner, 3D gate camera focus, and passenger satisfaction (`satisfaction.ts`); 15-mission tiered system (Beginner/Intermediate/Advanced) + 4 optional flight contracts (`missions.ts`) with idempotent rewards; Dealership/Staff/Concourse upgrade comparisons; and v6 save schema with v1–v5 migration.

**Decisions:** Keep all active operations optional so idle players still progress normally; cap active contracts at 1 simultaneous contract; keep existing Development Grants intact alongside the 15-mission catalog.

**Verification:** 46 unit tests passed (`tests/operations.test.ts`, `tests/missions.test.ts` + all 40 prior tests), including a 20-minute 4-strategy economy comparison. Type checking, production build, 9/9 Playwright browser tests, and 9-viewport HUD/touch audits passed. See TEST_REPORT.md and PLAYTEST_REPORT.md.

P2C implemented: four terminal-local services, express screening, operating costs, bounded upgrades and itemized sales. Targeted services test passed. Next: staff allocations.

P2D implemented: terminal rosters for baggage, check-in and ground; shared engineers. Transfers honor active dispatch crew. Targeted tests passed. Next: routes.

P2E implemented: six destinations, certification/reputation requirements, aircraft fit, cost and rotation forecasts. Route tests passed. Next: objectives.

P2F implemented: ten additional missions with retained eligibility and single-claim rewards. Targeted progression tests passed. Next: economy simulations.

P2G implemented: four self-funded 120-minute simulations, 24 measurement rows, ROI and offline trials recorded in BALANCE.md. Adjusted developed offline ceilings after measuring $475,262 National accrual. P2H stress passed with 1,100 departures and 66 maintenance cycles.
P3A implemented. Sound Bank supports parallel movements, independent clearance, heavy upgrades and live utilization. 83 tests and build passed. P3B extended the corridor to Crown.
P3B implemented. Terminal C, shared hall and roster lookups, B4 and C1–5, apron and logistics plots, local queues, camera focus and procedural buildings. Fixed dual-runway starvation by releasing the boarding lane during pushback holds.
P3C added five overseas destinations, terminal-local border clearance and duty-free receipts, and attainable Tier 4. Flight clearance uses bounded aggregate counters, preserved through reload.
P3D implemented. Titan Freighter, five recurring real dispatches, three warehouse and hangar grades, contract receipts, freight loading and Tier 5. 93 tests and production build passed.

## F2A · retention audit
Fresh-save and six strategy trials passed 8 checks. See F2_AUDIT.md. Next address the first-action mismatch, net earnings and upgrade comparisons in F2B.

## F2B · first session
Guide follows and highlights live controls. Clarified automatic net income, maintenance resume, incremental lanes, clearance, affordability and eligible retail demand. Added Terminal A pulse, stand roof accents and heavy strip markings using existing batches. 27 focused tests and typecheck passed. Next address contracts, event choice and return goals.

## F2C · progression and return
Prioritized earned missions, surfaced roadmap requirements and live event estimates, added voluntary contract release and cargo rate comparisons, and linked welcome-back text to current goals. New offers use optional v6 start ticks. Old expiry and saved claims survive. 24 focused tests passed. Next integrate browser coverage and run full regression.
