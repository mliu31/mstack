---
name: session-pickup
description: "Resume one specific prior session from its trail without redoing its work: read the transcript and repo state, diff done against planned, name the resume point, route the rest. Use for /session-pickup, 'pick up where that session left off', 'continue the work from yesterday'."
argument-hint: "[session id, title, or resume-note path]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/playbooks/session-pickup.md"
---

# Session pickup

**You own the resume point. Read the prior trail, don't redo it.**

1. **Find the trail.** A resume note from **pause-safely**, a transcript at `~/.claude/projects/<slug>/<session>.jsonl` (the session tools in the desktop app find it faster), or a pushed branch. Read the last messages first, then scan back for decision points. Parse a long transcript in a subagent (`subagent_type: "Explore"`) and keep only the reduced timeline here.
2. **Rebuild the state.** The branch and worktree, what landed (`git log`, `git diff` against the base), open tasks, decisions made. The trail is authoritative. Resist re-deriving it.
3. **Diff done against pending.** Name the resume point. Don't rerun the prior repro or redo finished work. A "let me verify from scratch" pass treats an authoritative trail as untrustworthy.
4. **Route the rest** to the matching workflow: continue the run, ship a finished recommendation, ratify or override a prior conclusion, or postmortem a failed run. The routed workflow owns everything after this.
5. **Verify inherited claims** against the original goal on the real artifact (**principle-correctness**). A passing self-report is not proof.

**Reply:** where the prior session stopped, what you inherited and what you redid (ideally nothing), the resume point, and the outcome.
