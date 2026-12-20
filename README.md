# LandedOdds

**Know if your import will pay off before you wire the money.**

LandedOdds is a profit-and-risk simulator for first-time importers and import advisors in Bolivia. Customs calculators tell you what a product costs to bring in. LandedOdds tells you whether you will make money: your real margin range, your chance of losing money, and how many months until you get your investment back, under a floating boliviano and volatile freight.

> Built for the Fireworks AI Ultra-fast Buildathon (Dec 14–20, 2026), Indie track, open-weight models only, using Fireworks Nexus.

## How it works

1. Describe the product in plain words ("bluetooth earbuds, 200 units, $3.20 each on Alibaba").
2. An open model on Fireworks suggests the customs category and duty range, and asks if something is missing.
3. A deterministic engine computes the landed cost (CIF, duty, 14.94% import VAT, fees) and runs 10,000 seeded Monte Carlo scenarios over exchange rate, freight and selling price.
4. You get naive margin vs. real margin, probability of loss, payback months and what moves the result most.
5. The open model writes a plain-Spanish report **only from the engine's numbers**. It never computes or invents figures.

## Measured number

`npm run measure` runs the deterministic engine and 10,000 seeded Monte Carlo scenarios (seed 42) over 20 typical beginner imports. Five rows use sourced live prices checked on 20 Dec 2026 (Alibaba supplier tiers plus Mercado Libre Bolivia / Facebook Marketplace retail listings); the other 15 remain illustrative.

- Naive margin average: **97.4%**.
- Real margin p50 average: **−9.7%**.
- The naive calculation overstates the typical real margin by **107.1 percentage points** on average.
- **17 of 20** products have more than a 30% probability of losing money.
- The top risk driver is **sale price** in **20 of 20** products.

These are educational estimates from stated assumptions, not investment advice.

## Status

Work in progress. See [SPEC.md](SPEC.md) for the full spec and [CLAUDE.md](CLAUDE.md) for development rules.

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
