# Project progress

**Current version:** 0.2.0, Concourse works. The Milestone 2 construction and two-gate management loop is implemented. Browser acceptance remains open.

**Playable systems:** Original airport and terminal upgrade, selectable and rotatable service bays, free relocation, demolition refunds, check-in desks, baggage belts, cafés, lounges, a four-bay pier expansion, five development grants and a purchasable second shuttle. The planner and 3D furniture share one layout. Players can inspect bays from the airfield, see passenger queues and switch flight cards while both planes operate automatically.

**Decisions:** Reserve the pedestrian aisle by construction. Each plane has a dedicated gate and exclusive runway/taxi movement. Search the fixed taxi graph at startup and reuse its splines. Saves stay on the original localStorage key and migrate to schema v2. The twenty screenshots are visual references only.

**Tests:** 14 Vitest cases passed, including legacy save migration, construction, relocation, service capacity, payouts, grant progression, graph traversal and a 30,000-tick runway contention test. Strict type checking and Vite production build passed. Playwright server startup was blocked by the sandbox. See TEST_REPORT.md.

**Known limitations:** Development is limited to the designated concourse, eight bays and two scheduled shuttles. Runtime appearance, touch usability, console health and FPS need browser verification. No blocking simulation bug is known from the test suite.

**Exact next task:** Run the three production browser smoke tests. Play a new airport through the first grant, second gate and pier on desktop and phone, then record pacing and legibility before starting Milestone 3 route economics and fleet choices.
