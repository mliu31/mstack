### Visual parity

**You own pixel-exact equivalence. The baseline is the spec. You do not touch it.** An image diff verifies equivalence, not your eye.

1. Establish the baseline before any migration: a script that screenshots the current component in each of its states, plus the target when you are matching two implementations. No baseline, no parity claim. This blocks everything after it.
2. Hold these rules. No edits to the screenshot script, no edits to the baseline, and no restructuring a component to make a diff pass. If the baseline looks wrong, stop and ask.
3. Migrate one component at a time. Shared pieces migrate first and block the rest. After that, run components in parallel, one owner per component, each in its own worktree.
4. Verify each component against its baseline with an image diff on the real app. A nonzero diff is a fail. Find the cause of the pixel difference and repeat until the diff is zero.
5. When the user asks for a PR, run the Opening a PR playbook for each component or each safe batch.

**Reply:** the components migrated, the diff result for each, where the baseline script lives, and what is left.
