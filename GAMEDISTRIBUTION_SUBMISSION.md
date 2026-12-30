# Airport Billionaire v0.4.0 · GameDistribution Submission

Production GameDistribution HTML5 SDK integration built on branch `platform/gamedistribution` from `milestone-3c-infrastructure` (`2099fb1`). Local release candidate only — no external upload or submission performed.

## Release Package

Paths are relative to `/Users/priyanshuattri/Desktop/game.01/game-1`. Existing standalone and CrazyGames release archives remain frozen and untouched.

| Target | ZIP path | ZIP bytes | Extracted bytes | Initial local gzip bytes | SHA-256 |
|---|---|---:|---:|---:|---|
| GameDistribution | `release/airport-billionaire-0.4.0-gamedistribution.zip` | 244,350 | 838,682 | 243,356 | `e1d261f27f79cd1cc021f13822671d7a7755e554a6963aa2c3d7ec3bb3195e50` |
| CrazyGames (frozen) | `release/airport-billionaire-0.4.0-crazygames.zip` | 241,352 | 829,220 | 240,890 | `1f8567ec09b91bd1f19456bada24f577a0e6634a54cfa4ec9bd78209604fae25` |
| Standalone (frozen) | `release/airport-billionaire-0.4.0-standalone.zip` | 240,622 | 827,638 | 240,151 | `6d022f89d084bbe942c8a3ac2605ccec9d6da38612242ff2935e24f711d16e0f` |

### Archive Contents (`airport-billionaire-0.4.0-gamedistribution.zip`)

| File | Raw bytes | Gzip bytes |
|---|---:|---:|
| `index.html` | 9,751 | 3,113 |
| `THREE-LICENSE.txt` | 1,081 | 661 |
| `assets/index-D1jr8Gv_.js` | 262,632 | 98,298 |
| `assets/three-CIXAes8j.js` | 505,475 | 128,151 |
| `assets/index-DJqjSW7a.css` | 59,743 | 13,794 |

- `index.html` at archive root with relative `./assets/...` paths.
- Three.js MIT license (`THREE-LICENSE.txt`) included.
- Zero CrazyGames SDK references, zero development dependencies, zero source files.
- Reproducible build command:

```sh
npm run build:gamedistribution
mkdir -p release
(cd dist-gamedistribution && zip -q -X -9 ../release/airport-billionaire-0.4.0-gamedistribution.zip index.html THREE-LICENSE.txt assets/*.js assets/*.css)
```

## SDK Configuration

