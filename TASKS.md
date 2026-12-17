# Milestone queue

## F2D · next verification

- Run the 27 browser tests and nine-size inspection from HANDOVER.md where preview can bind. Record results and fix confirmed regressions before sign-off.
- Observe first departure, purchase, event choice and return with players. Automated trials only measure simulation behavior. No F3 started.

**F1B settings QA** · Run all 25 Playwright checks on a permitted host. Verify the gear, nine viewport bounds, live WebGL buffer and shadow switching, and FPS persistence.

## F1B hardware acceptance pending

- Implemented and unit tested the Sound Bank leak fix, rendering budgets, Auto hysteresis, HUD changes and local profiler. 105 tests, typecheck and build passed.
- Next run `npm run test:browser` outside the loopback restriction. Verify 24 cases, nine viewport layouts, touch controls and direct selection. Follow TEST_REPORT.md for three-airport M5 measurements and physical phone checks.

1. **Retention R0 (Done):** Contextual 6-step onboarding, Skip/Replay, `Boost service`, `Expand` HUD shortcut, `First Departure` achievement, and v5 save migration.
2. **Retention R1 (Done):** Active gate operations, Live Operations panel with 3D gate focus, 15 missions + 4 flight contracts, passenger satisfaction, upgrade comparisons, 4-strategy verification, and v6 save migration.
3. **Retention R2 (signed off):** Verified at 3ca1fe3.
4. **Retention R3 (signed off):** Verified at 8d65923.
5. **P1 and P2A–H signed off.** P2C–G committed. P2H integration passes 78 unit tests, typecheck and build. 19/19 Playwright browser cases pass against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. Twelve-hour stress: 1,100 flights, 66 repairs, zero movement conflicts, zero financial discrepancies. P2 complete at 0.3.0.
6. **P3A–E implemented and QA signed off.** 101/101 unit tests, typecheck and build passed. 24/24 Playwright browser cases pass against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. 72-hour stress: 10,288 departures, 636 repairs, zero movement conflicts, zero financial discrepancies. Economy audit complete; all strategies profitable, no deadlocks. P3 complete at 0.4.0.
7. **Later, separate authorization** — CrazyGames integration and publishing.
