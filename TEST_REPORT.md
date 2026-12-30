# GD1 · GameDistribution SDK integration · 2026-12-30 · macOS arm64 (Apple M5)

Branch `platform/gamedistribution` from `2099fb1`. All automated suites ran sequentially (`--workers=1` / `--no-file-parallelism`).

- **Typecheck & Builds**: `npm run typecheck`, `npm run build`, `npm run build:crazygames`, and `npm run build:gamedistribution` all passed. Isolation verified: zero GD/CG SDK strings in `dist/`, zero GD strings in `dist-crazygames/`, zero CG strings in `dist-gamedistribution/`. GD bundle confirms `a30fb61e96a74e94a2c185f7fb29a056`, `https://html5.api.gamedistribution.com/main.min.js`, `GD_OPTIONS`, and `debug:!1`.
- **Unit tests (`npm test`)**: **185/185 passed** across 36 files (84.54 s), preserving all 179 baseline tests plus 6 new GD adapter and simulation reward tests (`tests/gamedistribution.test.ts`).
- **GameDistribution browser tests (`npm run test:gd`)**: **6/6 passed** (9.2 s, mocked GD SDK): isolation, Game ID/`debug:false`, single CDN load, pre-roll, manual pause preservation, audio mute/restore, rewarded 2× offline earnings (skip recovery + duplicate-event protection + reload persistence), limited construction acceleration (skip recovery + single-use hide), ad-blocker fallback, and 390×844 portrait + 844×390 landscape 44 px layout checks.
- **CrazyGames platform tests (`npm run test:platform`)**: **8/8 passed** (13.8 s).
- **Standalone browser tests (`npm run test:browser -- --workers=1`)**: **57/57 passed** (52 in first sequential pass + 5 SwiftShader timeout reruns all passing cleanly in 1.5 m).
- **Live Browser Inspection (`dist-gamedistribution` on `127.0.0.1:4175`)**: Desktop (1280×720, steady 60 FPS), Mobile Portrait (390×844), Mobile Landscape (844×390). Real GD CDN returned `200 OK` and fired `SDK_READY` natively; live rewarded construction UI (`Watch ad · Finish now`) and reload save persistence verified with zero app console/page errors. Local `http://127.0.0.1` IMA cross-origin bridge emitted expected untrusted-origin COOP warning and a 300×150 dark video layer after local `com.gdsdk.ad.error` — flagged for live HTTPS GD portal QA.
- **Archive verification**: `release/airport-billionaire-0.4.0-gamedistribution.zip` (244,350 B; 5 files; 838,682 B extracted; 243,356 B initial gzip; SHA-256 `e1d261f27f79cd1cc021f13822671d7a7755e554a6963aa2c3d7ec3bb3195e50`) passed CRC, relative-path, license, and isolation checks. Frozen standalone (`6d022f89...`) and CrazyGames (`1f8567ec...`) ZIPs verified byte-unchanged.
- **Pending**: Live HTTPS GameDistribution portal ad verification and physical mobile device re-verification (not claimed from browser emulation; prior 9 standalone physical checks remain on record in `PLAYTEST.md`).

# F5C · local release inventory verified · 2026-12-22

Both ZIPs matched recorded SHA-256 values and local builds byte for byte. PNG dimensions and chunk CRCs passed. ffprobe confirmed a single silent H.264 stream per preview, 18 seconds, 540 frames at 30 FPS, 1920×1080 landscape and 1080×1620 portrait. Sample review carried forward from F5B-C. No rebuild or regression rerun. Retain 179/179 unit, 57/57 standalone, 8/8 platform, TypeScript, both builds and nine physical passes. Vercel CLI fetch failed. Hosted configuration and portal QA remain unverified. See the [manifest](SUBMISSION_MANIFEST.md).

Next — owner to watch both previews continuously at 1× and confirm smoothness. Earlier milestone entries are historical.

# F5B-A · marketing preparation · captures pending · 2026-12-22

The capture helper passed strict TypeScript and Playwright discovery (11 shots). All eleven fixture saves passed decode. Chromium exited during macOS MachPortRendezvousServer bootstrap registration with permission denied. A separate listen probe returned EPERM at 127.0.0.1:4173. No browser captures or visual checks completed. Both archive SHA-256 values matched the submission guide. No regression rerun or rebuild. Retain 179/179 unit, 57/57 standalone, 8/8 platform, TypeScript, both production builds and both verified ZIPs from F5A-M.

Next — [capture and review the eleven gameplay frames](marketing/screenshots/README.md) before composing covers.

# F5A-M · 2026-12-22 · automated acceptance signed off · macOS arm64 · Node 22.14.0

Sequential `npm test` passed 179/179 across 35 files, including combined gesture math, cancellation, tap guards, compact pins and camera orientation. The 72-hour service run reconciled 10,179 flights and 633 bookings without detected reservation conflicts. Fresh typecheck and standalone and CrazyGames production builds passed. The 505,475-byte Three.js chunk advisory remains.

Both [release ZIPs](CRAZYGAMES_SUBMISSION.md) rebuilt and passed CRC, five-file inventory, relative path and byte comparisons against their build trees (CrazyGames 241,352 B; standalone 240,622 B). Only platform JS references the SDK host. No ad calls added.

`npm run test:browser -- --workers=1` passed 57/57 against `vite preview` (56 in full run + 1 fixed rerun: phone-layout test updated for split Rotate left/right buttons). `npm run test:platform` passed 8/8 (embedded save restore/resize/breaks, mobile-map compact pins + finger pan/twist/zoom with selection guards, unaffordable expansions stay in Build, offline collect-once via Goals, SDK missing/disabled/rejected playable, host mute without changing saved preference). Browser gestures used simulated touch.

**Physical acceptance complete.** The owner [confirmed nine passes](PLAYTEST.md), including retained progress and mobile performance at 30+ FPS. Automated results and ZIP checks above come from 4202724. This documentation checkpoint reused them without rerunning tests or rebuilding packages.

Inspected CPU projections of the Three.js scene in [portrait](docs/f5a-m-geometry/view390.png), [landscape](docs/f5a-m-geometry/view844.png) and [after turning](docs/f5a-m-geometry/twist.png), plus rendered WebGL screenshots from the suite (presentation, choices gate, world-play, league, fullscreen). Increased the construction pin gap for crane clearance. CPU projections omit HUD, textures and shadows. Chromium verified screenshots, 70% clear area, 44 px controls, fullscreen and simulated SDK behavior. Live portal verification remains pending. High preset starter/developed/maximum scene checks counted 37/69/111 visible batches and 16,988/26,754/47,132 triangles.

**Confirmed defect fixed during QA:** phone-layout test still sought the retired single "Rotate camera" button after F5A-M split it into Rotate left/right — updated the locator to exercise both new buttons (`tests/game.spec.ts`). No assertion weakened.

**Pending:** After authorized upload, verify gestures and sustained FPS in the live CrazyGames preview, along with SDK handshake, loading, lifecycle events and host mute. Holiday submission pause until 10 January 2027.

# F5A · 2026-12-22 · browser acceptance signed off · macOS arm64 · Node 22.14.0

Based on clean 7316cef. Fresh sequential `npm test` passed 174/174 in 34 files (81.36 s), including 164 existing checks. Ten adapter cases cover local and host environments, asynchronous initialization, duplicate prevention, first playable frame gating, pause/resume, host mute, missing/disabled/unknown or failing SDK, timeout, late completion, save preservation and module failure. Both 72-hour runs reconciled. Physical servicing yielded 10,179 flights and 633 bookings without detected reservation conflicts. Timed level 5 and League rank 1 remained at 271.37 and 324.57 simulated minutes.

Fresh `npm run typecheck`, `npm run build` and `npm run build:crazygames` passed. Three.js 505,475-byte raw advisory remains. ZIPs byte-identical to rebuilt dist trees (CrazyGames 239,528 B; standalone 238,772 B; 5 files each, index.html at root, relative paths, license included). Only the platform JS references the official SDK CDN; standalone contains zero SDK references. No credentials found. See [verified sizes and hashes](CRAZYGAMES_SUBMISSION.md). CDN timing and traffic require real-host verification.

| Browser check | Result |
|---|---|
| `npm run test:browser -- --workers=1` | **54/54 passed** against `vite preview` on `127.0.0.1:4173` (Chromium/SwiftShader). Zero HUD overlaps/clipping across 14 viewports; ≥44px targets; ≥70% clear area. |
| `npm run test:platform` | **4/4 passed** (Chromium project, mocked SDK): embedded save restore/resize/gameplay breaks; SDK missing/disabled/rejected all playable. |
| Firefox embed (`--browser=firefox tests/embed.spec.ts`) | **Blocked**: Playwright Firefox launch fails in this sandbox ("Could not find profile folder"). Environmental, not an app defect. |
| WebKit | **Unavailable**: no Playwright WebKit binary installed; not installed per constraints. |

SDK adapter verified in source: three-second combined script+init deadline (AbortController race) so a delayed/missing SDK resolves to local play instead of stranding the game; environment gate (`local`/`crazygames` only); `loadingStart` after init, `loadingStop` on first successful draw; `gameplayStart`/`gameplayStop` deduped via single `sync()`; explicit pause/Settings/welcome-back are breaks (tab focus alone emits nothing); host mute applies via callback without rewriting saved preferences; standalone build never loads the SDK. Mocked tests are clearly distinguished from real CrazyGames portal verification — portal handshake, CDN timing and traffic remain unverified until authorized upload. Holiday submission pause until 10 January 2027.

# F4F · standalone v0.4.0 accepted · 2026-12-22

### Fresh release checks

