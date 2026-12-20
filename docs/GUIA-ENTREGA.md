# Guía hasta la entrega (hora Bolivia)

Cierre: lunes 21 dic, 12:59 AM (domingo 20, 8:59 PM PT). Apunta a entregar el domingo a las 8 PM.

## Paso 0 (ahora, 20 minutos)
1. Reclama el Nexus Pass con el link del correo "Your Nexus Pass is ready" (mismo email del registro).
2. Instala Nexus CLI (necesita Node 22+): `curl -fsSL https://nexus.fireworks.ai/install.sh | bash`, luego `nexus login` y `nexus claude`. Reinicia Claude Code. Verifica con `nexus claude status` (proveedor Fireworks, modelo `auto`). Sin claves de Anthropic/OpenAI en Nexus, Auto usa solo modelos abiertos. Revisa por turno con `nexus claude usage` y en la status line de Claude Code.
3. Crea el repo público en GitHub y copia dentro el contenido de `repo-kit/` (SPEC.md, CLAUDE.md, .claude/agents/, data/).
4. Crea una API key de la plataforma Fireworks (cuenta separada de Nexus) en https://app.fireworks.ai/settings/users/api-keys y guárdala solo en `.env.local` y en Vercel como `FIREWORKS_API_KEY`. Pruébala con el curl de `SPEC.md`.

## Primer mensaje para Claude Code (pégalo tal cual)
> Lee SPEC.md y CLAUDE.md. Usa el subagente product-manager para convertir la spec en un plan de tareas para las próximas 24 horas, en bloques de 2 a 4 horas, priorizando el flujo único de punta a punta. Después crea el proyecto Vite + React + TypeScript con vitest, y empieza por src/engine con los tests del ejemplo de ropa (FOB 10.000 USD, GA 30%). No avances a la UI hasta que los tests pasen.

## Bloques
| Cuándo | Qué | Listo cuando |
| --- | --- | --- |
| Sáb 18:30–22:00 | Motor + Monte Carlo + tests | `npm test` pasa con 3 casos verificados |
| Sáb 22:00–01:00 | UI del flujo + resultados + gráficos | El ejemplo de audífonos corre de punta a punta en local |
| Dom 09:00–12:00 | `/api/classify` y `/api/explain` con Fireworks + despliegue en Vercel | Link público funcionando |
| Dom 12:00–14:00 | Medición `npm run measure` + página de resultados y límites | Número final para el video |
| Dom 14:00 | Office hours de entregas del buildathon (opcional) | |
| Dom 14:00–17:00 | README, captura del panel de Nexus, nota de uso de Nexus | Checklist completo |
| Dom 17:00–19:00 | Grabar video | Video subido |
| Dom 19:00–20:00 | Entregar en HackerSquad | Confirmación recibida |

Si el sábado a medianoche el flujo no corre de punta a punta, recorta: sin explorador de categorías, sin selector de idioma.

## Medición (30–45 minutos de recolección)
Anota 10 a 20 productos con: precio FOB real (link de Alibaba o similar), precio de venta local real (tienda, Marketplace, con fecha), categoría. Si no alcanzas, marca el set como "ilustrativo".

## Guion del video (3 a 4 minutos, con tu voz, puede ser en español)
1. **Problema (40 s):** "En Bolivia, mucha gente empieza a importar calculando 'precio de venta menos precio en China'. Desde junio el dólar flota, el flete se multiplicó y los impuestos pueden sumar más de la mitad del valor. Las calculadoras dicen cuánto cuesta traerlo, no si vas a ganar."
2. **Cómo lo construí (50 s):** Claude Code con Nexus Auto, equipo de 4 subagentes, qué parte resolvieron modelos abiertos, captura del panel de Nexus.
3. **Demo (90 s):** el ejemplo de audífonos: descripción → categoría sugerida → simulación → margen ingenuo vs real, probabilidad de pérdida, meses para recuperar → reporte.
4. **Número (20 s):** el resultado de la medición y sus límites.
5. **Cierre (10 s):** "My favorite feature about Fireworks Nexus is…" con un ejemplo concreto de tu build.

## Checklist de entrega
- [ ] Repo público con README: usuario, problema, enfoque, cómo correrlo, límites, qué se hizo durante el buildathon
- [ ] Link desplegado que el jurado pueda abrir
- [ ] Video con tu voz (sin voz de IA)
- [ ] Captura del panel de Nexus con datos sensibles tapados
- [ ] Nota corta de cómo usaste Nexus
- [ ] Track Indie, opción open weights only, agente: Claude Code
- [ ] Resumen de 180 caracteres (está en SPEC.md)
