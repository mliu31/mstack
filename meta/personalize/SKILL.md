---
name: personalize
description: "Turn how the user works and writes into mstack's voice file: mine recent Claude Code history for recurring preferences, ask a few targeted questions, and write or update the voice file that mstack loads on every run. Use for /personalize, 'learn how I work', 'capture my preferences', 'update my voice', or 'update my profile'."
disable-model-invocation: true
read-only: false
upstream: pstack/skills/automate-me/SKILL.md
---

# Personalize

Turns how the user works and writes into `yours/voice.md` in the mstack repo, whose path is in `~/.claude/rules/mstack.md` (gitignored, private to this machine), which **mstack** reads on every run. Forked from pstack's automate-me. The voice file is the user's rules, not pstack's or mstack's defaults.

## 1. Check the existing voice file

Read the voice file. If it has content, this is an update: mine only history since the file last changed (its modified time), ask what changed or is missing, and edit in place. Keep sections the user hasn't contradicted.

## 2. Mine the history

Transcripts are at `~/.claude/projects/<slug>/<session>.jsonl`. Default window: the last 3 weeks, all projects (this is the user's own history, mined locally, and nothing leaves the machine). Split it into 3 slices and give each to a parallel subagent (`subagent_type: "Explore"`, `model: "sonnet"`). Each returns a short list of patterns with session ids as evidence. Signals to hunt:

- Response preferences: length, tone, format, "dumb it down" or "go deeper" corrections.
- Autonomy: what they let you do without asking, and what they always want to approve.
- Delegation: subagents, models, parallelism.
- Verification: what "done" means to them.
- Code and prose discipline: style, principles they cite, tools.
- Process: git, commits, PRs, worktrees.
- Meta: fixing skills mid-task, asking for new ones.

Keep a pattern only if it shows up in two or more slices. A preference stated once and contradicted elsewhere is noise.

## 3. Ask

Mining misses intent that hasn't come up yet. Use `AskUserQuestion`: one or two questions with 4 options each, multi-select for category questions. Broad first ("Which areas should the voice file cover?"), then specific options in the chosen areas. Finish with one free-form question. Don't dump 20 questions.

## 4. Write the voice file

Group findings into sections, using only the ones with a specific, non-default rule. "Communicate clearly" is not a rule. "Short paragraphs. Tables when comparing options. Bullets only for parallel items." is. Write imperatives about "the user". Reference other mstack skills by name instead of restating them.

Every change to the voice file goes through **author-skill**.

## 5. Check it with the user

Show the draft or the diff. Does it read like them? Did it miss anything? Iterate, cut hard, then save.
