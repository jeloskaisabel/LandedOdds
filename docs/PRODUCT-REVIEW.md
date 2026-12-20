# Product review — Dec 20, 2026 (before D2/L/M4)

Why: the first version was designed piece by piece. This review checks the whole journey of a first-time importer against real 2026 rules and data.

## Gaps found
| # | Gap | Impact | Fix (milestone) |
|---|---|---|---|
| 1 | ~20 inputs, ranges everywhere | Beginners quit before seeing a result | Guided 3-question flow, automatic uncertainty (D2) |
| 2 | Route fixed to Arica | Ignores Peru/Iquique and blockade risk (Arica ~70 % of cargo; 120 % occupancy in June 2026) | Route step + delay risk (D2, data/routes.json) |
| 3 | Product typed by hand | Friction; prices from listings are tiered | Paste listing text or screenshot → open model extracts price tiers, MOQ (M4) |
| 4 | **Tariffs wrong for 2026** | DS 5518 sets GA 0 % for "línea negra" electronics (our demo product: headphones) and DS 5516 for industrial machinery, until 31/12/2026 | `gaBenefit` in categories + legal.json (L) |
| 5 | **Benefit expiry not modelled** | An order placed today arrives in 2027, after the 0 % expires (unless renewed) | Two scenarios: renewed vs expired (L) |
| 6 | No "can I import this?" check | Used clothing is prohibited (DS 28761); food/cosmetics need prior authorization | Legal check step (L) |
| 7 | Capital not asked; MOQ ignored | Doña Rosa has $800; supplier MOQ may exceed it | Capital first + MOQ warning (L) |
| 8 | One shipping mode | Small orders go by courier/air, big ones by container: freight and time differ | Mode from order size (L) |
| 9 | Direct Alibaba connection | No official buyer API; scrapers break and conflict with ToS | Paste/screenshot now; SearchAPI.io alibaba_search after submission |

## Sources
- DS 5518 (Aduana Nacional): https://www.aduana.gob.bo/todo-lo-que-debe-saber-sobre-el-nuevo-decreto-5518
- DS 5516 and 2026 benefits (Ferrere): https://www.ferrere.com/es/novedades/beneficios-arancelarios-vigentes-para-2026/
- Used clothing ban: https://es.indetexx.com/importar-ropa-americana-a-bolivia-realidad-del-mercado-2026/
- Arica saturation June 2026: https://eju.tv/2026/06/colapsa-la-salida-al-pacifico-y-el-comercio-exterior-entra-en-jaque/
- Alibaba search API (third party): https://www.searchapi.io/docs/alibaba-search-api
