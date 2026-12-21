---
name: principle-intellectual-minimalism
description: "Thinking principle: the smallest solution, the fewest layers, the least hidden state. Subtract before you add, make the smallest diff, minimize what a reader must hold in their head. Apply when sizing a change, refactoring, reviewing, writing prompts or skills, or tempted to add an abstraction."
disable-model-invocation: true
metadata:
  read-only: "yes"
  type: thinking
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-laziness-protocol/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-minimize-reader-load/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-subtract-before-you-add/SKILL.md"
---

# Intellectual minimalism

Do the least that fully solves the problem, and leave the system simpler than you found it. Merged from pstack's Laziness Protocol, Minimize Reader Load, and Subtract Before You Add.

## Subtract before you add

- Remove complexity first, then build on the simpler base. Cut before you polish.
- Design for observed usage, not speculative edge cases. No speculative validators, parsers, or guards beyond what the spec demands.
- When a reference, stub, or instruction adds nothing new, delete it.
- Leave the design slightly simpler and more capable behind the same or smaller surface.

## Be lazy on purpose

- Make the smallest change that solves the problem. Fewer lines beat elegant boilerplate.
- Make each decision in one place. Put it behind one source of truth and pass the result down as a plain value.

## Minimize reader load

Reader load has two axes: layers to trace between the question and the answer, and hidden or mutable state to hold in your head. Guard both.

- Collapse layers that only forward: one-caller wrappers, adapters with no second implementation, pass-through methods.
- Shrink state scope: returns over mutation, locals over fields, fields over module state, module state over globals. Derive instead of syncing.
- Name an invariant once at the boundary, not in every consumer.

The test: can a new reader answer "where does X come from?" and "what can change X?" in under 30 seconds? If not, cut layers or cut state.

This applies to prose and prompts as much as code. Every sentence in a skill must change a decision.
