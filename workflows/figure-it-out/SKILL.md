---
name: figure-it-out
description: "Design an auditable plan when no narrower workflow fits: a large migration, an ambitious multi-part change, or work the user reviews after stepping away. Scales rigor to the stakes, runs a hypothesis loop, and keeps a decision log. Use for /figure-it-out or 'figure it out'."
argument-hint: "[the goal]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/figure-it-out/SKILL.md"
---

# Figure it out

When the task matches no workflow, design one. The first deliverable is the workflow itself: phases that scale rigor to the task, run the scientific method, and leave a trail the user can audit after stepping away.

Open the task list with these phases.

## A. Frame

Ground first, then commit. Before the run, state:

- **Done**, as a falsifiable predicate (**principle-correctness**).
- **Scope**, quantified: rough units of work and the blockers grounding surfaced.
- **Rigor**, biased high. One-way doors and wide blast radius get more gates. Reversible low-stakes steps get fewer. Rigor is gates and artifacts, not "try harder".
- **The bottleneck**: the one constraint that decides how fast this can go (**principle-bottlenecks**).

Show the framing before a long run. Reversible work proceeds, but a multi-hour run earns one checkpoint with the user.

## B. Design the workflow

Break the work into units that each land on their own. Put the riskiest unknown first. Build the check before the work, with a baseline from the current state, so each check reads "old value, new value".

- For a one-way-door design choice, build two or three competing versions and compare (**principle-fafo**). Skip that for mechanical work whose shape is already clear.
- Fan out only across real seams. Give each parallel worker its own worktree (`isolation: "worktree"`).
- Write the phase list down. That list is what the user reviews.

Add the designed steps to the task list between phases C and D.

## C. Run the loop

Each unit is an experiment. State the hypothesis, make the smallest change, measure against the predicate on the real artifact, keep it if it moved, revert it if it didn't. Verify each unit before starting the next.

- Check the artifact, never a self-report. When something passes too easily, suspect the check first.
- Pair delegated work with a judge. If a worker games the check, reset and tighten the brief. If the check is wrong, fix it in its own change.
- A verdict is VERIFIED, NOT VERIFIED, or INCONCLUSIVE. Inconclusive is not a pass.

## D. Keep the decision log

Keep the log with **show-me-your-work**: one row per decision or attempt, added as each step lands, not at the end.

## E. Verify and hand back

Check the whole against the phase A predicate on the real product. Turn any correction you made twice into a check, a lint, or a script.

**Reply:** the workflow you designed, the rigor level and why, the decision-log path, what is verified, and what is still open.
