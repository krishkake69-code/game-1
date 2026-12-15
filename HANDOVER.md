# Handover · Milestone 3C P0 (v0.3.0)

## Branch and Checkpoint
- **Branch:** `milestone-3c-infrastructure`
- **Version:** `0.3.0`
- **Scope:** QA bug-fix checkpoint on top of `de08584` (no P1 features added).

## Changes Included
1. **Mobile touch targets (`src/style.css`):** Increased `#officeOpen`, `.clock button`, `.maptools button`, `#switchFlight`, `#buildMenu`, and `#details` to `>= 44×44 px` on mobile viewports (`@media(max-width:680px)` and base `.clock/.maptools`), and adjusted `.maptools` / `#notice` bottom offset (`172px`) to clear the dock.
2. **Mobile landscape HUD clearance (`src/style.css`):** Adjusted `.objective` `top` from `111px` to `118px` under `@media(max-height:520px)` to eliminate the 2 px overlap with `.location` at `844×390` and `800×360`.
3. **Flight Office journal refresh (`src/ui/office.ts`):** Included `s.book.recent[0]?.at` and `s.book.recent[0]?.label` in `refresh()`'s cache `key` so `$0` maintenance completions update the Finance journal even when it is at its 40-entry cap.
4. **Vendor chunk splitting (`vite.config.ts`):** Split `three` into a dedicated Rollup `manualChunks` vendor bundle (`73.34 kB` app JS vs `503.22 kB` `three` core).

## Verification
- `npm test`: 37/37 passed.
- `npm run typecheck`: Passed (0 errors).
- `npm run build`: Passed (note: `three` core alone is `503.22 kB` minified / `128.71 kB` gzipped, so Vite's default 500 kB advisory still appears for the `three` vendor chunk).
- `npm run test:browser`: 6/6 Playwright tests passed.
- Browser layout/touch verification: 0 overlaps, 0 clipped elements, 0 touch targets `< 44×44 px` on `390×844`.

## Remaining Notes & Next Task
- Hardware GPU FPS and physical mobile touch ergonomics remain unverified (browser tests ran in headless Chromium with SwiftShader).
- **Exact next task:** Begin Milestone 3C P1 (second terminal with independent processing queue) on `milestone-3c-infrastructure`.
