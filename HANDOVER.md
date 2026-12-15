# Handover · Retention R2 (v0.3.0)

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


## R2 checkpoint
Recovered the four modified rendering files. Retained the new aircraft and airport geometry, vehicles and construction effects. Connected graphics budgets, reduced motion and daylight to the render loop. The soundscape starts on user input with audio enabled. Presentation preferences use `seabrook.presentation.v1`. Existing airport saves and scheduling use the R1 implementation.

Open **Manage terminal → Sound & display**. Default is Medium, muted, fixed daylight, with the OS motion preference on first use. Low disables dynamic shadows and limits crowd rendering to 16 people. Confirm optional controls on an actual phone.

48 unit tests, typecheck and build passed. Browser suite discovered 11 cases; server start failed with `listen EPERM: operation not permitted 127.0.0.1:4173`. Next run `npm run test:browser` in a permitted environment and verify screen layouts, audible playback and frame times for new and expanded airports before signing off R2.
