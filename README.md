# mstack

my agent stack for claude code. it's a fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by [poteto](https://x.com/poteto): her playbooks and routing, rewritten to run natively in claude code, plus my own principles and a loop that keeps the skills improving from my real sessions.

**ambitious ends, minimal means.** aim for the 10x result, then get there with the smallest, most correct change. every skill here pushes one of those two directions.

## usage

type [`/mstack`](./mstack/SKILL.md) before your task, or just say "mstack, ...". it reads your voice, picks one playbook and the principles the task needs, says which it chose, and runs it.

```
/mstack the sidebar flickers when i resize the window. repro first, then fix and verify.
```

mstack runs one **playbook**, shaped by a few **principles**, and calls **skills** along the way.
playbooks are files inside the mstack skill, not skills of their own, so you reach them through `/mstack`. skills also work on their own: `/how`, `/prove-it`, `/bro`.

### playbooks

| playbook | for |
|---|---|
| [investigation](./mstack/playbooks/investigation.md) | a read-only question. ends in a cited answer, never a code change. |
| [code-edit](./mstack/playbooks/code-edit.md) | a small change you've already decided on. |
| [bug-fix](./mstack/playbooks/bug-fix.md) | reproduce, find the root cause with evidence, fix, show red then green. |
| [perf-issue](./mstack/playbooks/perf-issue.md) | one slow thing, fixed once against a measurement. |
| [hillclimb](./mstack/playbooks/hillclimb.md) | push one number toward a target, one logged change at a time. |
| [runtime-forensics](./mstack/playbooks/runtime-forensics.md) | a live process spins, leaks, or glitches. ends in a cited diagnosis. |
| [trace-forensics](./mstack/playbooks/trace-forensics.md) | a profile, heap snapshot, or trace already captured. ends in a cited diagnosis. |
| [feature](./mstack/playbooks/feature.md) | new behavior, built from a named data shape and verified on the real app. |
| [refactoring](./mstack/playbooks/refactoring.md) | better structure, same behavior. kept only if it's easier to read. |
| [adversarial-review](./mstack/playbooks/adversarial-review.md) | two fresh critics, one reading [the code](./mstack/references/code-critic.md) as a picky engineer and one looking at [the screen](./mstack/references/ui-critic.md) as the user. you fix what they fail. |
| [prototype](./mstack/playbooks/prototype.md) | throwaway variants that settle a design or behavior question. |
| [visual-parity](./mstack/playbooks/visual-parity.md) | a migration that must look pixel-identical, checked by image diff. |
| [eval](./mstack/playbooks/eval.md) | a blinded test of whether a skill or prompt change helps. |
| [multi-phase-plan](./mstack/playbooks/multi-phase-plan.md) | a change that needs several prs. writes the plan, builds nothing. |
| [autonomous-run](./mstack/playbooks/autonomous-run.md) | run until a checkable exit condition is met. |
| [babysit](./mstack/playbooks/babysit.md) | an open pr or stack to merge-ready: conflicts, review threads, ci. merges only on your word. |
| [opening-a-pr](./mstack/playbooks/opening-a-pr.md) | the pr itself: title, body, ready not draft. only when you ask for one. |
| [session-pickup](./mstack/playbooks/session-pickup.md) | an earlier session continued, not redone. |
| [pause-safely](./mstack/playbooks/pause-safely.md) | stop and leave a resume note. |

a hook puts [`worker.md`](./mstack/worker.md) at the start of every subagent, so your rules reach it.

### skills

| skill                                                          | use it when                                                           | read-only |
| -------------------------------------------------------------- | --------------------------------------------------------------------- | --------- |
| [`/arena`](./workflows/arena/SKILL.md)                         | one attempt would get the shape wrong. parallel attempts, keeps the best, grafts in the rest. |           |
| [`/swarm`](./workflows/swarm/SKILL.md)                         | you need broad coverage or a race. one report, gaps never count as passes. |           |
| [`/figure-it-out`](./workflows/figure-it-out/SKILL.md)         | the work is big or ambiguous and no playbook fits. plans its own phases. |           |
| [`/prove-it`](./quality/prove-it/SKILL.md)                     | you changed code. runs the real app, then an adversary tries to break it. |           |
| [`/interrogate`](./quality/interrogate/SKILL.md)               | you want adversaries to break a change. proven findings only.         |           |
| [`/pyramid-audit`](./quality/pyramid-audit/SKILL.md)           | work is starting in a repo. recommends what to add at each layer of the pyramid, before any code. |           |
| [`/correct`](./quality/correct/SKILL.md)                       | agents keep making the same mistake. makes it impossible.             |           |
| [`/no-comments`](./quality/no-comments/SKILL.md)               | a diff is about to be reviewed. a fresh reader strips the comments and you fix what they excused. |           |
| [`/no-prose`](./quality/no-prose/SKILL.md)                     | the rules you wrote for agents keep growing. turns the checkable ones into checks and prunes the rest. |           |
| [`/typescript-best-practices`](./quality/typescript-best-practices/SKILL.md) | you're touching `.ts` or `.tsx`. loads on its own. | yes       |
| [`/polish`](./design/polish/SKILL.md)                          | a screen needs to look right. fixes it on the real app until the critic passes. |           |
| [`/extract-taste`](./design/extract-taste/SKILL.md)            | you want a style captured from a site, image, or app. by julien thibeaut. |           |
| [`/how`](./understand/how/SKILL.md)                            | you want a walkthrough of how a subsystem works.                      |           |
| [`/why`](./understand/why/SKILL.md)                            | you want to know why it was built this way, from commits and prs.     |           |
| [`/explain`](./understand/explain/SKILL.md)                    | you want to really understand something, built up diagram by diagram. |           |
| [`/socratic-tutor`](./understand/socratic-tutor/SKILL.md)      | you want to be taught or drilled to mastery. from jane street.        | yes       |
| [`/bro`](./prompting/bro/SKILL.md)                             | you want the last message in plain words.                             | yes       |
| [`/sharpen`](./prompting/sharpen/SKILL.md)                     | you want your prompt made deeper, not bigger.                         | yes       |
| [`/reframe`](./prompting/reframe/SKILL.md)                     | you want the expert words for what you're building.                   | yes       |
| [`/in-your-own-words`](./prompting/in-your-own-words/SKILL.md) | you want your goal played back before work starts.                    | yes       |
| [`/recall`](./sessions/recall/SKILL.md)                        | you want your recent context on a topic rebuilt.                      |           |
| [`/show-me-your-work`](./sessions/show-me-your-work/SKILL.md)  | long or unattended work needs a decision log you can audit.           |           |
| [`/ketchup`](./sessions/ketchup/SKILL.md)                      | you want what changed since your last message.                        |           |
| [`/unslop`](./writing/unslop/SKILL.md)                         | you want ai tells cut from writing.                                   | yes       |
| [`/technical-writing`](./writing/technical-writing/SKILL.md)   | you're writing docs, prs, or commit messages.                         | yes       |
| [`/author-skill`](./meta/author-skill/SKILL.md)                | a skill is about to change. triggers on its own.                      | yes       |
| [`/personalize`](./meta/personalize/SKILL.md)                  | you want your voice file rebuilt from how you work.                      |           |
| [`/reflect`](./meta/reflect/SKILL.md)                          | you want the skills improved from this session, or recent ones.       | yes       |
| [`/refresh-skills`](./meta/refresh-skills/SKILL.md)            | you want every harness's recent chats swept for wasted effort, and the skills fixed. |           |

