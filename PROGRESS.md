# Project progress

**Current priority:** Retention R1 (R1A Active Operations, R1B Missions & Contracts, R1C Strategy & Balancing) implemented and verified on milestone-3c-infrastructure. Package version stays at 0.3.0.

**Baseline:** Verified Retention R0 (`b934d47`) with 40 unit tests, 7 browser tests, and v5 saves.

**Completed:** Phase-linked active operations (`Prepare gate`, `Expedite baggage`, `Coordinate crew`, `Prioritize boarding`) with per-cycle anti-exploit persistence; Live Operations panel (`#opsPanel`) with bottleneck banner, 3D gate camera focus, and passenger satisfaction (`satisfaction.ts`); 15-mission tiered system (Beginner/Intermediate/Advanced) + 4 optional flight contracts (`missions.ts`) with idempotent rewards; Dealership/Staff/Concourse upgrade comparisons; and v6 save schema with v1–v5 migration.

**Decisions:** Keep all active operations optional so idle players still progress normally; cap active contracts at 1 simultaneous contract; keep existing Development Grants intact alongside the 15-mission catalog.

**Verification:** 46 unit tests passed (`tests/operations.test.ts`, `tests/missions.test.ts` + all 40 prior tests), including a 20-minute 4-strategy economy comparison. Type checking, production build, 9/9 Playwright browser tests, and 9-viewport HUD/touch audits passed. See TEST_REPORT.md and PLAYTEST_REPORT.md.

**Known limitations:** Hardware GPU frame rates and physical touch-device ergonomics remain unverified. R2–R3 retention checkpoints and 3C P1–P3 infrastructure remain pending.

**Remaining:** R2 game feel and procedural audio; R3 achievements, offline earnings, and events; then 3C P1–P3.

**Exact next task:** Start Retention R2 by adding lightweight procedural Web Audio (with volume/mute controls), construction/revenue polish, and airport visual liveliness.
