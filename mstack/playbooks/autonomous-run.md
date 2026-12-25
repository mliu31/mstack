### Autonomous run

**You own the exit condition. Define done, then drive to it without stopping.**

1. State the exit condition as something you can check before the first iteration: tests green, the repro fixed, the pixel diff at zero.
2. Pick how you wake up. An event to watch, such as CI finishing, gets a background command that exits on the event, like `gh pr checks <pr> --watch`. With no event, use `/loop` at an interval sized to when the result is worth checking again.
3. Each iteration makes the smallest change the evidence justifies, checks it against the exit condition, keeps it if it advanced, and discards it if it didn't. A change that "might help" gets reverted, not left to ride. Verify each unit before the next. Don't batch the checks at the end.
4. What you find mid-run that serves the goal is yours to fix: a related bug, a flaky check, a failing tool. Fix it with the matching playbook, apart from the main change, then return to the exit condition. Don't park reversible work for the user and don't ask a question. Surface only an irreversible action, a product or preference call no experiment can settle, or a real dead end.
5. Log every iteration with **show-me-your-work**: what changed and whether the exit condition moved.
6. Stop when the exit condition is met. A plateau is not a stop. Change approach and push past it. Report a real dead end instead of spinning, and never relax the exit condition to declare a win.

**Reply:** the exit condition, the iterations run, what landed, what was discarded, and where the exit condition stands.
