# LandedOdds

For first-time importers in Bolivia: paste an Alibaba listing, get odds of profit after 2026 customs law, a floating dollar and freight risk, explained by open models.

**Know if your import will pay off before you wire the money.**

LandedOdds is a profit-and-risk simulator for first-time importers and import advisors in Bolivia. Customs calculators tell you what a product costs to bring in. LandedOdds tells you whether you will make money: your real margin range, your chance of losing money, and how many months until you get your investment back, under a floating boliviano and volatile freight.

> Built for the Fireworks AI Ultra-fast Buildathon (Dec 14–20, 2026), Indie track, open-weight models only, using Fireworks Nexus.

![LandedOdds live builder](docs/screenshot.png)

Live demo: https://landedodds.vercel.app

## How it works

1. Describe the product in plain words ("bluetooth earbuds, 200 units, $3.20 each on Alibaba").
2. An open model on Fireworks suggests the customs category and duty range, and asks if something is missing.
3. A deterministic engine computes the landed cost (CIF, duty, 14.94% import VAT, fees) and runs 10,000 seeded Monte Carlo scenarios over exchange rate, freight and selling price.
4. You get naive margin vs. real margin, probability of loss, payback months and what moves the result most.
5. The open model writes a plain-Spanish report **only from the engine's numbers**. It never computes or invents figures.

## Measured number — 5 verified products

`npm run measure` runs the deterministic engine and 10,000 seeded Monte Carlo scenarios (seed 42). The headline below uses **only the 5 products with real prices checked on 20 Dec 2026** (Alibaba supplier tiers plus Bolivian retail listings).

- Naive margin average: **82.8%**.
- Typical real margin (p50) average: **−15.6%**.
- Naive margin overstates the typical real margin by **98.5 percentage points** on average.
- **4 of 5** verified products have more than **3 of 10 cases of loss** (>30% probability).

Verified products and sources:

