---
name: how
description: "Explain how a part of the codebase works: architecture, runtime flow, where things live, which layer owns what. Use for /how, 'how does X work', a walkthrough before changing something, or 'where should this live'. Use why for motivation."
argument-hint: "[subsystem or question]"
disable-model-invocation: true
read-only: false
upstream: pstack/skills/how/SKILL.md
---

# How

Explore the codebase to answer "how does X work?". If the scope is ambiguous, state your reading and explore. The user can redirect.

1. Spawn one subagent (`Agent`, `subagent_type: "Explore"`) that explores and explains in one pass. Give it the user's question and this brief:

   > Explore the codebase and explain this to a senior engineer unfamiliar with the area, well enough that they could start working in it confidently. Cite files as path:line. Do not edit files.

2. Present its output. Light edits for clarity or context from the conversation are fine. Do not rewrite it.
