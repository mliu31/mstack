---
name: refactor
description: "Change structure without changing behavior: pin current behavior first, subtract, reshape, prove equivalence, keep only if reader load drops. Use for /refactor, 'clean this up', 'restructure X', 'simplify Y'."
argument-hint: "[the code to restructure]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/playbooks/refactoring.md"
---

# Refactor

**You own the contract. The structure changes. The behavior does not.**

A cleanup that reveals a missing feature or a real bug gets split out. Ship the structural change first against the pinned behavior. Large cross-cutting rework belongs to **figure-it-out**.

1. Pin the behavior first. Trace the subsystem, then write a characterization test, a snapshot, or an equivalence script that captures what the code does today. Type checks and lint are not a pin.
2. Name the structure the code is missing (**principle-elegance**). Boring code stays when its shape is already clear and local. A reshape must delete branches or invalid states, not add indirection.
3. Name the target: the module layout, types, and call graph you would write today (**principle-redesign-from-first-principles**).
4. Subtract before you add (**principle-intellectual-minimalism**). Delete dead code, collapse one-caller wrappers, drop redundant guards, and remove orphan references before the new shape goes in.
5. Move in small steps, each keeping the pin green. For an API reshape, migrate every caller and delete the old API in the same wave. No shims, no parallel old and new paths. Check every rename against the actual files, strings and docs included. Delegate mechanical edits to a `general-purpose` subagent with the file paths, the names being moved, and the behavior to hold.
6. Prove behavior is unchanged on the real artifact (**principle-correctness**). Run **prove-it** to drive the affected features. For larger reshapes, diff old against new outputs with a script or replay a recorded baseline.
7. Keep it only if reader load dropped. Can a new reader answer "where does X come from?" and "what can change X?" faster than before? If not, revert.

**Reply:** the structure that changed, the pin, the equivalence proof, the reader-load change, and what you reverted. No new behavior.
