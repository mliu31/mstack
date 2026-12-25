### Eval

**You own the experiment design. Plan, blind, run, synthesize.** Scale the design to the change. Skip a full eval for a mechanical fix, and use only the controls that could change the decision.

Blinding rules:

- No `eval`, `test`, `judge`, `experiment`, `rubric`, `score`, `compare`, `benchmark`, `candidate`, or `arena` in any directory, file, or prompt the candidate sees.
- The candidate prompt reads like a request a user would type. State the goal, not what is being measured.
- Don't ask the candidate which skills, principles, or files it used. Ask for design notes in general, and grade from the files it read and the shape of its output.
- Give directories the names a user would give a project.
- Don't tell a candidate that others exist.
- The judge may know it is judging, but it sees outputs under neutral labels, never a model or variant name.
- To compare two variants, one judge scores both sets in one pass on one scale, blind to which set an output came from. For pairwise judging, swap the A and B order across two passes and count a flipped result as a tie. Check whether the winners are just longer.

Steps:

1. **Frame and preregister.** Freeze the variants, tasks, checks, exclusion rule, and the threshold for promoting before any run. Pair the variant with an unmodified control on the same task and model. Add a task the edit should not affect when it could trigger too often or bloat unrelated work. For an edit with several parts, run a leave-one-out so dead clauses don't ride along. Write deterministic checks first. Write a rubric of three to six criteria only for what a judge must score.
2. **Set up clean environments.** Each candidate gets its own working directory with its variant in place, plus the context a real task would have: a project skeleton and the skills it would read.
3. **Write the prompts.** Run the control once first to rule out a task every arm passes or every arm fails.
4. **Spawn the candidates in parallel**, as in the fan-out phase of **arena**. Each works in its own directory with the same prompt for its task and model. Run two or more trials per cell when variance could flip the verdict, report the spread, and call a gap inside the noise inconclusive.
5. **Grade with the deterministic checks first.** Spawn one blinded judge, as in the judge phase of **arena**, only when the checks don't decide it.
6. **Verify from transcripts, not self-report.** Read each candidate's transcript under `~/.claude/projects/<slug>/<session>/subagents/`, for this workspace only. Confirm the treatment arm opened the variant and the control never read another variant, the git history, or another run. When a run drops out or ignores its variant, report the totals over all assigned runs before any narrower slice.
7. **Read every output yourself,** end to end, and compare your read with the judge's. Disagreement means one of you is biased or the rubric is vague. When the output is prose or judgment, show the user blinded pairs so they can judge directly.

**Reply:** the variant under test, the checks and rubric, notes on each candidate, the judge's verdict if one ran, blinded pairs when prose or judgment matters, your synthesis, and whether to promote, trim, or reject the variant.
