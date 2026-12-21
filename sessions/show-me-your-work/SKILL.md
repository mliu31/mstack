---
name: show-me-your-work
description: "Keep a reviewable decision trail for long or unattended work: a TSV log with one row per decision (what, why, evidence, result), audited against the transcript and reviewed by a second model before hand-back. Use for /show-me-your-work, autonomous or multi-phase runs, or work the user reviews after stepping away."
argument-hint: "[log path]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/show-me-your-work/SKILL.md"
---

# Show me your work

Keep one log. Other skills that need a decision trail use this one and don't restate the format.

## The format

One TSV file, one row per decision, header from `references/decision-log-template.tsv`. Cells stay on one line. Evidence is a pointer, not prose.

- **ts**: ISO 8601 timestamp.
- **phase**: the phase or workstream.
- **decision**: what was chosen or done, one line.
- **why**: the reason in plain words.
- **evidence**: something that proves it: a commit SHA, PR, `file:line`, or a screenshot, trace, or output path.
- **result**: the outcome: `tests green`, `reverted`, `pixel-diff 0`, `INCONCLUSIVE`, `open`.

```
ts	phase	decision	why	evidence	result
2026-05-24T09:40:00Z	harness	screenshotted the old version before changing anything	to catch any visual change later	scripts/snapshot.sh, baseline/	saved 120 screenshots
2026-05-24T12:30:00Z	widget	threw out a helper's work because its screenshots were blank	checked the files instead of trusting its summary	worktree reset	reverted, tightened the brief
```

## Logging a row

Append with `bash scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`. It stamps the time, writes the header on first use, strips tabs and newlines, and defuses cells a spreadsheet would run as formulas. Write rows the way you'd tell a teammate, through **unslop**.

Log decision points, not every action: a fork chosen, a unit done with its verification result, a pivot or revert and what triggered it, a blocker, a fixed check. One row per loop iteration. Append only: a wrong call gets a new row that supersedes it.

A run is one conversation. When a run adds to a log that already has rows, its first row has phase `start`, naming the `ts` range of rows it didn't write and this session's id. Before adding to a log in a later turn, read its last rows to see if another run wrote since. Use phase `start` for nothing else.

## Where it lives

`decisions.tsv` in the work dir, or `.audit/<task-slug>.tsv` when several efforts run at once. Keep it out of git unless a reviewer needs the trail to trust the result.

## Before handing back

1. **Audit the log against the transcript.** Read this session's transcript (`~/.claude/projects/<slug>/<session>.jsonl`, never other sessions). Every row of this run must map to something that happened, and its evidence must resolve and show what the row claims. An unlogged fork, pivot, or dead end is a gap: add it. Never edit a row. Supersede a wrong one with a new row.
2. **Get a second reviewer.** Spawn a subagent on a different model from yours (`model: "sonnet"` when you are Opus, `"opus"` otherwise) to read the log and the transcript and flag what the user should look at: weak or missing evidence, verification claimed without proof, risky or scope-creeping choices, gaps a skim would miss. It reviews, it doesn't redo.

End the reply with an **Attention** section: `reviewed by <model>` on its own line, then each flag pointing at rows or moments. "No flags" is valid.

Read a log with `column -s$'\t' -t decisions.tsv`.
