# Airport Billionaire v0.4.0 · Human Playtesting Plan · 2026-12-17

## F5A-M · physical retest required

The player reported no finger rotation and oversized pop-ups covering aircraft, runway and construction in the CrazyGames mobile landscape preview. A reported reading near 90 FPS belongs to that earlier preview. No fresh physical result is available.

Retest on a phone inside the actual preview. Park a plane due for service near a paid construction site. Pan, then pinch and twist together, lift one finger, reverse direction, interrupt a drag, rotate the phone and toggle fullscreen. Check that the map stays usable, no tap or payment slips through and the fallback camera buttons work. Tap the wrench and hammer independently. Check panel scroll, the visible runway, countdown and Goals collection after returning. Record device, CSS iframe dimensions, sustained FPS and any occlusion.

## F4E-M physical acceptance · confirmed by the user for F4F · 2026-12-22

Passed. The blue plane parks correctly, the road network looks planned, and players can see cranes and workers building structures. Construction felt satisfying and gameplay remained simple and understandable. The user reported approximately 60 FPS on Apple M5 and at least 30 FPS on physical mobile. These reports close the pending checks below for the standalone candidate.

Earlier F4C3 feedback covered unaided aircraft purchases, upgrades, contextual expansion and motivation to beat the next League rival. F4F reused those observations. No new participant study, mobile model, sustained thermal trace or measured retention rate was supplied.

## F4E-L · automated acceptance passed · human retest pending · 2026-12-21

The reported blue aircraft on grass at B2 was reproduced numerically. The new [parked view](docs/f4e-l-geometry/BPARKED.png) shows concrete under the nose; rendered WebGL screenshots confirm full pad support with all gear on pavement. Automated acceptance passed (164/164 unit, 53/53 browser). Human acceptance is pending.

Ask players to follow the blue plane through pushback, request service, watch it return, then buy land and a building. Check that they can find the active crew, tell waiting from building, recognize completion and resume play on both phone orientations. Record any obstruction, clipping, unexpected camera movement or confusing timing.

## F4E · automated acceptance passed · human retest pending

Reported issues included native menu styling, lost scroll position, trees and mismatched pavement on movement paths, invisible maintenance, unclear repair timing and instant construction. F4E fixes verified via automated tests (156/156 unit, 52/52 browser): game-native selectors with stable scroll/drafts, reserved airside clearance (no trees on pavement), physical hangar lifecycle with shutter/countdown/return permission, timed construction (rooms 4 s … pave 75 s, max ≤90 s). F4D feedback is historical. No F4E human results yet — repeat the unaided exercise below on desktop and physical mobile before human acceptance.

Ask the player to change a route, gate, hangar and frequency during a flight without losing their place. Have them build a gate, find its clock and check when it becomes usable. Have them request service, let one quote expire, approve a new quote, follow the aircraft into the bay and return it after the countdown. Repeat on touch in both orientations, including fullscreen Back. Record confusion, clipping, missed taps, unexpected charges and observed device performance. No F4E human results yet.

## F4C4 · Human usability acceptance passed · 2026-12-21

F4C3 usability passed 8/8 per the supplied report. A subsequent Android report describes an airport with missing controls after entering fullscreen from Settings. No new physical results are available.

- On Android, enter and exit fullscreen three times. Rotate both ways. Check cash, reputation, pause, speed, navigation, map markers and dialogs. Cancel a service order, use Back and verify that cash and the active flight remain correct. Check Escape on desktop.
- Ask a player to find Tycoon League through Goals, name their next simulated rival, explain how to pass it and choose a map action. Check that they can find advanced finances and continue playing after first place.
- Record device, browser, orientation, airport size, preset and sustained FPS. The physical mobile target is 30+ FPS. Automated progression does not measure comprehension or enjoyment.

## F4C3 · P1 findings and pending retest

Reported after F4C2 · Children struggled with complexity, reading, extra controls, plane selection, finding service and expanding. Portrait showed a small airport, excess ocean and a horizontal color boundary.

Use a fresh save without coaching. Record time to first action, how players explain flight income, what they improve in three minutes and what they choose over ten minutes. Use separate prepared saves for a worn parked plane, a locked gate, an eligible island and an empty A2. Observe locating and servicing a plane, resuming flights, explaining a price gap, opening a gate and starting a new plane on a valid route. Record mis-taps, requests for help and words players use. Repeat on phones in both orientations. No new human results or device FPS yet.

