# Airport Billionaire v0.4.0 · Human Playtesting Plan · 2026-12-17

## Status
Preparation complete. Human playtesting acceptance pending until actual tester feedback is supplied. Do not invent testers, feedback, retention statistics or physical-device measurements.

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
- F4C not started.