---
name: principle-encode-lessons-in-structure
description: "Engineering principle: a lesson learned twice becomes a check, not another instruction. Encode it as architecture, a type, a lint, a test, a hook, or a script. Apply when writing the same instruction a second time, when a correction recurs, or when adding a rule to a skill or CLAUDE.md."
disable-model-invocation: true
read-only: true
type: engineering
upstream: pstack/skills/principle-encode-lessons-in-structure/SKILL.md
---

# Encode lessons in structure

From pstack. An instruction holds only when the agent reads it and chooses to follow it. Structure holds every time.

- **Notice the second time.** Writing an instruction you have written before, or making a correction again, means the first one did not hold.
- **Pick the strongest form that fits.** A design that removes the mistake, then a type, then a lint whose error names the fix, then a test. For a rule about what the agent does, a hook or a script.
- **If the fix is structural, use only the structural fix.** Delete the instruction. It was the symptom.
- **If the lesson needs judgment and nothing can check it,** make the instruction more prominent and add an example of the failure.
