# mstack

my agent stack for claude code. it's a fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by [poteto](https://x.com/poteto): her playbooks and routing, plus my own principles and a loop that keeps the skills improving from my real sessions.

**ambitious ends, minimal means.** aim for the 10x result, then get there with the smallest, most correct change.

## usage

type [`/mstack`](./mstack/SKILL.md) before your task, or just say "mstack, ...". it reads your voice, picks one playbook and the principles the task needs, says which it chose, and runs it.

```
/mstack the sidebar flickers when i resize the window. repro first, then fix and verify.
```

playbooks only run through `/mstack`. skills also work on their own: `/how`, `/prove-it`, `/bro`.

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
| [adversarial-review](./mstack/playbooks/adversarial-review.md) | two fresh critics, on [the code](./mstack/references/code-critic.md) and [the screen](./mstack/references/ui-critic.md). you fix what they fail. |
| [prototype](./mstack/playbooks/prototype.md) | throwaway variants that settle a design or behavior question. |
| [visual-parity](./mstack/playbooks/visual-parity.md) | a migration that must look pixel-identical, checked by image diff. |
| [eval](./mstack/playbooks/eval.md) | a blinded test of whether a skill or prompt change helps. |
| [multi-phase-plan](./mstack/playbooks/multi-phase-plan.md) | a change that needs several prs. writes the plan, builds nothing. |
| [autonomous-run](./mstack/playbooks/autonomous-run.md) | run until a checkable exit condition is met. |
| [babysit](./mstack/playbooks/babysit.md) | an open pr or stack to merge-ready: conflicts, review threads, ci. merges only on your word. |
| [opening-a-pr](./mstack/playbooks/opening-a-pr.md) | the pr itself: title, body, ready not draft. only when you ask for one. |
| [session-pickup](./mstack/playbooks/session-pickup.md) | an earlier session continued, not redone. |
| [pause-safely](./mstack/playbooks/pause-safely.md) | stop and leave a resume note. |

### skills

| skill                                                          | use it when                                                           | read-only |
| -------------------------------------------------------------- | --------------------------------------------------------------------- | --------- |
| [`/arena`](./workflows/arena/SKILL.md)                         | one attempt would get the shape wrong. merges several attempts. |           |
| [`/swarm`](./workflows/swarm/SKILL.md)                         | you need broad coverage or a race. |           |
| [`/figure-it-out`](./workflows/figure-it-out/SKILL.md)         | the work is big or ambiguous and no playbook fits. plans its own phases. |           |
| [`/prove-it`](./quality/prove-it/SKILL.md)                     | you changed code. runs the real app, then an adversary tries to break it. |           |
| [`/interrogate`](./quality/interrogate/SKILL.md)               | you want adversaries to break a change. proven findings only.         |           |
| [`/pyramid-audit`](./quality/pyramid-audit/SKILL.md)           | work is starting in a repo. says what it should add first. |           |
| [`/correct`](./quality/correct/SKILL.md)                       | agents keep making the same mistake. makes it impossible.             |           |
| [`/no-comments`](./quality/no-comments/SKILL.md)               | a diff is about to be reviewed. a fresh reader strips the comments and you fix what they excused. |           |
| [`/no-prose`](./quality/no-prose/SKILL.md)                     | agent rules keep growing. turns checkable ones into checks, prunes the rest. |           |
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
| [`/reflect`](./meta/reflect/SKILL.md)                          | you want the skills improved from this session or recent ones, or from pstack (`--upstream`). | yes       |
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

## yours

`yours/` is gitignored and stays on this machine. it holds `voice.md`, how you work and how replies should sound, and a folder per repo with its audit and its feature map.

## install

one source of truth for every harness (claude code, codex):

```
node install.mjs
```

needs [node](https://nodejs.org) 22 or newer and git.

it also registers these hooks for claude code:

| when                                        | the hook                                                                         |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| a session starts                            | pulls the latest mstack for all harnesses, then puts your voice file in context. |
| a subagent starts                           | puts `subagent.md` in its context.                                               |
| an edit to a `read-only: true` skill        | asks you first, showing the diff.                                                |
| the first code edit in a repo with no audit | refuses it until `/pyramid-audit` has run.                                       |
| a turn ends after a code edit               | holds it open once until `/prove-it` records a verdict.                          |
| an edit to a feature map                    | refuses one that breaks its shape, loses a step, or changes history.             |

## license

MIT. pstack's license is in [`mstack/LICENSE.md`](./mstack/LICENSE.md). socratic-tutor's is in [its folder](./understand/socratic-tutor/LICENSE.md), and so is [extract-taste's](./design/extract-taste/LICENSE.md).
