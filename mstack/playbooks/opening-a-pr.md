### Opening a PR

Other playbooks end here. Run it only when the user asked for a PR or told you to ship without asking.

1. Work on a branch off the default branch, and keep unrelated work out of it. Shape the history into small commits that could each land alone.
2. Run **no-comments** over the diff before the PR goes to review.
3. Write the title as `type(scope): subject`, naming a real symbol when one carries the change.
4. Write the body through **technical-writing**: a one-minute briefing under 40 lines with these `##` headings in this order, empty ones dropped: `Why`, `What changed`, `Scope`, `Tradeoffs`, `Blast Radius`, `Verification`. `Tradeoffs` holds only the rejected alternatives a reviewer would ask about. Put logs and long tables in a PR comment and link to them.
5. Open it ready for review with `gh pr create`, never as a draft. Stack a follow-up by setting its base to the branch it builds on.

Opening a PR does not start the Babysit playbook.
