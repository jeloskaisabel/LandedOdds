---
description: Pre-submission review before making the repo public
---
Use the qa-expert subagent and check against the submission checklist in docs/GUIA-ENTREGA.md: README complete (overview ≤180 chars, user, problem, approach, measured number, how Nexus was used, limits), no secrets in the git history (`gitleaks git -v .` if installed, otherwise `git log -p | grep -n "fw_"`), public URL works, `npm test` green, license file present. List what is missing, ordered by risk.
