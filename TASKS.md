# Milestone queue

1. **Retention R0 (Done):** Contextual 6-step onboarding, Skip/Replay, `Boost service`, `Expand` HUD shortcut, `First Departure` achievement, and v5 save migration.
2. **Retention R1 (Done):** Active gate operations, Live Operations panel with 3D gate focus, 15 missions + 4 flight contracts, passenger satisfaction, upgrade comparisons, 4-strategy verification, and v6 save migration.
3. **Retention R2 (signed off):** Verified at 3ca1fe3.
4. **Retention R3 (signed off):** Verified at 8d65923.
5. **P1 and P2A–H signed off.** P2C–G committed. P2H integration passes 78 unit tests, typecheck and build. 19/19 Playwright browser cases pass against `vite preview`. Zero HUD overlaps across nine viewports; touch targets >=44x44 px. Twelve-hour stress: 1,100 flights, 66 repairs, zero movement conflicts, zero financial discrepancies. P2 complete at 0.3.0.
6. **P3A–E implemented, QA pending.** Run `npm run build` and `npm run test:browser` on an authorized loopback host. Check all 24 cases, nine layouts and visual movement clearance. Record results and fix any regressions before release. See HANDOVER.md.
7. **Later, separate authorization** — CrazyGames integration and publishing.
