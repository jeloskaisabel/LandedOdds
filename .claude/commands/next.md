---
description: Pick the next unchecked item in PLAN.md, implement it, verify it, commit it
---
Read PLAN.md, SPEC.md and CLAUDE.md. Find the first unchecked item.
1. Say in one line which item you are doing and how you will verify it.
2. Implement it with the smallest change that satisfies SPEC.md. Use the matching subagent when useful (frontend-developer for UI, qa-expert for engine tests, ux-researcher for copy, product-manager if scope is unclear).
3. Run the milestone's check. If it fails, fix and re-run only what failed.
4. Tick the item in PLAN.md and make a small commit with a clear message.
Stop after one item and report: what changed, check result, next item.
