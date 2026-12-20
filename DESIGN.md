# DESIGN — LandedOdds

Source of truth for visual decisions. The ui-designer agent follows it; change it here first.

## Concept: "the verdict first"
Someone who has never imported understands in 3 seconds whether it is worth it. A judge thinks "real product" at first glance.

## Structure
1. **Hero**: "LandedOdds" + tagline "Know if your import will pay off before you wire the money" (ES: "Sabe si tu importación va a rendir antes de transferir la plata") + primary button "Probar con un ejemplo" (prefills the bluetooth earbuds and simulates right away) + thin aguayo stripe at the top.
2. **3-step flow with a progress bar**: Producto → Números → Veredicto. Desktop ≥1024 px: form on the left (5/12), sticky verdict on the right (7/12). Mobile: stacked, verdict after simulating with an automatic scroll.
3. **Verdict card (the star)**: huge number "Ganas en 7 de cada 10 escenarios"; 10 container icons colored win/loss; label "Vale la pena" (≥70%), "Riesgoso" (40–69%), "No conviene" (<40%). Below: payback as "Recuperas tu inversión en ~N meses" or "Recuperas la inversión en X de cada 10 escenarios".
4. **"What you thought vs what you actually make"**: two big bars side by side (naive margin vs real margin p50) with the gap in points highlighted. This is our key number.
5. **Cost waterfall**: FOB → freight → insurance → GA → IVA → fees → transport to La Paz = landed cost in Bolivia, next to the sale price. Each step carries a one-line explanation in a tooltip.
6. **Histogram of outcomes**: loss zone red, profit zone green, line at 0, direct labels ("pierdes" / "ganas"), no legend.
7. **What drives your result**: horizontal tornado bars with plain sentences ("Si el dólar sube a 13, tu margen baja N puntos").
8. **AI report**: card with a badge "⚡ 380 ms · DeepSeek Ultra-fast"; text in short sentences; "Copiar para WhatsApp" button.
9. **Footer**: limits in one line + link to the README.

## Tokens
- Background `#FBF7F2` (warm), surface `#FFFFFF`, ink `#1E1B4B` (deep indigo), muted `#6B6880`, line `#E9E3DA`.
- Win `#15803D`, loss `#B91C1C`, warning `#B45309` (only for verdict and results).
- Aguayo accents (stripe, icons, decorative details only): magenta `#BE185D`, orange `#EA580C`, teal `#0F766E`.
- Type: Inter (400/500/700), tabular numbers (`font-variant-numeric: tabular-nums`). Hero number 56–72 px desktop / 40 px mobile.
- Radius 16 px cards, 10 px inputs. Soft shadow `0 1px 2px rgb(0 0 0 / .04), 0 8px 24px rgb(30 27 75 / .06)`.
- Spacing on an 8 px grid.

## Motion
Count-up on the key numbers (<600 ms), fade + 8 px slide when revealing results, histogram bars growing from 0. Respect `prefers-reduced-motion`.

## Stack
Tailwind v4 + shadcn/ui (card, button, input, select, tabs, badge, progress, tooltip, slider) + shadcn charts (Recharts) + lucide-react icons.
Allowed extras (installed through the shadcn CLI, they are copy-in components, not new dependencies): Magic UI `number-ticker` for the count-up (`npx shadcn@latest add "https://magicui.design/r/number-ticker"`). Theme variables may be generated with tweakcn (tweakcn.com) from the tokens above. No other libraries.

## Accessibility
WCAG AA contrast, visible focus, labels on every input, color is never the only signal (icons + text for win/loss).
