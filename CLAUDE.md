# CLAUDE.md

Proyecto: LandedOdds — simulador de rentabilidad y riesgo para importadores en Bolivia.
Lee `SPEC.md` antes de cualquier cambio. Es la fuente de verdad del alcance.
Sigue `PLAN.md` en orden (hitos M1 a M7). Usa `/next` para avanzar un ítem a la vez.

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

## Equipo de subagentes (`.claude/agents/`)
- `product-manager`: alcance, prioridades, criterios de aceptación. Corta todo lo que no sirva al demo.
- `ux-researcher`: flujo, textos, pruebas con personas simuladas del contexto boliviano.
- `frontend-developer`: UI en React, gráficos, accesibilidad básica.
- `qa-expert`: tests del motor, pruebas de punta a punta en el navegador, revisión antes de cada entrega.

## Comandos de Claude Code (`.claude/commands/`)
- `/next` — toma el siguiente ítem de PLAN.md, lo implementa, lo verifica y hace commit
- `/check` — tipos, tests, build y búsqueda de claves filtradas
- `/demo-check` — recorre el flujo del demo como un juez
- `/persona-test` — prueba con personas simuladas (Doña Rosa, Marco)
- `/measure` — corre la medición ingenuo vs real y actualiza el README
- `/ship` — revisión final antes de hacer público el repo

## Datos
- `data/categories.json` — aranceles por categoría, IVA, comisiones (supuestos marcados)
- `data/fx.json` — tipo de cambio oficial y escenario por defecto
- `data/sample-products.json` — 20 productos para la medición (ilustrativos hasta verificarse)
