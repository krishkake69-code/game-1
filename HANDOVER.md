# Handover · Retention R1 (v0.3.0)

## Branch and Checkpoint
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

## Next Checkpoint
- **Exact next task:** Begin **Retention R2** (procedural Web Audio with volume/mute controls, revenue/construction feedback, and airport visual liveliness) on `milestone-3c-infrastructure`.
