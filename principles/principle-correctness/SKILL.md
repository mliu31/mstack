---
name: principle-correctness
description: "Engineering principle: verify on the real thing, fix root causes, test behavior not implementation, and attack a failing premise. Apply before declaring anything done, while debugging, when writing or keeping a test, or when two fixes in a row have failed."
disable-model-invocation: true
metadata:
  read-only: "yes"
  type: engineering
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-prove-it-works/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-fix-root-causes/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-test-behavior-not-implementation/SKILL.md, https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/principle-attack-the-premise/SKILL.md"
---

# Correctness

Done means proven on the real artifact. Draws on pstack's Prove It Works, Fix Root Causes, Test Behavior Not Implementation, and Attack the Premise.

## Prove it works

- Check the real thing: run the feature, read the actual value, inspect the diff. Proxies don't count: file timestamps, self-reports, cached output, "it compiles".
- When a check passes too easily or fails strangely, suspect the check before the system.
- Script the check when you can. A rerunnable comparison beats a one-time look.
- Report verdicts honestly: verified, not verified, or inconclusive. Inconclusive is not a pass.

## Fix root causes

- The root cause is the first place the system did something it should not, or failed to handle a state it should.
- Ask whether the triggering state is legitimate. If it is, handle it where the code broke. If it should never exist, a guard hides the bug, so find what produced it. Guards, retries, swallowed errors, and clamped values are the usual hiding places.
- Fix the pattern, not the instance. Find every place with the same fault.

## Attack the premise

Two fixes that share one assumption and both failed have failed the same test. Write the assumption down and test it directly before writing a third fix.

## Test behavior

Assert what users of the code can observe, so the test fails when that behavior breaks and keeps passing when only internals change. A test that mirrors the implementation is a second copy of the bug.
