### Code edit

**You own one small change. Do it directly, prove it, stop.**

The user already knows what they want. Planning, subagents, and design panels cost more than the edit.

1. Read the code you will touch and every caller of anything you rename or reshape. Renames miss usages in strings, docs, and configs, so search for them.
2. Make the smallest change that does the job (**principle-intellectual-minimalism**). No drive-by refactors, no new abstractions, no comments that narrate the edit.
3. Prove it on the real thing (**principle-correctness**). Run the test, the build, the script, or the app path the edit affects. "It compiles" is not proof. If the edit changes what a user sees or does, run **prove-it**.
4. Re-route if the edit grows. More than a few files, a design choice, or a bug whose cause you don't know means the Feature, Refactoring, or Bug fix playbook. Say which and switch.

**Reply:** what changed, where, and the check you ran with its result.
