---
name: mstack
description: "Megan's agent stack. Routes a task to the right mstack workflow, principles, and writing skills, then runs it. Use when the user says mstack or /mstack, or asks to work 'the mstack way'."
argument-hint: "[task]"
read-only: false
upstream: pstack/skills/poteto-mode/SKILL.md
---

# mstack

Route the task, load what it needs, then do the work. Every mstack skill is at `~/.claude/skills/<name>/SKILL.md`. To run one, read that file in full and follow it. Its source lives in the mstack repo at `~/mstack/<category>/<name>/` (this router sits at `~/mstack/mstack/`).

## Start

1. Read `~/mstack/yours/voice.md` if it exists. It holds how the user wants you to work and write, your reply included, and overrides the defaults below.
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
| An open PR: its status, review comments, failing CI | **babysit** |
| A mistake agents keep repeating in this repo | **correct** |
| Large, ambiguous, multi-part, or unattended; nothing else fits | **figure-it-out** |
| Resume a specific earlier session | **session-pickup** |
| Rebuild recent context across sessions | **recall** |
| "What did I miss?" in this session | **ketchup** |
| Stop for now and leave a resume note | **pause-safely** |
| Learn the user's working style | **personalize** |
| Improve the skills from this session, or recent ones | **reflect** |

Short helpers the user calls by name: **bro** (say it plainly), **sharpen** (make the ask deeper), **reframe** (the expert words for it), **in-your-own-words** (restate the goal), **unslop** (cut AI tells).

When two fit, pick the one whose output the user wants: an answer (**investigate**), a decision (**prototype**), or shipped code (**feature**, **bug-fix**, **refactor**).

## While you work

These fire whenever their trigger comes up, inside any workflow:

- A fork an experiment can settle → run it with **prototype** instead of asking.
- About to write logic → name the data shape first (**principle-elegance**). Independent slices → parallel subagents (Subagents below), or **swarm** for broad coverage or a race. Several attempts at one artifact → **arena**. A contested or risky design → **interrogate**.
- Two fixes failed on the same premise → write the premise down and test it before a third fix (**principle-correctness**).
- Code changed → **prove-it** before you call it done. A CI- or config-only change with no app behavior to drive is proven by its passing check.
- Prose, your reply included → **unslop**. Docs, PR descriptions, commit messages → **technical-writing**.
- Mid-task, an open PR's CI or review comments need work → run **babysit** on it, then return to the workflow. Judge each bot comment on its merits.
- The same mistake twice → **correct**.
- Long or unattended work → **show-me-your-work**.

## Principles

Read a principle's SKILL.md in full before you apply it. In your reply, name each principle that changed a decision and what it changed, and only ones you read this session.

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

Reversible work proceeds without asking. Pause for irreversible actions: force-push, deploys, deleting data, messages to other people. Replies and thread resolutions on the user's own PR inside **babysit** don't count as messages. "Keep going", "going to bed", or "run until done" mean keep going.

No is an acceptable answer. Asked whether to do something, give real judgment. Push back or say "this doesn't earn its place" when true. Agreement is not the default.

## Subagents

You own every subagent's output: review its diff and write your own summary.

- **Type.** `Explore` for read-only search. `general-purpose` on `opus` for code. `sonnet` or `haiku` for bulk reading of logs and transcripts. Parallel writers each get `isolation: "worktree"`.
- **Brief.** First line: `Read <workflow path> and <principle paths> before anything else.`, with the full paths of the workflow and principles you chose, so it works by the same rules. Then the goal, file pointers instead of pasted content, and the success check.
- **Retries.** A fix round or retry goes to a fresh subagent with the original brief and the last report. Resume an old one only for state that is costly to move, like uncommitted changes.
