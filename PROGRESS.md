# Project progress

**Current priority:** Retention R0 (First Impression and Onboarding) implemented and verified on milestone-3c-infrastructure. Package version stays at 0.3.0.

**Baseline:** Verified 3C P0 QA fix checkpoint (`b1935b6`) with 37 unit tests, 6 browser tests, and v4 saves.

**Completed:** Contextual 6-step onboarding guide with Skip/Replay (`?`), idempotent claimable step bonuses (`+$150`/`+$250`/`+$200`/`+$250`), `First Departure` achievement, optional `Boost service` turnaround action, `Expand ↗` HUD shortcut with affordability badges, explicit Level 2 capacity preview (`2 → 4 pax/sec`), and v5 save schema with v1–v4 migration.

**Decisions:** Keep onboarding rewards explicitly claimable on the guide card so idle/unassisted runs remain undisturbed and returning v1–v4 players skip onboarding automatically when prior progress exists.

**Verification:** 40 unit tests passed (`tests/onboarding.test.ts` + all 37 existing tests). Type checking, production build, and Playwright browser suite passed. See TEST_REPORT.md, RETENTION_DESIGN.md, and PLAYTEST_REPORT.md.

**Known limitations:** Hardware GPU frame rates and physical touch-device ergonomics remain unverified. R1–R3 retention checkpoints and 3C P1–P3 infrastructure remain pending.

**Remaining:** R1 dynamic objectives and bottleneck hints; R2 game feel and procedural audio; R3 achievements, offline earnings, and events; then 3C P1–P3.

**Exact next task:** Start Retention R1 by adding dynamic multi-horizon objectives, operational bottleneck hints, and richer upgrade/route forecasts.
