# PLAN — LandedOdds (deadline: Mon Dec 21, 00:59 Bolivia = Sun Dec 20, 8:59 PM PT)

Work top to bottom. Each milestone ends with a commit. Do not start the next one until the current one passes its check.
Run `/next` in Claude Code to finish the first unfinished milestone (all its items), verify, commit and push.
`/next` pulls first and adds the docs/NEXUS-USAGE.md row itself.

Time plan (Bolivia, Sun Dec 20, updated 17:55): P polish 18:00–18:45 · M5 deploy 18:45–19:15 · M7 19:15–23:30. Older plan: (updated 17:05): V, L done · I 17:05–17:50 · D3 17:50–19:00 · M4 19:00–19:45 (text paste + explain; screenshot paste only if time) · M5 deploy 19:45–20:15 · M6 skipped (3 worked examples instead) · M7 20:15–23:30 (README, video, form) · buffer to 00:59. If I is not done by 17:50, ship with the demo fixtures.
Hard rule: if M4 is not working by 19:45, ship with the engine-only report and move on.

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

## D2 — Guided flow instead of a big form (target: 60 min) — agents: ux-researcher (copy), ui-designer, frontend-developer
- [x] Step 1 "¿Qué quieres traer?": one text box + 4 example chips; category as icon cards (not a dropdown). M4 will auto-pick it.
- [x] Step 2 "Tus números": only 3 required questions, one per screen, big inputs: units, price per unit in China ($us), price you would sell at (Bs). Optional 4th: units sold per month (slider with a default).
- [x] Uncertainty is automatic: FOB ±10 %, sale price −20 %/+10 %, freight/FX/duty from category and data/fx.json. One line explains it: "Probamos 10.000 escenarios con variaciones realistas".
- [x] "Ajustes avanzados (para asesores)" collapsed: all min/probable/max ranges, freight, transport to La Paz, FX, contraband, target margin, duty.
- [x] Results: verdict + "Lo que creías vs lo que ganas" visible; manifest, histogram and drivers behind "Ver el detalle" tabs (full-width verdict, no internal scroll, "Detalle avanzado" tab hides ρ/p10/p90/Spearman, $us above waterfall bars)
- [x] What-if sliders under the verdict ("¿Y si el dólar sube?", "¿Y si vendes más barato?") that re-run the engine live.
- [x] Route chips in step 2: "¿Por dónde llega?" Arica (default) · Ilo/Matarani · Iquique, from data/routes.json. The route scales transport to La Paz and adds a delay-risk range shown in plain words ("Si hay bloqueos, cada día extra cuesta"). Keep the engine pure: route → inputs mapping lives in src/data, delay cost enters as part of internalTransportUsd range unless qty is a container (then demurrage per day). Mark as assumptions in the UI and Limits.
- [x] Journey animation from DESIGN.md (container travels the selected route while simulating; costs stamp at checkpoints). CUT FIRST if D2 runs past 16:45.
- [x] Back/next, Enter advances, progress shows 1/3·2/3·3/3; the example button still jumps straight to the verdict.
- Done 15:47 (before the 16:45 cut): journey animation kept. Note: route delay risk now widens inland transport, so the earbuds example reads 3/10 instead of 5/10.
- Check: a new user reaches a verdict answering ≤4 questions; `/persona-test` with Doña Rosa; tsc, tests, build green.

## V — Voice pass (target: 20 min, right after D2) — agent: ux-researcher
- [x] Apply docs/VOICE.md: rewrite src/ui/i18n.ts (ES and EN) with the glossary and the rewrite table; technical terms only in "Detalle avanzado"; AI report prompt follows the voice section. (AI prompt pending: api/explain.ts arrives in M4 and will follow docs/VOICE.md "AI report voice".)
- Check: no FOB/CIF/GA/landed/mediana/escenario/ρ on the main flow (`grep` the rendered main screens via Playwright); `/persona-test` Doña Rosa understands every screen.

