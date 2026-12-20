# DESIGN — LandedOdds

Source of truth for visual decisions. The ui-designer agent follows it; change it here first.

## Concept: "the verdict first"
Someone who has never imported understands in 3 seconds whether it is worth it. A judge thinks "real product" at first glance.

## Interaction principle: simple by default, flexible on demand
- Ask only what the user knows (what, how many, price in China, sale price, capital). Everything else is inferred.
- Every inferred value appears as an **editable chip with its source**: `Arancel 0 % · DS 5518 · hasta 31/12/2026`, `Ruta Arica · 70 % de la carga`, `Dólar 11,96 · BCB 02/12`. Tap → change it or see why.
- Choices are offered only where the user really decides: route, shipping mode, new vs used, sale channel. Each has a recommended default.
- Advanced mode (for advisors) shows all ranges at once.

## Structure
1. **Hero**: "LandedOdds" + tagline "Know if your import will pay off before you wire the money" (ES: "Sabe si tu importación va a rendir antes de transferir la plata") + primary button "Probar con un ejemplo" (prefills the bluetooth earbuds and simulates right away).
2. **3-step flow with a progress bar**: Producto → Números → Veredicto. Before simulating: a guided flow, one question per screen (product + category cards → units → price in China → sale price → optional sales per month with route chips and collapsed "Ajustes avanzados"), on the left (7/12) with the empty prompt on the right (5/12) on desktop; stacked on mobile. After simulating, the form folds away (an "Editar números" button reopens it above the result) and **the result takes the full width**: journey strip, verdict card, what-if sliders, naive-vs-real bars, then the detail tabs. No internal scroll pane; the page scrolls, and a successful simulation brings the verdict into view.
3. **Verdict card (the star)**: split-flap number "7 / 10" + "Ganas en 7 de cada 10 escenarios"; 10 container glyphs colored win/loss; stamp DESPACHABLE (≥70%), REVISAR (40–69%), RETENER (<40%) with its plain meaning below ("Vale la pena" / "Riesgoso" / "No conviene"). On desktop the card is two columns: left the number, sentence and glyphs; right the payback line ("Recuperas tu inversión en ~N meses" / "Recuperas la inversión en X de cada 10 escenarios") and the probability tiles.
4. **"What you thought vs what you actually make"**: two big full-width bars (naive margin vs real margin median) with the gap in points highlighted. This is our key number and stays in the main view. Only the median appears here; p10/p90 live in the advanced detail tab.
5. **Detail tabs** below the key number (Radix tabs, horizontally scrollable on phones):
   - **Cost manifest + waterfall**: numbered manifest lines FOB → freight → insurance → GA → IVA → fees → transport to La Paz = landed cost in Bolivia, next to the sale price. Each step carries a one-line explanation in a tooltip. The waterfall shows the amount in $us above every bar (scrolls horizontally on phones).
   - **Histogram of outcomes**: loss zone red, profit zone green, line at 0, direct labels ("pierdes" / "ganas"), no legend.
   - **What drives your result**: horizontal tornado bars with plain sentences ("Cuando el precio de venta sube, tu margen sube"). No ρ values and no "Spearman" in this view.
   - **AI report**: card with a badge "⚡ 380 ms · DeepSeek Ultra-fast"; text in short sentences; "Copiar para WhatsApp" button.
   - **Detalle avanzado**: the technical readings kept out of the main view — real margin p10/p50/p90, payback p10/p50/p90, Spearman's ρ per driver — each with a plain-language explanation of what the number means.
6. **Footer**: limits in one line + link to the README.

## Visual direction: "Manifest"
Personality from the product itself, not from folklore or a generic SaaS kit. LandedOdds is about cargo, customs and odds, so the interface borrows the language of **shipping manifests, customs declarations and departure boards**, rendered with modern restraint.

- **The cost breakdown reads like a manifest**: numbered line items, hairline rules, monospace labels (`01 FOB`, `02 FLETE`, `03 SEGURO`…), totals underlined twice. Precise, documentary, trustworthy.
- **The verdict is a stamp, not a badge**: a bold rectangular mark with slight rotation (−2°) and an ink texture: `DESPACHABLE` (win), `REVISAR` (risky), `RETENER` (no). Used once, on the verdict card only.
- **The hero number flips like a departure board** (split-flap): "7 / 10" flaps into place when the simulation finishes. This is the signature moment of the demo.
- **Containers as the unit of probability**: the 10-scenario row uses simple outlined container glyphs that fill green or red.
- Everything else stays quiet: generous whitespace, few colors, strong type hierarchy.

