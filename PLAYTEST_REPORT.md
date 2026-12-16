# Playtest Report · Retention R0 (v0.3.0)

**Date:** 2026-12-15 · **Environment:** Apple Silicon M5, macOS, Node v22.14.0, Chromium (SwiftShader WebGL)

## Before vs. After First-Session Pacing

| Metric | Baseline (v0.3.0 QA) | R0 Checkpoint |
|---|---|---|
| First meaningful interaction | ~56 s (passive wait for payout unless user guesses `Build concourse`) | **< 15 s** (contextual `GUIDE 1/6` + `Boost service` on arrival + `2×` prompt) |
| First payout | `55.9 s` (`1×`, `$1,260` net) | `55.9 s` idle / **~54 s** with `Boost service` + `+$150` & `+$250` claimable guide bonuses |
| Expansion discoverability | Buried in `Flight office` tab 6 (`Expansion`) | Dedicated `Expand ↗` HUD button + affordability dot badge (`data-badge`) |
| Terminal upgrade clarity | Text-only description | Explicit `2 → 4 arriving / 2 → 4 boarding per sec` preview |
| Onboarding persistence | None | Schema `v5` with Skip, Replay (`?`), idempotent rewards, and `First Departure` achievement |

## Multi-Viewport Verification
- **Desktop (`1920×1080`, `1440×900`, `1366×768`, `1280×720`):** 0 clipped elements, 0 HUD overlaps, 0 console/page errors.
- **Mobile (`390×844`, `360×800`, `412×915`, `844×390`, `800×360`):** 0 clipped elements, 0 HUD overlaps (resolved via `.leftHud` flow stack and side-by-side landscape `Expand` / `Flight office`).
- **Remaining:** Hardware GPU FPS and physical mobile touch-device ergonomics await real-device testing.

## Retention R1 Verification (2026-12-15)
- **20-minute 4-strategy simulation (`tests/missions.test.ts`):** Staff (`$24,234`, 22 flights), Commercial (`$32,038`, 16 flights), Fleet (`$34,692`, 25 flights), and Route/Falcon (`$29,603`, 15 flights) are all profitable and distinct.
- **Multi-viewport HUD & touch audit (`qa_r1_fixed.json`):** `0` clipped elements, `0` HUD overlaps across all 9 viewports (`1920×1080` to `800×360`), and `0` touch targets `< 44×44 px` on `390×844`.