- **Official SDK**: [GameDistribution/GD-HTML5](https://github.com/GameDistribution/GD-HTML5)
- **Official HTTPS CDN**: `https://html5.api.gamedistribution.com/main.min.js` (loaded once via `#gamedistribution-jssdk`)
- **Game ID**: `a30fb61e96a74e94a2c185f7fb29a056`
- **Production Debug Mode**: Disabled (`window.GD_OPTIONS.debug = false`, verified minified as `debug:!1`)
- **Platform Isolation**: Activated strictly when `import.meta.env.MODE === 'gamedistribution'`. Rollup tree-shakes `gamedistribution.ts` completely out of `dist/` and `dist-crazygames/`, and tree-shakes `crazygames.ts` completely out of `dist-gamedistribution/`.
- **Handled Events**:
  - `SDK_READY` — enables optional rewarded ad UI and preloads rewarded inventory (`gdsdk.preloadAd('rewarded')`).
  - `SDK_ERROR` — settles any active ad request without granting rewards, restores pause/audio state, and degrades gracefully.
  - `SDK_GAME_PAUSE` — pauses simulation (`adPaused`), persists save, sets `#game` `inert` (blocking input, purchases, and camera keys/gestures), mutes master gain and suspends `AudioContext`.
  - `SDK_GAME_START` — clears `adPaused` (preserving manual `paused`), refreshes `offline.anchor` via `markTime(s, Date.now())` so ad duration never generates offline earnings, removes `inert`, resets frame delta, and restores prior audio state without altering saved audio preferences.
  - `SDK_REWARDED_WATCH_COMPLETE` — triggers the pending reward callback strictly once per active rewarded ad request; ignores duplicate or out-of-band events.
  - `SDK_GDPR_TRACKING`, `SDK_GDPR_TARGETING`, `SDK_GDPR_THIRD_PARTY` — tracked cleanly in adapter privacy state; Airport Billionaire performs no independent ad tracking.

## Advertisement Placements

1. **Pre-Roll (`gdsdk.showAd()`)**:
   - Triggered once on user-initiated click/tap of `#gdPlayBtn` (**Play** for fresh saves, **Continue** for returning saves) on the Seabrook Airfield entry dialog (`#gdStart`) rendered over the live 3D airfield.
   - Returning players' away time is accrued before pre-roll so pre-roll playback neither wipes legitimate offline earnings nor adds ad duration as away time.
2. **Mid-Roll (`gdsdk.showAd()`)**:
   - Triggered only at natural non-gameplay transitions after tutorial/onboarding completion (`s.onboarding.done`), subject to both a 180-second client cooldown (`GD_MIDROLL_COOLDOWN_MS`) and the GD SDK's own frequency controls:
     - Closing Goals (`#missionsPanel`) or Tycoon League (`#office[data-league]`) after a session progression milestone (tier advancement, goal/grant claim, or rival overtake).
     - Closing Welcome Back (`#awayPanel`) after standard (1×) offline earnings collection when no recent ad has played.
   - Never interrupts active gameplay, camera gestures, purchases, aircraft servicing, or tutorial objectives. No banners or forced loops.
3. **Optional Rewarded Ad #1 — Double Eligible Offline Earnings (`gdsdk.showAd('rewarded')`)**:
   - Shown inside `#awayPanel` alongside the free `Collect earnings · +$X` button only when `gd.isReady()` and `s.offline.pending > 0`.
   - Clearly labeled before watching (`Watch ad · Collect 2× (+$2X)` + helper note).
   - Granted strictly once via `collectAway(s, 2)` on `SDK_REWARDED_WATCH_COMPLETE`; skipped, failed, or unavailable ads preserve the original 1× payout intact.
4. **Optional Rewarded Ad #2 — Limited Construction Acceleration (`gdsdk.showAd('rewarded')`)**:
   - Shown contextually on active construction cards in Build/Cargo (`#office`) and Terminal A (`#panel`) only when `gd.isReady()`, remaining time ≥ 5s (`BUILD_ACCEL_MIN_TICKS = 50`), and the job has not already been accelerated once.
   - Clearly labeled before watching (`Watch ad · Speed up −25s` or `Watch ad · Finish now (−Xs)` + helper note).
   - Reduces `job.left` by up to 250 ticks (25s), clamped to `>= 1` tick so `validBuilding(s)`, save compatibility, and airside traffic safety (`blocked(s, id)`) remain intact, and cannot be used twice on the same job.

## Changed Files

- `src/platform/gamedistribution.ts` — GameDistribution HTML5 SDK adapter, event deduplication, GDPR callbacks, cooldown, and failure recovery.
- `src/platform/sound.ts` — hard `AudioContext.suspend()`/`resume()` handling on `active(false/true)` for reliable ad muting and restoration.
- `src/simulation/offline.ts` — optional `multiplier: 1 | 2 = 1` support on `collectAway` with integer bounds and duplicate protection.
- `src/simulation/building.ts` — pure `canAccelerateBuild` and `accelerateBuild` helpers (`BUILD_ACCEL_TICKS = 250`, `BUILD_ACCEL_MIN_TICKS = 50`).
- `src/rendering/world.ts` — keyboard camera guard while `#game` is `inert` during ads.
- `src/ui/office.ts` — optional GameDistribution-only construction acceleration button hook on active build cards.
- `src/main.ts` — GameDistribution mode bootstrap, `#gdStart` Play/Continue pre-roll, ad pause/resume/audio/offline-anchor lifecycle, mid-roll transition hooks, and both rewarded ad flows.
- `index.html`, `src/play.css` — hidden-by-default GD entry dialog and optional rewarded button/note styling matching Seabrook's palette and ≥44px touch targets.
- `package.json`, `.gitignore`, `playwright.gamedistribution.config.ts` — `build:gamedistribution` and `test:gd` scripts, ignored `dist-gamedistribution/`.
- `tests/gamedistribution.test.ts`, `tests/gamedistribution.integration.ts` — unit and Playwright browser test suites for GameDistribution.

## Portal Testing Instructions

1. Sign into the **GameDistribution Developer Portal**, open the existing Airport Billionaire entry (`a30fb61e96a74e94a2c185f7fb29a056`), and upload `release/airport-billionaire-0.4.0-gamedistribution.zip` to the portal test/QA environment (do not submit publicly until QA passes).
2. Run the GameDistribution QA tool / test harness over HTTPS on desktop and physical mobile (Android Chrome + iOS Safari):
   - Verify `SDK_READY` fires and real **pre-roll** plays on clicking **Play** / **Continue**.
   - Verify simulation, aircraft animations, construction timers, and all audio pause/mute during real video ads and resume cleanly afterward (including verifying manual pause stays paused).
   - Confirm no IMA compositor artifact appears under HTTPS portal framing (on local `http://127.0.0.1`, Google IMA's cross-origin bridge emitted an untrusted-origin COOP warning and a 300×150 dark video layer after `com.gdsdk.ad.error`; verify clean fullscreen ad dismissal inside the real HTTPS GD portal).
   - Verify real **rewarded ad** completion doubles offline earnings once and accelerates an active construction job once; verify closing/skipping early awards nothing and preserves normal progression.
   - Verify **mid-roll** triggers only after onboarding completion on a progression summary close after the 3-minute cooldown.
   - Verify portrait, landscape, touch gestures, fullscreen, save persistence across reload, and physical mobile ≥30 FPS.
   - Test with an ad blocker enabled to confirm graceful fallback with rewarded buttons hidden.

## Release Checklist

- [x] Separate `platform/gamedistribution` branch created from clean `milestone-3c-infrastructure`.
- [x] Strict 3-target platform isolation verified (Standalone, CrazyGames, GameDistribution).
- [x] Frozen standalone and CrazyGames ZIP checksums verified unchanged.
- [x] `window.GD_OPTIONS` configured with exact Game ID `a30fb61e96a74e94a2c185f7fb29a056`, `debug: false`, and official HTTPS CDN loaded once.
- [x] `npm run typecheck`, all three production builds, 185/185 unit tests (179 baseline + 6 GD), 57/57 standalone browser tests, 8/8 CrazyGames platform tests, and 6/6 GD browser tests passed sequentially (1 worker).
- [x] Live browser inspection completed across Desktop (1280×720, 60 FPS), Mobile Portrait (390×844), and Mobile Landscape (844×390); zero app console/page errors.
- [x] `release/airport-billionaire-0.4.0-gamedistribution.zip` created and validated (CRC, 5 files, relative paths, license, isolation, SHA-256).
- [ ] Real GameDistribution portal QA over HTTPS (live pre-roll, mid-roll, rewarded fill/skip/complete, GDPR dialog, IMA dismissal, and portal approval).
- [ ] Physical mobile device re-verification (Android/iOS real touch, fullscreen, audio restore after real video ads, and ≥30 FPS) — not claimed from browser emulation.
- [ ] Separate owner authorization before portal upload or publication.
