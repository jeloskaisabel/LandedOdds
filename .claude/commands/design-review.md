---
description: Visual review with Playwright screenshots at 375 and 1280 px against DESIGN.md
---
Use the ui-designer subagent with the frontend-design skill. Start the dev server if needed. With Playwright MCP, open the app, click "Probar con un ejemplo", and take screenshots at 375x812 and 1280x800 of: hero, verdict, comparison bars, waterfall, histogram, drivers, report. Compare against DESIGN.md (structure, tokens, hierarchy, motion, accessibility). If the Better Design MCP is available, also apply its `accessibility` and `visual-design` review rules (review only; keep the DESIGN.md style). Return the 5 highest-impact fixes, then apply them, re-screenshot and commit + push.
