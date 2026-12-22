# Gameplay capture runbook

All eleven PNGs were captured and visually approved on 2026-12-22 from the frozen dist (4219ae4): `01-starter-1920x1080`, `02-developed-800x1200`, `03-maximum-1920x1080`, `04-takeoff-1920x1080`, `05a-landing-1920x1080`, `05b-taxi-1920x1080`, `06-hangar-800x800`, `07-construction-1920x1080`, `08-expansion-1920x1080`, `09-league-800x1200`, `10-overview-800x800`, plus `contact-sheet.png`. The manual runbook below still applies for retakes. Use the frozen standalone dist on a machine that allows Chromium and a local preview. From the game-1 root, close any preview on port 4173 and run the installed Playwright binary.

```sh
node_modules/.bin/playwright test -c marketing/capture.config.ts --workers=1 --max-failures=1
```

The helper opens one headed Chromium worker. Every shot gets a disposable context seeded from [frames.ts](../frames.ts). No personal profile or save is needed. It uses the existing presentation, airside, world-play and league test patterns. It pauses the game, selects High graphics, checks the rendered canvas and opens the standings only for shot 09. No HUD removal or scene edits.

1. Wait for the shot name in the terminal. Focus the game. Check daylight, shadows and a sharp frame. Leave the FPS counter off. Use the normal camera tools, drag, wheel and Q/E to compose. Keep browser zoom at 100%.
2. Close camera controls and move the pointer away from interactive objects. Leave the HUD visible. For motion, resume at 1× and time the shot to the cue below. Allow two rendered frames after repositioning.
3. Press **Shift+K** in the game to save a timestamped PNG here. Wait for “Saved” before another take. Inspect at native resolution for clipping, occlusion, incorrect timing or empty canvas. **Shift+N** advances without saving another image. Passing a capture step alone never counts as visual approval.
4. Stop with Ctrl+C if thermal pressure persists. After cooling, rerun just one shot by appending `--grep '06-hangar'` to the command, substituting its name. Use this for missed moments too. Never run two sessions together.

| Shot | Size | Framing and shutter cue |
|---|---|---|
| 01-starter | 1920×1080 | Keep the parked plane, small terminal and runway together, with water framing the island. |
| 02-developed | 800×1200 | Turn the apron along the tall axis. Wait for several clearly separated aircraft. |
| 03-maximum | 1920×1080 | Reset the camera and ease back until both runways, all three terminals and twelve gates fit. Count them before approval. |
| 04-takeoff | 1920×1080 | Frame the departure end with water ahead. Resume and capture just after liftoff with the runway still visible. |
| 05a-landing | 1920×1080 | Keep the approach end and centerline visible. Resume and catch touchdown. |
| 05b-taxi | 1920×1080 | Follow the turn toward A1. Try D four taps, S four taps and three zoom steps toward the gate. |
| 06-hangar | 800×800 | Center the bay and tow path. Resume from To hangar. Start looking around 2.4 seconds for the nose crossing the open shutter. |
| 07-construction | 1920×1080 | From default try D ×21, W ×5 and zoom in six steps. Keep the crane tip, load and workers clear of pins. |
| 08-expansion | 1920×1080 | Try D ×31, S ×6 and zoom in twice. Include both the original shoreline and active reclamation works. |
| 09-league | 800×1200 | Keep Goals → Tycoon League open. Show the player, nearest rival and gap. Scroll only if needed. |
| 10-overview | 800×800 | Fit the developed island diagonally, close all panels and leave sea around the edges. |

Keep only reviewed originals in the final selection. Record file names, build, fixture and capture date in the asset inventory when accepted. Covers go in the separate covers directory.
