---
description: Finish the first unfinished milestone in PLAN.md end to end, verify, commit and push
---
Read CLAUDE.md, PLAN.md, SPEC.md (and DESIGN.md for design work). Find the first milestone with unchecked items.
1. In 3 lines: milestone, the subagents you will use (see the "agent:" hint in PLAN.md), and how you will verify it.
2. Implement all its items without stopping between them. Delegate to the named subagents; keep the engine untouched unless the milestone requires it.
3. Run the milestone's check plus `npx tsc --noEmit`, `npm test`, `npm run build`. Fix and re-run only what failed.
4. Tick the items in PLAN.md, commit per item with clear messages, and `git push`.
5. Remind me to run `nexus claude usage` and add the row to docs/NEXUS-USAGE.md.
Report at the end only: what changed, check results, anything cut, next milestone. If the milestone exceeds its time box by 50%, stop and ask the product-manager agent what to cut.
