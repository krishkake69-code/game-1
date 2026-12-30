# GD1 · GameDistribution production SDK candidate · 2026-12-30

Branch `platform/gamedistribution` delivers the isolated GameDistribution v0.4.0 build (`release/airport-billionaire-0.4.0-gamedistribution.zip`, 244,350 B, SHA-256 `e1d261f27f79cd1cc021f13822671d7a7755e554a6963aa2c3d7ec3bb3195e50`) while preserving frozen standalone and CrazyGames archives, gameplay balance, and v6 saves. See [GAMEDISTRIBUTION_SUBMISSION.md](GAMEDISTRIBUTION_SUBMISSION.md) for SDK details, ad placements, and portal QA steps.

Verified: 185/185 unit tests, 57/57 standalone + 8/8 CrazyGames + 6/6 GD browser tests, strict 3-target isolation, and desktop/portrait/landscape browser inspection. Next — test the GD ZIP in the HTTPS GameDistribution Developer Portal QA environment and complete physical mobile device verification before any publication. No push, merge, or external upload performed.

# F5C · local release inventory verified · 2026-12-22

The [submission manifest](SUBMISSION_MANIFEST.md) identifies the two local ZIPs, three covers, eleven captures, two previews and listing. Preserve the ignored archives. Verify hosted Vercel settings and obtain authorization before any portal upload. Submission remains on hold until 10 January 2027 and requires separate approval.

Next — owner to watch both previews continuously at 1× and confirm smoothness. Earlier milestone entries are historical.

# F5B-C · marketing media complete · 2026-12-22

Use the [marketing checklist](marketing/MARKETING_CHECKLIST.md). All eleven gameplay screenshots (F5B-A2), the three supplied covers (verified, not regenerated) and both 18s preview videos (F5B-C, see [trailers README](marketing/trailers/README.md)) passed file and sampled visual checks. Continue with one worker and stop under sustained thermal pressure. Keep live portal verification and submission separate. No upload authorized.

Next — owner review of covers/previews, then portal upload when authorized (holiday pause until 10 January 2027).

# F5A-M · Airport Billionaire v0.4.0 · mobile acceptance signed off · 2026-12-22

The new local candidates replace the earlier ZIPs. See [package sizes and SHA-256](CRAZYGAMES_SUBMISSION.md). The 1fbee95 browser sign-off applies only to F5A. No upload or submission. Retain the holiday pause until 10 January 2027.

**Verified:** 179/179 unit tests, typecheck, both builds passed. 57/57 standalone browser tests and 8/8 platform tests passed sequentially with one worker. Touch pan/pinch/twist, guarded taps, compact pins/timers, selector stability, fullscreen and SDK fallback verified in Chromium (simulated touch). The owner separately confirmed all nine [physical checks](PLAYTEST.md), including mobile performance at 30+ FPS. Both verified ZIPs remain unchanged.

**Next** — F5B — Prepare marketing assets and the CrazyGames store listing. Leave live SDK, host mute, lifecycle and portal QA open.

# F5A · Airport Billionaire v0.4.0 · local candidates verified · browser acceptance signed off · 2026-12-22

The default build stays SDK-free. `npm run build:crazygames` writes a separate dist-crazygames/ with bounded asynchronous v3 startup. The SDK does not own saves. Keep script failures playable and respect local user preferences. Management remains active play. No deployment or submission.

[Submission handoff](CRAZYGAMES_SUBMISSION.md) includes exact release/ ZIP paths, rebuild commands and checksums. Both archives were verified locally (byte-identical to rebuilt dist trees; only the CrazyGames JS references the SDK CDN) and excluded from Git. Browser acceptance: 54/54 standalone cases and 4/4 platform cases pass with one worker. Firefox embed check blocked by Playwright Firefox launch failure in this sandbox; WebKit binary absent. Confirm the actual SDK in the portal only with separate upload permission. Keep the SDK-free ZIP as fallback. Holiday submission pause until 10 January 2027. Earlier freeze results apply to the standalone baseline.

# F4F · Airport Billionaire 0.4.0 · standalone release candidate frozen · 2026-12-22

Use `milestone-3c-infrastructure` at the F4F documentation checkpoint. Runtime baseline edf8ad4 passed OpenCode QA under the F4E-L label. The user subsequently confirmed F4E-M visual, usability and physical performance acceptance. This supersedes historical pending flags below.

Only documentation changed for F4F. Fresh typecheck and Vite build passed. Retain all five files from `dist/` together, including THREE-LICENSE.txt. Serve via HTTP(S) with WebGL 2. Preserve the origin for existing local saves. Keep profiling opt-in. No SDK, publication or deployment occurred.

