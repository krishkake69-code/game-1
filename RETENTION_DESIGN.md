# Retention & Engagement Design (R0–R3)

## First-15-Minute Audit Findings (v0.3.0 Baseline)

Playtesting the v0.3.0 build revealed five primary barriers to first-session enjoyment:
1. **Unexplained opening 60 seconds:** New players start with an approaching Regional Sparrow and a static grant box (`Fit out your first bay · 0/1`), with no explanation of what the plane is doing, why `Manage terminal` matters, or how to speed up turnaround.
2. **Hidden Expansion & Fleet systems:** `East apron` and stands `A2`/`A3` are buried in `Flight office → Expansion` (tab 6), and there is no HUD indicator when Gate B2, Terminal Lv.2, or new aircraft/routes become affordable.
3. **Zero active turnaround agency:** While an aircraft is disembarking, servicing, or boarding, the player has no optional operational interaction on the flight card.
4. **Missing milestone celebration:** Completing the first departure only shows a brief `+1,260` marker without a persistent achievement or guided next step.
5. **Unclear upgrade impact:** Terminal Management explains doubling lanes in prose rather than showing `2 → 4 pax/sec` directly before purchase.

## Phased Retention Roadmap

- **R0 — First Impression & Onboarding (Current Checkpoint):**
  - Contextual 6-step interactive onboarding bar with **Skip** and **Replay (`?`)**, non-blocking and persistent in save schema v5.
  - Existing v1–v4 saves with prior progress migrate with `onboarding.done = true` so returning players are never forced through onboarding.
  - Optional **Boost service** turnaround action on the flight card (once per turnaround phase, idle-safe).
  - First persistent achievement (**First Departure**, `+$250` one-time reward) + idempotent step rewards (`$150` + `$200` + `$250` = `$850` total across onboarding).
  - Discoverable HUD affordances: `Expand` quick-jump to `Flight office → Expansion`, non-intrusive affordability badge on `Flight office`, and explicit capacity preview in Terminal Management.
- **R1 — Core Gameplay & Progression (Completed):**
  - 4 phase-linked active operations (`Prepare gate`, `Expedite baggage`, `Coordinate crew`, `Prioritize boarding`) capped once per cycle per gate.
  - Live Operations panel (`#opsPanel`) with bottleneck diagnosis, passenger satisfaction (`20–100%`), and `Focus 3D` camera centering.
  - 15 tiered missions + 4 optional flight contracts (max 1 active) with idempotent rewards in schema `v6`.
  - Before/after upgrade comparisons in Dealership, Staff, and Concourse.
- **R2 — Game Feel & Visual Polish:** Construction/revenue animations, procedural Web Audio SFX with mute/volume, airport liveliness.
- **R3 — Longer-Term Retention:** Full achievement collection, bounded offline earnings (max 8h), optional weekend/charter events, progression roadmap preview, local playtest telemetry.
