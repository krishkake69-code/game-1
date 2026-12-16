# Handover · P2H (v0.3.0)

P2C–G are local commits 32eed16, da3f01e, 6411e5b, 3f74d6b, f2bfaa2. Optional v6 fields preserve older saves. Each terminal owns its bays and paid roster, with engineering shared. Dispatch snapshots retain crew in transit. The first restroom adds one arrival lane. Security pre-screens groups during servicing. Six new routes and ten projects use the existing office and missions. See BALANCE.md for measured returns and offline ceilings.

**OpenCode QA next** — On a host permitted to bind 127.0.0.1:4173 run `npm run build` and `npm run test:browser`. Preview failed here with `listen EPERM: operation not permitted 127.0.0.1:4173` before any case ran. 78 unit tests and typecheck passed. Review Concourse Works, Flight Office, Operations, Infrastructure and Roadmap on the nine viewports in tests/game.spec.ts. Confirm HUD clearance, keyboard focus, touch targets ≥44×44 and disabled states. Record frame timing, FPS and draw calls for starter and six-gate saves. Resolve any failures before P2 sign-off.

## Earlier checkpoints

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


## R2 checkpoint — signed off
Recovered the four modified rendering files. Retained the new aircraft and airport geometry, vehicles and construction effects. Connected graphics budgets, reduced motion and daylight to the render loop. The soundscape starts on user input with audio enabled. Presentation preferences use `seabrook.presentation.v1`. Existing airport saves and scheduling use the R1 implementation.

Open **Manage terminal → Sound & display**. Default is Medium, muted, fixed daylight, with the OS motion preference on first use. Low disables dynamic shadows and limits crowd rendering to 16 people. Controls confirmed on phone (390x844) via Playwright.

**Verified:** 48/48 unit tests, typecheck and production build passed. 11/11 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Audio/mute, graphics presets, reduced motion, day/night cycle, construction animations, camera transitions, settings persistence and existing save compatibility all verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**Defects:** None confirmed. No R2 code changes required; all 48 existing unit tests preserved. R3 follows below.

## R3 checkpoint · 0.3.0 — signed off
- Missions → Airport roadmap lists 21 titles across three horizons. Twenty new achievements award titles. The first-departure payout still belongs to onboarding.
- Airport v6 saves accept optional offline timestamps/pending credit, event reservations and per-flight event tags. Old saves establish an anchor on first load. Away periods of at least one minute accrue at 50% of the lower of historical net profit/sec and eligible fleet potential, capped at eight hours. Claims and ledger entries save together. Clock rollback cannot reuse credited time. Local wall-clock estimates cannot authenticate the device clock.
- Missions → Local opportunities books one event per three simulated minutes. Qualifying dispatches keep their terms through settlement. Markets need actual café/lounge sales and festival traffic uses empty seats.
- `seabrook.playtest.v1` stores aggregate counters for the last 24 local visits. No network delivery.

**Verified:** 54/54 unit tests, typecheck and production build passed. 13/13 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Achievements persistence, no-duplicate rewards, offline earning/cap/claim, invalid-clock handling, save migration, charter/demand events, bounded analytics, and all prior R0–R2 functionality verified. Desktop (1920x1080) and mobile (390x844) screenshots captured.

**Economy audit:** Offline claims at 1/2/4/8 hours ≈ $29,600 / $59,200 / $118,400 / $236,828; an 8-hour claim is ~23× starting capital and can skip major early milestones. Rate bounded by historical net profit/sec, halved, and 8-hour capped. Recommended (no economy change yet): pace the welcome-back lump sum or gate large milestone unlocks behind active play; revisit the 8-hour cap for new airports.

**Defects:** None confirmed. No R3 code changes required; all 54 existing unit tests preserved. Do not add features or start 3C P1.

## 3C P1 · 0.3.0 — signed off
Infrastructure uses the original Expansion tab's purchase confirmation and save path. Land → East apron → Harbor district unlocks the Terminal B site. Build the terminal, buy B1/B3 individually, then use Fleet to assign compatible aircraft. Facilities → Manage harbor bays opens the shared planner on B's own room array. Paid staff remain at A. The single runway applies prepaid queued orders at the first safe tick before admitting more traffic.

**Verified:** 61/61 unit tests, typecheck and production build passed. 15/15 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px. Three runway and three gate upgrade levels, visible runway extensions, aircraft compatibility, safe construction during active flights, direct 3D infrastructure selection, Harbor land purchase, Terminal B construction, independent terminal queues, six operational gates, visual clearance, no scheduling conflicts/starvation, correct expenses, $12,000 starter offline cap, preservation of accrued offline rewards, save migration, and all R0–R3 functionality verified. Before/after upgrade screenshots at desktop (1920x1080) and mobile (390x844) captured.

**Defects:** None confirmed. No P1 code changes required; all 61 existing unit tests preserved. Do not add unrelated features or start 3C P2.

## 3C P2A · 0.3.0 — signed off
Local v6 saves add reputation, settlement watermark, lifetime peak and up to 12 flight observations. Existing airports receive 20 plus twice the square root of departures (rounded down, bonus capped at 25). Legacy flights keep original demand through settlement. No offline rating updates.