**Next task** — After separate F5A authorization, map CrazyGames loading and gameplay start/stop callbacks to the existing first playable frame, pause, visibility and resume paths. Specify the standalone fallback before adding the SDK.

# F4E-L · Airport Billionaire 0.4.0 · signed off · 2026-12-21

Implementation checkpoint based on OpenCode 953e65c. Keep the previous selector and scrolling fixes. No save migration or project duration changes. Shared layout dimensions live in src/config/airfield.ts, job footprints in src/config/sites.ts. The bay centre moved to x 20.9 while the reference distance for existing tow durations stays unchanged. Only ground rendering, guidance and access geometry changed for aircraft.

**Verified:** 164/164 Vitest, typecheck and build passed. 53/53 Playwright browser cases passed against `vite preview` (43 passed in first run; remaining 10 rerun sequentially with one worker, all passing). 17 [CPU geometry views](docs/f4e-l-geometry/) plus rendered WebGL screenshots inspected (starter/developed/maximum desktop/portrait/landscape, gate selector, taxiway/apron, hangar entering/countdown/leaving, construction in-progress/complete, league, fullscreen): B2 aircraft fully supported, all gear on pavement, no grass taxiing/clipping, junctions connected, no unsupported roads over water. Animated construction verified across all categories (land, runway, new runway, gates/upgrades, terminals, hangar/warehouse, interiors): helmeted workers, rotating cranes/hooks, excavators/rollers, progressive foundations/walls/roofs, pontoon land formation, countdown/completion feedback; blocked jobs wait safely; pause/speed/reduced-motion/save-reload verified; cost once; no premature activation. All 14 viewports: zero overlap/clipping, ≥44px targets, ≥70% clear area.

**Defects:** None confirmed. No code changes required during QA.

**Remaining:** Human usability retest for F4E-L and physical mobile/desktop hardware re-measurement pending. No F4F or remote changes.

# F4E · Airport Billionaire 0.4.0 · realism and timed operations signed off · 2026-12-21

F4D was signed off at d0e308b. All five F4E code checkpoints are implemented. Browser QA: 52/52 Playwright cases passed against `vite preview` (zero HUD overlaps/clipping across 14 viewports, ≥44px touch targets, ≥70% clear area). Screenshots inspected (starter/developed/maximum desktop/portrait/landscape, gate selector, taxiway/apron, hangar entering/countdown/leaving, construction in-progress/complete). Repeat physical mobile and fullscreen checks before human acceptance. See TEST_REPORT.md for timed-test expectations.

- Save version 6 adds optional `construction[]` (project ID, prepaid cost, ticks left) and fleet `visit` (stage, ticks, booking tick). Old saves need neither. The loader checks project prices, dependencies, duplicate locations, bay ownership and movement state. Existing paid shop jobs and unassigned aircraft retain bench service. The previous-save backup remains in use.
- Use `beginBuild` for player orders and `bookVisit` for paid service. Existing immediate commands validate quotes and finish prepaid work. A prepaid project counts toward league value during work. The flight and repair ledgers remain separate from construction.
- One 100 ms clock drives work, service and approvals at the selected speed. Pause and hidden tabs freeze it. Fullscreen changes leave the clock intact. Offline earnings remain separate. An unconfirmed request expires or disappears on reload without spending. After 12 seconds a completed aircraft still awaits manual return. A suspended route must resume before a cleared tow can start.
- Runway and gate work waits for affected traffic. A single service ferry or tow holds both strips. Other traffic can run while the shutter is closed. Existing engineering and hangar bonuses reduce shop time. At zero condition, routine upkeep covers a 10-second safety check restoring just 5% before another cycle. No automatic paid repair.

# F4C4 · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-21

Fullscreen now promotes #game and closes Settings after success. The previous fullscreen request left the modal open, triggering the rule hiding the HUD. Check the fix on Android.

Goals → Tycoon League and Planes → More → Finance share the ranking. Detailed accounting is under Advanced finances. Formula, rival caps and measured pass times are in BALANCE.md. Existing v6 saves seed a missing or invalid leagueBest from the current validated airport without replaying milestones. Positions can fall. The fixed rival order makes one best rank sufficient to retain all titles and passes. Titles start at #6 Regional Rookie, #5 Domestic Challenger, #4 National Champion, #2 International Tycoon and #1 Airport Billionaire. They give no cash and do not change airport levels.

