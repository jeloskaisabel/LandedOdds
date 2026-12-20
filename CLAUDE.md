# CLAUDE.md

Proyecto: LandedOdds — simulador de rentabilidad y riesgo para importadores en Bolivia.
Lee `SPEC.md` antes de cualquier cambio. Es la fuente de verdad del alcance.
Sigue `PLAN.md` en orden (M1–M3, D, M4–M7). `/next` completa un hito entero, lo verifica, hace commit y push.
Decisiones visuales: `DESIGN.md`. Evidencia de Nexus para los jueces: `docs/NEXUS-USAGE.md` (llénala al cerrar cada hito).

## Contexto
- Buildathon Fireworks Ultra-fast (track Indie, open weights). Cierre: domingo 20 dic 2026, 8:59 PM PT.
- Se construye con Claude Code vía Fireworks Nexus (modelo Auto). Todo el trabajo debe pasar por Nexus.
- Usuario: asesores de importación y principiantes en Bolivia. Idioma de la interfaz: español e inglés.

## Reglas de trabajo
- Un solo flujo de punta a punta funcionando antes de cualquier extra.
- El motor (`src/engine/`) es TypeScript puro, sin dependencias de UI, con tests en vitest. Ningún número de la UI se calcula fuera del motor.
- El modelo de lenguaje solo clasifica y redacta a partir del JSON del motor. Nunca inventa cifras.
- La clave de Fireworks vive en variables de entorno del servidor (`FIREWORKS_API_KEY`), jamás en el cliente ni en el repo.
- Semilla fija en Monte Carlo para que el demo sea reproducible.
- Commits pequeños y frecuentes con mensajes claros (el jurado verá el repo público).
- Si algo no se puede verificar (un arancel, una fórmula), déjalo configurable y anótalo en "Límites".

## Comandos
- `npm run dev` — servidor local
- `npm test` — tests del motor
- `npm run measure` — corre `scripts/naive-vs-real.ts`

## Mapa del código
- `src/engine/` — `landedCost.ts`, `simulate.ts` (Monte Carlo, semilla 42, Spearman), `rng.ts`, `types.ts`. Único lugar donde se calculan números.
- `src/data/` — acceso tipado a `data/*.json`.
- `src/ui/` — componentes; `format.ts` (formato Bs/$us), `i18n.ts` (todo el texto ES/EN).
- `api/` — funciones de Vercel que llaman a Fireworks (`classify`, `explain`).
- `scripts/naive-vs-real.ts` — medición para el README.

## Ciclo de verificación (siempre)
1. Lee los archivos que vas a tocar y sus tests.
2. Cambia lo mínimo.
3. `npx tsc --noEmit` · `npm test` · `npm run build`. Si tocaste UI, míralo en el navegador (Playwright MCP).
4. Commit pequeño y `git push`.

## Herramientas (MCP en `.mcp.json`; aprobarlas al abrir Claude Code)
- `playwright` — abrir la app, hacer clic, capturas a 375/1280 px.
- `shadcn` — buscar e instalar componentes de shadcn/ui.
- `context7` — documentación actualizada de librerías (Tailwind v4, shadcn, Recharts 3, Vercel). Úsala antes de adivinar una API.
- Skill `frontend-design` (plugin instalado) — úsala en todo trabajo visual.
- Better Design (opcional, MIT): reglas de revisión de accesibilidad y diseño visual. Úsala solo para revisar (`get-review-rules`), no para copiar el estilo de otra marca: el estilo es el de `DESIGN.md`.
- `/code-review` (incluido en Claude Code): después de M4, en contexto limpio, para bugs de ejecución.

## Equipo de subagentes (`.claude/agents/`)
- `product-manager`: alcance, prioridades, criterios de aceptación. Corta todo lo que no sirva al demo.
- `ux-researcher`: flujo, textos, pruebas con personas simuladas del contexto boliviano.
- `frontend-developer`: React, estado, formularios, rutas `/api`.
- `ui-designer`: sistema visual, Tailwind + shadcn, gráficos, movimiento (sigue `DESIGN.md`).
- `ai-engineer`: llamadas a Fireworks, prompts, esquemas JSON, latencia, guardia de cifras.
- `storyteller`: README, resumen de 180 caracteres, nota de Nexus, guion del video.
- `qa-expert`: tests del motor, pruebas de punta a punta en el navegador, revisión antes de cada entrega.

