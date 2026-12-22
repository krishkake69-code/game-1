# Airport Billionaire

**Build. Fly. Expand.** Manage Seabrook Airfield, a miniature coastal airport. Watch the Regional Sparrow arrive from Greenfield, unload passengers, board its return flight and take off. Open **Manage terminal** to buy a second processing lane.

## 0.4.0 · Internal release candidate

Open **Flight office → Expansion**. With B2 open and the original terminal at level 2, reclaim the east apron for $12,000. Build A2 or A3, then assign a compatible hangared aircraft in **Fleet**. Use **View site in 3D** to inspect the parcel and the gate button on the flight card to cycle through operational stands.

Open Harbor, then work through **Missions → Airport Roadmap**. National certification enables Sound Bank. Reclaim it, build the parallel runway and buy the Crown apron. Open Terminal C, fit a heavy stand and build immigration desks. International certification opens five overseas routes and duty-free sales.

For freight, reclaim the logistics district, build C4 or C5 and upgrade it to heavy. Use **Flight office → Cargo** to build a warehouse. Buy a Titan, choose a cargo stand and assign a recurring contract. Each completed rotation pays once. Ground the Titan to change assignments. Global certification leaves the airport running.

Local saves from v1–6 migrate automatically. The extended v6 format keeps active flights, assignments, pending offline cash, history and earned certifications. The previous valid save remains the recovery copy. Avoid opening a developed airport in older builds.

## Flight office

Open **Flight office** on the airfield. **Dealership** previews six airframes. Purchased aircraft arrive in the hangar. In **Fleet**, select an aircraft and apply a gate, route and layover. To replace an operating aircraft, ground it, let its current rotation finish, then assign it to **Hangar** to release its stand. The founding Sparrow remains available for recovery.

**Routes** shows range, demand, fare, unlock requirements and forecast net for the selected aircraft. Suspending a route holds its next dispatch. **Staff** lets you hire or dismiss specialists. Each flight takes a roster at dispatch. **Finance** lists operating totals, route and aircraft profit and expandable receipts in the cash journal.

Condition falls with completed flights. Book maintenance from Fleet. The aircraft finishes any active flight, spends simulation time in the shop, then waits for you to resume its schedule. Older airports retain their cash, layout and mid-flight progress on migration.

## Concourse works

Open **Build concourse**, select an empty bay and choose a facility. Check-in desks and baggage belts shorten different passenger stages. Cafés and lounges increase each flight receipt. Claim development grants from the airfield HUD. After one departure, open Gate B2 for the Lakeside shuttle. Fit out two bays to unlock the east pier purchase.

The planner supports rotation, relocation, demolition with a half-price refund, and a **View in 3D** camera. Tap a waterfront bay to return to its plan. Previously saved airports migrate on load.

## Run locally

Use Node 22 and a WebGL 2 browser.

```sh
npm install
npm run dev
```

Open the address printed by Vite. Drag to pan, scroll or pinch to zoom, and twist two fingers to turn the airport. Use Q/E to rotate and WASD or arrows to pan. Camera controls also provide zoom, left/right rotation and reset. On phones, tap a pin for details and open Goals for offline earnings. Click the terminal or use its management button. The top-right controls pause the simulation or switch between 1× and 2× speed.

## Build and verify

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

For browser checks, install Chromium with `npx playwright install chromium`, build, then run `npm run test:browser -- --workers=1` to limit host load. Playwright starts the production preview. Deploy the contents of `dist/` together on a static HTTP host. Local saves are scoped to the browser and origin.

F4F standalone v0.4.0 is accepted and frozen. See [release notes](RELEASE_NOTES.md), [handover](HANDOVER.md) and [test report](TEST_REPORT.md). No SDK, ads or backend are required.