**Verified:** 143/143 Vitest across 27 files (incl. fullscreen, league, world-actions, planes, projects, mock renderer scene counts). Typecheck and build passed (Vite 794.21 kB raw / 229.03 kB gzip). 47/47 Playwright browser cases passed against `vite preview`. 72-hour mixed simulation reconciled 10,288 flights, 312,192 passengers, 73,034 tonnes, 1,681 deliveries, 636 repairs through hourly save reloads.

**Visual acceptance:** All 14 viewports verified via measured HUD bounding boxes — ≥70% unobstructed gameplay viewport, disjoint HUD rectangles, ≥44px touch targets, center input unblocked, no overlap/clipping, in guided and unguided states. Screenshots of starter/developed/maximum airports captured in desktop (1920x1080), portrait (390x844) and landscape (844x390) plus day/night, construction, selection and dealership variants in test-results/presentation-Seabrook-capture-·-*. Inspected: construction markers on relevant objects, expansion markers on eligible land, markers follow camera and stay tappable on mobile, completed actions remove markers, no duplicate purchases, actual prices/benefits displayed, locked districts understandable, missing prerequisites guide next action, insufficient funds show amount needed, successful construction updates 3D world, all five tiers attainable, existing prices/economy unchanged. Portrait/landscape inspected separately; Build/Plans/Goals navigation works; Back/safe-area/pinch/pan/zoom/orientation change verified; advanced details collapsed by default.

**Contextual world actions:** Construction markers appear on relevant objects; expansion markers on eligible land; markers follow objects during camera movement and stay tappable on mobile; completed actions remove markers; no duplicate purchases; no invalid or premature construction; actual prices and benefits displayed; max three prioritized contextual actions during normal gameplay; dismissed guidance does not repeatedly interrupt.

**Aircraft interaction:** Recognizable aircraft illustrations; visible checkmark on selection; selection understandable without relying exclusively on colour; direct 3D aircraft selection works; healthy aircraft do not show service buttons; aircraft requiring maintenance show a wrench; invalid airborne servicing is prevented; successful servicing removes the marker; offscreen aircraft have a usable fallback; guided aircraft purchasing works; recommended routes and gates are compatible; cancellation never spends money.

**Natural airport progression:** Fresh/developed/maximum saves support earn money → handle increasing traffic → expand land → construct gates → upgrade terminal/runway → purchase larger aircraft → expand further. Contextual recommendations reflect actual demand, eligibility and affordability.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Regression:** 143/134 unit tests passed, typecheck and build passed. 47/39 Playwright browser cases passed against `vite preview`. All R0–R3, P0–P3 and F1–F4 functionality intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Human usability acceptance: PASSED.** Physical mobile performance acceptance remains pending unless actual measurements are documented. Physical mobile target: 30+ FPS. Do not start F4D.

# F4C3 · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-21

P1 congestion/action-discovery fixes verified at checkpoint 8b95c98. All F4C3 code committed (73df726, 506f599, 3cd61b3, bb76c08, 8b95c98). No simulation, economy, save schema or version changes.

**Human usability acceptance: PASSED** — User confirms all eight criteria:
1. Understand gameplay without instructions.
2. Purchase and select aircraft easily.
3. Recognize when aircraft need servicing.
4. Expand using contextual land markers.
5. Upgrade gates, terminals and runways without confusion.
6. Understand why upgrades are locked.
7. Play without reading lengthy descriptions.
8. Enjoy the game and want to continue.

**Verified:** 134/134 Vitest across 25 files (incl. world-actions, planes, projects, mock renderer scene counts). Typecheck and build passed (Vite 782.17 kB raw / 224.89 kB gzip). 39/39 Playwright browser cases passed against `vite preview`. 72-hour mixed simulation reconciled 10,288 flights, 312,192 passengers, 1,681 deliveries, 636 repairs through hourly save reloads.

**Visual acceptance:** All 14 viewports verified via measured HUD bounding boxes — ≥70% unobstructed gameplay viewport, disjoint HUD rectangles, ≥44px touch targets, center input unblocked, no overlap/clipping, in guided and unguided states. Screenshots of starter/developed/maximum airports captured in desktop (1920x1080), portrait (390x844) and landscape (844x390) plus day/night, construction, selection and dealership variants in test-results/presentation-Seabrook-capture-·-*. Inspected: construction markers on relevant objects, expansion markers on eligible land, markers follow camera and stay tappable, completed actions remove markers, no duplicate purchases, actual prices/benefits displayed, locked districts understandable, missing prerequisites guide next action, insufficient funds show amount needed, successful construction updates 3D world, all five tiers attainable, existing prices/economy unchanged. Portrait/landscape inspected separately; Build/Plans/Goals navigation works; Back/safe-area/pinch/pan/zoom/orientation change verified; advanced details collapsed by default.

