# Airport Billionaire v0.4.0 · Basic Launch

Use the [F5C manifest](SUBMISSION_MANIFEST.md) for file selection, hashes and pending checks. Local candidates only. No upload, publication or monetization. The [launch requirements](https://docs.crazygames.com/requirements/intro/) make the SDK optional for Basic Launch. Ads are disabled. The [Basic Launch guide](https://docs.crazygames.com/resources/basic-launch-metrics/) describes platform evaluation, including playtime, retention and conversion. No extra tracking is required.

## Packages

Paths are relative to `/Users/priyanshuattri/Desktop/game.01/game-1`. Choose the platform build after preview acceptance. Keep the standalone file as the SDK-free fallback.

| ZIP | ZIP bytes | Extracted bytes | Initial local gzip bytes |
|---|---:|---:|---:|
| `release/airport-billionaire-0.4.0-crazygames.zip` | 241,352 | 829,220 | 240,890 |
| `release/airport-billionaire-0.4.0-standalone.zip` | 240,622 | 827,638 | 240,151 |

Current SHA-256 digests

- CrazyGames — `1f8567ec09b91bd1f19456bada24f577a0e6634a54cfa4ec9bd78209604fae25`
- Standalone — `6d022f89d084bbe942c8a3ac2605ccec9d6da38612242ff2935e24f711d16e0f`

Archives are local and ignored by Git. To regenerate, run these commands from the repository root into an empty release directory. Recheck hashes after rebuilding because ZIP timestamps can change.

```sh
npm run build
npm run build:crazygames
mkdir -p release
(cd dist && zip -q -X -9 ../release/airport-billionaire-0.4.0-standalone.zip index.html THREE-LICENSE.txt assets/*.js assets/*.css)
(cd dist-crazygames && zip -q -X -9 ../release/airport-billionaire-0.4.0-crazygames.zip index.html THREE-LICENSE.txt assets/*.js assets/*.css)
```

Both ZIPs contain index.html at the root, one stylesheet, two JS modules and the Three.js MIT notice. Relative paths support nested hosting. Serve through HTTPS or localhost with WebGL 2. The platform build alone requests [HTML5 SDK v3](https://docs.crazygames.com/sdk/intro/) from sdk.crazygames.com. The CDN transfer is outside the ZIP totals.

The [technical limits](https://docs.crazygames.com/requirements/technical/) are 1,500 files, 250 MB total and 50 MB initial, with 20 MB initial for mobile homepage consideration. Without SDK the whole package counts toward the initial limit. With SDK measure through the first gameplay start and check actual load time in preview.

## Portal handoff

1. After release authorization, sign into the [Developer Portal](https://developer.crazygames.com/) and start a game submission. Use Airport Billionaire, HTML5, Basic Launch and single player. Upload **one** ZIP as game files. If the portal asks for files instead, extract and select the contents together, preserving assets/ and the root index.html.
2. Declare desktop and mobile support, portrait and landscape, and the controls below. Select SDK usage to match the archive. Leave SDK Data Module saving, accounts and advertising disabled. Describe progress as local to this browser and origin. Existing saves on another host do not transfer automatically.
3. Supply the description, controls, author and rights information. Matching 1920×1080, 800×1200 and 800×800 covers are supplied and verified in `marketing/covers/`, and both 18-second previews (1920×1080 landscape, native 1080×1620 portrait, 30fps H.264, no audio, under 8.2 MB) are recorded in `marketing/trailers/` per the [cover guidelines](https://docs.crazygames.com/requirements/game-covers/). Store media is separate from the game ZIP.
4. Run the portal preview and QA tool in a disposable profile. Check network requests, first playable frame, viewport resizing, touch, audio, fullscreen permission, one flight, construction, servicing, reload and offline claim. Test Chrome and Edge, mobile browsers and low-memory devices. Inspect errors and rejected requests.
5. For the SDK version verify the sequence below with the real host. If the integration causes delays or missing events, use the standalone ZIP with SDK integration off and repeat preview. Do not submit for review until the owner approves the final package and metadata.

## Description draft

Grow Seabrook Airfield from a coastal runway into a global airport. Watch planes land, earn cash from departures and decide what to build next. Add gates, expand the island and send bigger planes to new destinations. Keep your fleet in shape, deliver cargo and race six fictional airlines to the top of the Tycoon League.

## Controls

- Click or tap a plane, building or floating action. Use Build, Planes and Goals for more choices. Flights earn cash automatically.
- Desktop — drag to pan, wheel to zoom, WASD or arrows to move, Q/E to rotate, Escape to close a panel.
- Mobile — drag with one finger, pinch to zoom or twist two fingers to turn. Tap an icon for details. Camera tools turn or reset the view. Collect offline earnings in Goals on phones. Use pause, speed and the settings gear for sound, graphics and supported fullscreen.

## Lifecycle and QA

The [Game module](https://docs.crazygames.com/sdk/game/) receives loadingStart after initialization, before world creation, and loadingStop on the first successful draw. gameplayStart waits until play is available. Explicit pause, Settings and the blocking welcome-back dialog suspend that signal until all breaks clear. Management actions are play. Tab focus alone produces no SDK events. Host mute takes precedence without changing saved audio preferences.

Only local and crazygames environments may use game methods. The SDK has a three-second combined script and initialization budget. Missing, failed, disabled or late initialization leaves this session in local play. Local tests use a stub for the SDK contract. They cannot validate the portal handshake.

### Basic Launch checklist

- [x] TypeScript, both builds, 179 unit tests, ZIP integrity and relative references passed. No credentials found by targeted scans. Standalone contains no SDK references.
- [x] No player login, ads, external analytics, backend, sitelock or new storage layer. Local saves and existing simulation remain in place.
- [x] F5A-M passed 57/57 standalone and 8/8 platform browser tests at 4202724 with a simulated SDK.
- [x] Owner confirmed [physical mobile acceptance](PLAYTEST.md) including portrait, landscape, fullscreen and 30+ FPS.
- [ ] Check Firefox and Safari separately. The Firefox probe failed to launch and WebKit was unavailable.
- [ ] Verify live portal SDK handshake, lifecycle events, load time, mute override and remaining portal checks. **Holiday submission pause until 10 January 2027.**
- [ ] Provide the separate store media, review rights and obtain submission approval.

```sh
npm run test:browser -- --workers=1
npm run test:platform
npm run test:browser -- --workers=1 --browser=firefox tests/embed.spec.ts
```

The platform script sets one worker and starts its own preview. Discovery now lists 57 standalone and eight platform checks including iframe gestures and short landscape layouts. See [test report](TEST_REPORT.md) for scope.

## Future Full Launch

Full Launch requires platform selection and full QA. Recheck mandatory SDK gameplay events and host mute against current requirements. Review [account integration](https://docs.crazygames.com/requirements/account-integration/) and choose an approved progress solution. For the [Data module](https://docs.crazygames.com/sdk/data/), enable its portal setting, wait for initialization, use it for both guests and signed-in players, and plan validated one-time migration, account changes, conflict recovery and idempotent offline claims. Keep standalone local saving independent. No cloud migration in this build.

Only after separate authorization, review official ad placement rules, test blocked or unavailable ads, and restore gameplay and sound correctly. Keep all ad calls out of Basic Launch.
