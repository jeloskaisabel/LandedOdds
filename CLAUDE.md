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
- El modelo tiende a "redondear" o inventar cifras en el reporte: la guardia de cifras de `ai-engineer` es obligatoria.
- Recharts 3 cambió algunas props respecto a la v2: verifica con context7.
- Al terminar trabajo de UI, revisa con un agente en contexto limpio (`qa-expert` o `/code-review`), no con el mismo que lo escribió.

## Datos
- `data/categories.json` — aranceles por categoría, IVA, comisiones (supuestos marcados)
- `data/fx.json` — tipo de cambio oficial y escenario por defecto
- `data/sample-products.json` — 20 productos para la medición (ilustrativos hasta verificarse)
