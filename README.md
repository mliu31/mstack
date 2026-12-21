# mstack

my agent stack for claude code. it's a fork of [pstack](https://github.com/cursor/plugins/tree/main/pstack) by [poteto](https://x.com/poteto): her workflows, rewritten to run natively in claude code, plus my own principles and a loop that keeps the skills improving from my real sessions.

**ambitious ends, minimal means.** aim for the 10x result, then get there with the smallest, most correct change. every skill here pushes one of those two directions.

## usage

type [`/mstack`](./mstack/SKILL.md) before your task, or just say "mstack, ...". it reads your voice, picks one workflow and the principles the task needs, says which it chose, and runs it.

```
/mstack the sidebar flickers when i resize the window. repro first, then fix and verify.
```

mstack runs one **workflow**, shaped by a few **principles**, and calls **skills** along the way. 
every one also works on its own: `/bug-fix`, `/how`, `/bro`.

### workflows

| workflow | for |
|---|---|
| [investigate](./workflows/investigate/SKILL.md) | a read-only question. ends in a cited answer, never a code change. |
| [code-edit](./workflows/code-edit/SKILL.md) | a small change you've already decided on. |
| [prototype](./workflows/prototype/SKILL.md) | throwaway variants that settle a design or behavior question. |
| [feature](./workflows/feature/SKILL.md) | new behavior, built from a named data shape and verified on the real app. |
| [refactor](./workflows/refactor/SKILL.md) | better structure, same behavior. kept only if it's easier to read. |
| [bug-fix](./workflows/bug-fix/SKILL.md) | reproduce, find the root cause with evidence, fix, show red then green. |
| [hill-climb](./workflows/hill-climb/SKILL.md) | push one number toward a target, one logged change at a time. |
| [arena](./workflows/arena/SKILL.md) | parallel attempts at one artifact. keeps the best, grafts in the rest. |
| [swarm](./workflows/swarm/SKILL.md) | parallel workers on slices or a race. one report, gaps never count as passes. |
| [babysit](./workflows/babysit/SKILL.md) | an open pr or stack to merge-ready: conflicts, review threads, ci. never merges. |
| [figure-it-out](./workflows/figure-it-out/SKILL.md) | big or ambiguous work nothing else fits. plans its own phases. |

### skills

| skill                                                          | use it when                                                           | read-only |
| -------------------------------------------------------------- | --------------------------------------------------------------------- | --------- |
| [`/prove-it`](./quality/prove-it/SKILL.md)                     | you changed code. runs the real app, then an adversary tries to break it. |           |
| [`/interrogate`](./quality/interrogate/SKILL.md)               | you want adversaries to break a change. proven findings only.         |           |
| [`/correct`](./quality/correct/SKILL.md)                       | agents keep making the same mistake. makes it impossible.             |           |
| [`/how`](./understand/how/SKILL.md)                            | you want a walkthrough of how a subsystem works.                      |           |
| [`/why`](./understand/why/SKILL.md)                            | you want to know why it was built this way, from commits and prs.     |           |
| [`/explain`](./understand/explain/SKILL.md)                    | you want to really understand something, built up diagram by diagram. |           |
| [`/socratic-tutor`](./understand/socratic-tutor/SKILL.md)      | you want to be taught or drilled to mastery. from jane street.        | yes       |
| [`/bro`](./prompting/bro/SKILL.md)                             | you want the last message in plain words.                             | yes       |
| [`/sharpen`](./prompting/sharpen/SKILL.md)                     | you want your prompt made deeper, not bigger.                         | yes       |
| [`/reframe`](./prompting/reframe/SKILL.md)                     | you want the expert words for what you're building.                   | yes       |
| [`/in-your-own-words`](./prompting/in-your-own-words/SKILL.md) | you want your goal played back before work starts.                    | yes       |
| [`/recall`](./sessions/recall/SKILL.md)                        | you want your recent context on a topic rebuilt.                      |           |
| [`/session-pickup`](./sessions/session-pickup/SKILL.md)        | you want an earlier session continued, not redone.                    |           |
| [`/pause-safely`](./sessions/pause-safely/SKILL.md)            | you want to stop and leave a resume note.                             |           |
| [`/show-me-your-work`](./sessions/show-me-your-work/SKILL.md)  | long or unattended work needs a decision log you can audit.           |           |
| [`/ketchup`](./sessions/ketchup/SKILL.md)                      | you want what changed since your last message.                        |           |
| [`/unslop`](./writing/unslop/SKILL.md)                         | you want ai tells cut from writing.                                   | yes       |
| [`/technical-writing`](./writing/technical-writing/SKILL.md)   | you're writing docs, prs, or commit messages.                         | yes       |
| [`/author-skill`](./meta/author-skill/SKILL.md)                | a skill is about to change. triggers on its own.                      | yes       |
| [`/personalize`](./meta/personalize/SKILL.md)                  | you want your voice file rebuilt from how you work.                      |           |
| [`/reflect`](./meta/reflect/SKILL.md)                          | you want the skills improved from this session, or recent ones.       | yes       |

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

all principles are read-only.

## meta

[`/reflect`](./meta/reflect/SKILL.md) mines this conversation for skill edits (ask it to look at recent sessions to widen it), and `--upstream` checks pstack for changes worth porting. every edit goes through [`/author-skill`](./meta/author-skill/SKILL.md). read-only skills need your yes on the exact diff.

## yours

`yours/` is gitignored and stays on this machine. it holds `voice.md`, how you work and how replies should sound, which [`/personalize`](./meta/personalize/SKILL.md) writes and every run reads, and `feature-maps/<repo>.md`, which [`/prove-it`](./quality/prove-it/SKILL.md) keeps for each app: how to build it, start it, and reach each feature.

## install

```powershell
& "$HOME\mstack\install.ps1"
```

links every skill into `~/.claude/skills/`, live. rerun after adding, renaming, or removing a skill. `-Uninstall` undoes it.

## license

MIT. pstack's license is in [`mstack/LICENSE.md`](./mstack/LICENSE.md). socratic-tutor's is in [its folder](./understand/socratic-tutor/LICENSE.md).