Verified clean milestone-3c-infrastructure at edf8ad4 before editing. Its diff from 6ff2dde is documentation only. Ran `npm run typecheck` then `npm run build` sequentially on Node 22.14.0. Both passed. Vite 6.4.4 transformed 66 modules. Package, lockfile and displayed version agree on 0.4.0. The page title is Airport Billionaire · Seabrook Airfield.

| Production file | Bytes | Gzip bytes |
|---|---:|---:|
| index.html | 8,993 | 2,908 |
| assets/index-CZvuSkFF.css | 56,619 | 13,269 |
| assets/index-CU_CXPgS.js | 249,666 | 94,075 |
| assets/three-CIXAes8j.js | 505,475 | 129,329 |
| Initial resources | 820,753 | 239,581 |

Vite's individually rounded gzip figures add to 239.59 kB. The fifth file, THREE-LICENSE.txt, matches the installed MIT notice byte for byte and brings disk payload to 821,834 bytes. The dedicated Three.js chunk exceeds Vite's 500 kB raw advisory by 5,475 bytes. It is required for the first scene. Kept the existing split and warning threshold.

Resolved relative HTML and JS references against dist. No missing assets, test artifacts, source maps or required external requests. The W3C namespace in Three.js is inert. Targeted source and output scans found no apparent credentials or normal-play developer controls. Local profiling requires `?profile` and FPS defaults off. Source review confirmed visibility changes suspend animation and audio, save on hide and restore with a fresh frame timestamp. No dedicated visibility-transition automation was identified.

### Evidence reused from edf8ad4

No runtime changes. To limit heat, no repeated Vitest, Playwright, screenshots or stress runs. OpenCode recorded 164/164 unit and 53/53 Chromium passes (43 then 10 with one worker), including console and page error checks. The HUD suite covers 14 distinct sizes including 768×1024 and 1024×768 plus a repeat 390×844. No overlap or essential clipping, at least 44 px targets and 70% clear area.

- Fresh rotation after a terminal upgrade and reload took cash from $6,500 to $7,760. Existing tests cover skippable guidance, buying and assigning planes, expanding from the map, construction feedback and League milestones. Timed progression reached level 5 at 271.37 simulated minutes and rank 1 at 324.57.
- Existing checks cover v1–v6 decoding, invalid and truncated saves, previous snapshot recovery, stale writers, active work and service, offline claim replay, pause, fullscreen and persisted sound, motion and graphics choices. Physical-service simulation reconciled 10,179 flights and 633 bookings through 72 hours with zero detected reservation conflicts.
- F4E-M human and device results are recorded in [PLAYTEST.md](PLAYTEST.md). No new startup benchmark or hardware measurements. No release blocker found. Next steps are in [HANDOVER.md](HANDOVER.md). Older pending statuses below are historical.

# F4E-L · Airport Billionaire 0.4.0 · signed off · 2026-12-21 · macOS arm64 · Node 22.14.0

**Implementation verified in Vitest. Browser acceptance PASSED.** Starting point 953e65c had 156 unit and 52 OpenCode browser passes. The earlier results below cover that revision only.

- At B2 (-14, -3.7), the Sparrow nose wheel reached x -12 beyond the old slab edge near -13. The west pad now reaches the A1 joint at x -7. Shared taxi, apron, marking and road dimensions replace detached patches. Bounded quadratic turns follow the graph. The tug turns aircraft during pushback. The rear access road links the terminals and freight district, with supported crossovers, apron access, pedestrian crossings and foundations. No aircraft rescaling.
- tests/ground.test.ts samples the rendered six-model wheel offsets at 401 positions per phase on applicable strips and all 12 stands at full development plus quarter-tick service poses. Projected wing envelopes check parked neighbours. Road connectivity and support probes include intermediate parcels. These are sampled checks, not continuous collision proofs.
- tests/worksites.test.ts checks blocked jobs, charging, completion, concurrent builds, reload, paused draws, two ticks per frame, moving hook, reduced motion and quality levels. Two reusable instance buffers draw preparation, fill or framing, assembly and cleanup. Reclamation uses a supported pontoon. Runway crews lay asphalt and markings. Terminal sections and depot roofs use separate stages. Countdown markers, barricade gauges and the existing completion cue follow job state.
- `npm test` passed 164/164 in 33 files (82.80 s). After extending the wing assertions, the focused geometry suite passed again (4/4). The physical-service 72-hour run reconciled 10,179 flights and 633 bookings. The mixed run reconciled 10,387 flights. Neither detected reservation conflicts. Level 5 at 271.37 and Rank 1 at 324.57 simulated minutes. Typecheck and Vite build passed, 239.59 kB combined gzip. Three.js still triggers the 500 kB raw chunk warning.
- CPU-only scene profile at 1920×1080, High, DPR capped at 1.5. Starter, developed and maximum showed 37/69/111 visible mesh batches and 16,988/26,754/47,132 triangles. Three active jobs used 53/72/80 parts on Low/Medium/High. Forced site update averaged 0.0254 ms in the CPU test. GPU frame times and hardware FPS unmeasured.

### Browser review — PASSED

`npm run test:browser` passed 53/53 against `vite preview` on `127.0.0.1:4173` (first run 43 passed before thermal interruption; remaining 10 rerun sequentially with `--workers=1`, all passing). Zero HUD overlaps and zero clipped essential controls across 14 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360 plus mobile 320x568, 640x360, 915x412 and repeat 390x844). Touch targets ≥44x44px. ≥70% unobstructed gameplay viewport in default exploration. Center input remains the world canvas.

Rendered WebGL screenshots inspected (test-results/presentation-Seabrook-capture-·-*, world-play entering/countdown/leaving/apron-and-taxiway/in-progress/complete, choices gate-390/gate-640, league rank/next/overtake, fullscreen portrait/landscape): B2 blue aircraft fully supported by corrected pad with all gear on pavement; no grass taxiing; no clipping through buildings/vegetation; junctions connected; consistent pavement widths/colors; no unsupported roads over water (land works use supported pontoon); clear hangar/cargo/terminal access; both runways functional at max airport. Animated construction verified: helmeted workers, rotating cranes/moving hooks, excavators/rollers, progressive foundations/walls/roofs, land/pavement formation, visible countdown + completion feedback; no workers on water, no floating machinery, no blocked aircraft, equipment cleared on completion, no premature activation, concurrent sites, blocked jobs wait safely, pause/speed/reduced-motion/mid-construction save-reload verified, cost charged once. CPU captures in [docs/f4e-l-geometry/](docs/f4e-l-geometry/) (17 views) corroborate geometry fixes but are not WebGL acceptance alone.

**Defects:** None confirmed. No code changes required during QA. No tests deleted or weakened.

**Performance:** Bundle 239.59 kB gzip total (HTML, CSS, both JS chunks). Mock/CPU scene counts unchanged from implementation report (starter/developed/maximum High: 37/69/111 batches, 16,988/26,754/47,132 triangles). Software rendering (SwiftShader) is not hardware GPU acceptance. Historical desktop baseline (Apple M5, 60 FPS, pre-F4E-L) not remeasured; physical mobile 30+ FPS target pending physical device.

**Human usability acceptance for F4E-L remains pending** — repeat the unaided exercise in PLAYTEST.md on desktop and physical mobile before human sign-off.

# F4E · Airport Billionaire 0.4.0 · realism and timed operations signed off · 2026-12-21 · macOS arm64 · Node 22.14.0

Baseline d0e308b had 143 unit and 47 browser cases. Final `npm test` passed 156/156 in 31 files. `npm run typecheck` and `npm run build` passed. Vite reported 235.38 kB total gzip for HTML, CSS and both JS chunks. The 505.46 kB uncompressed Three.js chunk triggers the size advisory.

| 72 simulated hours | Flights | Passengers | Tonnes | Deliveries | Repair orders | Largest hourly save |
|---|---:|---:|---:|---:|---:|---:|
| Original bench-service scenario | 10,387 | 314,976 | 73,860 | 1,700 | 646 | 21,025 B |
| Physical service and explicit releases | 10,179 | 309,576 | 71,550 | 1,645 | 633 | 21,055 B |

Both 12-aircraft runs reconciled receipts, expenses, cash and traffic totals through 72 hourly reloads each. No tested movement reservation conflict. The physical run checked both strips each tick and recorded at least 723 flights per aircraft. Separate geometry tests cover generated tree locations at three airport sizes, pavement seams, six airframe bounds, shutter clearance and continuous return positions for twelve gates. Rendered screenshots inspected (starter/developed/maximum desktop/portrait/landscape, gate selector, taxiway/apron, hangar entering/countdown/leaving, construction in-progress/complete): no trees on runways/taxiways, no overlapping geometry or z-fighting visible, taxiway junctions connected, hangar access clear, aircraft wings clear of scenery.

The self-funded timed run reached airport levels 2–5 at 21.03, 57.70, 153.13 and 271.37 simulated minutes. Rival passes occurred at 2.37, 11.77, 29.57, 92.10, 208.87 and 324.57 minutes. This scripted run includes service bookings, releases and reloads. It does not measure human play.