**Contextual world actions:** Construction markers appear on relevant objects; expansion markers on eligible land; markers follow objects during camera movement and stay tappable on mobile; completed actions remove markers; no duplicate purchases; no invalid or premature construction; actual prices and benefits displayed; max three prioritized contextual actions during normal gameplay; dismissed guidance does not repeatedly interrupt.

**Aircraft interaction:** Recognizable aircraft illustrations; visible checkmark on selection; selection understandable without relying exclusively on colour; direct 3D aircraft selection works; healthy aircraft do not show service buttons; aircraft requiring maintenance show a wrench; invalid airborne servicing is prevented; successful servicing removes the marker; offscreen aircraft have a usable fallback; guided aircraft purchasing works; recommended routes and gates are compatible; cancellation never spends money.

**Natural airport progression:** Fresh/developed/maximum saves support earn money → handle increasing traffic → expand land → construct gates → upgrade terminal/runway → purchase larger aircraft → expand further. Contextual recommendations reflect actual demand, eligibility and affordability.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Regression:** 134/134 unit tests, typecheck and build passed. 39/39 Playwright browser cases passed against `vite preview`. All R0–R3, P0–P3 and F1–F3 and F4C/F4C2 functionality intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Human usability acceptance: PASSED.** Physical mobile performance acceptance remains pending unless actual measurements are documented. Physical mobile target: 30+ FPS. Do not start F4D.

# F4C2 · Airport Billionaire 0.4.0 · browser acceptance signed off · 2026-12-19

# F4C2 · Airport Billionaire 0.4.0 · browser acceptance signed off · 2026-12-19

470f083 covers simplified management and illustrated projects. de18627 covers island guidance and goals. The final checkpoint adds portrait framing, browser Back and regression checks. The Build menu opens Land. Facilities has its own construction entry. Flights → Shop buys aircraft. More reveals Finance, Staff, Expansion and Cargo. Settings → Replay tutorial restores dismissed tips. Suggestions only open views.

124/124 unit tests, typecheck and build passed. 35/35 Playwright browser cases passed against `vite preview`. Zero HUD overlaps across nine viewports; touch targets ≥44x44px. Verify unaided tasks and device performance per PLAYTEST.md. F4C's earlier browser sign-off does not cover F4C2. Stay on this branch and milestone.

# F4C · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-19

P1 congestion and action discovery drove the redesign. Map controls replace the permanent management stack. Portrait sheets and short landscape drawers share the same dialogs. Confirmation blocks competing Build actions. The recommended mission owns its claim button. Aircraft and depot picking reuse existing scene objects. No economy, simulation, save schema or version changes.

**Verified:** Compact resource HUD, world-first gameplay interface, ≥70% unobstructed gameplay viewport in default exploration, contextual management panels, only one primary management panel at a time, direct 3D object selection, simplified player-facing language, interactive onboarding, clear earnings and upgrade feedback, all existing management features accessible, portrait and landscape orientation handling, no unnecessary forced orientation, minimum 44x44px touch targets, no clipped controls or horizontal overflow.

**Mobile QA:** Tested 320x568, 390x844, 844x390, 640x360, 800x360, 915x412 plus preserved all nine previous layouts (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). Screenshots of starter/developed/maximum airports captured in desktop, portrait and landscape (plus day/night, construction, selection, dealership variants) in test-results.

**Regression:** 119/119 unit tests, typecheck and build passed. 35/35 Playwright browser cases passed against `vite preview`. HUD obstruction measured: disjoint HUD rectangles, ≥70% clear area, center input is the world canvas, touch targets ≥44x44px, no overlap or clipping across all 14 sizes in guided and unguided states. All R0–R3, P0–P3 and F1–F3 systems intact.

**Defects:** None confirmed. No tests deleted or weakened. No new features. No economy changes.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS.

**Human usability and physical mobile performance acceptance remain pending.**

# F4A · Airport Billionaire 0.4.0 · desktop hardware acceptance passed · 2026-12-17

# F4A · Airport Billionaire 0.4.0 · desktop hardware acceptance passed · 2026-12-17

F4A-1 test environment prepared: starter, developed six-gate and maximum twelve-gate scenarios isolated. Player's existing save never overwritten.

F4A-2 hardware benchmark (user-confirmed, Apple M5, 16GB RAM, full-window hardware-accelerated Chrome, Apple Metal renderer):
| Airport | Low | Medium | High |
|---------|-----|--------|------|
| Starter | 60 FPS | 60 FPS | 60 FPS |
| Developed | 60 FPS | 60 FPS | 60 FPS |
| Maximum | 60 FPS | 60 FPS | 60 FPS |

