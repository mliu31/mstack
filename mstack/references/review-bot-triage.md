# Review bot triage

Read this when the Babysit playbook handles a thread from a review bot: Bugbot, Claude Code Review, Copilot, a security reviewer, or similar. The goal is not to ignore bots. It is to stop treating every comment as a required code change.

## Decision rubric

Classify each thread before acting:

- `fix`: a plausible correctness, security, privacy, data loss, auth, billing, migration, idempotency, race, or shipped-behavior issue. Fix it in the lowest PR that owns the code, reply with the commit SHA, and resolve the thread.
- `dismiss`: a known low-risk noisy pattern (below), and the current code proves no change is needed. Reply with the disproof and resolve the thread.
- `ask`: novel, high-severity, security, privacy, or data related, or ambiguous. Ask the user instead of guessing.

When in doubt, ask. Skipping a noisy style comment is cheap. Skipping a real data or security bug is not.

## Always ask, never auto-dismiss

Even when a past PR dismissed something similar:

- Security, privacy, auth, billing, data retention, and permission-boundary findings.
- High-severity findings.
- Migration, schema, idempotency, concurrency, and cross-system findings.
- Findings whose suggested fix is small and clearly lowers risk without changing what the PR is for.

A human dismissing a security comment once is that owner's call, not a rule.

## Dismissal patterns

Each pattern has a confidence: `candidate` (one or two examples), `recurring` (several verified dismissals), or `strong` (narrow, repeatedly verified, low risk).

### Intentional visual change

- Confidence: candidate
- Dismiss when: the PR description, screenshots, or nearby code make the visual change explicit, and the comment only restates that a shared visual default changed.
- Don't when: it concerns accessibility, focus visibility, keyboard navigation, contrast, or a component API the PR did not mean to change.

### Used later in the stack

- Confidence: candidate
- Dismiss when: the bot flags an export or helper as unused, and a later PR in the stack visibly uses it.
- Don't when: the PR is not in a stack, the symbol is public API, or you can't verify the later use.

### Temporary duplication during a migration

- Confidence: candidate
- Dismiss when: the PR duplicates a little code on purpose to keep a new path beside an old one that is being deleted or proven out.
- Don't when: the duplicate touches security, billing, data access, or API behavior, or a shared abstraction would clearly lower risk.

### An existing invariant already covers it

- Confidence: candidate
- Dismiss when: a shared component, framework contract, type, or single source of truth visible in the code already guarantees what the comment worries about.
- Don't when: the invariant is assumed but not enforced, depends on timing, or crosses an async or state boundary where values can diverge.

### Owner-declared follow-up

- Confidence: candidate
- Dismiss when: the PR owner explicitly calls it a known follow-up, the PR doesn't make it worse, and the area is low risk.
- Don't when: you are acting without owner input, the issue is medium or high severity, or deferring would merge a new regression.

### The bot withdrew it

- Confidence: recurring
- Dismiss when: the comment or a later bot reply says the finding is withdrawn, compliant, or a false positive, and you can verify that locally.
- Don't when: the only evidence is a human saying "false positive" on a high-risk issue without explanation.

### The tip already fixed it

- Confidence: candidate
- Dismiss when: a review claims a missing check or validation, and the PR head already has that exact gate, with tests, usually from a later commit than the review run.
- Don't when: the gate is a no-op for the case under discussion, runs after the side effect it guards, or lacks coverage for that case.

### Widening a deliberately narrow error condition

- Confidence: candidate
- Dismiss when: the bot asks to broaden a specific error code into a catch-all, and the narrowness encodes a real distinction. Example: a fallback gated on `ENOENT` exists for a missing binary, not a failed command. Retrying on any failure would hide the real error behind the fallback's.
- Don't when: the condition misses a case in the same category (`EACCES`), the unhandled path loses data, or the retry is idempotent and still surfaces the original error.

## Default to fix

### Code that reimplements native browser behavior

- Confidence: candidate
- When a diff replaces native behavior with a manual version (JS sticky positioning, forwarded scroll or touch events, masks for occlusion), bot logic findings against it have been consistently real. Fix them.

## Verify cheaply first

### A test pins doc wording

When a test pins prose or protocol text and the bot says the test and the doc have drifted apart, run the test on the PR head before classifying. Red confirms the claim. Green is the disproof for the dismissal. Earlier fix rounds that reword the prose are exactly how these drift.
