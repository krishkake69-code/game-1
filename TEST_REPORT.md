# R3 verification · 0.3.0

54/54 unit tests passed (48 baseline, six new). Typecheck and production build passed. HTML, CSS and JS totaled 639.4 kB raw and 177.3 kB gzip. Vite reported the existing Three.js chunk-size advisory.

One hour of starter operation generated $59,207 operating profit. The capped eight-hour offline claim paid $236,828 once. Tests cover a backward clock, malformed offline data, stale-tab writes, legacy v6 progress, retained titles, window reservation, actual charter receipts, spare-seat demand, commercial facilities and bounded analytics. Four gates completed 549 rotations in the existing six-hour soak.

Playwright preview failed before launch with `listen EPERM: operation not permitted 127.0.0.1:4173`. Two new browser cases cover roadmap/charter persistence and an offline claim across reloads. Prior R2 browser results are historical. R3 visual acceptance and phone target measurements are pending.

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