**Verified:** 65/65 unit tests, typecheck and production build passed. 16/16 Playwright browser tests passed against `vite preview`. Reputation starts at 20, bounded 0-100, max 2 points/flight, four weighted real-data factors, demand modifier 97-112%, no duplicate updates, legacy manifests retained, save migration, no offline penalties, recovery from poor reputation. Operations HUD reputation badge verified on phone. HUD/touch covered by passing suite and prior audits.

**Balance audit @250 departures:** starter 61, neglected 61, six-gate 77, efficient 94. Starter and neglected tie at 61 — calculation weakness: reputation factors ignore aircraft condition, so condition=10 neglect is consequence-free. Recommend (no change without evidence): weight reliability by fleet condition so neglected fleets score lower and recovery needs facilities + maintenance.

**Defects:** None confirmed. No P2A code changes required; all 65 unit tests preserved. Do not implement P2B or new features.

## P2A reputation

Local v6 saves add reputation, settlement watermark, lifetime peak and up to 12 flight observations. Existing airports receive 20 plus twice the square root of departures (rounded down, bonus capped at 25). Legacy flights keep original demand through settlement. No offline rating updates. OpenCode next: run npm run test:browser, inspect Operations → Airport reputation, and verify desktop/phone spacing.

## P2B certifications · 0.3.0 — signed off
Tier definitions and requirement checks live in src/simulation/tiers.ts. Aircraft condition factors into reliability and maintenance restores it. The optional v6 tier field holds the highest earned certification; legacy loads evaluate available progress without cash grants; future tiers remain locked. Promotions add $1 per passenger per tier to subsequent flight service receipts. Operations reports the operating tail's condition and total clearance wait. The Missions roadmap links incomplete requirements to management screens.

**Verified:** 68/68 unit tests, typecheck and production build passed. 17/17 Playwright browser tests passed against `vite preview`. Condition affects reputation; maintenance restores reliability; reputation/demand bounds hold; five tier definitions; tiers 1-3 attainable (Domestic 21.315 min, National 57.308 min fresh), tiers 4-5 future content; no circular unlocks; no tier demotion; no duplicate certification rewards; correct $1/passenger bonus; existing saves qualify; tier signage and advancement feedback verified. All R0–R3, P1 and P2A functionality intact. Zero HUD overlaps across 9 viewports; mobile touch targets >=44x44 px.

**Defects:** None confirmed. All 68 baseline tests preserved.

## P2C–P2H · 0.3.0 — signed off
P2C facilities: security checkpoint, restrooms, restaurant, premium lounge — distinct 3D models, construction/upgrade requirements, correct costs/refunds, independent terminal benefits, no duplicate commercial revenue, accurate terminal capacity.
P2D staff: terminal-specific rosters, hiring/reassignment, real processing gains, correct payroll, no duplicate benefits, existing staff migrated, active flights uninterrupted.
P2E routes: six additional destinations, aircraft/range/runway compatibility, reputation/tier gates, accurate profit estimates, real settlement, existing routes operational, no capacity violations.
P2F progression: ten new objectives, existing achievements preserved, correct completion, no duplicate rewards, persistent progress, construction feedback, audio/reduced-motion compatible, tiers 1-3 attainable, 4-5 future.
P2G economy: all four strategies profitable, no duplicate transactions/excessive facility revenue, correct expenses, maintenance affects reputation, reputation bounded 0-100, demand 97-112%, starter offline cap $12,000, accrued rewards preserved.
P2H integration: existing save migration, new facilities/staff/routes persist, active flights/manifests/settings preserved, all R0–R3/P0/P1/P2A/P2B intact.

**Verified:** 78/78 unit tests, typecheck and production build passed. 19/19 Playwright browser tests passed against `vite preview`. Zero HUD overlaps across 9 viewports; touch targets >=44x44 px. Twelve-hour stress: 1,100 flights (184/184/183/183/183/183), 66 repairs, zero movement conflicts, zero financial discrepancies, 1,369 ms CPU. Bundle 673.14 kB raw / 188.89 kB gzip (SwiftShader software rendering — no hardware GPU measurement). Domestic 21.315 min, National 57.308 min fresh-airport progression.

**Confirmed defect fixed:** `buildMenu` was 34px at 1920x1080 (< 44px touch target) due to `.terminal button#buildMenu{min-height:33px}` overriding `#buildMenu,#details{min-height:44px}` in src/style.css; changed to `min-height:44px`. All 19 browser cases now pass. No further defects. P2 complete; P3 not started.
P3A adds optional v6 bank, sound and traffic state. Next P3B extend the apron east of the x=98 intersection. Preserve old flight clocks.
P3B uses hall/terminalId with legacy Boolean A/B selectors. Next add immigration and duty-free to Crown, then gate international dispatch and Tier 4.
P3C · Use Crown bays for immigration and duty-free. Next integrate Titan with the existing reservations and journal, keeping freight out of passenger demand.
P3D · C4/C5 can accept a Titan after heavy fit-out. The assigned route identifies its recurring job. Reserved inventory is derived from assignments and staged stock from phase ticks. Next P3E exercise natural progression, mixed stress, HUD and acceptance.
