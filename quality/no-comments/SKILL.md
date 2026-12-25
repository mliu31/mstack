---
name: no-comments
description: "Strips comments from a change and fixes the code they were excusing: a fresh subagent deletes every comment outside a short keep-list and flags the code that needed explaining, then the caller fixes each flag at its root. Use for /no-comments, 'strip the comments', 'clean up the comments', or before a diff goes to review. Not for cutting AI tells from prose (unslop) or for writing docs (technical-writing)."
argument-hint: "[scope: files or a diff]"
disable-model-invocation: true
read-only: false
upstream: pstack/skills/no-comments/SKILL.md, pstack/agents/comment-sicko.md
---

# No comments

A fresh subagent deletes the comments and flags the code that needed them. You fix the flags. Trust its read over yours, because you wrote the comments.

## Scope

The files or diff the caller names. Otherwise the branch diff from its merge base with the default branch, through the working tree. In a diff, only the lines it adds or changes are in scope.

## Steps

1. Run the repo's type check, lint, and tests once, so you know what already fails. Copy every file in scope to a new folder, `<scratchpad>/no-comments-<n>/before/`, keeping its path. The copies show what the subagent changed, apart from changes that were already uncommitted, and they are how you undo it.
2. Spawn one `Agent` with `subagent_type: "general-purpose"`. Its brief is the scope and this line, with none of its rules restated: `Read ~/.claude/skills/no-comments/comment-sicko.md before anything else and follow it.`
3. Read its report, then `git diff --no-index <before copy> <file>` for each file. That command exits 1 when the files differ. The keep-list is in [comment-sicko.md](comment-sicko.md). Reject the run if it changed anything other than comments, touched a line outside the scope, or deleted a comment the keep-list protects. Drop a flag whose reason the code does not support, and add a flag for a surprise it deleted the comment on without flagging. Look for lint and TypeScript suppressions it missed. One whose rule guards correctness or safety becomes a flag. Before you accept a kill or a keep of an `IMPORTANT` or `do not remove` comment that it did not trace, trace the symbol or run **why** on it. An ambiguous kill stays deleted. A keep that is still ambiguous gets deleted.
4. On a rejection, copy the before files back and run step 2 once more with a fresh subagent and the failure named. If you reject the second run too, copy the files back, report why, and stop.
5. Fix a flag here only when the fix stays inside the scope and is a deletion, a rename, or a call to the real API: delete the dead path, drop the parameter, name the number. Fix a flagged suppression at its root so the rule passes without it (**principle-correctness**). Remove the workaround the comment named, and never add a guard for the symptom. Report every other flag as open with the fix you would make. A flag that needs a new shape, or a rename that reaches callers outside the scope, is work for the Refactoring playbook in **mstack**, not for this pass.
6. A flag that came from a constraint on our own code (`do not remove`, `do not change wording`, `talk to X before changing`) gets an offer: the cheapest type, runtime check, test, or lint that enforces it. Wait for the user's yes. With a yes, build the check. Without one, or unattended, leave the comment deleted and report the constraint as unenforced.
7. Run the checks from step 1 again. A deleted suppression or a fix can break any of them. When a fix changed more than a name, run **prove-it** on it.

**Reply:** comments deleted, comments restored, reruns, each fix, checks offered and built, constraints left unenforced, flags still open, and the result of step 7 against step 1. Drop an item that is empty.
