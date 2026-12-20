---
description: Finish the first unfinished milestone in PLAN.md end to end, verify, commit and push
---
0. `git pull --rebase` first (others push docs to this repo).
Read CLAUDE.md, PLAN.md, SPEC.md (and DESIGN.md for design work). Find the first milestone with unchecked items.
1. In 3 lines: milestone, the subagents you will use (see the "agent:" hint in PLAN.md), and how you will verify it.
2. Implement all its items without stopping between them. Delegate to the named subagents; keep the engine untouched unless the milestone requires it.
3. Run the milestone's check plus `npx tsc --noEmit`, `npm test`, `npm run build`. Fix and re-run only what failed.
4. Tick the items in PLAN.md, commit per item with clear messages, and `git push`.
5. Nexus evidence: run `timeout 15 nexus claude usage < /dev/null` (if it only opens an interactive picker or prints nothing, try `nexus claude usage --help` for a non-interactive/JSON option; if none, ask me to paste it). Take the current session (the newest line: cost, calls, id). Add or update its row in docs/NEXUS-USAGE.md (milestone, what was built, models Auto chose if shown, calls, cost, one note). Never include the $57 "Evaluar consultas del PO" session. Commit "Nexus usage: <milestone>" and push (pull --rebase again if the push is rejected).
Report at the end only: what changed, check results, anything cut, next milestone. If the milestone exceeds its time box by 50%, stop and ask the product-manager agent what to cut.
