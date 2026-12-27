### Feature

**You own the design. Plan, review, verify.** Delegate implementation and stay in the lead.

1. Trace the affected subsystem. Run the **how** skill when the area is unfamiliar.
2. Name the shape before any logic (**principle-elegance**). Name the core types and the structure that organizes them: a state machine over scattered booleans, a table over branching, a typed model over repeated shape assumptions.
3. Write the throughput plan as four task items. Keep an item that does not apply, marked `n/a: <reason>`.
   - **Blocking first steps.** What must land before anything fans out.
   - **Independent workstreams.** Disjoint files, services, or layers run in parallel. Shared writes run in sequence.
   - **Shared state.** Split the target so workers don't write the same file. Serialize only for a real invariant.
   - **Smallest safe split.** If one worker is best, say why.
4. Delegate the code to subagents, with the named data shape in each brief. When the code admits several valid shapes (error handling, layering, test structure), have two or three subagents build competing versions in worktrees, then compare the diffs and pick (**principle-fafo**).
5. Run **prove-it** on the change. "Inconclusive" or a check on the wrong surface is not a pass. Flag it.
6. When the user asks you to commit, shape the history as small ordered commits, each one verified before the next.

Coupled work (one feature, one migration) goes to one owner who fans out after the blocking phase. Fan out at the top level only for slices with independent outputs.

**Reply:** what you built, what you chose and why, the throughput plan, the check you ran, and open decisions. Use a table for design alternatives.
