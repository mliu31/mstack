### Pause safely

**You own a clean stop. Leave a checkpoint a cold-start agent can resume from.** On "keep going", "going to bed, keep going", or "don't stop", do not pause.

1. **Stop at a safe boundary.** Finish the current atomic step or back out of it. Start nothing new. Stop the subagents and background tasks you started.
2. **Take no irreversible action.** No push and no PR unless one was already out.
3. **Make the work durable.** In a git repo, commit uncommitted edits as one `wip:` commit on the current branch only if the user has allowed commits in this session. Otherwise leave them in the tree and list them. If the tree is broken, say so.
4. **Write the resume note** to `.claude/resume/<slug>-<date>.md` in the project (or the scratchpad when there is no project): intent, what you were doing, progress and what is verified, current state, next steps, key files, gotchas. If a decision log exists, point at it instead of copying it.

**Reply:** where you are, what is on disk versus only in your head (paths, no diff dumps), any commit and whether the tree is clean, the resume-note path, and the first action on resume. This is a pause, not a final report.
