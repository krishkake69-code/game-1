# Project conventions

Read PROGRESS.md and TASKS.md before choosing work. Inspect current changes and preserve user files. Implement one requested milestone at a time. Commit only project files and never push without permission.

Use strict TypeScript, Vite and Three.js with WebGL 2. Keep the deterministic 100 ms simulation free of DOM, storage, Three.js and wall-clock reads. Rendering consumes state and the fractional tick. Centralize prices and processing rates in the simulation. Validate persisted state at the storage boundary. Add migration tests before changing the save schema.

Use locally generated geometry, shared materials, instancing and bounded pools. Cap device pixel ratio and suspend background rendering. Budget under 10 MB initial transfer. Desktop 60 FPS and mobile 30 FPS are measurement targets. Keep economy independent of drawn agents. Record new asset provenance in ASSET_LICENSES.md.

Run Vitest, type checking and the production build after each milestone. Run Playwright against built assets and visually inspect desktop and touch layouts when the environment supports them. Record results, blocked checks, decisions and the exact next task in PROGRESS.md, TASKS.md and TEST_REPORT.md.

For infrastructure work, define stand IDs and poses in src/config/airfield.ts. Use the built-stand and flight-clock lookups for scheduling, finance and rendering. Preserve the legacy A1/B2 save fields and test a mid-flight migration when extending the schema. Keep package version 0.3.0 during partial 3C checkpoints.
