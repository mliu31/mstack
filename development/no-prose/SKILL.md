---
name: no-prose
description: "Audits the prose written for agents in a repo (CLAUDE.md, AGENTS.md, rules, skills, specs), replaces every rule a machine can check with a type, lint, test, or hook, deletes the prose it replaced, and prunes what is left by blinded ablation. Use for /no-prose, 'turn these rules into checks', 'cut the agent docs down', 'which of these rules can be enforced'. Not for comments in code (no-comments) or one mistake agents keep repeating (correct)."
argument-hint: "[files or folders, default the repo]"
disable-model-invocation: true
read-only: false
upstream: pstack/skills/no-prose/SKILL.md
---

# No prose

**Prose is the weakest way to hold a rule. Replace each rule a machine can check with the check, and keep only the prose that proves it changes what agents do.**

Scope is the repo root, or the files and folders the caller names.

## 1. Inventory and classify

List every file in scope written for agents: `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, `.claude/skills/**`, `.agents/skills/**`, and architecture or spec docs. Record each file's size in bytes, and the total, before any edit.

Classify each claim, not each file:

- **Restates.** It repeats what code, types, a package script, the harness, or an existing check already says or enforces.
- **Enforceable.** A script could decide pass or fail without judgment.
- **Judgment.** Neither.

## 2. Enforce first, then delete

Apply **principle-encode-lessons-in-structure**.

1. Delete every claim that restates.
2. Turn each enforceable claim into the strongest check that fits. A rule about the code becomes a type, a typed API, a lint whose error names the replacement, or a test. A rule about what the agent does becomes a hook, or a script the skill runs. Prove each new check fails on a real violation, then delete the prose it replaced, all of it. Never leave the prose beside the check.
3. Keep every operational, security, or policy rule in prose until its check exists and has passed that proof. A sketch of a check deletes nothing.
4. Cut each always-loaded file, such as `CLAUDE.md` and `AGENTS.md`, down to what no check can catch. A judgment call that applies to one kind of task moves to a skill or a path-scoped rule, not into an always-loaded file.

Stop here when no prose survives, or when the scope was one short file and what survives is a few rules no check can hold. Report without step 3.

## 3. Ablate the surviving prose

Run the Eval playbook in **mstack** for blinding and grading.

1. Pick one or two real tasks from the repo, each with a rubric a script can score and probe tests that stress it.
2. Write the prune rule down before any run, for example: drop the larger text unless its median beats the smaller text by 2 points with no probe regression.
3. Run three fresh replicates per condition, each on a clean commit that differs only in the text under test:
   - A, the full current instructions and skills.
   - B, the domain instructions only.
   - C, a minimal root file, with no skills and no other docs.
4. Read every run's transcript. Record which files the agent opened, as opposed to files that only sat in its context, and flag any run that read git history, another branch, or another run.
5. Grade the diffs and built artifacts only, with branch names, commit SHAs, and agent notes stripped. Score with the probe tests and one blinded judge.

## 4. Prune and encode

1. Delete every doc, rule, or skill that fails the rule from step 3.2. Prose that missed the bar goes, whatever the argument for it.
2. Turn every failure that recurred across replicates into a test, type, lint, or hook. Add no prose for it.

**Reply:** the count of claims in each class, each check built with the violation it failed on, the prose deleted, bytes before and after, and what stayed as prose and why. After step 3, add the scores per condition with medians, spreads, and probe pass rates, the files no run opened, and any leak.
