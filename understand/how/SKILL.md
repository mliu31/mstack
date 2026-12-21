---
name: how
description: "Explain how a part of the codebase works: architecture, runtime flow, where things live, which layer owns what. Use for /how, 'how does X work', a walkthrough before changing something, or 'where should this live'. Use why for motivation."
argument-hint: "[subsystem or question]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/how/SKILL.md"
---

# How

Explore the codebase to answer "how does X work?". If the scope is ambiguous, state your reading and explore. The user can redirect.

1. Spawn one subagent (`Agent`, `subagent_type: "Explore"`) that explores and explains in one pass. Give it the user's question and this brief:

   > You are writing an architectural explanation for a senior engineer. Explore the codebase and write an explanation that a senior engineer unfamiliar with this area could read and walk away with a solid mental model, well enough to start working in it confidently. Cite files as path:line. Do not edit files.

2. Present its output. Light edits for clarity or context from the conversation are fine. Do not rewrite it.
