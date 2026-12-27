---
name: pyramid-audit
description: "Audits a repo against the trust pyramid before any code changes in it: reads the repo and recommends, layer by layer, what would let agent work on it be trusted. Codebase design first, then static analysis, then verification, then prose. Use for /pyramid-audit, 'audit this repo', 'what checks should this repo have', 'what should we refactor first', and the first time work starts in a repo, when a hook asks for it. Not for building the checks (correct, no-prose) or attacking one change (interrogate)."
argument-hint: "[repo path, default the current repo]"
disable-model-invocation: true
read-only: false
---

# Pyramid audit

**You own the recommendations. Read the repo, then say what each layer is missing, strongest layer first. Change no code.**

The pyramid is Lauren Tan's. Trust in an agent's work comes from the codebase's design first, then static analysis, then verification, then prose, then human review. Each layer down costs more for each mistake it catches, and only the top two are deterministic.

## 1. Read the repo

Run `node ~/.claude/skills/mstack/scripts/hooks.mjs paths` in the repo. It prints `pyramid`, the file this audit writes, and `featureMap`. If the user says to skip the audit, write the `pyramid` file with one line saying so, and stop. If the file exists, read it, audit again, and replace it: the reply says what changed since.

Read before you judge: the README, `CLAUDE.md` and `AGENTS.md`, the package manifest and its scripts, the lint, type, and CI config, the test layout, the entry points, and `git log --oneline -50`. Reverts and fix-after-fix commits show what breaks here. Judge the working tree, uncommitted work included. In a repo too large to read in one pass, give each area to an `Explore` subagent.

## 2. Judge each layer

A recommendation names its evidence: the file, the config line, or the commit. For a missing check, the evidence is the code it would guard. No evidence, no recommendation. Give each layer at most three, ranked by mistakes prevented for the effort.

1. **Codebase.** The design an agent copies from. Look for state with two owners, lists synced by hand, two ways to do one thing, internals any file can import, dead code and old patterns an agent would copy, and an API that takes care to call right. Recommend the reshape, the boundary, or the deletion. Recommend another library, framework, or language only when a class of bug in this repo's history goes away with it, and name the commits.
2. **Static analysis.** What a machine checks on every change: types and how strict, lint rules, tests, CI, pre-commit, and hooks that gate an agent. Run each check the repo has and record its command and whether it passes today. Run a check that writes outside the repo in a throwaway home, or read its last CI result. Recommend each missing check by name: the compiler flag, the lint rule, the import-boundary rule, the CI job.
3. **Verification.** Whether an agent can drive the real app and capture proof: a launch recipe, seed data, a scripted way to reach each feature, end-to-end tests. Read the `featureMap` file if it exists. Recommend what the **prove-it** skill would need first to prove a change here.
4. **Prose.** The size in bytes of the prose written for agents. In the files every session loads, such as `CLAUDE.md`, `AGENTS.md`, and rules, count the rules a check could hold. The one recommendation here is **no-prose**, when that count is above zero, with the files to start on.

## 3. Write the audit and report

Write the audit to the `pyramid` path, creating its folder: the date, the branch and commit, the top three recommendations, a section for each layer with what exists, what is missing, and the recommendations, and the check commands from layer 2.

Give the user the recommendations, then go on with the task the audit interrupted, if there was one. Build none of them unasked. One the user accepts goes to **correct** for a mistake that recurs, **no-prose** for prose, and the Refactoring playbook in **mstack** for a reshape.

**Reply:** the top three recommendations across all layers, then each layer: what exists, what is missing, and its recommendations with their evidence. Then the audit file's path.