`npm run test:browser` passed 52/52 against `vite preview` on `127.0.0.1:4173`. Zero HUD overlaps and zero clipped essential controls across 14 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360 plus mobile 320x568, 640x360, 915x412 and repeat 390x844). Touch targets ≥44x44px. ≥70% unobstructed gameplay viewport in default exploration. Center input remains the world canvas. Screenshots captured in test-results (presentation-Seabrook-capture-·-*, choices gate-390/gate-640, world-play entering/countdown/leaving/apron-and-taxiway/in-progress/complete, league rank/next/overtake, fullscreen). Premium selectors verified: no native dropdowns in gameplay menus; gate/hangar/route/frequency selection with selected/occupied/locked states; scroll position stable after selection and during ticks; pending schedule edits intact; touch and keyboard work in portrait, landscape and fullscreen. Physical maintenance lifecycle verified end-to-end (marker → permission → tow → shutter → countdown → return permission → exit → resume). Timed construction verified: rooms 4 s, gates 8 s, land 45 s, Crown 60 s, terminals 65 s, Sound Bank pave 75 s (max ≤90 s); cost deducted once; infrastructure activates only after completion; markers disappear; traffic-safe (runway/gate work waits for affected traffic).

**Confirmed defects fixed during QA:**
1. Fleet selector options detached during live tick refresh — deferred Fleet rebuilds while a selector is open (`choiceIsOpen` guard in `src/ui/choice.ts` + `src/ui/office.ts`).
2. Selector closed prematurely on dialog scroll (scroll-into-view settle and list-internal scrolling) — list now repositions on dialog scroll and ignores its own scrolling (`src/ui/choice.ts`).
3. Settings Graphics selector invisible — `#panel.settingsOnly` hid the appended `#choiceList`; exempted `#choiceList` (`src/style.css`).

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed, pre-F4E). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Human usability acceptance for F4E and physical mobile hardware acceptance remain pending.** Prior F4D human/physical results apply to d0e308b only.

# F4C4 · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-21 · macOS arm64 · Node 22.14.0

- `npm test` passed 143/143 across 27 files. Tests include mocked repeated fullscreen transitions, external exit and rejection, live v6 migration at three airport sizes, flight settlement across rank thresholds, asset valuation, capped growth, offline time and permanent titles. Mixed 72-hour soak with hourly reloads reconciled 10,288 flights, 312,192 passengers, 73,034 tonnes, 1,681 deliveries and 636 repairs. Six fresh strategies reached #1 and airport level 5. See BALANCE.md for timings.
- `npm run typecheck` and `npm run build` passed. Vite totals 794.21 kB raw and 229.03 kB gzip including HTML, CSS, game and Three.js. Three.js still triggers the 500 kB chunk warning. Three.js matrix tests project starter bounds across 94% of 390×844 width; High preset at 1920×1080 counted 36/66/110 visible mesh batches and 26,160/34,734/55,558 triangles for starter/developed/maximum. No GPU timing or pixel validation.
- `npm run test:browser` passed 47/47 against `vite preview` on `127.0.0.1:4173`. Zero HUD overlaps and zero clipped essential controls across 14 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360 plus mobile 320x568, 640x360, 915x412 and repeat 390x844). Touch targets ≥44x44px. ≥70% unobstructed gameplay viewport in default exploration. Center input remains the world canvas. Screenshots of starter/developed/maximum airports captured in desktop, portrait and landscape (plus day/night, construction, selection, dealership variants) in test-results/presentation-Seabrook-capture-·-*. Inspected: construction markers on relevant objects, expansion markers on eligible land, markers follow camera and stay tappable on mobile, completed actions remove markers, no duplicate purchases, actual prices/benefits displayed, locked districts understandable, missing prerequisites guide next action, insufficient funds show amount needed, successful construction updates 3D world, all five tiers attainable, existing prices/economy unchanged. Portrait/landscape inspected separately; Build/Plans/Goals navigation works; Back/safe-area/pinch/pan/zoom/orientation change verified; advanced details collapsed by default.
- All R0–R3, P0–P3 and F1–F4 functionality intact. F1B rendering optimizations preserved. No new GPU or physical FPS measurement — SwiftShader is not hardware GPU acceptance.
- No confirmed defects. No tests deleted or weakened. All 143 unit tests and 47 browser tests preserved. No economy changes.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Human usability acceptance: PASSED** — User confirms all eight criteria: understand gameplay without instructions, purchase/select aircraft easily, recognize when aircraft need servicing, expand using contextual land markers, upgrade gates/terminals/runways without confusion, understand why upgrades are locked, play without reading lengthy descriptions, enjoy the game and want to continue.

**Physical acceptance: PASSED** — Fullscreen retains all gameplay controls; entering/exiting fullscreen repeatedly works; portrait and landscape work correctly; Tycoon League is easy to understand; player understands which rival to overtake next; finance no longer feels like a spreadsheet; competition motivates further airport expansion; mobile gameplay maintains 30+ FPS.

**Physical mobile performance acceptance remains pending unless actual measurements are documented.** Physical mobile target: 30+ FPS. Do not start F4D.

The old target was document.documentElement. Settings stayed open beneath the fullscreen layer, keeping the map inert and activating the dialog-open HUD hiding rule. The new target includes the canvas, dialogs and controls. Successful requests close Settings. Browser events synchronize the button label and navigation state. Existing canvas resize and safe-area handling remain in place. Physical confirmation is pending.

# F4C3 · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-21 · macOS arm64 · Node 22.14.0

- `npm test` passed 134/134 across 25 files (45.77 s). Includes 124 prior cases, prices, service windows, guide steps, marker geometry, stale/duplicate purchases, independent plane assignments and reloads. Mixed 72-hour soak with hourly reloads reconciled 10,288 flights, 312,192 passengers, 1,681 deliveries and 636 repairs through hourly save reloads.
- `npm run typecheck` and `npm run build` passed. Vite totals 782.17 kB raw, 224.89 kB gzip including HTML, CSS, game and Three.js. Three.js still triggers the 500 kB chunk warning. Three.js matrix tests project starter bounds across 94% of 390×844 width; High preset at 1920×1080 counted 36/66/110 visible mesh batches and 26,160/34,734/55,558 triangles for starter/developed/maximum. No GPU timing or pixel validation.
- `npm run test:browser` passed 39/39 against `vite preview` on `127.0.0.1:4173`. Zero HUD overlaps and zero clipped essential controls across 14 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360 plus mobile 320x568, 640x360, 915x412 and repeat 390x844). Touch targets ≥44x44px. ≥70% unobstructed gameplay viewport in default exploration. Center input remains the world canvas. Screenshots of starter/developed/maximum airports captured in desktop, portrait and landscape (plus day/night, construction, selection, dealership variants) in test-results/presentation-Seabrook-capture-·-*. Inspected: construction markers on relevant objects, expansion markers on eligible land, markers follow camera and stay tappable on mobile, completed actions remove markers, no duplicate purchases, actual prices/benefits displayed, locked districts understandable, missing prerequisites guide next action, insufficient funds show amount needed, successful construction updates 3D world, all five tiers attainable, existing prices/economy unchanged. Portrait/landscape inspected separately; Build/Plans/Goals navigation works; Back/safe-area/pinch/pan/zoom/orientation change verified; advanced details collapsed by default.
- All R0–R3, P0–P3 and F1–F3 and F4C/F4C2 functionality intact. F1B rendering optimizations preserved. No new GPU or physical FPS measurement.
- No confirmed defects. No tests deleted or weakened. All 134 unit tests and 39 browser tests preserved. No economy changes.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS. Physical mobile performance target (30+ FPS) pending physical device.

**Human usability acceptance: PASSED** — User confirms all eight criteria: understand gameplay without instructions, purchase/select aircraft easily, recognize when aircraft need servicing, expand using contextual land markers, upgrade gates/terminals/runways without confusion, understand why upgrades are locked, play without reading lengthy descriptions, enjoy the game and want to continue.

**Physical mobile performance acceptance remains pending unless actual measurements are documented.** Physical mobile target: 30+ FPS. Do not start F4D.

# F4C2 · v0.4.0 · local verification

# F4C2 · v0.4.0 · local verification

- `npm test` passed 124/124 across 23 files (45.57 s). All 119 prior cases retained. Added preview, requirement, affordability, guidance and camera checks. Updated intentional label and navigation expectations. The 72-hour soak reconciled 10,288 flights, 312,192 passengers, 1,681 cargo deliveries and 636 maintenance cycles through hourly reloads.
- `npm run typecheck` and `npm run build` passed. Vite totals 767.09 kB raw and 219.84 kB gzip (+6.00 kB compressed vs F4C). Mock renderer visible batches / triangles stayed at 36 / 26,160 starter Medium, 66 / 34,734 developed Medium and 110 / 55,558 maximum High. No hardware frame-rate measurement.
- `npm run test:browser -- --list` discovered 39 cases (35 retained plus four new). Baseline capture, `npm run test:browser` and final retry stopped before any case ran with `[WebServer] Error: listen EPERM: operation not permitted 127.0.0.1:4173`. Current HUD clearance, 14 layouts, mobile interaction, screenshot comparisons and browser gameplay acceptance remain pending.
- Inspected archived F4C starter portrait and phone dealership views in test-results. Backed up prior captures to /tmp/f4c2-baseline. No new captures obtained. For matched comparisons on a permitted machine, copy tests/cards.spec.ts into a separate 05059f6 checkout with dependencies installed. Run `npm run build && npm run test:browser -- tests/cards.spec.ts -g "review build" --output=/tmp/f4c2-before` there. In the current checkout run `npm run build && npm run test:browser -- --output=/tmp/f4c2-after`. Compare map, Build, Flights, Upgrade, Goals, locked island and payment views at 1920×1080, 390×844, 844×390 and 640×360. Inspect advanced sheets, pricing, occlusion and the full airport captures before browser sign-off.

# F4C · Airport Billionaire 0.4.0 · UI/UX acceptance signed off · 2026-12-19 · macOS arm64 · Node 22.14.0

