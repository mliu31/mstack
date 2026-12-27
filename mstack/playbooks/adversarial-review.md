### Adversarial review

**You own the bar. Two fresh critics judge the work from both sides, the code as an engineer reads it and the screen as the user sees it, and you fix what they fail.**

A critic has not seen why the work was done this way. Work that needs its author's explanation fails.

1. Set the scope: the files, diff, or screens the user names. Otherwise the branch diff from its merge base with the default branch, through the working tree. Run the code critic when code is in scope and the UI critic when a screen a person sees is. For a whole repo, split it by module and run the critics on each with **swarm**.
2. Spawn the critics in one message, each an `Agent` with `subagent_type: "general-purpose"` on `opus`. Each brief is the goal in the user's words, the scope, what the change was meant to do, and the critic's line, with none of its rules restated:
   - Code: `Read ~/.claude/skills/mstack/references/code-critic.md before anything else and follow it.`
   - UI: `Read ~/.claude/skills/mstack/references/ui-critic.md before anything else and follow it.` Add where the app runs, the widths, the screens and states, how to reach any stand-ins, and a "Not to count" list. That list may hold only decisions the project's `CLAUDE.md` calls settled and things the user set aside in their own words.
3. Check each blocker yourself: read the lines it cites, or look at the screen. Drop a finding the work does not support, and say so in the reply. When the user asked only for a read, report here and stop.
4. **FAIL:** fix every blocker and small fix with the playbook that fits, Refactoring for a shape and Bug fix for a bug. Fix a screen on the real app and check it at every width. Rerun the repo's checks, then send the same critic a message saying what changed and what sits next to it.
5. **PASS with small fixes:** make them, check them, and finish. They don't need another round.
6. **The same thing fails twice:** stop patching. Write down what the fixes assumed and test it. If it is false, replace the design with a simpler one that can't have the problem (**principle-redesign-from-first-principles**).
7. After 5 rounds without a PASS from a critic, stop and show the user what is still open.

**Reply:** each critic's verdict line, what you fixed, the findings you dropped and why, and what is still open or was not checked.