**Design system decision:** generate the base with Better Design `create-design-system` from the tokens below (custom brand, not a catalog style), and install its React kit. Its components give us mature states, spacing and accessibility; the three signature pieces (stamp, split-flap, manifest) are built on top. If generation fails or takes more than 10 minutes, use shadcn/ui with these tokens. Better Design review rules run at the end (`get-review-rules`, `check-comprehension`, `inspect-spacing`).

## Tokens
- Paper `#F6F5F1` (warm off-white), surface `#FFFFFF`, ink `#111111`, muted `#6A6A6A`, rule `#DAD8D2`.
- Signal accent: international orange `#FF4F1A` (shipping/safety orange) for primary actions, focus and the departure board. Used sparingly.
- Semantic: win `#0E7A4F`, loss `#C8302B`, risky `#B7791F`; only in verdict and result charts, always with an icon or word.
- Type: a characterful grotesk for UI and headlines (Geist or Inter Tight, 400/500/700) + a monospace for labels, line numbers and figures (Geist Mono or JetBrains Mono, tabular). Hero number 64–80 px desktop / 44 px mobile, monospace.
- Radius small (6 px) for a document feel; hairline 1 px rules instead of shadows; one shadow only under the stamp card.
- 4/8 px grid; wide margins like a printed form.

## Journey animation (the "character" is the container, not a mascot)
No mascots or human-like characters: a 2026 study of a financial-advisor chatbot (arXiv 2602.13625, n=1,256) found human-like design lowers perceived risk, most strongly for low-knowledge users. LandedOdds exists to make risk visible, so personality comes from objects instead.
- While simulating (≤1.5 s), a container glyph travels a thin route line: Shanghai → port (Arica / Ilo / Iquique, from the selected route) → La Paz. At each checkpoint a manifest line "stamps" its cost (FLETE, ARANCEL, IVA, TRANSPORTE).
- On arrival the split-flap shows the odds and the verdict stamp drops.
- What-if sliders move the same scene: raising the dollar or a blockade delay visibly adds weight/time to the container's trip.
- Build with SVG + the `motion` library (no Rive/Lottie assets needed). Skip with prefers-reduced-motion and on the example shortcut after the first run.

## Motion
Split-flap on the hero number (≤900 ms, once per simulation), stamp drops in with a short scale-down (200 ms), manifest lines reveal top to bottom (30 ms stagger), histogram bars grow from 0. Everything else 150–250 ms. Respect `prefers-reduced-motion`.

## Stack
Tailwind v4 + shadcn/ui (card, button, input, select, tabs, badge, progress, tooltip, slider) + shadcn charts (Recharts) + lucide-react icons.
Allowed extras (installed through the shadcn CLI, they are copy-in components, not new dependencies): Magic UI `number-ticker` for the count-up (`npx shadcn@latest add "https://magicui.design/r/number-ticker"`). Theme variables may be generated with tweakcn (tweakcn.com) from the tokens above, or come from Better Design. No other libraries.

## Accessibility
WCAG AA contrast, visible focus, labels on every input, color is never the only signal (icons + text for win/loss).


## 2026 references (Dec 20 research)
- Templated prompt / cloze input: a sentence with editable slots instead of a form (GenUI pattern libraries 2026, e.g. elpassion "Generative UI patterns", Aug 2026). Our version: "Traigo [1.000] audífonos a [$us 2,25]…".
- Simulator as the hero: 2026 finance sites lead with an interactive simulator (Ramify, Goodvest, Yomoni) and show fees/figures transparently (digidop, "2026 design trends for finance websites").
- Dribbble 2026 best shots: restrained neutral palette with one accent, modular bento cards, clear hierarchy, subtle micro-motion; high-contrast accents for finance data. Manifest already fits: paper + ink + signal orange.
- Designed trust: sources and caveats next to each number (citations, limits, undo) rather than a footer disclaimer.
- Header: slim, sticky, with live data (FX chip) instead of decorative static text.
