# Project progress

**Current priority:** Milestone 3C P0 implemented and browser-verified on milestone-3c-infrastructure (QA bug-fix checkpoint). Package version stays at 0.3.0 until full milestone completion.

**Baseline:** Verified clean main and GitHub main at 825924c. Five models, six routes, two gates, eight facility bays, one runway, four staff roles and schema v3 were present. All 30 prior tests passed.

**Completed:** Buy the east apron and two individually priced stands, assign separate aircraft, inspect the new coastline and cycle through four flight cards. Weighted taxi routing, shared movement exclusion, rotating admission, dynamic aircraft views, expanded camera bounds, incremental stand expenses and v4 save validation are connected to normal gameplay. Legacy A1/B2 positions, original B2 package and backup saves are preserved.

**Decisions:** Keep one conservative reservation covering the runway and connected taxiways. Keep one terminal for P0. Preserve existing clock fields behind the stand registry so in-flight v3 saves resume without remapping. Purchased districts and aircraft models are created as needed.

**Verification:** 37 unit tests passed. Type checking, production build (with `three` split into a vendor chunk), and all 6 Playwright browser smoke cases passed against `vite preview`. Mobile touch targets (`>=44x44` px), landscape HUD clearance (`844x390`, `800x360`), and `office.ts` journal refresh key were verified. See TEST_REPORT.md and HANDOVER.md.

**Known limitations:** Hardware GPU frame rates and physical touch-device ergonomics remain unverified (browser tests ran in headless Chromium with SwiftShader). Only Terminal A, the original runway, four gates and the eight existing bays operate in this checkpoint.

**Remaining:** P1 multi-terminal processing, construction and runway extension; P2 reputation, tiers, facilities, staffing allocation and progression; P3 second runway, twelve gates and cargo.

**Exact next task:** Start 3C P1 by giving a purchasable second terminal its own processing queue and verifying that passengers at separate terminals advance independently.