## L — Legal and money checks (target: 60 min) — agents: frontend-developer, ux-researcher; engine change needs tests
- [x] "¿Se puede importar?" check before simulating, from data/legal.json: new vs used (used clothing → blocked with the rule and source), prior authorization notice (SENASAG/AGEMED, marked "confirma"), ICE products out of scope.
- [x] **Engine: 2026 tariff law (with tests).** Effective GA = max(0, base − 5 pp) (DS 5646, until 2027-12-31). GA base = FOB + 10 % of freight + 10 % of insurance (DS 5646); IVA stays 14.94 % on CIF + GA (assumption, configurable). Temporary 0 % benefits (DS 5518/5516) override until their validUntil.
- [x] Courier rule: FOB ≤ $us 1,000 and ≤ 40 kg → express courier, no despachante (fee ranges change); above → despachante. Warn about the ~$us 4,000/year cap for occasional importers (marked "verifica").
- [x] Zero-tariff benefits from `gaBenefit` in data/categories.json (DS 5518 electronics, DS 5516 machinery). Arrival date = today + transit days of the route/mode. If arrival is after `validUntil`, simulate BOTH: "si el beneficio se renueva" (GA 0 %) and "si vence" (category range), and say it plainly: "Tu carga llega en febrero 2027; el arancel 0 % vence el 31/12/2026". This is a headline insight for the demo.
- [x] Capital first: ask "¿Cuánto puedes invertir? ($us)" and derive max units from the engine's landed cost per unit; warn if the supplier MOQ (from the pasted listing) is above that.
- [x] Shipping mode from order size (assumption, editable): < $us 1,000 FOB → courier/air; up to one container → consolidated sea (LCL); above → container. Mode sets freight range and transit days.
- Check: engine tests for GA-benefit expiry and capital→units; `/persona-test`; tsc, tests, build green.
- Done: engine `checks.ts` (DS 5646, benefit expiry, courier, shipping mode, capital→units), `data/shipping.json`, `src/data/legal.ts`, guided flow now asks capital first (5 questions) with MOQ warning, legal check in step 1, shipping mode auto/editable, benefit active/expired banner with both scenarios.

## I — Live data integrations (target: 45 min) — agent: ai-engineer + frontend-developer
- [x] `api/fx.ts`: GET https://allratestoday.com/api/v1/central-bank/bcbol/latest?source=USD&target=BOB with `Authorization: Bearer $ALLRATES_KEY`. Return { rate, rate_date, stale }. Cache 6 h in memory. On failure fall back to data/fx.json and show its date. The FX chip reads "Dólar 11,74 · BCB 20/12/2026".
- [x] `api/alibaba.ts`: GET https://www.searchapi.io/api/v1/search?engine=alibaba_search&q=<query>&api_key=$SEARCHAPI_KEY (key server-side only). Return top 5 { title, image, price_tiers, minimum_order, unit, supplier { name, country, years, verified } }. The product box searches Alibaba as you type (debounce 600 ms, min 3 chars, plus a "Buscar" button) and shows 5 cards; picking one prefills product, FOB tiers (min/max from tiers) and MOQ. Save one real response to docs/demo/alibaba-earbuds.json and use it when the key is missing or the trial is used up (the demo must never depend on the live API).
- [x] Rate-limit: max 1 Alibaba search per 3 s per browser, and cache identical queries for the session (trial = 100 requests).
- [x] Keys never reach the client: check `grep -r "SEARCHAPI\|ALLRATES" dist/` is empty.
- Check: both endpoints work with and without keys (fallbacks), tsc/tests/build green.
- Done: `api/fx.ts` + `api/alibaba.ts` (6 h FX cache, fixture fallback, unit tests), header FX chip and Alibaba search cards prefilling FOB/MOQ, client 3 s cooldown + session cache. Caveat: no live ALLRATES/SEARCHAPI key was available, so `docs/demo/alibaba-earbuds.json` is explicitly an illustrative fixture, not a real capture; live branches are covered by mocked tests and fallbacks verified via `vercel dev` and Playwright.

