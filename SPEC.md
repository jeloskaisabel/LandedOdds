# LandedOdds — Especificación (buildathon Fireworks, track Indie, open weights)

## Resumen (180 caracteres, para el formulario)
For Bolivian import advisors and first-time importers: see your real margin, chance of loss and payback time before you wire money, under a floating dollar and volatile freight.

## Usuario y problema
- **Usuario principal:** asesores de importación en Bolivia (cursos con cientos o miles de alumnos, agentes de compra en China) y principiantes que importan con $us 500 a 1.500.
- **Problema:** las calculadoras existentes (p. ej. MSPRO de Detodo, boliviaconsulta) dicen cuánto cuesta traer un producto, no si vas a ganar. Desde el 29 de junio de 2026 el boliviano flota, el flete China–Chile pasó de $us 1.000–1.500 a $us 6.000–10.000 por contenedor, y el IVA de importación (14,94%) más el arancel (0–40%) pueden sumar 60–65% del FOB en ropa. El error típico: elegir el producto por gusto y calcular el margen como "precio de venta menos precio en China".
- **Diferencia:** no repetimos la calculadora de costos. Damos **probabilidad de ganar, rango de margen real y meses para recuperar la inversión**, con el riesgo principal explicado.

## Flujo único de punta a punta (el demo)
1. **Explorar (opcional):** capital + interés → 3 a 5 categorías comparadas por arancel, capital mínimo, logística, riesgo de contrabando y crecimiento de importaciones (datos IBCE). Siempre "consultor que explica", nunca "compra esto".
2. **Describir el producto:** texto libre ("audífonos bluetooth, 200 unidades, $us 3,20 c/u en Alibaba"). Un modelo abierto de Fireworks sugiere la categoría y el rango de arancel, con nivel de confianza y una pregunta si falta información. El usuario confirma o corrige.
3. **Parámetros:** se precargan por categoría; el usuario ajusta precio de venta (mín/probable/máx), ventas por mes, tipo de cambio y transporte.
4. **Simular:** motor determinista + Monte Carlo (10.000 escenarios) en el navegador.
5. **Resultado:** margen ingenuo vs margen real, probabilidad de pérdida, meses para recuperar, gráfico de distribución y "qué mueve más el resultado" (sensibilidad).
6. **Reporte:** el modelo abierto redacta en español simple qué significa y qué revisar antes de transferir. El texto se genera SOLO a partir de los números del motor (se le pasan como JSON); no inventa cifras.

## Motor de cálculo (TypeScript puro, `src/engine/`, con tests)
Entradas (por escenario):
- `fobUnitUsd`, `qty` → `fobUsd = fobUnitUsd * qty`
- `freightUsd` (rango: mín/probable/máx; aéreo o marítimo consolidado)
- `insuranceUsd` (por defecto 2% del FOB)
- `cifUsd = fobUsd + freightUsd + insuranceUsd`
- `gaRate` (arancel de la categoría, editable) → `gaUsd = cifUsd * gaRate`
- `ivaUsd = (cifUsd + gaUsd) * 0.1494` (verificar si otros cargos entran en la base; dejarlo configurable)
- `feesUsd` = despacho/agencia/almacenaje/verificación (por defecto 5% del FOB, rango 4–7%) + transporte interno
- `landedUsd = cifUsd + gaUsd + ivaUsd + feesUsd`
- `fxPay` (Bs/USD al pagar) y `fxSell` (Bs/USD equivalente al vender, 45–60 días después por barco, 7–15 por avión); el usuario da el tipo de cambio de hoy y un rango de variación (%). Valores por defecto en `data/fx.json` (oficial Bs 11,96 al 2 dic 2026; escenario 11,5 / 12,0 / 13,2).
- `landedBs = landedUsd * fxPay`
- `salePriceBs` por unidad (triangular mín/probable/máx), `unitsPerMonth` (triangular), `contrabandPressure` (0–1, baja el precio efectivo)
- Ingresos y meses: vender `qty` a `unitsPerMonth` → `monthsToSell`; ganancia = ingresos − `landedBs`; `paybackMonths` = mes en que los ingresos acumulados superan `landedBs`

Salidas:
- `naiveMarginPct = (salePriceLikelyBs / fxToday - fobUnitUsd) / fobUnitUsd`
- `realMargin`: p10, p50, p90
- `probLoss = P(ganancia < 0)`, `probTarget = P(margen ≥ objetivo del usuario)`
- `paybackMonths`: p10, p50, p90
- Sensibilidad: correlación de rangos (Spearman) entre cada entrada aleatoria y la ganancia → top 3 factores

