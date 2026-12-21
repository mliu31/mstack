---
name: swarm
description: "Fan out N parallel workers on slices of a job or as racers on one brief, collect their results, and return one report. Use for /swarm, 'swarm this', 'fan out', broad coverage (audit every file, test every platform), races, or parallel exploration. Picking the best of several attempts at one artifact is arena. Trying to break a change is interrogate."
argument-hint: "[the job]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/swarm/SKILL.md"
---

# Swarm

Add one task item per phase (Frame, Fan out, Collect, Report) before launching anything.

## 1. Frame

1. State what done means and the report the swarm returns.
2. Choose the shape: **slices** (split the job so every part is covered once), a **race** (N workers on the same brief), or both. For a race, declare the selection rule before spawning: first to pass, best of, or rank all.
3. Pick the worker model. Default `general-purpose` on `opus`. Use `sonnet` or `haiku` for bulk reading, and `Explore` for read-only search. For a model race, name each arm's model up front.
4. Give each worker that writes its own output: `isolation: "worktree"` for code, otherwise its own folder in the scratchpad. When workers test or measure commits, name the exact commits in each brief, plus the method for measurements (sample count, what one sample is, order).

## 2. Fan out

Spawn every worker in one message with `run_in_background: true`. Each brief stands alone: the goal, its slice or race arm, how to check its work, and what to report. Every report says `PASS`, `ISSUES`, or `BLOCKED` with evidence. A worker that can prove a defect lists every defect it can prove, not just the first. If a worker drops out, go on and note it.

## 3. Collect

Read each result. A result missing the commits or method its brief named gets its worker respawned once. A second miss is a gap. A gap never counts as a pass. For slices, every slice needs a result. For a race, apply the rule you declared. Spot-check claims against the files or output: a worker's summary is not evidence.

## 4. Report

One report: a table with one row per slice or arm and its result, one line per issue, gaps and dropouts, and the race rule if there was one. No raw worker dumps.
