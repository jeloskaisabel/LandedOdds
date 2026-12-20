# AI examples — live request / response pairs

These three pairs were captured from the running handlers against the Fireworks
OpenAI-compatible API (`https://api.fireworks.ai/inference/v1/chat/completions`)
with the local server started using `set -a; source .env.local; set +a; npx vercel dev`.
No API key is included in the requests or responses below. Latencies are the
handler-reported `ms` values from those calls (wall time includes local network
and serialization).

Models:

| Function | Primary | Fallback |
|---|---|---|
| `/api/classify` (text) | `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast` (`FIREWORKS_CLASSIFY_MODEL`) | offline rules |
| `/api/classify` (screenshot) | `accounts/fireworks/models/kimi-k3` (`FIREWORKS_VISION_MODEL`) | offline rules (text only) |
| `/api/explain` | `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast` (`FIREWORKS_EXPLAIN_MODEL`, `reasoning_effort: "none"`) | `accounts/fireworks/models/glm-5p3-flash` → engine template |

The classifier default was chosen after live benchmarks on the earbuds listing:
DeepSeek V4.1 Flash 1017 Ultra-fast was the fastest valid model (952–1081 ms,
median 969 ms) ahead of Kimi K3.1 Pro Ultra-fast (1091–1402 ms, median 1156 ms)
and GLM 5.3 Flash (1765–2100 ms, median 1855 ms). All three returned
`electronics_small`, FOB `{ "min": 2.15, "max": 2.3 }`, and MOQ `1`.

## 1. POST /api/classify — listing text (live model)

Request:

```json
{ "text": "<contents of docs/demo/earbuds.txt>" }
```

Response (HTTP 200, handler `ms`: **2196**):

```json
{
  "productName": "Auriculares TWS inalámbricos Bluetooth 5.3 HiFi deportivos",
  "category": "electronics_small",
  "fobUsd": { "min": 2.15, "max": 2.3 },
  "moq": 1,
  "unitsSuggested": 100,
  "confidence": 0.9,
  "question": null,
  "gaRange": [0.1, 0.2],
  "source": "model",
  "model": "accounts/fireworks/models/glm-5p3-flash",
  "ms": 2196
}
```

The GA range always comes from `data/categories.json` for the returned category
id; the model only picks the category (enum) and reads the price tiers. This
capture predates switching the default classifier to DeepSeek Ultra-fast; the
same request against the Ultra-fast model returned:

```json
{
  "productName": "Auriculares TWS inalámbricos Bluetooth 5.3 HiFi deportivos",
  "category": "electronics_small",
  "fobUsd": { "min": 2.15, "max": 2.3 },
  "moq": 1,
  "unitsSuggested": 100,
  "confidence": 0.9,
  "question": null,
  "gaRange": [0.1, 0.2],
  "source": "model",
  "model": "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast",
  "ms": 952
}
```

## 2. POST /api/classify — listing screenshot (live vision model)

Request:

```json
{
  "imageBase64": "<base64 of docs/demo/earbuds.png>",
  "mime": "image/png"
}
```

Response (HTTP 200, handler `ms`: **14316**):

```json
{
  "productName": "Auriculares inalámbricos TWS Bluetooth 5.3 HiFi",
  "category": "electronics_small",
  "fobUsd": { "min": 2.15, "max": 2.3 },
  "moq": 1,
  "unitsSuggested": 100,
  "confidence": 0.92,
  "question": null,
  "gaRange": [0.1, 0.2],
  "source": "model",
  "model": "accounts/fireworks/models/kimi-k3",
  "ms": 14316
}
```

The vision model id was verified with this live call. Large screenshot bodies
need `curl -H 'Expect:'`; without it the local proxy returns HTTP 500
(`expect header not supported`).

## 3. POST /api/explain — engine JSON → plain-Spanish report (live model)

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

Response (HTTP 200, handler `ms`: **856**, wall time 1.19 s):

```json
{
  "text": "Es riesgoso: ganas 5 de cada 10 casos y pierdes 5.\nLo que más te pega es el precio de venta.\nAntes de pagar, revisa cuánto se vende de verdad a ese precio.\nOjo: en 2 de cada 10 casos nunca recuperas la plata.",
  "model": "accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast",
  "ms": 856,
  "source": "model",
  "retries": 0
}
```

DeepSeek Ultra-fast is a reasoning model: with reasoning on, a short report
spends the whole `max_tokens` budget on hidden reasoning and returns empty
content (`finish_reason: "length"`) after ~1.5 s. `/api/explain` now sends
`reasoning_effort: "none"` to the DeepSeek router, so the answer comes back in
0.75–0.93 s with `retries: 0` across repeated live calls. A second live check
with a benefit-expiry report (arrival `2027-01-29`, `DS 5518` valid until
`2026-12-31`, `expiredWinsOfTen: 7`) also returned `source: "model"`,
`retries: 0` in 0.79–0.82 s and cited the dates and decree correctly.

The prompt sends the report JSON already rounded the way the UI shows it
(`modelReport`: percentages in points with 1 decimal, e.g. `realMarginPct.p50`
13.6 instead of 0.13627; money whole; dates, `DS 5518` and `scenarios: 10000`
kept). The number-fidelity guard (`src/ai/guard.ts`) accepts a token if it
equals an allowed value rounded to 0–2 decimals (so "13,6 %" passes for
0.13627) while still rejecting invented figures: a bad number triggers one
corrective retry, then the fallback GLM model, then the engine template. Unit
tests cover rounding, fabricated → retry → template, and the template passing
its own guard (`src/ai/guard.test.ts`).

## Prompts sent to Fireworks

- `classify` system prompt: `CLASSIFY_SYSTEM_PROMPT` in `src/ai/classify.ts`
  (JSON schema with the category enum, `fobUsd`, `moq`, `unitsSuggested`,
  `confidence`, `question`; never invent prices).
- `explain` system prompt: `VOICE_ES` / `VOICE_EN` in `src/ai/guard.ts`
  (4–6 sentences, order: verdict → main risk → what to check → honest limit;
  use the rounded JSON numbers as they appear; same voice as `docs/VOICE.md`).

## Reproducing the captures

```bash
set -a; source .env.local; set +a
npx vercel dev --listen 3002

# classify (text)
curl -s http://localhost:3002/api/classify \
  -H 'Content-Type: application/json' -H 'Expect:' \
  -d "$(jq -Rs '{text: .}' docs/demo/earbuds.txt)"

# classify (screenshot)
jq -Rs '{imageBase64: ., mime: "image/png"}' < <(base64 < docs/demo/earbuds.png | tr -d '\n') |
  curl -s http://localhost:3002/api/classify \
    -H 'Content-Type: application/json' -H 'Expect:' --data-binary @-

# explain
curl -s http://localhost:3002/api/explain \
  -H 'Content-Type: application/json' -H 'Expect:' \
  -d '{"report": { ...same object as pair 3... }}'
```
