---
name: principle-elegance
description: "Engineering principle: make the code's shape match the problem's shape. Name the data model first, encode the domain in structure instead of scattered conditionals, make illegal states unrepresentable. Apply before writing logic, when code branches a lot, or when a design feels forced."
disable-model-invocation: true
metadata:
  read-only: "yes"
  type: engineering
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-foundational-thinking/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-model-the-domain/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-type-system-discipline/SKILL.md"
---

# Elegance

Elegant code is code whose structure mirrors the problem, so the logic almost writes itself. It is not clever code. Draws on pstack's Foundational Thinking, Model the Domain, and Type System Discipline.

- **Data shape first.** Before logic, name the core types and the structure that organizes them. Most bad code is a good algorithm over the wrong data.
- **Encode the domain in structure.** A state machine over scattered booleans. A table or registry over a chain of ifs. A typed model over the same shape assumption repeated across files. A reducer over mutations from everywhere.
- **Make illegal states unrepresentable.** Use types so the wrong combination cannot be built. Parse external data at the boundary into trusted types, and trust them inside.
- **Guards at boundaries, pure logic inside.** Validation and error handling live where data enters. Business logic stays free of defensive noise.
- **Scaffold before features.** Get the foundation (types, data flow, what concurrent actors share) right, then build features on it.
- **The test.** If adding the next case means touching one place, the shape is right. If it means touching five, the shape is missing.

Elegance serves minimalism (**principle-intellectual-minimalism**). An abstraction that makes the code longer or adds a layer with one user is not elegant.
