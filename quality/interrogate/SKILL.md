---
name: interrogate
description: "Adversarial review: parallel adversaries try to break a change or design, and only findings proven by a real run survive. Reports findings, never fixes them. Use for /interrogate, 'adversarial review', 'challenge this', 'stress test this', 'find blind spots', 'tear this apart'. A single-agent check of one change on the real app is prove-it."
argument-hint: "[scope: a diff, branch, file, or plan]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/interrogate/SKILL.md"
---

# Interrogate

Adversaries try to break a change or a design. A finding survives only when a run proves it. Report the findings. Do not apply fixes.

## Frame

The scope is what the user names. Otherwise it is the branch diff from its merge base with the default branch, through the working tree. State the intent with **in-your-own-words**, from the user's message, the commits, and the PR description. Ask when the intent is unclear.

## Fan out

Worktrees start from HEAD, so save uncommitted changes first: `git diff HEAD > <scratchpad>/scope.patch`.

Spawn three to five adversaries in one message with the `Agent` tool: `subagent_type: "general-purpose"`, `isolation: "worktree"`, `run_in_background: true`. Mix models (`opus` and `sonnet`) and give each a different angle, so they don't find the same thing: bad and edge-case input, state and concurrency, the callers and features around the change, the intent itself (does it solve the real problem?). Brief each with the scope, the intent, its angle, the patch path, and this:

> Apply the patch with `git apply` first. Break this change. Prove each finding with a run against the real code: a failing test, a repro script, or command output that shows the wrong behavior. For a design or plan, build a quick prototype or probe the current tree. Keep repros in your worktree. Report each finding with a title, the exact command, the output it printed, and the output the intent requires. Leave out anything you did not run: style, naming, structure, and risks that need a future change to matter. No findings is a valid result.

## Verify

Rerun each finding's command yourself. Keep a finding when the output shows the failure and the failure breaks the intent. Drop the rest. Merge findings that share a root cause. Keep every verified finding from every adversary, not one adversary's list.

## Output

- **Intent**: the restatement.
- **Findings**: for each verified finding, the command, its output, how it breaks the intent, and which adversaries found it. Say "no verified findings" when none survive.
- **Dropped**: for each adversary, the count of dropped findings and why.