### principles

| principle | type | rule |
|---|---|---|
| [ambition](./principles/principle-ambition/SKILL.md) | thinking | aim for 10x. refuse the first acceptable answer. |
| [zeroth-principles](./principles/principle-zeroth-principles/SKILL.md) | thinking | question the frame before reasoning inside it. from bryan johnson. |
| [intellectual-minimalism](./principles/principle-intellectual-minimalism/SKILL.md) | thinking | subtract first, smallest diff, least for a reader to hold. |
| [fafo](./principles/principle-fafo/SKILL.md) | thinking | if an experiment can settle it, run it. |
| [bottlenecks](./principles/principle-bottlenecks/SKILL.md) | thinking | work only on the constraint that limits everything. |
| [intuition](./principles/principle-intuition/SKILL.md) | thinking | gut call first, then check it, then learn from the gap. |
| [correctness](./principles/principle-correctness/SKILL.md) | engineering | prove it on the real thing and fix root causes. |
| [elegance](./principles/principle-elegance/SKILL.md) | engineering | the code's shape matches the problem's. data shape first. |
| [elon](./principles/principle-elon/SKILL.md) | engineering | question, delete, simplify, accelerate, automate. in that order. |
| [redesign-from-first-principles](./principles/principle-redesign-from-first-principles/SKILL.md) | engineering | build in a new requirement as if it was always there. |
| [encode-lessons-in-structure](./principles/principle-encode-lessons-in-structure/SKILL.md) | engineering | a lesson learned twice becomes a check, not another instruction. |

all principles are read-only.

## meta

[`/reflect`](./meta/reflect/SKILL.md) mines this conversation for skill edits (ask it to look at recent sessions to widen it), and `--upstream` checks pstack for changes worth porting. every edit goes through [`/author-skill`](./meta/author-skill/SKILL.md). read-only skills need your yes on the exact diff.

## yours

`yours/` is gitignored and stays on this machine. it holds `voice.md`, how you work and how replies should sound, which [`/personalize`](./meta/personalize/SKILL.md) writes and every run reads, and one folder per repo under `repos/`: the audit [`/pyramid-audit`](./quality/pyramid-audit/SKILL.md) wrote, and the feature map [`/prove-it`](./quality/prove-it/SKILL.md) keeps, with how to start the app and the steps that prove each feature.

## install

```
node install.mjs
```

needs [node](https://nodejs.org) 22 or newer and git. it links every skill in this repo into each harness on the machine (claude code, codex), so both read one source of truth. rerun it after adding, renaming or removing a skill. `node install.mjs --uninstall` undoes it.

in claude code it also registers hooks, which hold the rules that used to be prose:

| when                                        | the hook                                                             |
| ------------------------------------------- | -------------------------------------------------------------------- |
| a session starts                            | puts your voice file in context.                                     |
| a subagent starts                           | puts `worker.md` in its context.                                     |
| an edit to a `read-only: true` skill        | asks you first, showing the diff.                                    |
| the first code edit in a repo with no audit | refuses it until `/pyramid-audit` has run.                           |
| a turn ends after a code edit               | holds it open once until `/prove-it` records a verdict.              |
| an edit to a feature map                    | refuses one that breaks its shape, loses a step, or changes history. |

one more hook, in both harnesses, pulls `main` when a session starts, if this checkout is on `main` with nothing in the way. codex asks you to trust it once.

## license

MIT. pstack's license is in [`mstack/LICENSE.md`](./mstack/LICENSE.md). socratic-tutor's is in [its folder](./understand/socratic-tutor/LICENSE.md), and so is [extract-taste's](./design/extract-taste/LICENSE.md).
