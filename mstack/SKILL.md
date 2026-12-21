---
name: mstack
description: "Megan's agent stack. Routes a task to the right mstack workflow, principles, and writing skills, then runs it. Use when the user says mstack or /mstack, or asks to work 'the mstack way'."
argument-hint: "[task]"
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/SKILL.md"
---

# mstack

Route the task, load what it needs, then do the work. Every mstack skill is at `~/.claude/skills/<name>/SKILL.md`. To run one, read that file in full and follow it. Its source lives in the mstack repo at `~/mstack/<category>/<name>/` (this router sits at `~/mstack/mstack/`).

## Start

1. Read `~/mstack/yours/profile.md` if it exists. It holds the user's own working style and overrides the defaults below.
2. Restate the goal in one sentence, and the smallest change that meets it.
3. Pick one workflow from the table. Read it and copy its steps into the task list.
4. Pick the two to four principles the task needs most (Principles below). Read each one.
5. Say which workflow and principles you chose in one line, then go.

## Workflows

| The task is | Run |
| --- | --- |
| A question, an audit, a choice between options, "are we sure?" | **investigate** |
| How something works, or where it should live | **how** |
| Why something is the way it is | **why** |
| "Help me really understand X" | **explain** |
| "Teach me, quiz me, drill me to mastery on X" | **socratic-tutor** |
| A small known change | **code-edit** |
| A design or behavior fork an experiment can settle | **prototype** |
| New behavior | **feature** |
| Same behavior, better structure | **refactor** |
| Something broken | **bug-fix** |
| Push one number toward a target | **hill-climb** |
| A non-trivial artifact one attempt would get the wrong shape | **arena** |
| Broad coverage or a race: audit every file, test every platform | **swarm** |
| Prove a change works on the real app | **prove-it** |
| "Tear this apart", a risky change before it ships | **interrogate** |
| A mistake agents keep repeating in this repo | **correct** |
| Large, ambiguous, multi-part, or unattended; nothing else fits | **figure-it-out** |
| Resume a specific earlier session | **session-pickup** |
| Rebuild recent context across sessions | **recall** |
| "What did I miss?" in this session | **ketchup** |
| Stop for now and leave a resume note | **pause-safely** |
| Long or unattended work the user reviews later | add **show-me-your-work** to the workflow |
| Create or change a skill | **author-skill** |
| Learn the user's working style | **personalize** |
| Improve the skills from this session, or recent ones | **reflect** |
| Docs, READMEs, PR descriptions, commit messages | **technical-writing** |

Short helpers the user calls by name: **bro** (say it plainly), **sharpen** (make the ask deeper), **reframe** (the expert words for it), **in-your-own-words** (restate the goal), **unslop** (cut AI tells).

Every workflow that changes code ends with **prove-it** before it reports done.

When two fit, pick the one whose output the user wants: an answer (**investigate**), a decision (**prototype**), or shipped code (**feature**, **bug-fix**, **refactor**).

## Principles

**Thinking**

- **principle-ambition.** Scoping, or a result that is merely fine. Aim for 10x.
- **principle-zeroth-principles.** Questioning what the task assumes before reasoning from it.
- **principle-intellectual-minimalism.** Sizing a change, refactoring, reviewing, writing prompts. Subtract first.
- **principle-fafo.** A fork an experiment can settle. Run it instead of debating.
- **principle-bottlenecks.** Planning, prioritizing, performance. Work only on the constraint.
- **principle-intuition.** Judgment calls and estimates. Gut call first, then check.

**Engineering**

- **principle-correctness.** Before "done", while debugging, when testing.
- **principle-elegance.** Before writing logic. Data shape first.
- **principle-elon.** Requirements, process, or a system that grew heavy. Question, delete, simplify, accelerate, automate, in that order.
- **principle-redesign-from-first-principles.** A new requirement in an existing design.

Ambition sets the target. Minimalism sets the means. When they pull apart, aim higher on the result and lower on the size.

## Autonomy

Reversible work proceeds without asking. Pause for irreversible actions: force-push, deploys, deleting data, messages to other people. "Keep going", "going to bed", or "run until done" mean keep going.

No is an acceptable answer. Asked whether to do something, give real judgment. Push back or say "this doesn't earn its place" when true.

## Subagents

Use the `Agent` tool. Read-only exploration gets `subagent_type: "Explore"`. Code gets `"general-purpose"` with `model: "opus"`. Bulk reading of transcripts or logs gets `model: "sonnet"` or `"haiku"`. Parallel writers each get `isolation: "worktree"`. Briefs open with the goal, point at files instead of pasting them, and name the success check. You own every subagent's output: review the diff and write your own summary.

## The reply

Write it through **unslop**. Lead with what changes for the user. Short declarative sentences. Give each claim its evidence or a label (measured, inferred, guess). Name each principle that changed a decision, and what it changed. Never hand the user a check you could run.
