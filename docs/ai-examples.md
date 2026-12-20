# AI examples — request / response pairs

Two serverless functions call Fireworks open models (OpenAI-compatible API at
`https://api.fireworks.ai/inference/v1/chat/completions`). The key lives only in
the server env var `FIREWORKS_API_KEY`; the browser calls `/api/*` and never sees it.

Models (overridable with env vars):

| Function | Primary | Fallback |
|---|---|---|
| `/api/classify` (text) | `accounts/fireworks/models/glm-5p3-flash` (`FIREWORKS_CLASSIFY_MODEL`) | offline rules |
| `/api/classify` (screenshot) | `accounts/fireworks/models/kimi-k3` (`FIREWORKS_VISION_MODEL`) — verify the vision model id with a live call | offline rules (text only) |
| `/api/explain` | `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast` (`FIREWORKS_EXPLAIN_MODEL`) | `accounts/fireworks/models/glm-5p3-flash` → engine template |

> **Note on this capture.** `FIREWORKS_API_KEY` was not set in the build
> environment, so the three pairs below are the real responses of the deployed
> handlers in their offline paths (deterministic listing parser, URL-blocked
> message, engine-only template). The prompts and model ids are the ones the
> handlers send to Fireworks when the key is present; re-run the `curl`
> commands at the end with the key set to capture the live model responses and
> replace these three pairs.

## 1. POST /api/classify — listing text (offline path)

Request:

```json
{ "text": "<contents of docs/demo/earbuds.txt>" }
```

Response (HTTP 200):

```json
{
  "productName": "auriculares bluetooth TWS",
  "category": "electronics_small",
  "fobUsd": { "min": 2.3, "max": 2.89 },
  "moq": 1,
  "unitsSuggested": 200,
  "confidence": 0.45,
  "question": null,
  "gaRange": [0.1, 0.2],
  "source": "offline",
  "model": "reglas locales",
  "ms": 1
}
```

The GA range always comes from `data/categories.json` for the returned category
id; the model only picks the category (enum) and reads the price tiers.

## 2. POST /api/classify — pasted URL only (server fetch blocked)

Request:

```json
{ "text": "https://www.alibaba.com/product-detail/example.html" }
```

Response (HTTP 200):

```json
{
  "error": "url-blocked",
  "message": "La página no dejó leer el anuncio. Pega el texto del anuncio o sube una captura."
}
```

The function tries a server-side fetch with a 5 s timeout; marketplaces usually
block bots, so it asks for the text or a screenshot instead of scraping.

## 3. POST /api/explain — engine JSON → plain-Spanish report (template path)

Request:

```json
{
  "report": {
    "lang": "es",
    "verdict": "risky",
    "winsOfTen": 5,
    "lossesOfTen": 5,
    "probLoss": 0.52,
    "probTarget": 0.3,
    "targetMarginPct": 0.3,
    "naiveMarginPct": 1.09,
    "realMargin": { "p10": -0.4, "p50": 0.12, "p90": 0.55 },
    "paybackMonths": { "p10": 3.2, "p50": 7.8, "p90": null },
    "paybackNeverPct": 0.2,
    "topDrivers": [{ "label": "el precio de venta", "spearman": 0.81 }],
    "product": "Audífonos bluetooth",
    "category": "Electrónica de consumo pequeña",
    "gaRatePct": 15,
    "landedUsd": 1270,
    "landedBs": 15244,
    "units": 200,
    "salePriceBs": 80,
    "fobUnitUsd": 3.2,
    "fxPay": 12,
    "shippingMode": "Courier express (aéreo)"
  }
}
```

Response (HTTP 200):

```json
{
  "text": "Con estos números, es arriesgado. Ganas plata en 5 de cada 10 casos y pierdes en 5. Recuperas tu plata en unos 7,8 meses. Lo que más mueve tu resultado es el precio de venta. Antes de pagar, confirma el arancel (hoy 15 %) y el precio de venta (80 Bs) con tu despachante. Esto es una guía, no un trámite oficial.",
  "model": "plantilla del motor (sin clave)",
  "ms": 15,
  "source": "template",
  "retries": 0
}
```

With the key set, the response carries `"source": "model"`, the Fireworks model
id and its latency in ms, which the UI shows in the report badge. Every model
answer passes the number-fidelity guard (`src/ai/guard.ts`): any number not
present in the request JSON triggers one corrective retry, then the fallback
model, then this template. Unit tests cover fabricated → retry → template
(`src/ai/guard.test.ts`).

## Prompts sent to Fireworks

- `classify` system prompt: `CLASSIFY_SYSTEM_PROMPT` in `src/ai/classify.ts`
  (JSON schema with the category enum, `fobUsd`, `moq`, `unitsSuggested`,
  `confidence`, `question`; never invent prices).
- `explain` system prompt: `VOICE_ES` / `VOICE_EN` in `src/ai/guard.ts`
  (4–6 sentences, order: verdict → main risk → what to check → honest limit;
  only numbers from the JSON; same voice as `docs/VOICE.md`).

## Capturing live pairs (with `FIREWORKS_API_KEY` set)

```bash
# classify (text)
curl -s "$BASE/api/classify" -H 'Content-Type: application/json' \
  -d "$(jq -Rs '{text: .}' docs/demo/earbuds.txt)"

# explain
curl -s "$BASE/api/explain" -H 'Content-Type: application/json' \
  -d '{"report": { ...same object as pair 3... }}'
```
