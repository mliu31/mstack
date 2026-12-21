---
name: principle-elon
description: "Engineering principle: Elon Musk's five-step algorithm, in order. Question every requirement, delete parts and steps, simplify, speed up the cycle, automate last. Apply when designing a process or system, when requirements pile up, when something grew heavy or slow, or before optimizing or automating anything."
disable-model-invocation: true
metadata:
  read-only: "yes"
  type: engineering
  upstream: "https://fortune.com/2023/09/13/elon-musk-management-manufacturing-philosophy-the-algorithm/"
---

# Elon's algorithm

From Walter Isaacson's *Elon Musk* (2023). Musk worked it out during Tesla's Model 3 production crisis and recited it at meetings until his team could mouth it along. Run the steps in order. Each one only makes sense after the ones before it.

1. **Question every requirement.** Every requirement gets a named owner, a person, never "the API", "legal", or "best practice". Then challenge it, however smart its source. Requirements from smart people are the most dangerous because nobody questions them, and that includes the user's and your own. Make each requirement less dumb before building to meet it.
2. **Delete any part or step you can.** Cut hard: code, config, features, process steps, abstractions, tests that test nothing. If you don't end up adding back about 10% of what you cut, you didn't cut enough.
3. **Simplify and optimize.** Only now improve what is left. The most common mistake of a smart engineer is optimizing something that should not exist.
4. **Accelerate cycle time.** Make the loop faster: build, test, deploy, feedback. Only after steps 1 to 3, or you speed up work you should have deleted.
5. **Automate.** Last. Automating a process before questioning, deleting, and simplifying it locks in the waste. Musk's own failure was automating everything at the Fremont factory first, then tearing robots back out.

Corollaries worth keeping:

- The laws of physics are the only real rules. Everything else is a recommendation.
- Being wrong is fine. Being confidently wrong is not.
- Hands on the work. Whoever designs it should have run it.

In a reply, say which step you were on and what it changed: the requirement you questioned, what you deleted, what you sped up.
