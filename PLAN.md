# PLAN — LandedOdds (deadline: Mon Dec 21, 00:59 Bolivia = Sun Dec 20, 8:59 PM PT)

Work top to bottom. Each milestone ends with a commit. Do not start the next one until the current one passes its check.
Run `/next` in Claude Code to finish the first unfinished milestone (all its items), verify, commit and push.
After each milestone, add a row to docs/NEXUS-USAGE.md with the output of `nexus claude usage`.

Time plan (Bolivia, Sun Dec 20): D design 14:30–16:00 · M4 16:00–17:30 · M5 17:30–18:15 · M6 18:15–19:00 · M7 19:00–23:00 (README 19–20, video 20–22, form 22–23) · buffer to 00:59.
Hard rule: if M4 is not working by 18:00, ship with the engine-only report and move on.

## M1 — Scaffold (target: 30 min)
- [x] Vite + React + TypeScript app, vitest, Recharts, tsx for scripts
- [x] Scripts: `dev`, `build`, `test`, `measure`
- [x] `src/engine/`, `src/ui/`, `api/`, `scripts/` folders; data imported from `data/*.json`
- Check: `npm run build` and `npm test` pass (one placeholder test)

## M2 — Engine (target: 2 h) — the core, must be right
- [x] `landedCost(inputs)` per SPEC formulas (CIF, GA, IVA 14.94% on CIF+GA, fees)
- [x] `simulate(inputs, { n: 10000, seed: 42 })` with triangular sampling, seeded PRNG
- [x] Outputs: naive margin, real margin p10/p50/p90, probLoss, paybackMonths p50, top-3 drivers (Spearman)
- [x] Tests: hand-checked apparel example (FOB 10,000, GA 30%), same seed = same output, no NaN with edge inputs
- Check: `npm test` green; use the `qa-expert` agent to review the formulas against SPEC.md

## M3 — One end-to-end flow, no AI yet (target: 2 h)
- [x] Form: product text, category (manual select), units, FOB min/mode/max, sale price min/mode/max, sales/month, FX from `data/fx.json`
- [x] Results: naive vs real margin card, probability of loss, payback, histogram, drivers
- [x] Spanish by default, English toggle if time allows
- Check: run the `/demo-check` command

## D — Design pass (target: 90 min) — agents: ui-designer (+ frontend-design skill), ux-researcher for copy
- [x] Better Design `create-design-system` custom system "LandedOdds Manifest" (project 5f0313f2) + React kit installed; DESIGN.md tokens override the generated palette (Geist + Geist Mono, lucide)
- [x] Migrate UI to Tailwind v4 + shadcn/ui + shadcn charts + lucide-react (no other libraries)
- [x] Hero + "Probar con un ejemplo" + 3-step progress (Producto → Números → Veredicto), two columns on desktop
- [x] Verdict card: "Ganas en X de cada 10 escenarios" + 10 container icons + stamp (DESPACHABLE / REVISAR / RETENER) + label (Vale la pena / Riesgoso / No conviene)
- [x] "Lo que creías vs lo que realmente ganas" bars (naive vs real p50) and cost waterfall to La Paz
- [x] Histogram with loss/profit zones, tornado drivers with plain sentences, placeholder card for the AI report
- [x] Split-flap hero number, stamp drop-in and manifest reveal, prefers-reduced-motion respected
- Check: `/design-review` (Playwright screenshots at 375 and 1280 px vs DESIGN.md); `npm test` and `npm run build` green; Better Design review-screen-structure PASS

## M4 — Open models via Fireworks (target: 1.5 h) — agent: ai-engineer
- [ ] `api/classify.ts` (glm-5p3-flash, JSON schema) prefills category + GA range + question if unsure
- [ ] `api/explain.ts` (DeepSeek V4.1 Flash Ultra-fast, fallback glm-5p3-flash) writes the plain-Spanish report from engine JSON only
- [ ] UI shows model name + response time in ms
- [ ] Number-fidelity guard with a unit test (fabricated number → retry → engine-only template)
- [ ] App still completes the flow with the API down (manual category + template report)
- [ ] docs/ai-examples.md with 3 real request/response pairs (no key)
- Check: key never in `dist/` (`grep -r fw_ dist/` empty); report contains no number that is not in the engine JSON

## M5 — Deploy (target: 45 min)
- [ ] Vercel project, `FIREWORKS_API_KEY` env var, public URL works in incognito
- Check: `/demo-check` against the public URL

## M6 — Measured number (target: 45 min)
- [ ] `scripts/naive-vs-real.ts` over `data/sample-products.json` → table + summary (e.g., "naive margin overstates real margin by X points on average; Y of 20 products have >30% chance of loss")
- [ ] Replace ≥5 illustrative products with real prices (sources in JSON)
- Check: `npm run measure` prints the table; numbers copied to README

## M7 — Submission (target: 4 h incl. video) — agent: storyteller, then qa-expert `/ship`
- [ ] README: overview, screenshot, how it works, measured number, how Nexus was used, limits
- [ ] Nexus usage screenshot (redacted) + `nexus claude usage` summary
- [ ] Video (live voice) per docs/GUIA-ENTREGA.md
- [ ] Repo public, HackerSquad form submitted

## After submission (do not start before)
- Persona tests with real importers (WhatsApp questions from ux-researcher)
- Tariff lookup by NANDINA code
- Saved scenarios / PDF export for advisors
