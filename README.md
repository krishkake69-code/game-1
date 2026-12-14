# Airport Billionaire

**Build. Fly. Expand.** Manage Seabrook Airfield, a miniature coastal airport. Watch the Regional Sparrow arrive from Greenfield, unload passengers, board its return flight and take off. Open **Manage terminal** to buy a second processing lane.

## Concourse works · v0.2.0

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

Version 0.2 is a standalone two-gate management game. See PROGRESS.md and TEST_REPORT.md for acceptance status. CrazyGames integration and submission packaging belong to Milestone 5.
