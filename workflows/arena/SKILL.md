---
name: arena
description: "Run N parallel candidates at the same task, score them against a rubric, pick a base, and graft the strongest parts of the losers into it. Use for /arena, 'arena this', 'throw it in the arena', or when one attempt at a non-trivial artifact would lock in the wrong shape. Settling a yes/no question by experiment is prototype."
argument-hint: "[the artifact to produce]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/arena/SKILL.md"
---

# Arena

Add one task item per phase (Frame, Fan out, Judge, Pick, Graft, Verify) before launching anything.

## 1. Frame

Every candidate gets the same prompt, so the prompt is the contract.

1. State the artifact each candidate produces.
2. Write the rubric: three to six concrete, gradeable criteria for success on *this* task. Only you and the judge see it. Candidates see the task.
3. Pick the runners. Default to three `general-purpose` subagents: two on `opus`, one on `sonnet`. Spawn more for several design directions.
4. Give each candidate its own output: `isolation: "worktree"` for code, otherwise `<scratchpad>/arena-<slug>/candidate-<n>/`.

## 2. Fan out

Spawn all candidates in one message with `run_in_background: true`. Each gets the task, pointers to the shared grounding, its output location, and orders to produce the artifact plus a short rationale naming the alternatives it considered and rejected. If one produces nothing, go on with the rest and note the dropout.

## 3. Judge

Once all are done, spawn one fresh read-only judge (`subagent_type: "Explore"`, a model none of the candidates used where possible). It scores each candidate by label, criterion by criterion, and recommends a base. It never sees the rationales, so it judges the artifact.

## 4. Pick a base

While the judge works, read every candidate end to end. Score each against the rubric criterion by criterion, not on feel. Agreement with the judge confirms the pick. Disagreement means one of you is biased or the rubric was vague: read both rationales before deciding.

Pick the base a future maintainer can extend most easily without breaking invariants. On a tie, take the cleaner boundary or smaller API (**principle-intellectual-minimalism**).

## 5. Graft

Walk each losing candidate once more for what's worth porting, usually one or two things each. Fold each graft in by hand so the result stays one coherent design (**principle-redesign-from-first-principles**). Don't paste.

Candidates converging on one shape is strong agreement: ship it, no graft needed. Candidates wildly diverging means the frame was vague: reframe and rerun instead of averaging.

## 6. Verify

Check the result like any other change: run **prove-it** on code, reread prose against the rubric. If it finds a problem the arena missed, either the frame was wrong (reframe and rerun) or a candidate caught it and you missed the graft (back to step 5).

**Reply:** the artifact, the base and why, the judge's verdict, each graft and its source, what was rejected and why, any convergence or dropouts, and the verification result.