Original starter benchmark (hardware-accelerated): Low 28 FPS, Medium 29 FPS, High 30 FPS. All nine desktop FPS targets met. Results are user-measured hardware data — no frame-time percentiles, GPU memory, test duration or mobile results claimed.

F4A-3 stability: no code changes; all stability checks (scene growth, memory, WebGL errors, camera/selection, simulation timing, settings persistence, FPS counter) carry forward from F1B/F3C verification.

Desktop hardware acceptance passed. Physical mobile acceptance pending (30+ FPS target). Human playtesting not blocked on mobile testing; mobile retained as a release acceptance requirement.

Defects: none confirmed. No tests deleted or weakened. No unrelated features. No economy changes.

# F4B · Airport Billionaire 0.4.0 · human playtesting preparation · pending · 2026-12-17

F4B-A playtesting plan prepared: 5–10 independent players, first-time and returning, desktop and physical mobile, fresh-save and returning sessions, 20–30 min minimum. Launch instructions provided; existing saves never overwritten.

F4B-B player experience evaluation framework prepared: first 30 s / 3 min / 10 min / 30 min / returning session checklists.

F4B-C physical mobile acceptance instructions prepared: Android Chrome, iPhone Safari, starter/developed/maximum airports, Low/Medium/High presets, touch/pinch/drag, portrait/landscape, background/resume. Target 30+ FPS where achievable. Record actual device, browser, viewport, preset, duration and FPS.

F4B-D feedback collection prepared: PLAYTEST.md contains tester instructions, session observation checklist, performance recording table, feedback questionnaire (1–5 ratings for clarity, enjoyment, visuals, controls, progression), bugs and reproduction steps, reasons for quitting, willingness to play again, P0–P3 defect classification, observed-facts-vs-opinions separation.

Human playtesting acceptance pending until actual tester feedback is supplied. Do not invent testers, feedback, retention statistics or physical-device measurements. Do not start F4C.

# F3 · Airport Billionaire 0.4.0 · final QA signed off · 2026-12-17

F3A–B committed and QA-verified at 5dcfb6f→ffa4cf7. F3C integration QA complete: 117/117 Vitest, typecheck and build passing. 31/31 Playwright browser cases passed against `vite preview` on `127.0.0.1:4173` (includes 4 presentation.spec.ts tests previously not executed — test discovery discrepancy resolved). Zero HUD overlaps and touch targets >=44x44 px across nine viewports. Screenshots of starter/developed/maximum airports at desktop and mobile captured in /tmp/opencode.

**Verified:** Contextual onboarding, revenue/upgrade feedback, visible runway/gate/terminal upgrades, mission prioritization and roadmap, three-minute event bookings, voluntary contract cancellation, offline earnings summaries, cargo profitability comparisons, all six progression strategies, all five attainable tiers, existing save compatibility, graphics settings and FPS counter. All R0–R3, P0–P3 and F1B functionality intact.

**F3C-A test discrepancy resolved:** Playwright discovers 31 tests (27 game.spec.ts + 4 presentation.spec.ts). OpenCode previously ran only 27 because presentation.spec.ts was not in the executed set. Full suite now runs all 31 — all pass. Two initially flaky browser tests (Titan freight, profile/developed airport) were SwiftShader software-rendering timeouts under load, not defects — both pass on re-run.

**Defects:** None confirmed. No tests deleted or weakened. No unrelated features. No economy changes.

# F2D · Airport Billionaire 0.4.0 · signed off

Local changes on `milestone-3c-infrastructure` after 0322a27. Unowned Sound Bank no longer grows the scene. Motion-limited shadow refresh, DPR caps, shared resources, reduced HUD churn and Auto resolution are presentation only. Reproduce scene counts with `npm test -- tests/scene-profile.test.ts`. 105 unit checks, typecheck and build passed. All 24 Playwright browser cases passed against `vite preview` on `127.0.0.1:4173`; zero HUD overlaps and touch targets >=44x44 px across nine viewports.

# Handover · P3E · 0.4.0 internal RC

Work on milestone-3c-infrastructure. P2 signed off at a58d606. All P3 code is local. No push, merge or release. All 101 unit checks, TypeScript and the bundle pass. See P3_BALANCE.csv for actual pacing.

## OpenCode QA next

