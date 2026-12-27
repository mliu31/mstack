---
name: author-skill
description: "Creates, edits, renames, or deletes agent skills to Anthropic and OpenAI best practices: frontmatter, triggering descriptions, length, progressive disclosure, validation, and a real test run. Use whenever any SKILL.md or a file beside it is about to change, in mstack or elsewhere, even for a one-line tweak, and for /author-skill, 'make a skill', 'update the X skill'."
argument-hint: "[skill name] [the change]"
read-only: true
upstream: pstack/skills/poteto-mode/playbooks/authoring-a-skill.md
---

# Author skill

**You own the skill's behavior. Every line must change what the agent does.**

**Read-only skills need the user's say-so first.** If the skill's frontmatter has `read-only: true`, stop before any change. Show the user the exact diff and get an explicit yes that names the skill, in this conversation, for this change. A general "go ahead", an approval of a different change, or a standing instruction does not count. Unattended, skip the change and report it. Flipping `read-only` itself counts as a change to a read-only skill.

Edit mstack skills at their source, `<category>/<name>/` in the mstack repo, whose path is in `~/.claude/rules/mstack.md`, never through a copy. The full checklist with sources is in [references/skill-best-practices.md](references/skill-best-practices.md). Read it when creating a skill, changing frontmatter, or adding scripts or reference files.

## 1. Decide it earns the change

- Name the failure it fixes, with evidence: a session where the agent did the wrong thing, or a correction the user made twice. No evidence, no new rule. Without a failure to point at, a new skill is usually a line in an existing one.
- Search for overlap before creating: `rg -il "<topic>" <repo>`. Extend or merge before adding.
- Prefer deleting or tightening a line to adding one (**principle-intellectual-minimalism**). A rule that must hold every time belongs in a hook or a script, not more prose.

## 2. Frontmatter

- `name`: lowercase letters, digits, and hyphens, at most 64 characters, equal to the folder name, unique across all mstack categories. Make the name say the task, because Codex selects on names alone. Never use "claude" or "anthropic".
- `description`: third person, at most 1,024 characters, front-loaded with what it does, then when to use it, in the words a user would actually say. Name the near-miss it is not for. All "when to use" text goes here, never in the body. Write `[arg]`, not angle brackets.
- `disable-model-invocation: true` for workflows the user or **mstack** calls by name, and for anything with side effects. Leave it off only for skills that must trigger on their own (like this one). It also removes the description from context, which saves budget.
- `read-only`: `true` or `false`, as a flat key after the others. Every mstack skill has it. Default `false`. Use `true` for skills that should rarely change: principles, verbatim third-party skills, and the skills that guard the improvement loop.
- `argument-hint` when the skill takes input. Add other Claude Code fields only when needed (`allowed-tools`, `context: fork`, `model`, `paths`).

## 3. Body

- Under 500 lines, and in mstack well under 100. Most important rules at the top, because only the first 5,000 tokens survive compaction.
- Imperative steps. Assume a very smart reader: cut whatever the model already knows. Give one default with an escape hatch, not a menu.
- Explain the reason only when the rule is confusing without one. No walls of all-caps MUST.
- Match freedom to fragility: prose for judgment calls, exact commands for fragile or order-critical steps.
- One name per concept. Refer to other skills by bold name (**prove-it**) instead of restating them. Reference files go one level deep and say when to read them. Forward slashes in paths.
- No README, changelog, or notes on how the skill was made inside the skill folder.
- Run the text through **unslop**.

## 4. Validate

1. Run the repo's installer, `install.sh` or `install.ps1` on Windows. It fails on a missing or mismatched name, a missing description, or a duplicate, and relinks the skills.
2. Check every bold skill reference in the changed file names a real skill: `ls ~/.claude/skills`.
3. On a rename, update every reference: `rg -w <old-name> <repo>`.
4. If the skill came from pstack or another source, set `upstream` in its frontmatter and keep any license file. A pstack source is its path in `cursor/plugins`, such as `pstack/skills/unslop/SKILL.md`, read at the pinned commit `c6a1d764ee9eb0308ee099e17c04e566c76128b9`. Any other source is a full URL, pinned to a commit when there is one. Separate several sources with commas. A new skill or a changed description also gets its row in the README skill table.

## 5. Test it for real

- For a workflow, spawn a subagent (`general-purpose`) told to read the skill and do one realistic task with it. Read what it did, not just its summary: missed steps, rereads, and wasted effort point at lines to fix.
- For a model-invoked skill, also check triggering: write 3 prompts that should trigger it and 3 near-misses that should not, and check them against the description.
- Skip testing for one-line helpers like **bro**.

**Reply:** what changed and why, the evidence behind it, validation results, and the test run's outcome.