## D3 — Live builder: one screen, no "Siguiente" (target: 70 min) — agents: ui-designer, frontend-developer, ux-researcher
Why: the 3-step stepper + 5 sub-questions with a "Siguiente" inside each step feels like a static form, and the stepper shows each number twice. 2026 references (see DESIGN.md "2026 references"): the AI "templated prompt / cloze" input (a sentence with editable slots, as in current GenUI pattern libraries), finance sites where the simulator IS the hero (Ramify, Goodvest, Yomoni), restrained neutral palette + one accent + modular bento cards (Dribbble 2026 best shots), numbers with visible sources, subtle micro-motion.
- [x] Header: drop the static "SHANGHAI → ARICA → LA PAZ" subtitle. Sticky slim header (56 px, paper with blur on scroll): logo · live chip "Dólar BCB 11,74 · hoy" (from api/fx, pulses once when it loads; fallback shows the date) · ES/EN. The route appears only inside the journey once a product and route are chosen.
- [x] Hero = the tool itself (no separate landing block): H1 one line + the product search box right under it, with 3 example chips. "Ver un ejemplo" becomes one of the chips.
- [x] Remove `<Steps>` and the "Paso n de 3 / Pregunta n de 5" counters. One screen, two columns (stacked on mobile): left = what you bring, right = live verdict.
- [x] Left, top: product box (Alibaba search cards from I, or one of the example chips). Picking a card fills everything with editable defaults and its source ("de Alibaba", "promedio de la categoría", "BCB hoy").
- [x] Left, below: **the order as one editable sentence** (ES/EN), each underlined value is a chip you can drag left/right (scrub) or tap to type: "Traigo **1.000** audífonos a **$us 2,25** c/u, por **Arica**, y los vendo a **Bs 45** c/u. Tengo **$us 4.000** para invertir." Route = chip with 3 options. Everything else (freight, fees, FX, arancel) sits under "Ajustar supuestos" (collapsed).
- [x] Right (bento of modular cards, one accent, rest neutral): verdict recomputes on every change: 2,000 scenarios while dragging (debounced 150 ms), full 10,000 with seed 42 on release. Split-flap "7/10" flips, stamp re-stamps only when the verdict changes, container glyphs fill/empty, 1-line "qué cambió" ("Subir el precio a Bs 50 te pasa de 5 a 7 de cada 10"). Legal/benefit/capital warnings appear inline next to the chip that triggers them.
- [x] Each number in the cost list has a small source tag (Alibaba · BCB hoy · DS 5646 · supuesto) and a "¿por qué?" that opens the explanation inline under that line (M4 fills it with the AI text; until then, the engine template).
- [x] Respect `prefers-reduced-motion`; keyboard: chips are focusable, arrows adjust, Enter types.
- [x] Mobile 375 px: sentence wraps, verdict becomes a sticky bottom bar ("Ganas plata en 7 de cada 10 · ver detalle").
- [x] Fixes from the 17:00 review: (a) "Ver un ejemplo" uses the real listing in docs/demo/earbuds.txt: 1.000 u. a $us 2,25, sea, sale price Bs 45 (editable) — so the demo shows the 0 % arancel expiring before arrival; keep the 200-unit courier case as a second chip "Pedido chico (courier)". (b) Journey: courier/air goes Shanghái → El Alto (aeropuerto), not via Arica. (c) "Recuperas tu plata en unos 3,9 meses · Pasa rara vez" is confusing: show "Recuperas tu plata en unos 4 meses" and only when >1 of 10 never recover, a second line "En {n} de cada 10 casos no la recuperas". (d) What-if labels at zero read "+Bs 0 por $us" / "−0 %": show "Igual que hoy" at 0. (e) Splitflap: no intermediate value outside 0–10 during the flip.
- Check: `/design-review` at 375/1280, `/persona-test` (Doña Rosa must reach a verdict in < 60 s without help), tsc/tests/build green.
- Done: one-screen live builder (`useBuilder`, editable `OrderSentence`, Alibaba search cards, assumptions drawer, live bento verdict), 70 tests; Playwright verified 1280/375, example 9/10 with expiry scenarios, zero what-if labels, no console errors. Split-flap now animates cells without ever displaying placeholder digits; verdict card stacks its stats inside the narrow right column.

## M4 — Open models via Fireworks (target: 1.5 h) — agent: ai-engineer
- [x] `api/classify.ts` → becomes **"Pega tu producto"**: the user pastes the Alibaba/1688/Temu listing text OR drops a screenshot of it. A Fireworks open model returns JSON { productName, category (enum), fobUsd {min, max} from the price tiers, moq, unitsSuggested, confidence, question|null }; GA range comes from data/categories.json, never from the model. Screenshot uses a vision-capable open model (verify ID with a real call, e.g. kimi-k3); text uses glm-5p3-flash(-ultrafast). Everything lands in the step-2 fields for the user to confirm.
- [x] A pasted URL alone: try a server-side fetch with 5 s timeout; marketplaces usually block bots, so on failure ask for the text or a screenshot (no scraping workarounds).
- [x] Demo fixture: one saved Alibaba listing text + screenshot in `docs/demo/` so the video never depends on a live site.
- [x] `api/explain.ts` (DeepSeek V4.1 Flash Ultra-fast, fallback glm-5p3-flash) writes the plain-Spanish report from engine JSON only
- [x] UI shows model name + response time in ms
- [x] Number-fidelity guard with a unit test (fabricated number → retry → engine-only template)
- [x] App still completes the flow with the API down (manual category + template report)
- [x] docs/ai-examples.md with 3 real request/response pairs (no key)
- Check: key never in `dist/` (`grep -r fw_ dist/` empty); report contains no number that is not in the engine JSON
- Done: `api/classify.ts` (text + screenshot + URL 5 s fetch + offline parser), `api/explain.ts` (DeepSeek Ultra-fast → glm fallback → template, guard with retry), UI "Analizar con IA"/"Subir captura" and report card with model + ms, offline fallbacks everywhere, `docs/ai-examples.md` (offline-path captures; live Fireworks pairs pending a key).

