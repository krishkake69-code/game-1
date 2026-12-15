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
