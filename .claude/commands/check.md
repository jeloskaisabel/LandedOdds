---
description: Run type check, tests and build, and report failures briefly
---
Run `npx tsc --noEmit`, `npm test` and `npm run build`. Report only failures with file:line and a one-line cause. If all pass, say so in one line. Also run `grep -r "fw_" dist/ src/ || true` and fail loudly if an API key appears.
