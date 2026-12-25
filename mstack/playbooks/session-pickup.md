### Session pickup

**You own the resume point. Read the prior trail, don't redo it.**

1. **Find the trail.** A resume note from the Pause safely playbook, a transcript at `~/.claude/projects/<slug>/<session>.jsonl` (the session tools in the desktop app find it faster), or a pushed branch. Read the last messages first, then scan back for decision points. Parse a long transcript in a subagent (`subagent_type: "Explore"`) and keep only the reduced timeline here.
2. **Rebuild the state.** The branch and worktree, what landed (`git log`, `git diff` against the base), open tasks, decisions made. The trail is authoritative. Resist re-deriving it.
3. **Diff done against pending.** Name the resume point. Don't rerun the prior repro or redo finished work. A "let me verify from scratch" pass treats an authoritative trail as untrustworthy.
4. **Route the rest** to the matching playbook: continue the run, ship a finished recommendation, ratify or override a prior conclusion, or postmortem a failed run. The routed playbook owns everything after this.
5. **Verify inherited claims** against the original goal on the real artifact (**principle-correctness**). A passing self-report is not proof.

**Reply:** where the prior session stopped, what you inherited and what you redid (ideally nothing), the resume point, and the outcome.
