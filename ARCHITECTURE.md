# Architecture

- `src/main.ts` binds HUD, controls, purchase confirmation, saves and frame scheduling. A fixed-step accumulator advances the airport at 10 Hz. Pause and speed operate on simulation time.
- `src/simulation/airport.ts` owns the phase order, phase work, cash, upgrade and arrival counts. A flight settles once on transition from takeoff to departed.
- `src/rendering/world.ts` owns the orthographic camera, picking, lights, interpolated aircraft splines and pooled passenger instances. Visual agents represent a manifest of 24 independently of their draw count.
- `src/rendering/island.ts` assembles seeded scenery, buildings and the level-two annex. `models.ts` batches painted primitives by geometry and constructs the fictional aircraft. Local canvas textures supply signage.
- `src/platform/save.ts` validates version 1 under the localStorage key `airport-billionaire.v1`. The phase and work counter allow mid-flight resume. Saves occur every five simulation seconds, on upgrades, payouts and page hide. Unsupported or malformed data falls back to a fresh airport.
- `tests/` covers simulation and storage in Vitest and production browser flows in Playwright. The current layout uses fixed coordinates. Grid construction, network reservations and platform calls belong to subsequent milestones.
