# Gameplay previews — recorded 2026-12-22

Two CrazyGames preview videos built from genuine 1× WebGL gameplay (Playwright screencast of the frozen dist, `marketing/frames.ts` fixtures) with the matching supplied cover as the 1s opening frame. Sequential single-worker capture; each video encoded separately with hardware H.264 (VideoToolbox). Official requirements rechecked at https://docs.crazygames.com/requirements/game-covers/ (15–20s, ≤50 MB, 16:9 and 2:3 full-frame, no bars/cursor/promo text, no sound).

| File | Resolution | Duration | FPS | Codec | Size | Audio |
|---|---|---|---|---|---|---|
| `airport-billionaire-landscape.mp4` | 1920×1080 | 18.0s | 30 | H.264 | 8,118,205 B | none |
| `airport-billionaire-portrait.mp4` | 1080×1620 | 18.0s | 30 | H.264 | 7,870,383 B | none |

Storyboard (both): cover 0–1s · starter landing 1–4s · takeoff (landscape) / taxi (portrait) 4–7s · construction crane and workers 7–10s · land expansion works 10–14s · maximum airport, both runways 14–18s. Portrait is native 1080×1620 gameplay, not a stretched landscape crop; its cover opening is the supplied 800×1200 portrait scaled to 1080×1620.

Verified with ffprobe (codec, dimensions, frame rate, duration, single video stream) and by inspecting extracted frames at 0.5s, 5s, 12s and 16.5s in both files: cover opening correct, every segment shows real moving gameplay, no black bars, cursor, debug overlay or empty frames. Limitation: SwiftShader software rendering produces a lower native frame rate that is conformed to 30fps in encode; motion is real-time 1×, not fast-forwarded. Raw capture clips were temporary and are not kept in the repo.