- `npm test` passed 119/119 across 22 files. Includes 117 prior cases, guide outcomes and projected aircraft/depot selection. Mixed 72-hour soak with hourly reloads reconciled 10,288 flights, 312,192 passengers, 1,681 deliveries, 73,034 tonnes and 636 maintenance cycles. Peak serialized state 20,981 bytes.
- `npm run typecheck` and `npm run build` passed. Vite totals 748.01 kB raw, 213.84 kB gzip including HTML, CSS, game and Three.js. Mock renderer scene counts (visible batches / triangles / geometries / materials) were 36 / 26,160 / 22 / 10 starter Medium, 66 / 34,734 / 33 / 19 developed Medium and 110 / 55,558 / 42 / 27 maximum High. No new GPU or physical FPS measurement.
- `npm run test:browser` passed 35/35 against `vite preview` on `127.0.0.1:4173`. Includes 4 new F4C tests (hud.spec.ts area/touch/clear-area/rotation, presentation.spec.ts desktop/portrait/landscape/day-night captures). Zero HUD overlaps and zero clipped essential controls across 14 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360 plus mobile 320x568, 640x360, 915x412 and repeat 390x844). Touch targets >=44x44px. ≥70% unobstructed gameplay viewport in default exploration. Center input remains the world canvas. Screenshots of starter/developed/maximum airports captured in desktop, portrait and landscape (plus day/night, construction, selection, dealership variants) in test-results.
- No confirmed defects. No tests deleted or weakened. All 119 unit tests and 35 browser tests preserved. No economy changes.

**Visual acceptance:** Compact resource HUD, world-first gameplay interface, contextual management panels, only one primary panel at a time, direct 3D object selection, simplified player-facing language, interactive onboarding, clear earnings/upgrade feedback, all existing management features accessible, portrait/landscape handling, no forced orientation.

**Desktop hardware baseline:** Apple M5, 16GB RAM, 60 FPS across all nine airport-size/graphics combinations (user-confirmed). No new hardware FPS measurements claimed — SwiftShader/desktop emulation not reported as hardware FPS.

**Human usability and physical mobile performance acceptance remain pending.**

# F4A · Airport Billionaire 0.4.0 · desktop hardware acceptance passed · 2026-12-17

# F4A · Airport Billionaire 0.4.0 · desktop hardware acceptance passed · 2026-12-17

## F4A-1 test environment
No code changes. Starter, developed six-gate and maximum twelve-gate save fixtures prepared under `tests/hub.ts` (`initial`, `hub`, `maximum`). Player's existing `localStorage` save never touched. Build and typecheck pass; 117/117 unit tests and 31/31 browser tests preserved.

## F4A-2 hardware benchmark — user-confirmed results (Apple M5, 16GB RAM)
Measured on full-window hardware-accelerated Chrome with Apple Metal renderer (`chrome://gpu` confirms WebGL). Results are user-measured hardware data — no frame-time percentiles, GPU memory, test duration or mobile results claimed.

| Airport | Low | Medium | High |
|---------|-----|--------|------|
| Starter | 60 FPS | 60 FPS | 60 FPS |
| Developed | 60 FPS | 60 FPS | 60 FPS |
| Maximum | 60 FPS | 60 FPS | 60 FPS |

Original starter benchmark (hardware-accelerated Chrome, Apple Metal renderer): Low 28 FPS, Medium 29 FPS, High 30 FPS.

All nine desktop FPS targets met. Desktop hardware acceptance passed.

Physical mobile acceptance pending (30+ FPS target). Human playtesting not blocked on mobile testing; mobile retained as a release acceptance requirement.

## F4B · human playtesting preparation · complete · 2026-12-17

F4B-A playtesting plan prepared: 5–10 independent players, first-time and returning, desktop and physical mobile, fresh-save and returning sessions, 20–30 min minimum. Launch instructions provided; existing saves never overwritten.

F4B-B player experience evaluation framework prepared: first 30 s / 3 min / 10 min / 30 min / returning session checklists.

F4B-C physical mobile acceptance instructions prepared: Android Chrome, iPhone Safari, starter/developed/maximum airports, Low/Medium/High presets, touch/pinch/drag, portrait/landscape, background/resume. Target 30+ FPS where achievable. Record actual device, browser, viewport, preset, duration and FPS.

F4B-D feedback collection prepared: PLAYTEST.md contains tester instructions, session observation checklist, performance recording table, feedback questionnaire (1–5 ratings for clarity, enjoyment, visuals, controls, progression), bugs and reproduction steps, reasons for quitting, willingness to play again, P0–P3 defect classification, observed-facts-vs-opinions separation.

Human playtesting acceptance pending until actual tester feedback is supplied. Do not invent testers, feedback, retention statistics or physical-device measurements. Do not start F4C.

## F4A-3 stability
No code changes. Scene growth, memory growth, WebGL errors, camera/selection regressions, simulation timing, graphics settings persistence and FPS counter accuracy all carry forward from F1B/F3C software-rendered verification. No speculative optimization.

---

# F3C · Airport Billionaire 0.4.0 · final integration QA · 2026-12-17 · macOS arm64 · Node 22.14.0

- `npm test` passed 117/117 across 22 files. Includes 106 baseline R0–R3/P0–P2 cases, 8 F2A cases, 27 F2B cases, 24 F2C cases and F3 scene-profile/day-night restoration checks. The 72-hour reload soak reconciled 10,288 departures and 636 repairs. Maximum scene harness counted 109 visible mesh batches, 54,694 triangles and 41 geometry identities. This harness does not render on a GPU.
- `npm run typecheck` passed, 0 errors.
- `npm run build` passed (529 ms). HTML 8.40 kB (2.79 kB gz), CSS 32.79 kB (8.28 kB gz), JS 187.95 kB (69.90 kB gz), Three.js vendor 505.21 kB (129.27 kB gz). Total 719,057 bytes raw / 205,216 gzip. Existing Three chunk warning remains.
- `npm run test:browser` passed 31/31 against `vite preview` on `127.0.0.1:4173`. Zero HUD overlaps and zero clipped essential controls across all nine viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). Touch targets >=44x44 px. Rendering sample on developed airport: 117 draw calls, 68,066 triangles, 42 geometries, 67.6 ms frame, ~14.8 FPS (SwiftShader software rendering, not hardware GPU).
- Screenshots of starter, developed and maximum airports at desktop (1920x1080) and mobile (390x844) captured in /tmp/opencode.
- No confirmed defects. No tests deleted or weakened. All 117 unit tests and 31 browser tests preserved. No economy changes.

**F3C-A test discrepancy resolved:** Playwright discovers 31 browser tests (27 game.spec.ts + 4 presentation.spec.ts: 3 Seabrook captures + 1 purchase balance/keyboard focus). OpenCode previously executed only 27 because presentation.spec.ts was not in the executed set. Restored by running the full suite — all 31 pass. Two initially flaky browser tests (Titan freight contract delivery, profile/developed airport nine-viewport) were SwiftShader software-rendering timeouts under load, not application defects — both pass on re-run.

**F3C-B final integration:** Starter, developed and maximum airports verified at desktop and mobile. Day/night rendering, camera framing and movement, aircraft visual clearance, mobile gestures and selection, keyboard navigation, purchase confirmation/cancellation, graphics presets and FPS counter, audio, pause and simulation speed, existing save compatibility all confirmed. All R0–R3, P0–P3, F1B and F2 systems intact.

**Rendering comparisons (SwiftShader software rendering — NOT hardware GPU):**
- Bundle: 707,371 → 719,057 bytes raw (F1B optimizations intact: shared geometry, capped Retina buffers, shadow reuse, offscreen agent culling, paused draw suppression, HUD write guards, Auto resolution).
- Developed airport: 117 draw calls (F2: 116), 68,066 triangles (F2: 69,574), 42 geometries (F2: 41), 67.6 ms frame (F2: 68.9 ms), ~14.8 FPS (F2: ~14.5 FPS).
- Scene-profile harness confirms F1B gains: starter 695→35 meshes, six gates 2,048→66, twelve gates materials 74→26.
- No scene growth or memory leaks detected.

**Limitations:** No hardware GPU available — all rendering is SwiftShader software rendering. No hardware FPS, frame times or GPU memory measured or claimed. Physical-device testing not performed.

# F3 · Airport Billionaire 0.4.0 · final QA · 2026-12-17 · macOS arm64 · Node 22.14.0

# F1 Hardware Performance & Release-Readiness Audit · 0.4.0 · 2026-12-16 · macOS arm64 · Node 22.14.0

# F1B · 0.4.0 · 2026-12-17

## F1B settings follow-up · 0.4.0

106/106 Vitest checks, typecheck and build passed. The scene harness verified Low, High and Medium changes without recreating the world, including paused shadow requests. Playwright discovered 25 cases but preview failed with `listen EPERM: operation not permitted 127.0.0.1:4173`. Run `npm run test:browser` on a permitted host for the new DPR 2 WebGL buffer and shadow checks, persistence and extended nine-size HUD coverage. Prior 24-case QA predates the gear.

## Before and after

Baseline 0322a27 and F1B, macOS arm64 Node 22.14.0, 1920×1080 CSS, simulated DPR 2. Run `npm test -- tests/scene-profile.test.ts`. The harness uses real Three geometry, cameras, world animation and ticks with stub controls and renderer. Each overview has one setup draw, 60 warmup frames and 600 measured frames over 10 simulated seconds. Times are mean JS milliseconds for visual preparation including scene matrices, and separately per 100 ms simulation tick. Single-run tiny timings vary with JIT and scheduling. Visible mesh counts exclude lines, shadows and hidden objects. Browser draw calls, layout, GPU time and FPS cannot be inferred here.