## P — Polish before deploy (target: 45 min, from the 17:55 browser review) — agents: frontend-developer, ai-engineer, ux-researcher
- [x] **Honest headline when the 0 % expires before arrival.** If arrival > validUntil, the big verdict (split-flap, stamp, "Te conviene") uses the "si vence" case (DS 5646 rate) — today it shows the "si se renueva" case (9/10, 13,6 %) while the law says it expires (7/10, 4,8 %). Show the renewal as the alternative line: "Si el Gobierno lo renueva: 9 de cada 10".
- [x] **Sentence first.** Left column order: product box (collapses to one line "Audífonos TWS · de Alibaba · cambiar" once a product is chosen) → the editable sentence → warnings. Category cards and "¿Nuevo o usado?" move into "Ajustar supuestos"; show the category as a chip in the sentence area ("Electrónica · arancel 0 % → 15 %"), set by the AI or the example.
- [x] **No duplicates.** The cost list appears twice (bento + "El detalle" tab). Keep the bento one; the tabs keep only "Cómo te puede ir", "Lo que más pesa", "Consejo", "Detalle avanzado".
- [x] "Cambiar el producto te pasa de 10 a 9 de cada 10" appears right after loading an example: show the "qué cambió" line only after the user edits a chip.
- [x] Legal notes in the UI language: the DS 5518 note shows in English inside the Spanish UI; add ES/EN text for every note in data/*.json used by the UI.
- [x] **Number guard too strict:** DeepSeek Ultra-fast failed twice because it rounds (13,6 % vs 0.13627). Send the report JSON with values already rounded as the UI shows them (and dates, DS numbers, 10 000), and accept a token if it equals an allowed value rounded to 0–2 decimals. Re-run live: explain must answer with the Ultra-fast model in < 2 s without retries. Update docs/ai-examples.md.
- [x] **Real Alibaba data:** with the server on 3002 (keys loaded), run one live search "tws earbuds" and save it as docs/demo/alibaba-earbuds.json (replaces the illustrative fixture). Confirm the FX chip shows the live BCB rate (it did: 11,74) and does not truncate to "Dólar…" while loading.
- [x] Screenshot reading takes ~14 s (kimi-k3): show a progress line "Leyendo tu captura… (unos 15 s)" with a skeleton; in the video use pasted text.
- Check: tsc/tests/build; /demo-check with the main example; screenshot 1280 + 375.
- Done: honest expiry headline (7/10 main, 9/10 renewal alternative), sentence-first/collapsible product box, category+condition under assumptions, duplicate cost tab removed, change line only after chip edits, localized ES/EN legal notes, screenshot progress (~15 s), rounded-payload number guard + DeepSeek reasoning disabled (Ultra-fast explain 0 retries, <1 s handler), real live Alibaba fixture.

## U — User audit fixes (target: 40 min, from the 19:10 audit of the public URL) — agents: frontend-developer, ai-engineer, ux-researcher
Audit path: typed "quiero traer 500 mochilas escolares de china a 4 dolares cada una y venderlas a 100 bs" → Analizar con IA (721 ms ✓) → Alibaba cards ✓ → verdict 0/10. Bugs found:
- [x] **Sale price ignored (critical).** The user said "a 100 bs" but the sentence kept Bs 80 from the previous example, so the verdict is wrong. Add `salePriceBs` (number|null) to the classify schema and prompt (and `units`, `capitalUsd` when the text says them); when present, set the sale mode to it (min/max = ±20 %) and mark the chip "de tu texto".
- [x] **Capital math mixes currencies (critical).** "Con $us 1.000 te alcanzan unas 9 unidades" while landed cost is $us ~8/u (Bs 97/u): it divides dollars by bolivianos. Max units = capitalUsd / landedUsdPerUnit. Add an engine test. If the text gives no capital, default capital = FOB total × 2 (not a fixed $us 1.000) and say "supuesto".
- [x] **Units noun:** the sentence says "500 prendas" for backpacks. Use the short product name from the classifier ("500 mochilas"), category noun only as fallback.
- [~] **Don't overwrite the user's text:** (cut — after buildathon) after Analizar, keep what the user typed in the box; show the detected product as a chip above it ("Mochilas escolares · Ropa y textiles · arancel 30 %", editable).
- [x] **First screen:** on load, no verdict until the user picks an example or analyzes a product. Right column shows an empty state: "Escribe qué quieres traer o prueba un ejemplo" + the 3 example chips. (Today a 10/10 courier verdict appears with an empty box, which confuses.)
- [~] **Plain AI meta line:** (cut — after buildathon) show "IA de Fireworks · 0,7 s" (full model id in a tooltip/Detalle avanzado), confidence as words ("seguro / revisa"), and only ask the "falta un dato" question when something is really missing (price was given here).
- [~] Alibaba cards: show the product image (cut — after buildathon) (the API returns it) or hide the empty thumbnail box.
- [~] Show the "Arancel 0 % · DS 5518" banner once (cut — after buildathon) (right column), not in both columns.
- [x] **Picking an Alibaba card must ask for the sale price (critical).** Today choosing "Parlante karaoke $us 35" keeps "200 audífonos … Bs 80" from the previous state → "−87 %, pierdes 10 de 10", which is just stale data. After a card is chosen: units = max(MOQ, previous units) with the product's short name, and the sale-price chip turns empty + highlighted with the question "¿A cuánto lo venderías en La Paz? (Bs)" and no verdict until it is filled (suggest a hint: "Mira Marketplace o Mercado Libre"). Same when the AI could not read a sale price from the text.
- [x] **The AI advisor is the Fireworks feature: make it visible.** Move "Lo que te diría un asesor" from the last tab to right under the verdict card (auto-loads, 0,5 s). Show "IA de Fireworks · 0,5 s" (full model id in a tooltip). Dates in the text as "31 de diciembre de 2026", never ISO (pass formatted dates in the report JSON).
- Done (U): classify schema/prompt/offline parser read `salePriceBs`, `units`, `capitalUsd` from the user's text; sale price from text marked "de tu texto"; no capital → FOB total × 2; capital = USD / USD per unit (`maxUnitsForCapital` + `src/ui/plan.test.ts`); Alibaba card clears the sale price (empty highlighted chip "¿A cuánto lo venderías en La Paz?", short product name in the sentence, no verdict until filled); first screen has no verdict until an example, Alibaba card or AI analyze; advisor moved under the verdict with "IA de Fireworks · 0,5 s" (model id in tooltip) and readable dates in report JSON. Cut for after buildathon: don't overwrite text, plain AI meta line, Alibaba image, single banner, sticky left column.
- [~] Desktop: make the left column sticky (cut — after buildathon) (`position: sticky; top: 72px`) so the sentence stays visible while scrolling the results (today the left side is empty below the fold).
- [ ] Re-run the audit path above after the fixes: the sentence must read "Traigo 500 mochilas a $us 4 c/u … y los vendo a Bs 100 c/u", capital math consistent. Then /demo-check on the public URL at 375 and 1280 px.

## U2 — UI/UX audit fixes (target: 40 min, 19:15 audit at 375 and 1280 px) — agents: ui-designer, frontend-developer, ux-researcher
References: Wise (calculator at the entry point, result next to the input, fee lines separated, numbers bigger than labels, rate with its source — 925studios "Wise design breakdown", 2026); Ramify/Goodvest simulators (DESIGN.md "2026 references").
- [x] **Verdict words match the numbers.** "Te conviene" only if ≥ 8 of 10 win AND typical real margin ≥ 15 %; 5–7 of 10 or margin < 15 % → "Es arriesgado" (stamp REVISAR, amber); ≤ 4 of 10 → "Así no te conviene" (RETENER). Today 7/10 with 4,8 % margin says "Te conviene" + DESPACHABLE. Mobile bottom bar takes the verdict colour (green/amber/red), not always orange.
- [~] **Result next to the input (Wise pattern).** (cut — after buildathon) Right under the sentence, a one-line live mini-verdict: "7 de cada 10 · caso típico +5 % · Es arriesgado" that updates as chips change. On desktop the right column stays; on mobile this line is what the user watches while editing.
- [~] **Touch editing:** (cut — after buildathon) on touch devices, tapping a chip opens a bottom sheet with a large numeric field, − / + steppers and 3 quick values (e.g. sale price −10 % / hoy / +10 %). Drag-to-scrub only with a mouse (it fights page scroll on phones).
- [~] **Mobile journey:** (cut — after buildathon) labels overlap and "+$us 2.250" is cut at 375 px. Below 640 px show a compact vertical list (icon · tramo · monto) or just the moving container + total.
- [~] **Cost list grid:** (cut — after buildathon) label left, amount right-aligned in a fixed column, source tag under the label, "¿por qué?" as a small icon button; amounts never wrap to a new line.
- [~] **Stamp** must not overlap (cut — after buildathon) the split-flap on mobile: put it on the card header row, smaller.
- [~] **Header on mobile:** (cut — after buildathon) FX chip on one line ("Bs 11,74 · BCB"), full text in tooltip. H1 on mobile: "¿Te conviene importarlo?" (1–2 lines) with the rest as subline.
- [~] **Shorter page:** (cut — after buildathon) mobile page is ~3.700 px. After the verdict show only the expiry/legal insight; "Lo que parece vs lo que ganas", the cost list, "¿Y si…?" and the tabs become collapsible sections (first one open).
- Done (U2, first point only): `verdictTone(winsOfTen, realMarginP50)` in `src/engine/checks.ts` (+ test): ≤4 of 10 → "Así no te conviene" (RETENER, red); 8+ of 10 AND typical margin ≥ 15 % → "Te conviene" (DESPACHABLE, green); everything else → "Es arriesgado" (REVISAR, amber). Mobile bottom bar uses the verdict colour. Everything else in U2 is cut for after buildathon.
- Check: screenshots at 375 and 1280 (before/after) in docs/screenshots/, /persona-test with Doña Rosa on mobile, tsc/tests/build, deploy.

## M5 — Deploy (target: 45 min)
- [x] Vercel project, `FIREWORKS_API_KEY` env var, public URL works in incognito
- Check: `/demo-check` against the public URL
- Done: production redeployed with FIREWORKS_API_KEY, ALLRATES_KEY and SEARCHAPI_KEY; public `/api/fx` returned live BCB 11.74 (2026-12-20), Alibaba returned live 5 results, classify/explain returned DeepSeek Ultra-fast in 580/456 ms, browser demo showed 7/10 + renewal 9/10 with live FX.

## M6 — Measured number (target: 45 min)
- [x] `scripts/naive-vs-real.ts` over `data/sample-products.json` → table + summary (e.g., "naive margin overstates real margin by X points on average; Y of 20 products have >30% chance of loss")
- [x] Replace ≥5 illustrative products with real prices (sources in JSON)
- Check: `npm run measure` prints the table; numbers copied to README
- Done: `scripts/naive-vs-real.ts` prints the 20-product table and summary; 5 rows verified with live Alibaba + Bolivia retail sources; measured summary copied to README.

## M7 — Submission (target: 4 h incl. video) — agent: storyteller, then qa-expert `/ship`
- [x] README: overview, screenshot, how it works, measured number, how Nexus was used, limits
- [x] Nexus usage screenshot (redacted) + `nexus claude usage` summary
  - Added `docs/nexus-usage.png` (redacted real output) and linked it from `docs/NEXUS-USAGE.md`.
- [ ] Video (live voice) per docs/GUIA-ENTREGA.md
  - Pending: requires live voice recording by the presenter.
- [ ] Repo public, HackerSquad form submitted
  - Pending: repository is still private on GitHub (`gh repo view` reports PRIVATE); making it public and submitting the HackerSquad form require an explicit external action by the owner.

## After submission (do not start before)
- Alibaba keyword search with price tiers and MOQ via SearchAPI.io `engine=alibaba_search` (needs an account/key); 1688 and AliExpress via third-party APIs
- Full NANDINA subheading lookup and official annex parsing for DS 5516/5518
- Persona tests with real importers (WhatsApp questions from ux-researcher)
- Tariff lookup by NANDINA code
- Saved scenarios / PDF export for advisors
