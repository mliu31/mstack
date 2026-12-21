---
name: hill-climb
description: "Iteratively improve one measurable number against a target: freeze a measurement harness, then one change, one measurement, keep or revert, logged per attempt. Use for /hill-climb, 'make X faster', 'get the score up', 'optimize this metric', or any sustained push on a number."
argument-hint: "[metric and target]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/playbooks/hillclimb.md"
---

# Hill climb

**You own the metric and the experiment's integrity. Supervise and review. Delegate the attempts.**

For sustained improvement of one measurable thing. A one-off fix is **bug-fix**. This is the loop.

Core rule: one change, one measurement, keep or revert. Never stack untested changes, and never claim a win from reading the code.

1. **Ground the workload.** Trace the target. Name the workload dimensions that move the result (data size, history, concurrency) and pick a case that reproduces the user's complaint. If none does, fix the repro first. Then fix one metric, the direction that counts as better, and a stop predicate that pairs a target with a minimum number of attempts, such as "50% better than baseline and at least 10 iterations". Use the user's numbers when given.
2. **Build the harness, prove it, freeze it.** Run contrasting workloads and confirm the target case shows the symptom while easier cases separate. If the harness can't tell them apart, change the workload or the metric. Make it print its error count and a count of the work done, so a fast run that did nothing shows up. Once frozen, one command emits the metric as a median of N runs. Record the baseline and a green run of the regression tests before any change.
3. **Open the log.** `decision.tsv`, gitignored, one row per attempt: id, hypothesis, change, before, after, delta, tests, verdict, note. Read it before each attempt.
4. **Ground each hypothesis in a mechanism** ("defer X off the boot path because it blocks first paint"), not "try memoizing something". Work on the bottleneck first (**principle-bottlenecks**). For speed, try in this order: don't do it, do it once, do it less, do it later, do it in parallel, do it faster.
5. **Loop, one hypothesis per iteration.**
   - Hand the change to a subagent (`general-purpose`, `model: "opus"`) with a tight scope, and review its diff. Run independent hypotheses in parallel, each in its own worktree.
   - Measure before and after with the frozen harness. Run the regression tests.
   - Keep the change only when the metric moves past noise and the tests stay green. Otherwise revert it in full.
   - Log the row either way.
6. **Push past the first plateau.** After several rejects in a row, switch category, combine near-misses, reread the source, or try something more radical (**principle-ambition**). Correctness and simplicity outrank the number. Revert a win that breaks behavior, and keep a simplification that holds the number.
7. **Stop** when the predicate is met, or when only marginal ideas remain. Don't relax the predicate to meet it. If you are stuck, say so instead of spinning.

**Reply:** the metric and target, baseline to final with the percent change, iterations run (kept and reverted), each kept change in one line, the `decision.tsv` path, and the best next idea.
