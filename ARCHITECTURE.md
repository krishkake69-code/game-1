# Architecture

- `src/main.ts` connects a fixed 100 ms accumulator, interpolated rendering, dialogs, immediate transaction saves and the airfield HUD. Hidden pages suspend rendering.
- `simulation/airport.ts` advances the clocks of built stands, aircraft state machine, shared passenger services and runway exclusion. The airframe assigned to a gate determines its manifest, service times, roster and route layover. A ground order, suspended route or workshop job holds the next dispatch.
- `simulation/fleet.ts` defines models, route economics, compatibility, ownership, staff and workshop transactions. Each dispatched rotation has a per-airframe cycle number. Receipt posting checks it against the completed-flight counter. All line items are integers. The cash journal retains 40 transactions, and a separate chart retains 12 flight results. Lifetime operating totals and route contributions survive journal eviction.
- `simulation/concourse.ts` owns room placement, relocations, infrastructure and grants. Purchases and refunds pass through the treasury journal. Opening B2 still includes a Sparrow and Lakeside access.
- `simulation/taxiway.ts` builds weighted waypoint graphs and caches paths by endpoints and purchased stand connections. The renderer reuses splines and a bounded passenger instance pool. `rendering/models.ts` builds five airframe assemblies. Changing aircraft type releases the old model resources. `rendering/portraits.ts` uses the existing renderer, a temporary render target and a per-class thumbnail cache.
- `ui/planner.ts` manages the concourse. `ui/office.ts` exposes fleet, dealership, route, finance and staff views. UI controls call simulation transactions, recheck purchase requirements and preserve draft schedule selections during incidental updates.
- `simulation/validate.ts` checks fleet, finance and crew data. `platform/save.ts` keeps the original storage key, reads v1/v2/v3/v4 and keeps one previous validated snapshot. Migrated flights keep their phase and work counter. Legacy totals are preserved without estimating historical receipts.

## 3C P0 infrastructure

`config/airfield.ts` lists stable stand IDs, terminal, parcel, runway entry, pushback node, parking pose, construction cost and incremental overhead. `simulation/infrastructure.ts` validates reclamation and construction, charges the existing treasury journal and opens each new clock exactly once. A1 and B2 retain their legacy clock storage behind a common gate lookup. Additional clocks exist only for constructed stands.

The scheduler rotates the first gate considered after a movement grant. A moving aircraft's saved phase reserves the entire connected movement area until it parks or departs. All four stands share Terminal A service capacity. This checkpoint uses one runway and one connected movement resource. The graph records weighted edges and shared segment IDs. The renderer rounds new taxi corners within their lane, keeps an active trajectory through construction and refreshes the topology when the aircraft clears the movement area.

`rendering/eastApron.ts` draws a lightweight shoreline outline. Purchase creates the island and foundations; each gate purchase adds its stand and bridge. Aircraft models are keyed by gate and created on assignment. The existing passenger pool caps rendering independently of throughput. The HUD, fleet office, validation and queue display resolve clocks from gate IDs.

## Retention R0–R1 · Schema v6, Operations, Missions & Satisfaction

- `simulation/onboarding.ts` owns the 6-step guide state, `First Departure` achievement, and idempotent `pending`/`rewarded` step bonuses.
- `simulation/operations.ts` manages per-cycle phase-linked operational actions (`prep_gate`, `expedite_baggage`, `coordinate_ground`, `prioritize_boarding`) without bypassing runway exclusion.
- `simulation/missions.ts` defines 15 tiered missions and 4 optional flight contracts (max 1 active) tracked on `settle(s, a)`.
- `simulation/satisfaction.ts` computes passenger satisfaction (`20–100%`) and bottleneck explanations from live terminal/fleet state.
- `simulation/airport.ts` advances `version` to `6` and migrates `v1`–`v5` saves cleanly.
- `ui/operations.ts` and `ui/missions.ts` render `#opsPanel` (with `world.focusGate(g)`) and `#missionsPanel`.

## P3A
A movement phase holds the entire runway and taxi corridor through parking or departure. Flight.strip defaults to the original runway. Sound Bank uses the right-hand trunk entry at x=98. The two reservations may coexist only for disjoint swept corridors. Old queued requests drain crossings. No partial acquisition. The v6 decoder validates conflicting owners and bounded utilization counters. Runway works drain only that strip.

## P3B–E · v6 additions

Terminal A retains the root layout. Harbor and Crown use optional terminalB and terminalC halls. terminals.ts resolves layouts and fees. The three queues use one phase scheduler with per-terminal arbitration. A loaded aircraft releases the boarding lane during a parallel runway hold. Staff totals include B/C assignments, with the remainder in A. Shared engineering remains airport-wide.

International routes use config/overseas.ts. A bounded, ordered group clearance record persists through takeoff. Logistics contracts reuse passenger destination IDs with a Titan-only payload. C4 and C5 reserve storage on assignment. Current inventory comes from preparation and loading ticks. The existing cycle watermark guards the single takeoff receipt. Cargo updates reliability counters separately from the passenger rating.

The v6 decoder checks plot dependencies, clearance, stand ownership, route fit, capacity, tier infrastructure and traffic. Old saves default to no logistics or second strip. Camera paths cache at most two curve sets per gate. Auto quality steps down after sustained slow frames and recovers after sustained fast frames. The optional profile query exposes local Three.js render counters only.