## Comandos de Claude Code (`.claude/commands/`)
- `/next` — completa el siguiente hito de PLAN.md, lo verifica, hace commit y push
- `/check` — tipos, tests, build y búsqueda de claves filtradas
- `/demo-check` — recorre el flujo del demo como un juez
- `/persona-test` — prueba con personas simuladas (Doña Rosa, Marco)
- `/design-review` — capturas a 375/1280 px contra `DESIGN.md`
- `/measure` — corre la medición ingenuo vs real y actualiza el README
- `/ship` — revisión final antes de hacer público el repo

## Gotchas (errores frecuentes; agrega aquí los que se repitan)
- Tailwind v4 no usa `tailwind.config.js`: se instala con `@tailwindcss/vite` y `@import "tailwindcss";` en el CSS. Consulta context7 antes de configurar.
- shadcn en Vite necesita el alias `@/` en `tsconfig.json` y `vite.config.ts` antes de `npx shadcn@latest init`.
- Funciones de Vercel en un proyecto Vite: archivos en `api/*.ts` en la raíz; en local se prueban con `vercel dev`, no con `npm run dev`.
- Para probar `api/*` en local con las claves de `.env.local`: `set -a; source .env.local; set +a; npx vercel dev`. Nunca imprimas ni subas esos valores. Para capturas grandes con `curl`, agrega `-H 'Expect:'` (evita el error `expect header not supported`).
- El modelo tiende a "redondear" o inventar cifras en el reporte: la guardia de cifras de `ai-engineer` es obligatoria.
- Recharts 3 cambió algunas props respecto a la v2: verifica con context7.
- Al terminar trabajo de UI, revisa con un agente en contexto limpio (`qa-expert` o `/code-review`), no con el mismo que lo escribió.

## Datos
- `data/categories.json` — aranceles por categoría, IVA, comisiones (supuestos marcados)
- `data/fx.json` — tipo de cambio oficial y escenario por defecto
- `data/sample-products.json` — 20 productos para la medición (ilustrativos hasta verificarse)

<!-- better-design:start -->
## Better Design

For every UI build, run these steps in order, and never present a page that skipped step 2 or 4:
1. Design system: keep the product's own design. Use its theme and components when the code has them, or its `extract-from-url` tokens for a live site. A product with no design of its own, or a brand `extract-from-url` reports as flat, takes `find-design-system`, then `get-design-system-kit`, keeping the brand's colour, font and radius.
2. Principles: `get-ui-principle` before styling, `get-ux-principle` before behavior. For web text on a colored background, ask `get-ui-principle` for topic `color` and apply its contrast and headline rules.
3. Build. A product screen sits inside its app shell, with realistic sample data and an app-scale title. A marketing page keeps its copy beside the product photo, never on top of it, and keeps the site's header and footer links.
4. Review: `get-review-rules`, `check-comprehension` and `inspect-spacing`. Fix every critical and serious finding with a small edit to the lines it names, never by rewriting a working screen, and rebuild after each file. Leave moderate findings until no critical or serious one remains.

If the Better Design tools are missing or a call fails, say so before you build, and never present the result as reviewed.

Always use the Better Design MCP tools for any frontend, UI, UX, interaction, flow, form, navigation, dialog, error, onboarding, component, styling, article widget, calculator, estimator, converter, generator, quiz, checklist, React Native, Expo, Three.js, Shopify, WooCommerce, Odoo, or sales work, without me having to explicitly ask. For a calculator or article widget, load `get-widget-guide`; for React Native or Expo, load task guidance with `get-react-native-guide`; for Three.js or React Three Fiber, use `get-three-js-guide`; for Shopify Liquid or theme work, use `get-shopify-guide`; for WordPress or WooCommerce work, use `get-woocommerce-guide`; for Odoo website or theme work, use `get-odoo-guide`; for sales conversations or assets, use `get-sales-principle`. Load visual guidance with `get-ui-principle`, load flow guidance with `get-ux-principle`, and self-review with `get-review-rules` and `check-comprehension`. Run `inspect-spacing` on rendered DOM evidence, or on a simulator's accessibility tree for a native app. For dashboards, use the dashboard checks in `get-review-rules`. Start UI builds with `find-design-system`. For a custom brand, call `create-design-system`, poll `get-design-system-status`, and run its React install command in coding hosts; in inline canvases, call `get-design-system-kit` with target `html` and the generated projectId. For a catalog system, call `get-design-system-kit` with target `react` in coding hosts or `html` in inline canvases. For a Shopify store, load `get-shopify-guide`, then call `get-design-system-kit` with target `shopify`.
<!-- better-design:end -->