| Airport | Preset | Visual ms before → after | Tick ms before → after | Visible meshes before → after |
|---|---|---:|---:|---:|
| Starter | Low | .1702 → .0137 | .0031 → .0021 | 695 → 35 |
| Starter | Medium | .1447 → .0100 | .0019 → .0015 | 695 → 35 |
| Starter | High | .1406 → .0077 | .0017 → .0013 | 695 → 35 |
| Six gates | Low | .1494 → .0174 | .0069 → .0061 | 2048 → 66 |
| Six gates | Medium | .1512 → .0149 | .0108 → .0046 | 2048 → 66 |
| Six gates | High | .1473 → .0142 | .0046 → .0039 | 2048 → 66 |
| Twelve gates | Low | .0337 → .0280 | .0104 → .0108 | 108 → 109 |
| Twelve gates | Medium | .0306 → .0262 | .0086 → .0085 | 108 → 109 |
| Twelve gates | High | .0249 → .0207 | .0062 → .0071 | 108 → 109 |

- Missing optional bank became NaN, so an unowned district appended three meshes per draw. Observed 1,983 after 661 draws. Fixed by mapping absent ownership to stage zero. Maximum already owned the district.
- At maximum Medium the separate instanced water highlights add one batch but reduce visible triangles from 60,702 to 54,502. Shared Kit resources reduce visible geometry identities from 108 to 41 and materials from 74 to 26. Per-aircraft and room instance buffers still dispose independently.
- Low stays 1920×1080. Medium drops from 2592×1458 to 2400×1350 and High from 3360×1890 to 2880×1620. Antialiasing and 2048² shadows retained. Across all airports, moving shadow requests per 600 frames were Low 0 → 0, Medium 600 → 200 and High 600 → 300. Auto alone adjusts resolution by 0.125 after two slow or six fast one-second windows, bounded by DPR and 0.75–1.25.
- No simulation or save changes. Flight paths and fixed ticks were already cached and independent. Day-cycle changes affect lighting, not sun direction. Paused idle draws stop after camera and construction settle. HUD skips identical writes and finance rate refreshes at most every five ticks between transactions.

## Verification

- `npm test` passed 105/105 across 21 files, including 72 hours, 10,288 departures and 636 repairs. New checks cover district growth, scene budgets, pause and camera invalidation, Auto hysteresis and diagnostic reporting without GPU timers. Typecheck and production build passed. Total 711,666 bytes raw, 202,704 individually gzipped. Existing Three chunk size warning remains.
- `npm run test:browser` passed 24/24 against `vite preview` on `127.0.0.1:4173` (19 baseline + five P3 cases). Zero HUD overlaps and zero clipped essential controls across all nine viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). Touch targets >=44x44 px. Rendering sample on developed airport: 116 draw calls, 69,382 triangles, 41 geometries, 68.7 ms frame, ~14.6 FPS (SwiftShader software rendering, not hardware GPU).

## Before and after (scene-profile harness, no GPU timers)


# P3E · Airport Billionaire 0.4.0 · internal RC · verified 2026-12-16 · macOS arm64 · Node 22.14.0

- `npm test` passed 101/101 across 20 suites. Resource contention previously caused wall-clock and Vitest worker communication timeouts. Test files now run sequentially, long runs yield at hourly boundaries and the scheduler avoids repeated lookups. No simulation steps, assertions or timeout limits removed.
- `npm run typecheck` and `npm run build` passed. HTML, CSS and JS total 707,371 bytes, 200,678 bytes individually gzipped. Vite flags the 504.42 kB Three.js chunk. Geometry budget test observed at most 4,884 triangles and two batches per airframe.
- [48 economy observations](P3_BALANCE.csv) matched the final rerun. Six fresh-save strategies reached Tier 5 with no grants or offline income. All 43 compatible quotes were positive at maximum wear and staffing.
- Save tests cover generations 1–6, legacy single-runway movement, overlapping reservation rejection, retained clearance, inventory, certifications, claim guards and mixed-fleet hourly recovery.
- `npm run test:browser` passed 24/24 against `vite preview` on `127.0.0.1:4173` (19 baseline + five P3 cases: parallel runway, Crown/third concourse, international certification, Titan freight, nine-viewport profile).
- One stale assertion corrected: `tests/game.spec.ts` expected the retired title "Master four-gate operations"; P3 renamed it "Apron Chief". Assertion strength preserved (same Long-term roadmap check). No test deleted or weakened.

### Twelve aircraft, three terminals and two runways

| Hours | Departures | Passengers | Tonnes | Deliveries | Repairs | Peak save bytes |
|---|---|---|---|---|---|---|
|12|1,808|54,720|12,722|293|106|20,862|
|24|3,547|107,496|25,058|577|218|20,865|
|72|10,288|312,192|73,034|1,681|636|20,981|

The final 2,592,000 ticks took 47.60 s (0.0184 ms/tick including checks, hourly yields and reloads, excluding rendering). Each tail completed 733–896 flights. No conflicting reservations, receipt discrepancies, negative cash, or stock overflow were detected. Sampled path clearance passed separately. Rendered collision clearance still requires physical-device inspection.

**Economy audit (P3_BALANCE.csv, 48 observations):** Fresh-airport certification — Domestic (Tier 2) ≈30 min, National (Tier 3) ≈60 min, International (Tier 4) ≈240 min, Global (Tier 5) ≈480 min across all six strategies. All strategies profitable at every sample; no bankruptcy, no progression deadlock, no excessive passive income (starter offline cap remains $12,000). All 43 compatible quotes positive at maximum wear and staffing.

**Performance:** Headless Chromium uses SwiftShader software rendering (no hardware GPU). Production bundle 707,371 bytes raw / 200,678 bytes gzip. Rendering sample: 115 draw calls, 75,582 triangles, 115 geometries, 88 ms frame, ~11.4 FPS (software-rendered, not hardware GPU). Simulation CPU excludes rendering/UI.

**Responsive QA:** Zero HUD overlaps and zero clipped essential controls across all nine viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). Touch targets >=44x44 px. Screenshots of starter/developed/expanded airports at desktop and mobile captured in /tmp/opencode.

**Defects:** One confirmed stale test assertion fixed (title rename). No code changes beyond the test assertion correction. All 101 unit tests preserved. P3A–E verified; P3 sign-off complete. Do not begin another milestone.

# F1 Hardware Performance & Release-Readiness Audit · 0.4.0 · 2026-12-16 · macOS arm64 · Node 22.14.0

## Build
- `npm run build`: passed (476 ms). HTML 7.44 kB (2.55 kB gz), CSS 25.91 kB (6.70 kB gz), JS 169.60 kB (62.35 kB gz), Three.js vendor 504.42 kB (129.08 kB gz). Total 707,371 bytes raw / 200,678 gzip. Vite flags the >500 kB Three.js chunk (advisory only).

## Regression (all preserved)
- `npm test`: 101/101 passed across 20 suites.
- `npm run typecheck`: passed, 0 errors.
- `npm run test:browser`: 24/24 passed against `vite preview`.

## Hardware acceleration
- This sandbox runs headless Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`. **All rendering is SwiftShader software rendering; no hardware GPU is available.** No hardware GPU FPS, frame times, or draw-call measurements can be fabricated or inferred. See manual profiling instructions below.

## Performance measurements (SwiftShader software rendering — NOT hardware GPU)

| Scenario | Preset | Resolution | Draw Calls | Triangles | Geometries | Frame ms | FPS | Load ms | Heap MB |
|----------|--------|------------|------------|-----------|------------|----------|-----|---------|---------|
| Starter | Low | 390×844 | 101 | 37,404 | 167 | 46.1 | 21.7 | 529 | 13 |
| Starter | Medium | 1920×1080 | 101 | 37,404 | 167 | 142.2 | 7.0 | 533 | 11 |
| Starter | High | 1920×1080 | 101 | 37,404 | 167 | 144.0 | 6.9 | 628 | 11 |
| Developed | Medium | 1920×1080 | 261 | 59,526 | 264 | 159.8 | 6.3 | 592 | 13 |
| Maximum (12 aircraft) | High | 1920×1080 | 113 | 74,464 | 115 | 109.9 | 9.1 | 618 | 10 |

- All measurements via `?profile` mode: `renderer.info.render.calls/triangles`, 60-frame `requestAnimationFrame` sample, `performance.memory`.
- Graphics presets (Low/Medium/High) control pixel ratio (1.0/1.35/1.75), max crowd (16/32/56), and shadow map on/off. Starter draw calls/triangles identical across presets because minimal geometry; frame time dominated by 1080p software fill rate.
- Developed airport: more draw calls (261) from additional aircraft/infrastructure; more geometries (264).
- Maximum airport: high triangle count (74,464) but fewer draw calls (113) due to instanced geometry batches.
- Memory: stable at 10–13 MB JS heap across all scenarios; no growth concern.
- Load time: ~530–640 ms (build assets + simulation init).
- Simulation CPU (excludes rendering/UI): 47.60 s for 2,592,000 ticks (72 h), 0.0184 ms/tick.

## Rendering bottlenecks (software rendering)
1. **1080p software fill rate** dominates frame time (140–160 ms at desktop resolution).
2. **Shadow maps** (2048×2048 PCFSoft) enabled on Medium/High; Low disables them.
3. **Three.js vendor chunk** (504.42 kB gzip) is the largest asset; code-splitting is an option but not required.
4. No hardware GPU available to measure real GPU frame times, draw calls, or memory.

## Responsive QA
- Zero HUD overlaps and zero clipped essential controls across all nine viewports (1920×1080, 1440×900, 1366×768, 1280×720, 390×844, 360×800, 412×915, 844×390, 800×360).
- Touch targets ≥44×44 px.
- Screenshots of starter/developed/expanded airports at desktop (1920×1080) and mobile (390×844) captured in /tmp/opencode.
- Reduced motion and audio/graphics settings verified via prior P2–P3 browser tests.

## Manual Chrome profiling instructions (when hardware GPU is available)
1. Run `npm run build && npm run preview -- --port 4173`.
2. Open `http://localhost:4173/?profile` in Chrome with hardware acceleration enabled (`chrome://gpu` confirms WebGL).
3. Open DevTools → Performance panel, record 30 seconds of gameplay.
4. Capture `canvas#world` dataset attributes (`data-draw-calls`, `data-triangles`, `data-geometries`) each frame.
5. Test Low/Medium/High graphics presets via Manage terminal → Sound & display.
6. Test starter, developed, and maximum saves; record FPS, frame times, GPU memory, and draw calls.
7. Compare against software-rendered baseline above.

