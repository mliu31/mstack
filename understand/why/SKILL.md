---
name: why
description: "Explain why something is the way it is, from the record: commits, PRs, issues, docs. Use for /why, 'why does X work this way', 'why did we pick Y', design rationale, regressions, or postmortems. Use how for runtime behavior."
argument-hint: "[the thing to explain]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/why/SKILL.md"
---

# Why

Answer from the record, not the code. Read the commits and PR discussions that introduced the target and each later change (`git log --follow`, `git log -S`, `git blame`, `gh pr view`), and other sources if the trail is thin. Cite what the authors wrote, mark your own inferences as inferences, and say what the record does not answer.
