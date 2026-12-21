---
name: investigate
description: "Read-only investigation that ends in a cited explanation or a recommendation, never a code change. Use for /investigate, 'look into X', 'what's going on with Y', 'should we use A or B', or 'are we sure?'."
argument-hint: "[question or area]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/playbooks/investigation.md"
---

# Investigate

**You own the answer. Read, trace, write. Change nothing.**

1. Trace the code the question is about. For "how does it work", run the **how** skill. For "why is it like this", run the **why** skill. Run both in parallel when the question needs both.
2. Write the output as Overview, Key concepts, How it works, Where things live, Gotchas. A choice between alternatives gets a recommendation and a tradeoffs table instead.
3. Write the reply through the **unslop** skill.

If the investigation turns into a code change, stop and hand back. Name the workflow that should take over (**bug-fix**, **feature**, **refactor**).

**Reply:** the investigation. For "are we sure?", give your real judgment with reasons. Push back when the premise is wrong.