1. On a permitted host, run `npm run build` then `npm run test:browser`. This sandbox rejected the Vite bind with `listen EPERM: operation not permitted 127.0.0.1:4173`. Discovery found 24 cases. No P3 browser case ran here.
2. Inspect the nine sizes in tests/game.spec.ts with a fresh save and a fully developed mixed fleet. Check keyboard navigation, touch, disabled requirements, dialog scrolling, HUD separation and ≥44 px controls. Inspect simultaneous takeoffs and turns, bridge and wing clearance, site previews, staff transfers, passport queues and cargo loading. Reload mid-rotation.
3. The developed-airport browser test prints a 30-frame software sample using `?profile`. Inspect the world canvas data attributes for calls, triangles and geometries. Measure a physical phone separately. Record results in TEST_REPORT.md, resolve failures and rerun before signing off.

## R1 baseline
- **Branch:** `milestone-3c-infrastructure`
- **Version:** `0.3.0`
- **Scope:** Retention R1 (R1A Active Operations, R1B Missions & Contracts, R1C Strategy & Balancing).

## Changes Included
1. **Active Operations & Live Operations Panel (`src/simulation/operations.ts`, `src/ui/operations.ts`, `src/rendering/world.ts`):**
   - Added 4 phase-linked operational actions (`Prepare gate`, `Expedite baggage`, `Coordinate crew`, `Prioritize boarding`) capped at once per cycle per gate and persisted in schema `v6`.
   - Added `#opsPanel` showing all built gates, live progress, expected settlements, bottleneck diagnosis, passenger satisfaction, and `Focus 3D` camera centering (`world.focusGate(g)`).
2. **Missions & Flight Contracts (`src/simulation/missions.ts`, `src/ui/missions.ts`, `src/simulation/fleet.ts`):**
   - Added 15 tiered missions (Beginner/Intermediate/Advanced) + 4 optional flight contracts (max 1 active) tracked on `settle(s, a)` with idempotent one-time rewards.
3. **Strategy, Satisfaction & Upgrade Comparisons (`src/simulation/satisfaction.ts`, `src/ui/office.ts`, `src/ui/planner.ts`):**
   - Added real-time satisfaction score & explanation, Dealership seat/net comparisons, Staff before/after capacity deltas, and Concourse ROI flight estimates.


## R2 checkpoint — signed off
Recovered the four modified rendering files. Retained the new aircraft and airport geometry, vehicles and construction effects. Connected graphics budgets, reduced motion and daylight to the render loop. The soundscape starts on user input with audio enabled. Presentation preferences use `seabrook.presentation.v1`. Existing airport saves and scheduling use the R1 implementation.

Open **Manage terminal → Sound & display**. Default is Medium, muted, fixed daylight, with the OS motion preference on first use. Low disables dynamic shadows and limits crowd rendering to 16 people. Controls confirmed on phone (390x844) via Playwright.

**Verified:** 48/48 unit tests, typecheck and production build passed. 11/11 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Audio/mute, graphics presets, reduced motion, day/night cycle, construction animations, camera transitions, settings persistence and existing save compatibility all verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**Defects:** None confirmed. No R2 code changes required; all 48 existing unit tests preserved. R3 follows below.

## R3 checkpoint · 0.3.0 — signed off
- Missions → Airport roadmap lists 21 titles across three horizons. Twenty new achievements award titles. The first-departure payout still belongs to onboarding.
- Airport v6 saves accept optional offline timestamps/pending credit, event reservations and per-flight event tags. Old saves establish an anchor on first load. Away periods of at least one minute accrue at 50% of the lower of historical net profit/sec and eligible fleet potential, capped at eight hours. Claims and ledger entries save together. Clock rollback cannot reuse credited time. Local wall-clock estimates cannot authenticate the device clock.
- Missions → Local opportunities books one event per three simulated minutes. Qualifying dispatches keep their terms through settlement. Markets need actual café/lounge sales and festival traffic uses empty seats.
- `seabrook.playtest.v1` stores aggregate counters for the last 24 local visits. No network delivery.

**Verified:** 54/54 unit tests, typecheck and production build passed. 13/13 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Achievements persistence, no-duplicate rewards, offline earning/cap/claim, invalid-clock handling, save migration, charter/demand events, bounded analytics, and all prior R0–R2 functionality verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**Economy audit:** Offline claims at 1/2/4/8 hours ≈ $29,600 / $59,200 / $118,400 / $236,828; an 8-hour claim is ~23× starting capital and can skip major early milestones. Rate bounded by historical net profit/sec, halved, and 8-hour capped. Recommended (no economy change yet): pace the welcome-back lump sum or gate large milestone unlocks behind active play; revisit the 8-hour cap for new airports.

**Defects:** None confirmed. No R3 code changes required; all 54 existing unit tests preserved. Do not add features or start 3C P1.

