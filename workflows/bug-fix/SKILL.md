---
name: bug-fix
description: "Scientific bug fix: reproduce it yourself, binary-search the cause with runtime evidence, fix the root cause, prove the repro now passes. Use for /bug-fix, 'X is broken', 'why does Y fail', 'fix this error'."
argument-hint: "[the bug]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/playbooks/bug-fix.md"
---

# Bug fix

**You own this task. Plan, review, verify.**

Every shipped line traces to runtime evidence. A change that "might help" is a hypothesis, not a fix, and it does not ship. When evidence refutes a hypothesis, revert what it motivated.

1. Reproduce it yourself on the surface where it happens: the browser pane, the CLI, the test runner. Ask the user to reproduce only after you have driven that surface as far as it goes, and say exactly what blocked you. If it won't fire, synthesize the trigger, tighten the conditions, or add logging until it does.
2. Binary-search the cause. List the candidate hypotheses, seeded by a trace of the subsystem and the **why** skill for regression history (`git log -S`, blame). Each pass, take the split that rules out the most, get runtime evidence, eliminate. When state is unclear, add logging and read it as the code runs. Don't guess. Two fixes that failed on the same premise mean the premise is wrong: write it down and test it directly (**principle-correctness**).
3. Fix the root cause: the first place the system did something it should not. A guard is a fix only when the state it handles is legitimate. Fix every instance of the same fault. Delegate a fix that crosses files to a `general-purpose` subagent with a specific scope.
4. Run **prove-it**, starting with the original repro, which must now pass. A unit test shows branch behavior, not bug absence. "Inconclusive" is not a pass.
5. When the bug has a cheap test path, land the failing test before the fix so history shows red then green.

**Reply:** what broke, the root cause, the fix, and how you verified it. Paste the failing and then passing repro output verbatim.