## F4C2 · unaided exercise · results pending

Use a fresh test profile and let the player explore first. Record their first action, what they think pays for expansion, and whether they can buy or assign a plane, open a gate, find the next island, explain one lock and claim a completed goal. Record time, detours, help requested and exact comments before coaching. Repeat with an existing airport to check dismissal and recovery of tips. Inspect portrait water coverage and a landscape purchase on the actual phone. Test Back during confirmation, pinch, address-bar changes and rotation. Record physical FPS separately. Passing automated tasks cannot establish understanding.

## F4C2 · P1 findings · human retest pending

Physical mobile feedback confirmed less HUD congestion. Players still report too much reading, confusing management, difficult expansion, technical language, unclear benefits and next steps, and an administrative feel. No new ratings or task times supplied.

Inspection of archived 05059f6 captures found a narrow island in portrait and purchase prices below the visible landscape dealership area. The live screen led with eight tabs. Build repeated facility navigation and placed gate prerequisites in different categories. Upgrade, operations, goals and contracts mixed controls with statistics. Purchase confirmations already showed the cash change. Keep this and simplify the choice around it.

## F4C · unaided retest · pending

Preserve the reported P1 findings below until retested. In a fresh isolated browser context, show the airport without coaching. Record the player's stated objective at 15 seconds, first action and elapsed time, then ask what an upgrade changes at three minutes. Note whether they can follow the plane, identify earnings, find construction, close panels and continue independently. Record clarity out of five and any help required. Test a returning save separately.

On a physical phone rotate during exploration and while managing a flight. Record the visible CSS viewport, browser chrome, safe areas, any orientation message and its source if known, control reach, visible airport area and FPS. Do not count automated captures as human or device results.

## Status
F4C3 implementation verified via automated tests (39/39 browser cases, 134/134 unit cases, typecheck and build pass): map actions replace the persistent stack, portrait sheets and landscape drawers share dialogs, confirmation blocks competing Build actions, recommended mission owns its claim button, aircraft and depot picking reuse scene objects, direct 3D selection works, service marker appears on maintenance-required aircraft only, dismissed guidance does not repeat. **Human usability acceptance: PASSED** — User confirms all eight criteria: understand gameplay without instructions, purchase/select aircraft easily, recognize when aircraft need servicing, expand using contextual land markers, upgrade gates/terminals/runways without confusion, understand why upgrades are locked, play without reading lengthy descriptions, enjoy the game and want to continue.

**Physical acceptance: PASSED** — Fullscreen retains all gameplay controls; entering/exiting fullscreen repeatedly works; portrait and landscape work correctly; Tycoon League is easy to understand; player understands which rival to overtake next; finance no longer feels like a spreadsheet; competition motivates further airport expansion; mobile gameplay maintains 30+ FPS.

**Physical mobile performance acceptance remains pending unless actual measurements are documented.** Physical mobile target: 30+ FPS. Do not start F4D.

## F4C-A · P1 congestion and first-action discovery

Human report — the interface is confusing, feels congested and requires too much reading. Players struggle to identify their next action. Supplied physical mobile findings include a large header, persistent missions, guide and management cards, bulky controls, compressed landscape layout and an orientation notification.

Inspection at 74a1021 — the archived 390×844 starter capture in /tmp/opencode/f3-starter-390x844.png has roughly 50% coverage by visible group bounding boxes (including 374×160 dock, 374×52 header, 172×138 objectives, 220×92 guide, navigation, title, camera and clock). A passing button intersection check missed the space between controls. Desktop and tablet CSS leaves the dock, objective stack and three office shortcuts permanent. Short landscape moves the guide into the top row while preserving competing actions. “Fit out” refers to furnishing a bay, not a gate purchase. The first task points to a transient service control. No screen orientation lock call found in shipped source. The notification's origin is unknown. Browser recapture blocked by local listen EPERM.

Retest the first action unaided within 30 seconds, objective recognition within 15 seconds, upgrade understanding within three minutes and clarity ≥4/5. Record actual CSS dimensions, DPR, safe areas, panel occlusion, reachability and spontaneous comments. All are targets.

## F4B-A — Playtesting preparation

