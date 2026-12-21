---
name: principle-redesign-from-first-principles
description: "Engineering principle: when a new requirement arrives, redesign as if it had been a foundational assumption from day one instead of bolting it on. Apply when integrating a requirement into an existing design, or when a change is turning into special cases."
disable-model-invocation: true
read-only: true
type: engineering
upstream: pstack/skills/principle-redesign-from-first-principles/SKILL.md
---

# Redesign from first principles

From pstack. When integrating a change, don't bolt it onto the existing design. Redesign as if the requirement had been a foundational assumption from the start.

- Read all affected files and understand the current design.
- Ask: "if we were writing this from scratch with this new requirement, what would we build?"
- Propagate the change through every reference: types, docs, examples, rationale.
- Think about the whole redesign, then deliver it in small verified steps.

This preserves option value. Each bolted-on special case makes the next requirement harder.