Reglas:
- Distribuciones triangulares; semilla fija para que el demo sea reproducible.
- Todo número mostrado sale del motor. El modelo de lenguaje nunca calcula.
- Tests (vitest) con al menos 3 casos verificados a mano, incluido el ejemplo de ropa de la guía de Detodo (FOB 10.000, GA 30%).

## Uso de modelos (Fireworks, open weights, vía Nexus para construir)
- **Para construir:** Claude Code con Nexus CLI (`nexus claude`), modelo `auto`, sin claves de modelos cerrados (Auto usa solo modelos abiertos de Fireworks). Ver qué modelo sirvió cada turno con `nexus claude usage`. Guardar captura del panel de uso.
- **Dentro de la app (2 llamadas):** API compatible con OpenAI de Fireworks, base URL `https://api.fireworks.ai/inference/v1`. La clave va en una función de servidor (`/api/*`), nunca en el navegador.
  - `/api/classify`: `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast` (verificado como el más rápido en vivo; configurable con `FIREWORKS_CLASSIFY_MODEL`) con `response_format: { type: "json_schema", ... }` → `{ category, gaMin, gaMax, confidence, question? }`. La categoría debe existir en `data/categories.json`; si no, se pide confirmación.
  - `/api/explain`: `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast` (Ultra-fast, preview) para que el reporte aparezca casi al instante; si falla, reintentar con `glm-5p3-flash`. Mostrar en la UI el modelo y el tiempo de respuesta (ms): es el gancho "ultra-fast" del demo.
  - Prueba rápida de la clave:
    ```
    curl https://api.fireworks.ai/inference/v1/chat/completions -H "Authorization: Bearer $FIREWORKS_API_KEY" -H "Content-Type: application/json" -d '{"model":"accounts/fireworks/models/glm-5p3-flash","messages":[{"role":"user","content":"Hola"}]}'
    ```
  - Verificar los IDs en https://fireworks.ai/models antes de usarlos (docs revisadas el 20 dic 2026). Nexus lista además `deepseek-v4p1-flash-1214-ultrafast` y `glm-5p3-flash-ultrafast`: si la API acepta esas versiones, usar la más nueva. Dejar el ID en una constante configurable.
  1. `classify`: descripción → `{categoria, gaRango, confianza, preguntaSiFalta}` en JSON.
  2. `explain`: resultados del motor (JSON) → reporte en español de 150–250 palabras + checklist de 5 puntos.

## Medición (el número para el jurado)
- `scripts/naive-vs-real.ts` corre el motor sobre ~20 productos típicos de principiante (`data/sample-products.json`).
- Los precios FOB y de venta local deben venir de fuentes reales anotadas (listado de Alibaba, tienda o Marketplace local, fecha). Si no hay tiempo, marcar el set como "ilustrativo" en la página y el video.
- Reporte: margen ingenuo promedio vs margen real p50, cuántos productos tienen >30% de probabilidad de pérdida, y el factor de riesgo más común.

## Stack sugerido
Vite + React + TypeScript, Recharts para gráficos, Vercel (funciones `/api`), vitest. Interfaz en inglés y español (selector), demo en español con subtítulos opcionales.

## Límites (mostrar en la app y en el video)
- Aranceles por categoría son rangos; la partida exacta la confirma un despachante o la Aduana Nacional.
- No hay datos públicos de precios de venta en Bolivia: el usuario los ingresa.
- No modela contrabando con datos; es un ajuste manual.
- No es asesoría financiera ni legal.

## Fuera de alcance (siguiente paso)
Tendencias por partida con microdatos del INE, integración con asesores, historial de tipos de cambio.

## Fuentes
- Guía de aranceles 2026: https://www.detodoimportaciones.com/blog-aranceles-bolivia-2026.html
- El Deber, 15 dic 2026: https://eldeber.com.bo/economia/comprar-barato-china-no-basta-claves-importar-forma-exitosa_1797337854
- Tipo de cambio flexible (29 jun 2026): https://www.agenciabeat.com/2026/06/bolivia-abandona-el-tipo-de-cambio-fijo.html
- Tipo de cambio dic 2026 y trayectoria desde la flotación: ver `data/fx.json` (Correo del Sur, 24 nov y 2 dic 2026).
- Calculadora de aduana (referencia de fórmulas): https://boliviaconsulta.com/finanzas/calculadora-aduana-bolivia/
- IBCE, importaciones a junio 2026: https://www.ibce.org.bo//images/ibcecifras_documentos/Cifras_1.442_Importaciones_junio_2026_1786979810.pdf
- Detodo Importaciones (MSPRO): https://detodoimportaciones.com/