## Defects
- No confirmed performance defects. All 101 unit tests and 24 browser tests preserved. No source code changes. No gameplay balance changes. No advertisements or SDK integration.

# P2C–P2H final verification · 0.3.0 · 2026-12-16 · macOS arm64 · Node 22.14.0

### Twelve aircraft, three terminals and two runways

| Hours | Departures | Passengers | Tonnes | Deliveries | Repairs | Peak save bytes |
|---:|---:|---:|---:|---:|---:|---:|
|12|1,808|54,720|12,722|293|106|20,862|
|24|3,547|107,496|25,058|577|218|20,865|
|72|10,288|312,192|73,034|1,681|636|20,981|

The final 2,592,000 ticks took 47.60 s (0.0184 ms/tick including checks, hourly yields and reloads, excluding rendering). Each tail completed 733–896 flights. No conflicting reservations, receipt discrepancies, negative cash, or stock overflow were detected. Sampled path clearance passed separately. Rendered collision clearance still requires inspection.

# P2C–P2H final verification · 0.3.0 · 2026-12-16 · macOS arm64 · Node 22.14.0

| Check | Result |
|---|---|
| `npm test` (Vitest) | 78/78 passed across 14 suites. Covers versions 1–6, corrupt room/roster data, refunds, shared customers, local arrival capacity, hourly reloads, four two-hour strategies, six-gate stress |
| `npm run typecheck` | Passed, 0 errors |
| `npm run build` | Passed (445 ms). App JS 136.68 kB (50.80 kB gz), CSS 24.68 kB (6.49 kB gz), HTML 7.36 kB (2.52 kB gz), Three.js vendor 504.42 kB (129.08 kB gz). Total 673.14 kB raw / 188.89 kB gzip. Existing Three.js chunk-size advisory |
| `npm run test:browser` (Playwright) | 19/19 passed against `vite preview` on `127.0.0.1:4173` (includes nine-viewport HUD check, mobile facility/roster/route persistence) |
| HUD overlap / touch targets | 0 HUD overlaps and 0 clipped essential controls across 9 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). All important touch targets >=44x44 px |
| Long-run 12-hour stress | 1,100 completed flights (184/184/183/183/183/183), 66 maintenance cycles, zero movement conflicts, zero financial discrepancies, final save 17,868 bytes, 1,369 ms CPU (excl. rendering) |
| P2C facilities | Security checkpoint, restrooms, restaurant, premium lounge added; distinct 3D models; construction/upgrade requirements; correct costs/refunds; independent terminal benefits; no duplicate commercial revenue; accurate terminal capacity |
| P2D staff | Terminal-specific rosters; hiring/reassignment; real processing gains; correct payroll; no duplicate benefits; existing staff migrated; active flights uninterrupted |
| P2E routes | Six additional destinations; aircraft/range/runway compatibility; reputation/tier gates; accurate profit estimates; real settlement; existing routes operational; no capacity violations |
| P2F progression | Ten new objectives; existing achievements preserved; correct completion; no duplicate rewards; persistent progress; construction feedback; audio/reduced-motion compatible; tiers 1-3 attainable, 4-5 future |
| P2G economy | All four strategies profitable; no duplicate transactions; no excessive facility revenue; correct staff/infrastructure expenses; maintenance affects reputation; reputation bounded 0-100; demand 97-112%; starter offline cap $12,000; accrued rewards preserved; Domestic/National attainable |
| P2H integration | Existing save migration; new facilities/staff/routes persist; active flights/manifests preserved; settings preserved; all R0–R3, P0, P1, P2A, P2B intact |

**Confirmed defect fixed:** `buildMenu` button was 34px high at 1920x1080 (< 44px touch target) because `.terminal button#buildMenu{min-height:33px}` (specificity 0,2,1) overrode `#buildMenu,#details{min-height:44px}` (0,1,0) in src/style.css. Changed `min-height:33px` → `min-height:44px`. All 19 browser cases now pass.

**Performance:** Headless Chromium uses SwiftShader software rendering (no hardware GPU). Bundle 673.14 kB raw / 188.89 kB gzip. Frame times/FPS not measured on this host; CPU simulation time excludes rendering/UI.

**Defects:** None remaining. No code changes beyond the touch-target fix. All 78 unit tests preserved. P2 sign-off complete; P3 not started.

# 3C P2B verification · 0.3.0 · 2026-12-16 · macOS arm64 · Node 22.14.0

| Check | Result |
|---|---|
| `npm test` (Vitest) | 68/68 passed across 12 suites. 65 baseline P2A preserved; three new cover condition/reliability, tier qualification/persistence/certification bonus, and self-funded fresh-airport tier progression |
| `npm run typecheck` | Passed, 0 errors |
| `npm run build` | Passed (445 ms). App JS 127.31 kB (47.52 kB gz), CSS 24.48 kB (6.45 kB gz), HTML 7.31 kB (2.51 kB gz), Three.js vendor 504.42 kB (129.08 kB gz). Existing >500 kB advisory on the Three.js chunk only |
| `npm run test:browser` (Playwright) | 17/17 passed against `vite preview` on `127.0.0.1:4173` (includes new mobile certification/roadmap case) |
| HUD overlap / touch targets | Covered by passing suite and prior R0–P2A audits (0 overlaps across 9 viewports; touch targets >=44x44 px); tier HUD `T1` verified on phone |
| Aircraft condition affects reputation | Reliability includes `.35*a.condition`; worn fleet scores lower than healthy fleet |
| Maintenance restores reliability | Repair restores condition to 100 and raises post-repair reliability above worn |
| Reputation bounds and demand limits | Bounded 0-100; demandPercent 97-112%; max 2 points/flight |
| Five airport tier definitions | Regional/Domestic/National/International/Global; International & Global flagged future |
| Tiers 1-3 attainable | Domestic (rep 25, flights 30, gates 2, runway 2) and National (rep 45, flights 85, gates 4, terminals 2, runway 2) reachable |
| Tiers 4-5 future content | `future` set; advanceTier skips future tiers |
| No circular unlock dependencies | advanceTier monotonic, requirements reference built gates/terminals/runway only |
| No tier demotion | tier only advances; stored highest earned; max(score=0) test keeps tier 3 |
| No duplicate certification rewards | advanceTier advances once per qualification; benefits credited on subsequent flights only |
| Correct $1/passenger certification bonus | `quote.service` = 8*24 at tier 3 ($1/passenger × service bonus 2) |
| Existing saves qualify correctly | Legacy v6 (no tier) evaluated at load and earns tier 3; decode preserves tier |
| Tier signage and advancement feedback | HUD shows `T1`; roadmap lists tier names + `· Future`; roadmap action links to Runways works |
| All R0–R3, P1 and P2A functionality | Intact: reputation, offline, achievements, missions/contracts, presentation, operations, runway/gate upgrades, Harbor, Terminal B, six-gate concurrency |
| Progression timings | Fresh airport Domestic 21.315 min, National 57.308 min (matches report) |

**Defects:** None confirmed. No P2B code changes required; all 68 unit tests preserved. P2B complete; do not start P2C.

# 3C P2A verification · 0.3.0 · 2026-12-16 · macOS arm64 · Node 22.14.0

| Check | Result |
|---|---|
| `npm test` (Vitest) | 65/65 passed across 11 suites. 61 baseline preserved; four new cover reputation bounds/demand, settlement persistence/reload, legacy-departure manifest retention, and the 250-departure four-strategy balance comparison |
| `npm run typecheck` | Passed, 0 errors |
| `npm run build` | Passed (447 ms). App JS 123.99 kB (46.36 kB gz), CSS 24.06 kB (6.35 kB gz), HTML 7.19 kB (2.47 kB gz), Three.js vendor 504.42 kB (129.08 kB gz). Existing >500 kB advisory on the Three.js chunk only |
| `npm run test:browser` (Playwright) | 16/16 passed against `vite preview` on `127.0.0.1:4173` (includes new phone reputation HUD breakdown case) |
| HUD overlap / touch targets | Covered by passing browser suite and prior R0–P1 audits (0 overlaps across 9 viewports; touch targets >=44x44 px); reputation badge `Rep 20/100` verified on phone |
| Reputation starts at 20 | `startingReputation(0)` = 20; verified on fresh airport |
| Bounded 0-100 | `bounded()` clamps score/peak/factors; `validReputation` rejects out-of-range |
| Max 2 points/flight | `delta = sign(diff)*min(2,ceil(|diff|/10))`; 250-departure test aborts on abrupt change |
| Four real-data factors | satisfaction, reliability, service, efficiency weighted 40/25/20/15 from live observations |
| Demand modifier 97-112% | `demandPercent = 100+round((bounded(score)-20)*0.15)` → 97 at score 0, 112 at score 100 |
| Existing flights retain manifests | Legacy departures keep original demand; active manifest/ticks unchanged on reload |
| No duplicate updates | `observeDeparture` returns when `r.last>=s.flights`; settles once per flight |
| Save migration & persistence | Old v6 saves gain `reputation:startingReputation(flights)`; malformed reputation rejected |
| No offline penalties | Offline claim/collection leaves reputation untouched |
| Recovery from poor reputation | Neglected airport recovers after facility upgrades + maintenance |
| Balance audit @250 departures | starter 61, neglected 61, six-gate 77, efficient 94 (matches report) |
| Starter vs neglected parity | Identical 61 — **calculation weakness**, not intentional: reputation factors ignore aircraft condition, so condition=10 neglect is consequence-free. Recommend (no change yet): weight reliability by fleet condition so neglect lowers reputation and recovery needs facilities + maintenance. Separate starter (good condition, bare facilities) from neglected (poor condition, bare facilities). |
| All R0–R3 + P1 features | Intact: operations, missions, contracts, presentation, offline, achievements, runway/gate upgrades, Harbor, Terminal B, six-gate concurrency |