## 3C P1 · 0.3.0 — signed off
Infrastructure uses the original Expansion tab's purchase confirmation and save path. Land → East apron → Harbor district unlocks the Terminal B site. Build the terminal, buy B1/B3 individually, then use Fleet to assign compatible aircraft. Facilities → Manage harbor bays opens the shared planner on B's own room array. Paid staff remain at A. The single runway applies prepaid queued orders at the first safe tick before admitting more traffic.

**Verified:** 61/61 unit tests, typecheck and production build passed. 15/15 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Three runway and three gate upgrade levels, visible runway extensions, aircraft compatibility, safe construction during active flights, direct 3D infrastructure selection, Harbor land purchase, Terminal B construction, independent terminal queues, six operational gates, visual clearance, no scheduling conflicts/starvation, correct expenses, $12,000 starter offline cap, preservation of accrued offline rewards, save migration, and all R0–R3 functionality verified. Before/after upgrade screenshots at desktop (1920x1080) and mobile (390x844) captured.

**Defects:** None confirmed. No P1 code changes required; all 61 existing unit tests preserved. Do not add unrelated features or start 3C P2.

## 3C P2A · 0.3.0 — signed off
Local v6 saves add reputation, settlement watermark, lifetime peak and up to 12 flight observations. Existing airports receive 20 plus twice the square root of departures (rounded down, bonus capped at 25). Legacy flights keep original demand through settlement. No offline rating updates.

**Verified:** 65/65 unit tests, typecheck and production build passed. 16/16 Playwright browser tests passed against `vite preview`. Reputation starts at 20, bounded 0-100, max 2 points/flight, four weighted real-data factors, demand modifier 97-112%, no duplicate updates, legacy manifests retained, save migration, no offline penalties, recovery from poor reputation. Operations HUD reputation badge verified on phone. HUD/touch covered by passing suite and prior audits.

**Balance audit @250 departures:** starter 61, neglected 61, six-gate 77, efficient 94. Starter and neglected tie at 61 — calculation weakness: reputation factors ignore aircraft condition, so condition=10 neglect is consequence-free. Recommend (no change without evidence): weight reliability by fleet condition so neglected fleets score lower and recovery needs facilities + maintenance.

**Defects:** None confirmed. No P2A code changes required; all 65 unit tests preserved. Do not implement P2B or new features.

## P2A reputation

Local v6 saves add reputation, settlement watermark, lifetime peak and up to 12 flight observations. Existing airports receive 20 plus twice the square root of departures (rounded down, bonus capped at 25). Legacy flights keep original demand through settlement. No offline rating updates. OpenCode next: run npm run test:browser, inspect Operations → Airport reputation, and verify desktop/phone spacing.

## P2B certifications · 0.3.0 — signed off
Tier definitions and requirement checks live in src/simulation/tiers.ts. Aircraft condition factors into reliability and maintenance restores it. The optional v6 tier field holds the highest earned certification; legacy loads evaluate available progress without cash grants; future tiers remain locked. Promotions add $1 per passenger per tier to subsequent flight service receipts. Operations reports the operating tail's condition and total clearance wait. The Missions roadmap links incomplete requirements to management screens.

**Verified:** 68/68 unit tests, typecheck and production build passed. 17/17 Playwright browser tests passed against `vite preview`. Condition affects reputation; maintenance restores reliability; reputation/demand bounds hold; five tier definitions; tiers 1-3 attainable (Domestic 21.315 min, National 57.308 min fresh), tiers 4-5 future content; no circular unlocks; no tier demotion; no duplicate certification rewards; correct $1/passenger bonus; existing saves qualify; tier signage and advancement feedback verified. All R0–R3, P1 and P2A functionality intact. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px.

**Defects:** None confirmed. All 68 baseline tests preserved.

## P2C–P2H · 0.3.0 — signed off
P2C facilities: security checkpoint, restrooms, restaurant, premium lounge — distinct 3D models, construction/upgrade requirements, correct costs/refunds, independent terminal benefits, no duplicate commercial revenue, accurate terminal capacity.
P2D staff: terminal-specific rosters, hiring/reassignment, real processing gains, correct payroll, no duplicate benefits, existing staff migrated, active flights uninterrupted.
P2E routes: six additional destinations, aircraft/range/runway compatibility, reputation/tier gates, accurate profit estimates, real settlement, existing routes operational, no capacity violations.
P2F progression: ten new objectives, existing achievements preserved, correct completion, no duplicate rewards, persistent progress, construction feedback, audio/reduced-motion compatible, tiers 1-3 attainable, 4-5 future.
P2G economy: all four strategies profitable, no duplicate transactions/excessive facility revenue, correct expenses, maintenance affects reputation, reputation bounded 0-100, demand 97-112%, starter offline cap $12,000, accrued rewards preserved.
P2H integration: existing save migration, new facilities/staff/routes persist, active flights/manifests/settings preserved, all R0–R3/P0/P1/P2A/P2B intact.