- **Audífonos bluetooth TWS (SHINECON)** — FOB $2.20–3.00 (mode $2.50), retail Bs 30–105. Sources: Alibaba live search `bluetooth earbuds` (SHINECON INDUSTRIAL CO., LIMITED) and [Mercado Libre Bolivia](https://listado.mercadolibre.com.bo/audifonos-inalambricos), 20/12/2026.
- **Smartwatch básico (round dial)** — FOB $5.35–14.22, retail Bs 150–315. Sources: Alibaba live search `smartwatch` (Shenzhen Chodaar Technology Co., Ltd.) and [Mercado Libre Bolivia](https://listado.mercadolibre.com.bo/smart-watch), 20/12/2026.
- **Aro de luz LED 26 cm con trípode** — FOB $11.20, retail Bs 120–160. Sources: Alibaba live search `ring light tripod` (Zhongshan Zhuxin Lighting Co., Ltd.) and [Facebook Marketplace Santa Cruz](https://www.facebook.com/marketplace/item/1753173735295621/), 20/12/2026.
- **Peluche 30 cm** — FOB $2.38–4.28 (mode $3.98), retail Bs 30–120. Sources: Alibaba live search `plush toy 30cm` (Yangzhou Kusibei Toy Co., Ltd.) and [Facebook Marketplace La Paz](https://www.facebook.com/marketplace/item/468945762369728/), 20/12/2026.
- **Leggings deportivos mujer (yoga set)** — FOB $7.16–7.95 (mode $7.55), retail Bs 50–110. Sources: Alibaba live search `leggings women sports` (Evascent (Hunchun) Garment Manufacturing Co., Ltd.) and [Facebook Marketplace La Paz](https://www.facebook.com/marketplace/item/844987984425206/), 20/12/2026.

### Escenario ilustrativo — 20 products

The table below covers the full 20-product dataset: the 5 verified rows plus **15 illustrative rows** (not part of the headline). Illustrative rows use assumed FOB and retail prices.

| # | Product | Naive | Real p50 | P(loss) | Verified |
|---|---|---:|---:|---:|---|
| 1 | Audífonos bluetooth TWS (SHINECON) | 167.6% | 36.3% | 15.5% | yes |
| 2 | Smartwatch básico (round dial) | 212.6% | 5.8% | 40.4% | yes |
| 3 | Cargador rápido USB-C 20W | 150.8% | 39.6% | 0.7% | illustrative |
| 4 | Parlante bluetooth mini | 67.2% | 4.6% | 37.8% | illustrative |
| 5 | Aro de luz LED 26 cm con trípode | 4.5% | −44.1% | 100.0% | yes |
| 6 | Funda de celular silicona | 234.4% | 60.8% | 0.5% | illustrative |
| 7 | Bloques de construcción 500 piezas | 81.2% | −12.7% | 83.8% | illustrative |
| 8 | Peluche 30 cm | 57.6% | −12.3% | 68.7% | yes |
| 9 | Auto a control remoto | 98.6% | −2.9% | 59.1% | illustrative |
| 10 | Juego de destornilladores 24 en 1 | 100.7% | −10.9% | 78.8% | illustrative |
| 11 | Taladro inalámbrico 12V | 86.9% | −2.8% | 61.1% | illustrative |
| 12 | Cinta métrica 5 m | 138.9% | −35.4% | 100.0% | illustrative |
| 13 | Leggings deportivos mujer (yoga set) | −28.0% | −64.0% | 100.0% | yes |
| 14 | Polera básica algodón | 56.8% | −40.5% | 100.0% | illustrative |
| 15 | Chamarra puffer | 95.1% | −17.4% | 93.3% | illustrative |
| 16 | Zapatillas urbanas | 109.0% | −22.9% | 98.4% | illustrative |
| 17 | Mochila escolar | 85.8% | −14.8% | 87.5% | illustrative |
| 18 | Selladora al vacío doméstica | 90.0% | −22.8% | 99.9% | illustrative |
| 19 | Máquina de coser portátil | 82.4% | −14.1% | 94.8% | illustrative |
| 20 | Bolsas ecológicas TNT (paquete 100) | 56.8% | −23.5% | 99.1% | illustrative |

Illustrative-scenario summary (15 illustrative rows only): naive average 102.3% vs. real p50 average −7.7%; 13 of 15 have more than 3 of 10 cases of loss. Full 20-product dataset: naive average 97.4% vs. real p50 average −9.7%; 17 of 20 above 30% loss risk. These are educational estimates from stated assumptions, not investment advice.

## How Nexus was used

LandedOdds was built end-to-end with Claude Code connected through Fireworks Nexus (`nexus claude`, model `auto`, open-weight models only). `docs/NEXUS-USAGE.md` records the milestone-by-milestone evidence: models Auto chose, calls, estimated cost, subagents, and the ultra-fast moments. `nexus claude usage` was used during the build to confirm the models serving each session.

In the app, the same Fireworks API powers two server-side calls:

- **Classify listing text** with DeepSeek V4.1 Flash 1017 Ultra-fast (live public measurement: 580 ms in production; 952–1081 ms in local benchmarks).
- **Explain the engine JSON** with the same Ultra-fast router and a number-fidelity guard; a live production call returned in 456 ms with 0 retries.
- Screenshot classification uses `kimi-k3`; Alibaba search uses SearchAPI.io; the dollar rate uses AllRatesToday/BCB. Keys stay server-side.

Transparency: planning, research and the demo-video edit happened in a separate assistant session on Claude Opus 5.5 (visible in Nexus Analytics on Dec 20); all app code was written by open models through Nexus Auto.

## Status

Feature-complete for the buildathon demo. See [SPEC.md](SPEC.md) for scope, [PLAN.md](PLAN.md) for milestone status and [docs/NEXUS-USAGE.md](docs/NEXUS-USAGE.md) for build evidence.

## Limits

- Duty ranges are category-level estimates, not an official NANDINA classification. Always confirm with a customs agent.
- Freight, exchange-rate and demand ranges are user assumptions; results are only as good as those inputs.
- Real margin and probability of loss are in bolivianos: profit = Bs revenue − landedBs (landed cost at the payment rate). The selling exchange rate (fxSell) is accepted and validated but not yet part of the core formulas; payback is returned in fractional months (null when stock sells out before cost is recovered).
- Does not model unsold stock or warehousing costs: the engine assumes the whole shipment sells at the given pace.
- Does not deduct the IVA crédito fiscal (input VAT credit): it assumes an importer without formal invoicing, so import VAT is a full cost.
- Freight and the inland leg (Chilean port → La Paz/El Alto) are editable category-level assumptions, not quotes.
- Not financial advice.

## Data sources

See the Sources section of [SPEC.md](SPEC.md) and [data/categories.json](data/categories.json).
