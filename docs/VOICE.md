# VOICE — how LandedOdds talks

## Tone in one line
**Like a friend who knows customs and tells you the truth before you send your money.** Clear, warm, direct. Never a bank, never a professor, never a salesperson.

## Rules
1. **Speak to Doña Rosa first.** If a market seller in El Alto would not say the word, don't use it on the main screen. Technical terms live in "Detalle avanzado", each with a one-line explanation.
2. **"Tú", short sentences, one idea each.** Max ~15 words per sentence on the main flow.
3. **Say what it means for her money**, not what the model did. "Pierdes plata en 5 de cada 10 casos" beats "probabilidad de pérdida 52 %".
4. **Frequencies, not percentages or percentiles**, on the main screen: "5 de cada 10", "casi siempre", "rara vez".
5. **Honest, never alarmist, never a promise.** "Con estos números, es arriesgado" — not "¡No lo hagas!" and never "vas a ganar".
6. **Every assumption is visible and editable**, said as "Usamos… · cámbialo".
7. **Bolivian money words:** plata, Bs, $us, "el dólar", "el despachante", "la aduana". Numbers with comma decimals (11,74).
8. **Verbs on buttons**: "Ver si me conviene", "Buscar en Alibaba", "Cambiar".
9. **English version**: same tone, plain words, explain Bolivian terms once (despachante = customs broker).

## Glossary: replace on the main flow
| Avoid | Say instead | Where the technical term may stay |
|---|---|---|
| FOB | precio en China (sin envío) | Detalle avanzado: "FOB = precio del proveedor, sin flete ni seguro" |
| CIF | precio + envío + seguro | Detalle avanzado |
| GA / Gravamen Arancelario | arancel (impuesto de aduana) | chip: "Arancel 0 % · DS 5518" |
| Landed / costo landed | lo que te cuesta tenerlo en La Paz | — |
| Margen ingenuo | lo que crees que ganas | — |
| Margen real (mediana) | lo que de verdad ganas (caso típico) | — |
| Mediana, P10, P90 | caso típico, caso malo, caso bueno | Detalle avanzado |
| Probabilidad de pérdida 52 % | pierdes plata en 5 de cada 10 casos | — |
| Escenarios | casos posibles | "Probamos 10.000 casos posibles" |
| Presión de contrabando | competencia con mercadería de contrabando (baja tu precio) | — |
| ρ de Spearman | (hide) "lo que más pesa en tu resultado" | Detalle avanzado |
| Supuesto editable | "Usamos este dato · cámbialo" | — |
| Tipo de cambio al pagar | el dólar cuando pagues | — |
| Despacho / fees | despachante y trámites | — |
| Payback | en cuántos meses recuperas tu plata | — |

## Rewrites for current strings (src/ui/i18n.ts, ES)
| Key | Now | New |
|---|---|---|
| tagline | ¿Tu importación va a rendir? Míralo antes de transferir la plata. | ¿Te conviene importarlo? Descúbrelo antes de mandar tu plata. |
| hero.support | Simula 10.000 escenarios con aranceles, tipo de cambio, flete y contrabando. | Probamos 10.000 casos posibles con el dólar, el flete, la aduana y la competencia. En segundos. |
| hero.tryExample | Probar con un ejemplo | Ver un ejemplo (audífonos) |
| form.simulate | Simular 10.000 escenarios | Ver si me conviene |
| q1.hint | Descríbelo como lo dirías por WhatsApp… | Pega el anuncio de Alibaba, sube una captura o escríbelo como por WhatsApp. |
| q1.categoryHint | El arancel y el flete salen de esta categoría. En el próximo hito… | Con esto sabemos cuánto cobra la aduana y cómo viaja. |
| q3.title / hint | ¿Cuánto pagas por unidad en China? / El precio FOB en dólares, sin flete. | ¿Cuánto cuesta cada uno en China? / El precio del proveedor en dólares, sin el envío. |
| q4.hint | El precio al que lo ofreces en bolivianos. | A cuánto lo venderías en tu puesto o por internet, en Bs. |
| q5.hint | Una estimación basta: el motor la trata como un rango. | Un cálculo aproximado basta. Nosotros probamos más y menos. |
| q5.routeHint | Cambia el costo del tramo a La Paz y el riesgo de demora por bloqueos. | Cada puerto tiene otro costo y otro riesgo de bloqueos. |
| form.uncertainty | Probamos 10.000 escenarios con variaciones realistas: FOB ±10 %… | Nada sale exacto: probamos tu precio un poco más caro y más barato, y el dólar y el flete subiendo y bajando. |
| form.advanced | Ajustes avanzados (para asesores) | Más opciones (para asesores) |
| results.winSentence | Ganas en {n} de cada 10 escenarios | Ganas plata en {n} de cada 10 casos |
| meanings.ok / risky / no | Vale la pena / Riesgoso / No conviene | Te conviene / Es arriesgado / Así no te conviene |
| results.payback | Recuperas tu inversión en ~{n} meses | Recuperas tu plata en unos {n} meses |
| results.paybackNever | No recuperas la inversión | En el caso típico no recuperas tu plata |
| results.neverPct | En {pct} de los escenarios la inversión no se recupera. | Pasa en {n} de cada 10 casos. |
| results.probLoss | Probabilidad de pérdida | Pierdes plata |
| naiveReal.heading | Lo que creías vs lo que realmente ganas | Lo que parece vs lo que de verdad ganas |
| naiveReal.naive | Margen ingenuo | Lo que parece (precio de venta − precio en China) |
| naiveReal.real | Margen real (mediana) | Lo que de verdad ganas (caso típico) |
| naiveReal.gap | diferencia | se te va en costos que no se ven |
| manifest.heading | Manifiesto de costos hasta La Paz | Lo que pagas hasta tenerlo en La Paz |
| manifest.landed | COSTO LANDED | TOTAL EN LA PAZ |
| manifest.ga | GA (ARANCEL) | ARANCEL |
| manifest.fees | DESPACHO | DESPACHANTE Y TRÁMITES |
| tips.freight | Mar China → Chile. Reparto por contenedor completo. | El barco de China a Chile. Si compartes contenedor, pagas tu parte. |
| tips.ga | Gravamen Arancelario sobre el valor CIF. | El impuesto de aduana. Hoy {rate} % por el {decree}. |
| tips.iva | 14,94 % sobre CIF + GA. No es costo si recuperas crédito fiscal. | 14,94 %. Lo pagas siempre al sacar la mercadería de aduana. |
| contraband | Presión de contrabando (%) | ¿Hay contrabando de esto? (baja tu precio) |
| whatIf.hint | Mueve los controles: el motor vuelve a simular… | Mueve y mira cómo cambia tu resultado. |
| drivers | Qué mueve más el resultado | Lo que más pesa en tu resultado |
| ai.heading | Reporte en palabras simples | Lo que te diría un asesor |
| ai.copy | Copiar para WhatsApp | Copiar para mandar por WhatsApp |
| limits | Aranceles por categoría (confirma con un despachante)… | Esto es una guía, no un trámite oficial: confirma el arancel con un despachante. No incluye mercadería que no se venda ni almacenaje. |

## AI report voice (for /api/explain)
4–6 short sentences, in this order: verdict in plain words → the one thing that most puts her money at risk → what to check before paying (one action) → one honest limit. Same glossary. No numbers that are not in the engine JSON.
