# How LandedOdds was built with Fireworks Nexus

Evidence log for judges. Fill one row per milestone right after finishing it (run `nexus claude usage` and copy the main models and turns).

Setup: Claude Code connected with `nexus claude` (provider Fireworks, model `auto`; Sonnet and subagent slots pinned to `auto`). Open-weights-only category: no Anthropic/OpenAI models used for building.

| Milestone | What was built | Models Auto chose (from `nexus claude usage`) | Turns | Est. cost | Notes (ultra-fast moments, subagents used) |
|---|---|---|---|---|---|
| M1 Scaffold | Vite + React + TS, vitest | | | | |
| M2 Engine | Landed cost + Monte Carlo + Spearman drivers, 22 tests | | | | qa-expert review found 8 issues, all fixed |
| M3 Flow | Form, results, histogram, ES/EN | | | | /demo-check in a real browser |
| Design pass | Better Design custom system "LandedOdds Manifest" + React kit, Tailwind v4 + shadcn/ui, Manifest UI (split-flap, stamp, manifest, waterfall) | glm-5p3 (96%), deepseek-v4p1-flash-1214-ultra-fast (4%) | 119 calls | ~$1.95 | session 71db57fc; Better Design MCP review (screen-structure PASS, comprehension, spacing blocked) |
| M4 AI | classify + explain via Fireworks API | | | | |
| M5 Deploy | | | | | |
| M6 Measure | | | | | |

## In the app itself
- /api/classify: <model id>, typical latency <ms>
- /api/explain: <model id>, typical latency <ms>

## Favorite Nexus feature (for the video)
<one concrete example from this build>