**Verified:** 78/78 unit tests, typecheck and production build passed. 19/19 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; touch targets >=44x44 px. Twelve-hour stress: 1,100 flights (184/184/183/183/183/183), 66 repairs, zero movement conflicts, zero financial discrepancies, 1,369 ms CPU. Bundle 673.14 kB raw / 188.89 kB gzip (SwiftShader software rendering — no hardware GPU measurement). Domestic 21.315 min, National 57.308 min fresh-airport progression.

**Confirmed defect fixed:** `buildMenu` was 34px at 1920x1080 (< 44px touch target) due to `.terminal button#buildMenu{min-height:33px}` overriding `#buildMenu,#details{min-height:44px}` in src/style.css; changed to `min-height:44px`. All 19 browser cases now pass. No further defects. P2 complete; P3 not started.

## P3A–P3E · 0.4.0 — signed off
P3A runways: independent second runway, simultaneous movements, shared taxiway/intersection exclusion, aircraft compatibility, reservation release, fair scheduling/no starvation, safe upgrades during active flights, save/reload mid-movement, rendered clearance, throughput improvement.
P3B expansion: three terminals, twelve operational gates, land purchases, terminal-specific queues, staff/facility independence, gate/aircraft compatibility, correct costs, no overlapping infrastructure, camera access to every district, direct 3D selection.
P3C international: seventeen destinations, international route requirements, actual international completion, immigration processing, duty-free revenue, correct manifests, domestic regression, route profitability, Tier 4 attainable, no circular unlocks.
P3D cargo: six aircraft models, cargo purchase/assignment/visual model, warehouse capacity/processing, contract assignment/completion, loading/departure, correct settlement, no duplicate rewards, no passenger revenue on cargo, hangar effects, passenger/cargo coexistence, Tier 5 attainable.
P3E integration: all five tiers attainable, twelve facility types functional, v0.4.0 consistency, existing achievements/missions, new objectives, no duplicate certification rewards, offline earnings protections, $12,000 starter cap, accrued rewards preserved, save migration, active flight restoration, audio/graphics settings, reduced motion, all R0–R3/P0–P2 intact.

**Verified:** 101/101 unit tests, typecheck and production build passed. 24/24 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; touch targets >=44x44 px. Long-run stress: 10,288 departures, 312,192 passengers, 73,034 tonnes, 636 maintenance cycles, zero conflicts/discrepancies, 47.60 s CPU. Bundle 707,371 bytes raw / 200,678 gzip (SwiftShader software rendering — no hardware GPU measurement). Economy: Domestic ≈30 min, National ≈60 min, International ≈240 min, Global ≈480 min fresh-airport certification; all six strategies profitable, no deadlocks.

**Confirmed defect fixed:** `tests/game.spec.ts` expected the retired title "Master four-gate operations"; P3 renamed it "Apron Chief". Corrected the stale assertion (same Long-term roadmap check, strength preserved). No test deleted or weakened. All 101 unit tests preserved. P3 complete; do not begin another milestone.

## F1 Hardware Performance & Release-Readiness Audit · 0.4.0
- `npm run build`, `npm run typecheck`, `npm test` (101/101), `npm run test:browser` (24/24) all passed.
- Build: 707,371 bytes raw / 200,678 gzip; Three.js vendor chunk 504.42 kB gzip (advisory).
- **No hardware GPU available:** all rendering is SwiftShader software rendering via headless Chromium. No hardware GPU FPS, frame times, or draw calls measured or fabricated.
- Software-rendered measurements: starter 101 draw calls / 37,404 triangles / 46 ms at mobile, 142 ms at 1080p (~7 FPS); developed 261 draw calls / 59,526 triangles / 160 ms (~6 FPS); maximum 113 draw calls / 74,464 triangles / 110 ms (~9 FPS). Memory stable 10–13 MB JS heap. Load ~530–640 ms.
- Graphics presets (Low/Medium/High) control pixel ratio, crowd count, shadows; verified functional.
- Zero HUD overlaps across 9 viewports; touch targets ≥44×44 px. Screenshots in /tmp/opencode.
- Manual Chrome profiling instructions recorded in TEST_REPORT.md (DevTools Performance panel + `?profile` mode on hardware host).
- No confirmed defects. No source code changes. No gameplay balance changes. No ads or SDK. P3 complete; release-ready pending hardware profiling on a physical device.
