# PLAN — LandedOdds (deadline: Mon Dec 21, 00:59 Bolivia = Sun Dec 20, 8:59 PM PT)

Work top to bottom. Each milestone ends with a commit. Do not start the next one until the current one passes its check.
Run `/next` in Claude Code to pick up the first unchecked item.

## M1 — Scaffold (target: 30 min)
- [x] Vite + React + TypeScript app, vitest, Recharts, tsx for scripts
- [x] Scripts: `dev`, `build`, `test`, `measure`
- [x] `src/engine/`, `src/ui/`, `api/`, `scripts/` folders; data imported from `data/*.json`
- Check: `npm run build` and `npm test` pass (one placeholder test)

## M2 — Engine (target: 2 h) — the core, must be right
- [x] `landedCost(inputs)` per SPEC formulas (CIF, GA, IVA 14.94% on CIF+GA, fees)
- [ ] `simulate(inputs, { n: 10000, seed: 42 })` with triangular sampling, seeded PRNG
- [ ] Outputs: naive margin, real margin p10/p50/p90, probLoss, paybackMonths p50, top-3 drivers (Spearman)
- [ ] Tests: hand-checked apparel example (FOB 10,000, GA 30%), same seed = same output, no NaN with edge inputs
- Check: `npm test` green; use the `qa-expert` agent to review the formulas against SPEC.md

## M3 — One end-to-end flow, no AI yet (target: 2 h)
- [ ] Form: product text, category (manual select), units, FOB min/mode/max, sale price min/mode/max, sales/month, FX from `data/fx.json`
- [ ] Results: naive vs real margin card, probability of loss, payback, histogram, drivers
- [ ] Spanish by default, English toggle if time allows
- Check: run the `/demo-check` command

## M4 — Open models via Fireworks (target: 1.5 h)
- [ ] `api/classify.ts` (glm-5p3-flash, JSON schema) prefills category + GA range + question if unsure
- [ ] `api/explain.ts` (DeepSeek V4.1 Flash Ultra-fast, fallback glm-5p3-flash) writes the plain-Spanish report from engine JSON only
- [ ] UI shows model name + response time in ms
- Check: key never in `dist/` (`grep -r fw_ dist/` empty); report contains no number that is not in the engine JSON

## M5 — Deploy (target: 45 min)
- [ ] Vercel project, `FIREWORKS_API_KEY` env var, public URL works in incognito
- Check: `/demo-check` against the public URL

## M6 — Measured number (target: 45 min)
- [ ] `scripts/naive-vs-real.ts` over `data/sample-products.json` → table + summary (e.g., "naive margin overstates real margin by X points on average; Y of 20 products have >30% chance of loss")
- [ ] Replace ≥5 illustrative products with real prices (sources in JSON)
- Check: `npm run measure` prints the table; numbers copied to README

## M7 — Submission (target: 2 h)
- [ ] README: overview, screenshot, how it works, measured number, how Nexus was used, limits
- [ ] Nexus usage screenshot (redacted) + `nexus claude usage` summary
- [ ] Video (live voice) per docs/GUIA-ENTREGA.md
- [ ] Repo public, HackerSquad form submitted
