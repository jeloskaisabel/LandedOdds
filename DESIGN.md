# DESIGN — LandedOdds

Source of truth for visual decisions. The ui-designer agent follows it; change it here first.

## Concept: "the verdict first"
Someone who has never imported understands in 3 seconds whether it is worth it. A judge thinks "real product" at first glance.

## Structure
1. **Hero**: "LandedOdds" + tagline "Know if your import will pay off before you wire the money" (ES: "Sabe si tu importación va a rendir antes de transferir la plata") + primary button "Probar con un ejemplo" (prefills the bluetooth earbuds and simulates right away).
2. **3-step flow with a progress bar**: Producto → Números → Veredicto. Desktop ≥1024 px: form on the left (5/12), sticky verdict on the right (7/12). Mobile: stacked, verdict after simulating with an automatic scroll.
3. **Verdict card (the star)**: huge number "Ganas en 7 de cada 10 escenarios"; 10 container icons colored win/loss; label "Vale la pena" (≥70%), "Riesgoso" (40–69%), "No conviene" (<40%). Below: payback as "Recuperas tu inversión en ~N meses" or "Recuperas la inversión en X de cada 10 escenarios".
4. **"What you thought vs what you actually make"**: two big bars side by side (naive margin vs real margin p50) with the gap in points highlighted. This is our key number.
5. **Cost waterfall**: FOB → freight → insurance → GA → IVA → fees → transport to La Paz = landed cost in Bolivia, next to the sale price. Each step carries a one-line explanation in a tooltip.
6. **Histogram of outcomes**: loss zone red, profit zone green, line at 0, direct labels ("pierdes" / "ganas"), no legend.
7. **What drives your result**: horizontal tornado bars with plain sentences ("Si el dólar sube a 13, tu margen baja N puntos").
8. **AI report**: card with a badge "⚡ 380 ms · DeepSeek Ultra-fast"; text in short sentences; "Copiar para WhatsApp" button.
9. **Footer**: limits in one line + link to the README.

## Visual direction
A modern fintech / risk-analytics tool (references: Stripe, Ramp, Mercury, Linear). Calm, precise, data-first, trustworthy. No folkloric or "ethnic" decoration; the local context lives in the content (Bs, La Paz, customs), not in ornament.

Base the system on Better Design's catalog system closest to fintech (e.g. Stripe), then apply the overrides below. If Better Design is unavailable, implement these tokens directly with shadcn/ui.

## Tokens (overrides)
- Neutral background `#F7F8FA`, surface `#FFFFFF`, ink `#0B1220`, muted `#5B6475`, line `#E4E7EC`.
- One brand accent for actions and focus: `#4F46E5` (indigo). Nothing else uses it.
- Semantic: win `#12805C`, loss `#C2362F`, risky `#B7791F`; only in verdict and result charts. Always paired with an icon or text.
- Type: Inter (400/500/600), tabular numbers (`font-variant-numeric: tabular-nums`); optional mono (JetBrains Mono) for small figures in tables. Hero number 56–64 px desktop / 40 px mobile, tight letter-spacing.
- Radius 12 px cards, 8 px inputs. Borders over shadows; at most one subtle shadow on the verdict card.
- Spacing on a 4/8 px grid; generous whitespace around the verdict.

## Motion
Count-up on the key numbers (<600 ms), fade + 8 px slide when revealing results, histogram bars growing from 0. Keep motion subtle and fast (150–250 ms easing), as in fintech dashboards. Respect `prefers-reduced-motion`.

## Stack
Tailwind v4 + shadcn/ui (card, button, input, select, tabs, badge, progress, tooltip, slider) + shadcn charts (Recharts) + lucide-react icons.
Allowed extras (installed through the shadcn CLI, they are copy-in components, not new dependencies): Magic UI `number-ticker` for the count-up (`npx shadcn@latest add "https://magicui.design/r/number-ticker"`). Theme variables may be generated with tweakcn (tweakcn.com) from the tokens above, or come from Better Design. No other libraries.

## Accessibility
WCAG AA contrast, visible focus, labels on every input, color is never the only signal (icons + text for win/loss).
