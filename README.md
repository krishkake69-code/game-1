# Airport Billionaire

**Build. Fly. Expand.** Manage Seabrook Airfield, a miniature coastal airport. Watch the Regional Sparrow arrive from Greenfield, unload passengers, board its return flight and take off. Open **Manage terminal** to buy a second processing lane.

## East apron · Milestone 3C development branch

Open **Flight office → Expansion**. With B2 open and the original terminal at level 2, reclaim the east apron for $12,000. Build A2 or A3, then assign a compatible hangared aircraft in **Fleet**. Use **View site in 3D** to inspect the parcel and the gate button on the flight card to cycle through operational stands.

This branch implements the four-gate P0 checkpoint. Its save schema is v4. Released v0.3 saves migrate automatically. The v0.4 release, additional terminals and airport tiers are pending.

## Flight office

Open **Flight office** on the airfield. **Dealership** previews five airframes. Purchased aircraft arrive in the hangar. In **Fleet**, select an aircraft and apply a gate, route and layover. To replace an operating aircraft, ground it, let its current rotation finish, then assign it to **Hangar** to release its stand. The founding Sparrow remains available for recovery.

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

Open the address printed by Vite. Drag to pan, scroll or pinch to zoom, use Q/E to rotate and WASD or arrows to pan. Touch controls also provide zoom, rotation and camera reset. Click the terminal or use its management button. The top-right controls pause the simulation or switch between 1× and 2× speed.

## Build and verify

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

For browser checks, install Chromium with `npx playwright install chromium`, build, then run `npm run test:browser`. Playwright starts the production preview. Deploy the contents of `dist/` together on a static HTTP host. Local saves are scoped to the browser and origin.

The released v0.3 baseline has two gates. This development branch supports four. See PROGRESS.md and TEST_REPORT.md for acceptance status. CrazyGames integration and submission packaging belong to Milestone 5.
