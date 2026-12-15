# Project progress

**Current milestone:** 3B fleet management and economy, version 0.3.0. P0 simulation, P1 management panels and P2 staffing, maintenance and tuning are implemented. Browser acceptance is pending.

**Baseline:** Local main and GitHub main matched e445ef1 at the start. All 14 existing tests passed. Routes were fixed to gates and flight settlement was a flat award.

**Completed:** Five purchasable, geometrically distinct aircraft models, hangar and gate assignments, six routes, route suspension, frequency selection, grounding, resale, funded maintenance, four staff roles, itemized flight receipts, finance chart, tiered infrastructure requirements and bounded transaction history. Existing construction, grants and camera controls remain available. Schema v3 migrates v1/v2 and keeps a previous valid save.

**Decisions:** Two active gates share one movement area. Spare aircraft stay in the hangar. Revenue uses the smaller of seats and demand. Staff costs accrue per dispatched rotation. Capital transactions and grants affect treasury separately from operating profit. Protecting the founding aircraft keeps a free recovery path. Use the existing Three.js renderer for locally generated portraits.

**Test results:** 30 Vitest cases passed, strict type checking passed and the relative-path production build succeeded. A 24-hour simulation completed 1,519 departures without overlapping movement reservations. The revised Falcon reached service at 9:48 in the tested strategy. Full details are in TEST_REPORT.md and BALANCE.md.

**Known limitations:** Playwright could not start its server in this sandbox. Real-device performance, visual quality, touch ergonomics and human pacing remain unverified. The airport supports two concurrent aircraft and a bounded hangar. Historical receipts start with v3.

**Exact next task:** Run the five Playwright production smoke tests on a machine with loopback and Chromium access. On a touch device, replace the B2 shuttle with a Falcon, observe its complete rotation and verify the receipt and maintenance interaction. Record frame times with both gates active.
