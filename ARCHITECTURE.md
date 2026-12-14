# Architecture

- `src/main.ts` owns the fixed 100 ms frame accumulator, HUD, pause, speed, saving and camera bindings. Rendering interpolates the fractional tick.
- `simulation/airport.ts` advances each installed shuttle through eleven phases. Each aircraft has a dedicated stand. Incoming and outgoing movement chains reserve the shared movement area until arrival at the stand or departure. Overlapping manifests use the processing service in deterministic order.
- `simulation/concourse.ts` defines facility costs, eight single-bay footprints, rotations, build/move/refund transactions, infrastructure unlocks and grant eligibility. Each buildable bay connects directly to the permanently reserved pedestrian corridor. Restricted plots cannot alter aircraft paths.
- `simulation/taxiway.ts` searches a fixed, connected waypoint chain for each apron. `rendering/world.ts` constructs the taxi splines once, draws two liveries and a bounded passenger pool, and handles camera controls and world picks.
- `rendering/island.ts`, `rendering/models.ts` and `rendering/concourse.ts` build the island, aircraft, waterfront structure and facilities. Furniture instances change only when their saved slot changes.
- `ui/planner.ts` draws the accessible bay selector, procedural furniture previews, manifest queue, grant and purchase controls. It calls the same simulation transactions covered by Vitest.
- `platform/save.ts` retains the original localStorage key. Version 2 stores both flight clocks, the bay layout, pier, gate and grants. Migration preserves version 1 cash, level, statistics and flight position. Writes occur after transactions, every five simulation seconds, on settlement and on page hide.