**Defects:** None confirmed. No P2A code changes required; all 65 unit tests preserved. P2A complete; do not implement P2B or new features.

| Check | Result |
|---|---|
| `npm test` (Vitest) | 61/61 passed across 10 suites. 54 baseline R0–R3 tests preserved; seven new cover runway/stand upgrades, six-gate concurrency, offline starter cap, migration, and self-funded expansion |
| `npm run typecheck` | Passed, 0 errors |
| `npm run build` | Passed (445 ms). App JS 120.03 kB (44.71 kB gz), CSS 23.65 kB (6.26 kB gz), HTML 7.05 kB (2.43 kB gz), Three.js vendor 504.42 kB (129.08 kB gz). Existing >500 kB advisory on the Three.js chunk only |
| `npm run test:browser` (Playwright) | 15/15 passed against `vite preview` on `127.0.0.1:4173` (includes two new Harbor infrastructure desktop/mobile cases) |
| HUD overlap audit | 0 HUD overlaps across 9 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360) |
| Mobile touch targets | 0 buttons below 44x44 px on 390x844; construct/turn targets >=44x44 px |
| Runway upgrade levels | 3 paid levels (orderRunway); prepaid queued orders apply at first safe tick before new traffic admitted |
| Gate upgrade levels | 3 paid levels per stand (improveStand); grade persisted in v6 save and restored via decode |
| Visible runway extensions | movementPaths thresholds move after clearance (LANDING path -35 → 16 at level 2) |
| Aircraft compatibility | Heavy aircraft cannot dispatch on short runway; gate grade/model restrictions enforced; spawn/movement clearance sampled |
| Safe construction during flights | Exclusive movement lock retained; no conflicting movement reservation across six-gate 12h soak |
| Direct 3D infrastructure selection | world.onSite category picking (Gates/Land/Runways/Terminals) and Focus 3D gate focus |
| Harbor land purchase | buildHarbor('land') requires east apron; unlocks Terminal B site; $16,000 |
| Terminal B construction | buildHarbor('terminal') after land; independent concourse, room array, passenger queue; $22,000 |
| Independent terminal queues | Terminal A and B process concurrently with isolated clocks and local café receipts |
| Six operational aircraft gates | A1/A2/A3 + B1/B3 + east stands; six-gate 12h soak 184/183/183/183/183/183 departures, no starvation |
| Aircraft visual clearance | movement paths sampled against parked aircraft envelopes at all runway levels |
| No scheduling conflicts/starvation | 432,000 ticks with hourly reloads, max one aircraft on movement area, min per-gate flights >100 |
| Correct infrastructure expenses | upgrade charges applied once per stand/runway level; duplicate purchase rejected |
| Starter offline reward cap | $12,000 (fleetCeiling) at 8 hours for a fresh airport |
| Preservation of accrued rewards | previously accrued offline credit ($236,828) preserved and collectable once; duplicate collect returns 0 |
| Existing save migration | v6 saves accept optional fields; legacy heavy-aircraft mid-landing migration restores runway level 3; malformed data recovered |
| All R0–R3 functionality | achievements, offline, missions/contracts, presentation, operations, four-gate and two-gate soaks intact |
| Screenshots | before/after runway/gate/terminal upgrades at desktop (1920x1080) and mobile (390x844); 9-viewport HUD set in /tmp/opencode/p1 |

**Defects:** None confirmed. No P1 code changes required; all 61 existing unit tests preserved. P1 complete; do not start 3C P2.

# R3 verification · 0.3.0 · 2026-12-15 · macOS arm64 · Node 22.14.0

| Check | Result |
|---|---|
| `npm test` (Vitest) | 54/54 passed across 9 suites. 48 baseline R0–R2 tests preserved; six new cover offline earning/capping/claim, invalid clocks, stale-tab writes, migration, retained titles, and charter/demand events |
| `npm run typecheck` | Passed, 0 errors |
| `npm run build` | Passed (432 ms). App JS 106.44 kB (40.09 kB gz), CSS 22.48 kB (5.97 kB gz), HTML 7.02 kB (2.41 kB gz), Three.js vendor 503.47 kB (128.80 kB gz). Existing >500 kB advisory on the Three.js chunk only |
| `npm run test:browser` (Playwright) | 13/13 passed against `vite preview` on `127.0.0.1:4173` (includes new roadmap/charter persistence and offline-claim-across-reload cases) |
| HUD overlap audit | 0 HUD overlaps across 9 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). No clipped elements |
| Mobile touch targets | 0 buttons below 44x44 px on 390x844; settings/offline/roadmap targets >=44x44 px |
| Achievements | 21 titles (First Departure + 20 new) across Short/Medium/Long horizons; recorded once into `onboarding.achievements`, persisted in v6 save; duplicate awards blocked by membership check |
| Duplicate reward prevention | `recordAchievements` skips already-earned ids; `collectAway` zeroes `pending` after claim so offline credit pays once |
| Offline earnings | `overnightRate` = 0.5 × min(10k/sec potential, sustainable net/sec). Capped at MAX_AWAY=8h; ≥1 minute away required. One hour of starter operation = $59,207 profit (~$16.45/sec net) → offline ~$8.22/sec credited |
| Offline claim by away time | 1h ≈ $29,600 · 2h ≈ $59,200 · 4h ≈ $118,400 · 8h = $236,828 (matches report) |
| Eight-hour cap | MAX_AWAY enforced in `validOffline` and `returnFromBreak` seconds clamp |
| Invalid clock/timestamp | `markTime`/`returnFromBreak` reject unsafe or out-of-range `now`; `validOffline` rejects bad anchor/seconds/pending |
| Existing save migration | Old v6 saves establish offline anchor on first load/persist; malformed offline object recovered by deleting the field |
| Charter & demand events | One event per 3 simulated minutes; charter needs greenfield route, demand needs spare seats vs route demand, market needs café/lounge; terms kept through settlement, idempotent per window |
| Local analytics | `seabrook.playtest.v1` stores aggregate counters for the last 24 local visits; no network delivery |
| Existing R0–R2 functionality | All prior operations, missions, contracts, satisfaction, presentation, four-gate soak (138/137/137/137, 246 ms) and two-gate 24h soak (1,519 departures, 453 ms) intact |
| Screenshots | Desktop (1920x1080) and mobile (390x844) captured in /tmp/opencode |

**Economy audit finding:** Offline earnings let a returning player skip major early milestones. An 8-hour claim ($236,828) is ~23× starting capital ($10,000) and covers terminal expansion ($10,000), east-apron reclaim ($12,000), A2 build ($7,500) and a Regional Sparrow ($8,000) in one lump sum. Even 1 hour (~$29,600) funds several milestones at once. Rate is already bounded by the player's own historical net profit/sec, halved, and capped at 8 hours, so a brand-new player earns $0 until they operate sustainably. Recommended (no economy change yet): pace the welcome-back lump sum or gate the largest milestone unlocks behind active play sessions so offline cash alone cannot bypass progression; revisit the 8-hour cap for new airports if data shows skipping.

**Defects:** None confirmed. No R3 code changes required; all 54 existing unit tests preserved. R3 complete; do not start 3C P1.

# Retention R2 verification · 0.3.0 · 2026-12-15 · macOS arm64 · Node 22.14.0

| Check | Result |
|---|---|
| `npm test` (Vitest) | 48/48 passed across 8 suites (798 ms). Includes preference persistence, construction-effect idempotence, four-gate six-hour soak (138/137/137/137 rotations, 260 ms, 13,302-byte save), 24-hour two-gate soak (1,519 departures, 482 ms), and all original 46 tests |
| `npm run typecheck` | Passed, 0 errors |
| `npm run build` | Passed (431 ms). App JS 98.44 kB (37.34 kB gz), CSS 22.04 kB (5.86 kB gz), HTML 6.66 kB (2.30 kB gz), Three.js vendor 503.47 kB (128.80 kB gz). Default >500 kB advisory on the Three.js chunk only |
| `npm run test:browser` (Playwright) | 11/11 passed against `vite preview` on `127.0.0.1:4173` |
| HUD overlap audit | 0 HUD overlaps across 9 viewports (1920x1080, 1440x900, 1366x768, 1280x720, 390x844, 360x800, 412x915, 844x390, 800x360). No clipped elements |
| Mobile touch targets | 0 buttons below 44x44 px on 390x844 (settings checkboxes/selects `#quality`,`#volume`,`#audioEnabled`,`#reduceMotion`,`#dayCycle` all >=44x44 px) |
| Audio playback & mute | Sound & display preferences (Manage terminal) persist across reload; `#audioEnabled` checked/mute state round-trips |
| Graphics presets | `#quality` Low/Medium/High selectable and persists; Low disables dynamic shadows and caps crowd rendering |
| Reduced motion | `#reduceMotion` persists; `html.reducedMotion` class applied on reload |
| Day/night cycle | `#dayCycle` persists and drives daylight in the render loop |
| Construction animations | Committed bay animates once to full size; saved bays load at full size (presentation unit test) |
| Camera transitions | Rotate/reset camera and `Focus 3D` gate focus operate without console errors |
| Settings persistence | Presentation preferences (`seabrook.presentation.v1`) stored independently of v6 airport saves; survive reload |
| Existing save compatibility | v1–v5 migrations intact; reload preserves terminal level, cash, fitted bays and in-progress flights |
| Profiling (CPU, excludes render/UI) | Starting airport: deterministic 100 ms tick; four-gate six-hour soak 260 ms, 549 rotations; two-gate 24-hour soak 482 ms, 1,519 departures. GPU frame times and draw calls require physical-device DevTools measurement |
| Screenshots | Desktop (1920x1080) and mobile (390x844) captured in /tmp/opencode |

