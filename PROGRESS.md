# Project progress

**Current priority:** R3A–C implemented at 0.3.0. Browser acceptance pending. Twenty new title achievements join First Departure in the Missions roadmap. Free offline collection uses 50% sustainable operating profit, capped at eight hours. Optional charter, festival and commercial events affect qualifying dispatched flights. Local playtest history retains 24 sessions.

**Verification:** 54 unit tests, typecheck and production build passed. Existing v6 saves gain optional fields on use. Playwright could not bind its preview port. No R3 browser layout or touch measurements.

**Exact next task:** Run all 13 Playwright cases with local preview permission, then audit mobile HUD and tap targets with pending offline credit and a booked event.

**Previous priority:** Retention R2 presentation complete on `milestone-3c-infrastructure` at 0.3.0. Browser acceptance verified; R2 signed off. No defects found; no code changes required.

**Completed:** Five detailed airframes, runway and taxiway markings, upgraded hall, channel markers, phase-driven service trucks, bay construction animation, smooth camera focus, separate flight and contract payouts in departure feedback. Sound & display under Manage terminal controls procedural audio, volume, three graphics presets, reduced motion and daylight cycle.

**Decision:** Store presentation preferences separately from v6 airport progress. Effects observe simulation state and ledger entries.

**Checks:** 48/48 unit tests passed; typecheck passed; production build passed; 11/11 Playwright browser tests passed. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Audio, graphics presets, reduced motion, day/night cycle, construction animations, camera transitions, settings persistence and existing save compatibility all verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**R2 checkpoint:** Signed off at 3ca1fe3.

**Previous R1 checkpoint:** Retention R1 (R1A Active Operations, R1B Missions & Contracts, R1C Strategy & Balancing) implemented and verified on milestone-3c-infrastructure. Package version stays at 0.3.0.

**Previous R1 checkpoint:** Retention R1 (R1A Active Operations, R1B Missions & Contracts, R1C Strategy & Balancing) implemented and verified on milestone-3c-infrastructure. Package version stays at 0.3.0.

**Baseline:** Verified Retention R0 (`b934d47`) with 40 unit tests, 7 browser tests, and v5 saves.

**Completed:** Phase-linked active operations (`Prepare gate`, `Expedite baggage`, `Coordinate crew`, `Prioritize boarding`) with per-cycle anti-exploit persistence; Live Operations panel (`#opsPanel`) with bottleneck banner, 3D gate camera focus, and passenger satisfaction (`satisfaction.ts`); 15-mission tiered system (Beginner/Intermediate/Advanced) + 4 optional flight contracts (`missions.ts`) with idempotent rewards; Dealership/Staff/Concourse upgrade comparisons; and v6 save schema with v1–v5 migration.

**Decisions:** Keep all active operations optional so idle players still progress normally; cap active contracts at 1 simultaneous contract; keep existing Development Grants intact alongside the 15-mission catalog.

**Verification:** 46 unit tests passed (`tests/operations.test.ts`, `tests/missions.test.ts` + all 40 prior tests), including a 20-minute 4-strategy economy comparison. Type checking, production build, 9/9 Playwright browser tests, and 9-viewport HUD/touch audits passed. See TEST_REPORT.md and PLAYTEST_REPORT.md.