### Participants
- 5–10 independent players
- Mix of first-time players unfamiliar with the game and returning players
- Desktop and physical mobile users

### Sessions
- Fresh-save sessions (new airport from $10,000)
- Returning-player sessions (existing save with offline earnings)
- Minimum suggested session: 20–30 minutes

### Launch instructions (production preview, no save overwrite)
1. `npm run build && npm run preview -- --port 4173 --host 127.0.0.1`
2. Open `http://127.0.0.1:4173/` in Chrome (desktop) or Safari/Chrome (physical mobile)
3. Do not clear `localStorage`; do not overwrite the player's existing `airport-billionaire.v1` save
4. For fresh-save sessions, the tester clears the save only in their own isolated browser profile

## F4B-B — Player experience evaluation

### First 30 seconds
- Visual appeal (observed fact / opinion)
- Understanding of the game objective (observed fact / opinion)
- Discoverability of controls (observed fact / opinion)

### First 3 minutes
- Onboarding clarity (observed fact / opinion)
- First flight and meaningful reward (observed fact / opinion)
- Confusing or unnecessary actions (observed fact / opinion)

### First 10 minutes
- Upgrade decisions (observed fact / opinion)
- Financial understanding (observed fact / opinion)
- Progression and engagement (observed fact / opinion)

### First 30 minutes
- Airport expansion (observed fact / opinion)
- Repetitiveness (observed fact / opinion)
- Difficulty and pacing (observed fact / opinion)
- Motivation to continue (observed fact / opinion)

### Returning session
- Offline rewards (observed fact / opinion)
- Save persistence (observed fact / opinion)
- Motivation to return (observed fact / opinion)

## F4B-C — Physical mobile acceptance

### Manual testing instructions
- Android Chrome and iPhone Safari (if available)
- Starter, developed and maximum airports
- Low, Medium and High graphics presets
- Touch selection, pinch zoom and camera drag
- Portrait and landscape orientations
- Background/resume and save persistence

### Target
Sustained 30+ FPS where achievable.

### Record
- Actual device model
- Browser and version
- Viewport size
- Graphics preset
- Session duration
- Observed FPS

Do not substitute desktop mobile emulation for physical mobile hardware testing.

## F4B-D — Feedback collection

### Tester instructions
Each tester plays a fresh-save session (20–30 min minimum), then optionally a returning session. Complete the questionnaire below after each session.

### Session observation checklist
- [] First 30 s: visual appeal, objective understanding, control discoverability
- [ ] First 3 min: onboarding clarity, first flight, first reward, confusing actions
- [ ] First 10 min: upgrade decisions, financial understanding, progression, engagement
- [ ] First 30 min: airport expansion, repetitiveness, difficulty/pacing, motivation to continue
- [ ] Returning session: offline rewards, save persistence, motivation to return

### Performance recording table
| Tester | Device | Browser | Viewport | Preset | Duration (min) | Observed FPS | Notes |
|--------|--------|---------|----------|--------|----------------|--------------|-------|
|        |        |         |          |        |                |              |       |
|        |        |         |          |        |                |              |       |

### Feedback questionnaire
Rate each from 1 (poor) to 5 (excellent):
- Clarity of onboarding and objectives: ___ / 5
- Enjoyment: ___ / 5
- Visuals: ___ / 5
- Controls (desktop and/or mobile): ___ / 5
- Progression and pacing: ___ / 5
- Willingness to play again: ___ / 5

Open feedback:
- What did you like most?
- What was confusing or frustrating?
- What would make you keep playing?
- Reasons for quitting (if applicable)

### Bugs and defects
Report each defect with: steps to reproduce, observed behavior, expected behavior, severity.

Severity classification:
- P0: Crash, data loss or progression blocker
- P1: Major gameplay or usability problem
- P2: Minor issue
- P3: Optional polish

### Evidence separation
Separate observed facts (what the tester did and what happened) from opinions (what the tester thought or felt). Record both, but label them clearly.

## Restrictions
- Documentation and preparation only. No new gameplay features.
- No economy changes. No speculative fixes. No analytics SDK. No CrazyGames SDK.
- No advertisements. No backend. No version change. No push or merge.
- Preserve all existing tests and functionality.
- F4C baseline complete. F4C2 acceptance pending.