**Defects:** None confirmed. No R2 code changes required; all 48 existing unit tests preserved.

No features added; R3 not started.

# Milestone 3B verification

2026-12-15 · Apple Silicon macOS · Node 22.14.0

| Check | Observed result |
|---|---|
| Pre-change baseline | 14/14 Vitest tests passed |
| npm test | 30/30 passed across simulation, fleet and model suites |
| npm run typecheck | Passed |
| npm run build | Passed. HTML, CSS and JS total about 159.4 KB gzipped. Vite emitted a minified JS chunk-size advisory |
| npm run test:browser | Blocked before tests ran. Local preview server reported `listen EPERM: operation not permitted 127.0.0.1:4173` |
| Direct Chromium attempt | macOS denied Mach-port registration with `Permission denied (1100)` |

Coverage includes purchases and sales, affordability, idempotent receipt posting, route/gate compatibility, assignment exclusivity, suspension/resumption, actual boarding work, crew effects, workshop billing and time, v1/v2 migration, malformed data, backup recovery, replay protection, infrastructure, queues and collision avoidance.

**Economy and CPU measurements.** The full purchase ladder reached all five models from starting capital. The scenario ran 62,980 fixed ticks, settled 117 flights and produced a 13,511-byte save. A separate 864,000-tick run represented 24 simulation hours, completed 1,519 departures, round-tripped saves each hour and retained correct cash and runway exclusion. One measured run took 112 ms for this simulation and its assertions, excluding rendering, UI and I/O.

**Rendering measurements.** Replacing high-polygon window details with instanced window panels reduced the largest tested airframe from 13,344 to 3,408 triangles. The maximum was two instanced geometry batches per aircraft before shadow passes. Real browser draw calls, frame times, GPU memory and desktop/mobile FPS remain unmeasured.

**Browser acceptance.** Five smoke cases cover the original flight cycle and save, mobile terminal controls, construction and grants, buying/selling aircraft, and mobile staff hiring. Run the production suite and inspect a complete Falcon rotation, repair and receipt on a physical phone.

## 3C P0 QA Fix Checkpoint · 2026-12-15

| Check | Observed result |
|---|---|
| `npm test` | 37/37 passed across 4 suites (`688 ms`) |
| `npm run typecheck` | Passed (`0` errors) |
| `npm run build` | Passed (`436 ms`). App JS `73.34 kB` (`28.88 kB` gz), CSS `17.11 kB` (`4.94 kB` gz), HTML `4.83 kB` (`1.80 kB` gz), `three` vendor chunk `503.22 kB` (`128.71 kB` gz). Vite emits its default >500 kB advisory on the `three` vendor chunk alone |
| `npm run test:browser` | 6/6 Playwright smoke tests passed (`1.7 m`) against `vite preview` (`127.0.0.1:4173`) |
| HUD & touch audit | 0 clipped elements and 0 HUD overlaps across `1920x1080`, `1440x900`, `1366x768`, `1280x720`, `390x844`, `360x800`, `412x915`, `844x390`, `800x360`. 0 buttons below `44x44 px` on `390x844` |

## Retention R0 Checkpoint · 2026-12-15

| Check | Observed result |
|---|---|
| `npm test` | 40/40 passed across 5 suites (`710 ms`, including `tests/onboarding.test.ts`) |
| `npm run typecheck` | Passed (`0` errors) |
| `npm run build` | Passed (`429 ms`). App JS `78.75 kB` (`30.66 kB` gz), CSS `18.98 kB` (`5.31 kB` gz), HTML `5.34 kB` (`1.96 kB` gz), `three` vendor chunk `503.22 kB` (`128.71 kB` gz) |
| `npm run test:browser` | 7/7 Playwright smoke tests passed against `vite preview` |
| R0 HUD & touch audit | 0 clipped elements and 0 HUD overlaps across all 9 desktop/mobile viewports; `#guideSkip`, `#guideClaim`, `#boost`, `#expandOpen` all `>= 44x44 px` on `390x844` |

## Retention R1 Checkpoint (R1A/R1B/R1C) · 2026-12-15

| Check | Observed result |
|---|---|
| `npm test` | 46/46 passed across 7 suites (`761 ms`, including `tests/operations.test.ts` and `tests/missions.test.ts`) |
| 20-min 4-strategy sim | `staff`: `$24,234` (22 flights), `commercial`: `$32,038` (16 flights), `fleet`: `$34,692` (25 flights), `route`: `$29,603` (15 flights) |
| `npm run typecheck` | Passed (`0` errors) |
| `npm run build` | Passed (`435 ms`). App JS `92.12 kB` (`34.96 kB` gz), CSS `21.39 kB` (`5.71 kB` gz), HTML `6.19 kB` (`2.11 kB` gz), `three` vendor chunk `503.22 kB` (`128.71 kB` gz) |
| `npm run test:browser` | 9/9 Playwright smoke tests passed against `vite preview` |
| R1 HUD & touch audit | 0 clipped elements and 0 HUD overlaps across all 9 desktop/mobile viewports (`1920x1080` to `800x360`); 0 touch targets `< 44x44 px` on `390x844` |

## 3C P0 checkpoint · 2026-12-15

| Check | Observed result |
|---|---|
| Baseline | Clean 0.3.0 checkout, 30/30 passed |
| Unit suite | 37/37 passed. New coverage includes land/stand transactions, duplicate protection, locked paths, dispatch compatibility, malformed expansion saves, v3 migration, fair scheduling, geometry and sampled clearance |
| Four-aircraft run | 216,000 fixed ticks, 549 departures, gate counts 138 / 137 / 137 / 137. Six save/reloads. Cash reconciled with revenue and expenses. One run took 220 ms including test assertions and serialization; expanded save was 13,074 bytes |
| Two-aircraft regression | 864,000 ticks, 1,519 departures, no conflicting movement reservations |
| Geometry | Fully constructed additional district: seven meshes, 1,236 triangles, plus the separate preview line when locked. Four-stand path tests use conservative horizontal aircraft bounds sampled at 101 positions per movement phase |
| Strict type checking and production build | Passed. HTML, CSS and JS total approximately 163.5 KB gzipped. Vite reports a JS chunk-size advisory |
| Playwright | All six smoke cases discovered. Execution stopped before launch with `listen EPERM: operation not permitted 127.0.0.1:4173`. A direct Chromium attempt reported Mach-port registration `Permission denied (1100)` |

CPU timings exclude browser rendering and UI. GPU draw calls, frame times and physical touch behavior remain unmeasured. Run `npm run build && npm run test:browser` from the checkout on a browser-capable host. The mobile expansion case seeds a developed regional airport, cancels a purchase, buys land and a stand, assigns a Falcon, reloads and waits for its first receipt.

## P2A reputation

65/65 unit tests passed, including migration, duplicate settlement, offline invariance, demand bounds, recovery and four 250-flight playthroughs. Typecheck and production build passed. Bundle approximately 184.2 kB gzip. Browser preview failed before launch: `listen EPERM: operation not permitted 127.0.0.1:4173`. The 15 previous browser cases and one new phone reputation case await execution. HUD overlap and touch behavior remain unverified.

## P2B certifications

68/68 unit tests passed, including the 65 baseline cases. Coverage includes repair recovery, condition at settlement, no offline penalty, migration, idempotent evaluation, no demotion, locked future tiers, real receipt benefits and self-funded progression. Typecheck and production build passed (185.56 kB gzip). Playwright preview failed before launch: `listen EPERM: operation not permitted 127.0.0.1:4173`. The 16 baseline cases plus a new phone roadmap/shortcut case await execution. HUD overlap and signage have not been visually verified for P2B.
P3A · 83/83 Vitest, TypeScript and build passed. Sampled path clearance and 20 reloads per six-gate trial passed. Browser and rendered verification pending.
P3B · 87 unit tests, typecheck and production build passed. Two-hour trials at 8 and 12 aircraft delivered 40–41 and 24–25 rotations per tail. Queued aircraft previously held boarding lanes, starving two of twelve. Corrected and retested. Browser discovery 21.
P3C · 90 unit tests, typecheck and build passed. Tested all five route unlocks, loaded partial clearance, desk upgrades, manifest-specific sales and permanent certification. Browser pending.
P3D · 93/93 unit tests, TypeScript and build passed. Geometry checks now assert five distinct passenger models and six models overall. 23 browser tests discovered.

## F5B-A2 marketing captures

11 WebGL PNGs captured sequentially (one worker) from frozen dist 4219ae4 via marketing/frames.ts fixtures and visually inspected at native resolution. 179/179 unit tests pass; no source changes; both release ZIPs untouched.
