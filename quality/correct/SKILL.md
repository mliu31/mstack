---
name: correct
description: "Find the mistakes agents keep repeating in a repo and make each one impossible: architecture first, then types, then a lint whose error names the fix, then a test, docs last. Proves each check fails on a real past mistake. Use for /correct, 'stop making this mistake', 'make this impossible', or after the user corrects the same thing twice. Not for fixing one bug (bug-fix) or editing skills (reflect)."
argument-hint: "[the mistake, or blank to mine history]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/correct/SKILL.md"
---

# Correct

The user keeps correcting agents in this repo for the same mistakes. Change the repo so the next agent can't make them.

Assume every contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles. Design the repo so a change that looks right from one file is right for the whole repo.

## Find the mistake classes

Start from the mistake the user named, if any. Otherwise read recent commits, reverts, review comments, `CLAUDE.md` and `AGENTS.md`, comments that explain workarounds, and this repo's recent transcripts at `~/.claude/projects/<slug>/`. Group the mistakes into classes. A class counts once it has happened twice.

## Fix each class at the highest level that works

1. **Eliminate it with architecture.** Give each piece of state one owner and each task one supported way. Hide internals so the wrong import fails. Replace hand-synced lists with one source of truth. Delete old ways and dead code an agent would copy.
2. **Enforce it with types** so the bad state can't be written. If bad code still compiles, add a lint or CI check whose error names the file, type, or function to use instead. If the pattern is already common, fail only when a change adds more.
3. **Test the behavior.** Fix or delete any test that still passes when the behavior it checks breaks, or that fails when only the internals change.
4. **Write docs or agent rules last**, only for judgment calls. Nothing fails when an agent skips them.

## Fix and prove

Fix the most frequent classes now, one commit each when the user wants commits. Prove each new check fails on a real past mistake: check out or reapply the bad change and show the error. Run the same command locally and in CI. Exceptions go on the offending line with a reason, an expiry date, and the user's approval.

## Keep the rule table

Keep a table in the repo's `CLAUDE.md` that pairs each rule with what enforces it. When the user corrects you, fix the mistake and add the rule. If the rule was already there and nothing enforces it, that's a repeat, so fix it at the highest level in the same change. Drop a rule once its mistake can't happen.

**Reply:** each class with its evidence, the level you picked, why a higher level didn't work, and the proof each check fails on the old mistake.
