# How LandedOdds was built with Fireworks Nexus

Evidence log for judges. Fill one row per milestone right after finishing it (run `nexus claude usage` and copy the main models and turns).

![Redacted nexus claude usage output](nexus-usage.png)

_Redacted capture of the real `nexus claude usage` output for session `790a1264`; no keys, emails or sensitive paths are shown._

Setup: Claude Code connected with `nexus claude` (provider Fireworks, model `auto`; Sonnet and subagent slots pinned to `auto`). Open-weights-only category: no Anthropic/OpenAI models used for building.

| Milestone | What was built | Models Auto chose (from `nexus claude usage`) | Turns | Est. cost | Notes (ultra-fast moments, subagents used) |
|---|---|---|---|---|---|
| M1 Scaffold | Vite + React + TS, vitest | DeepSeek V4.1 | session 30bfe1eb (M1–M3): 77 calls | $1.61 for M1–M3 | Cache hit 72–97 % on long turns |
| M2 Engine | Landed cost + Monte Carlo + Spearman drivers, 22 tests | DeepSeek V4.1 | (same session) | (incl. above) | One turn built M1+M2 (64k uncached / 824k cached input, 22.5k output, $0.026); qa-expert review found 8 issues, all fixed |
| M3 Flow | Form, results, histogram, ES/EN | GLM 5 + DeepSeek V4.1 (Auto mixed models) | (same session) | (incl. above) | Most expensive turn of M1–M3 ($0.44): form + results + /demo-check in a real browser |
| Design pass | Better Design custom system "LandedOdds Manifest" + React kit, Tailwind v4 + shadcn/ui, Manifest UI (split-flap, stamp, manifest, waterfall) | glm-5p3 (96%), deepseek-v4p1-flash-1214-ultra-fast (4%) | 119 calls | ~$1.95 | session 71db57fc; Better Design MCP review (screen-structure PASS, comprehension, spacing blocked) |
| D2 Guided flow | Guided questions, route picker, journey animation, what-if sliders, verdict view | Auto (open models only) | session 220a57eb: 142 calls | $3.61 | Largest milestone: full UX rework of results |
| V Voice | Plain-language ES/EN copy from docs/VOICE.md; Playwright jargon scan of rendered flow | Auto (open models only) | session 5f1a9658: 30 calls | $0.036 | Cheapest milestone thanks to cache |
| M4 AI | classify + explain via Fireworks API | | | | |
| M6 Measure | 20-product naive-vs-real script, 5 sourced live-price rows, README measured number | deepseek-v4p1-flash-1214-ultrafast (62%), kimi-k3p1-pro-ultrafast (38%) | session 790a1264 cumulative: 412 calls | $0.9852 | Summary: naive 97.4% vs real −9.7%, 17/20 high loss risk, sale price top driver 20/20 |
| M7 Submission (partial) | README screenshot + Nexus redacted usage image + live production verification | deepseek-v4p1-flash-1214-ultrafast (69%), kimi-k3p1-pro-ultrafast (31%) | session 790a1264 cumulative: 460 calls | $1.1753 | Pending external: live-voice video, making GitHub repo public, HackerSquad form submission |
| D3 Live builder | One-screen editable sentence, live bento verdict, scrub chips, assumptions, mobile bar | deepseek-v4p1-flash-1214-ultrafast (48%), kimi-k3p1-pro-ultrafast (52%) | session 790a1264 cumulative: 209 calls | $0.7166 | frontend-developer subagent; browser checks at 1280/375; split-flap and narrow verdict layout fixed |
| P Polish | Honest expiry headline, sentence-first builder, localized notes, rounded guard + reasoning disabled, real Alibaba fixture | deepseek-v4p1-flash-1214-ultrafast (61%), kimi-k3p1-pro-ultrafast (39%) | session 790a1264 cumulative: 381 calls | $0.9496 | frontend-developer + ai-engineer subagents; live Ultra-fast explain 0 retries 750–933 ms; live Alibaba search saved |
| I Live data | FX + Alibaba endpoints, fallbacks, header FX chip, Alibaba cards | deepseek-v4p1-flash-1214-ultrafast (24%), kimi-k3p1-pro-ultrafast (76%) | session 790a1264: 86 calls | $0.4869 | Two subagents (ai-engineer, frontend-developer); Playwright checked fallback FX chip and 5 search cards |
| M5 Deploy | Vercel production with live keys, public demo verified in browser | deepseek-v4p1-flash-1214-ultrafast (64%), kimi-k3p1-pro-ultrafast (36%) | session 790a1264 cumulative: 440 calls | $1.0284 | Public FX live BCB 11.74; Alibaba live; classify 580 ms; explain 456 ms, 0 retries | |
| M6 Measure | | | | | |

## In the app itself
- /api/classify (text): `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast`, typical latency ~969 ms (952–1081 ms; GLM 5.3 Flash measured 1765–2100 ms)
- /api/classify (screenshot): `accounts/fireworks/models/kimi-k3`, measured ~14.3 s for the saved earbuds screenshot
- /api/explain: DeepSeek V4.1 Flash 1017 Ultra-fast primary with number guard; live capture fell back to `accounts/fireworks/models/glm-5p3-flash` after two retries, 1648 ms

## Favorite Nexus feature (for the video)
<one concrete example from this build>
