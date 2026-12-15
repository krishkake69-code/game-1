# Handover · Retention R0 (v0.3.0)

## Branch and Checkpoint
- **Branch:** `milestone-3c-infrastructure`
- **Version:** `0.3.0`
- **Scope:** Retention R0 — First Impression and Onboarding (no P1 infrastructure changes).

## Changes Included
1. **Onboarding & Achievement Simulation (`src/simulation/onboarding.ts`, `src/simulation/airport.ts`, `src/simulation/concourse.ts`):**
   - Added 6-step contextual guide (`step 0..6`), `skipOnboarding`, `replayOnboarding`, idempotent `claimOnboarding` (`$850` total across 4 steps), `First Departure` achievement, and per-cycle `boostTurnaround` (`Boost service`).
   - Advanced save schema to `v5` with automatic `v1`–`v4` migration (`onboarding.done = true` when prior progress exists).
2. **Onboarding HUD & Discoverability (`index.html`, `src/main.ts`, `src/ui/office.ts`, `src/style.css`):**
   - Stacked `.objective` and `#guide` inside `.leftHud` (prevents overlap when `Claim $600` appears).
   - Added `Expand ↗` HUD button opening `Flight office → Expansion`, affordability badges (`data-badge`), `?` replay button, `Boost service` flight-card action, and Level 2 capacity preview (`2 → 4 pax/sec`).
3. **Tests & Documentation:**
   - Added `tests/onboarding.test.ts` (3 unit tests) and Playwright test in `tests/game.spec.ts` (7th E2E test).
   - Created `RETENTION_DESIGN.md` and `PLAYTEST_REPORT.md`; updated `PROGRESS.md`, `TASKS.md`, `GAME_DESIGN.md`, `ARCHITECTURE.md`, `BALANCE.md`, `TEST_REPORT.md`, and `HANDOVER.md`.

## Next Checkpoint
- **Exact next task:** Begin **Retention R1** (dynamic multi-horizon objectives, operational bottleneck feedback, and strategic upgrade/route comparisons) on `milestone-3c-infrastructure`.
