# Agent Skills (SKILL.md) authoring checklist: Anthropic + OpenAI

Researched 2026-12-20 from the live pages. Each rule cites its source with a short key from the table below.

Contents: 1 Naming, 2 Description, 3 Other frontmatter, 4 Length limits, 5 Conciseness, 6 Degrees of freedom, 7 Progressive disclosure, 8 Scripts, 9 Testing, 10 Anti-patterns, 11 Anthropic vs OpenAI.

## Sources
| Key | URL |
|---|---|
| A-BP | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices (Skill authoring best practices) |
| A-OV | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview (Agent Skills overview) |
| CC | https://code.claude.com/docs/en/skills (Claude Code skills docs) |
| A-SC | https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md (Anthropic skill-creator) |
| SPEC | https://agentskills.io/specification (open Agent Skills spec, used by both vendors) |
| O-DOC | https://learn.chatgpt.com/docs/build-skills (OpenAI Codex/ChatGPT skills docs; developers.openai.com/codex/skills now 308-redirects here) |
| O-SC | https://github.com/openai/skills/blob/main/skills/.system/skill-creator/SKILL.md (OpenAI built-in skill-creator), plus its `scripts/quick_validate.py` and `references/openai_yaml.md` |

---

## 1. Naming (`name`)
- [ ] 1-64 characters, lowercase `a-z`, `0-9` and `-` only. No leading or trailing hyphen and no `--`. [SPEC; A-BP; O-SC quick_validate.py]
- [ ] `name` must match the parent directory name. [SPEC; O-SC "Name the skill folder exactly after the skill name"]
- [ ] No XML tags. Do not use the reserved words `anthropic` or `claude`. [A-BP, A-OV] Claude Code also reserves the folder name `synced` and `anthropic-skills` outside plugins. [CC]
- [ ] Naming style:
  - Anthropic suggests the gerund form (`processing-pdfs`) and accepts noun phrases (`pdf-processing`) or action forms (`process-pdfs`). Avoid vague names like `helper`, `utils` or `tools`, generic names like `data` or `files`, and mixed patterns within one collection. [A-BP]
  - OpenAI prefers short verb-led names and namespacing by tool when it helps, e.g. `gh-address-comments`. [O-SC]
- [ ] **Codex picks skills by name.** Since Codex CLI 0.176.0 the initial list shows only names and locations, not descriptions. If the task only appears in the description, Codex won't match it. Rename vague names, e.g. `release` to `write-release-notes`. [O-DOC] In Claude Code the name is also the `/slash-command`, and it defaults to the directory name. [CC]

## 2. Description (triggering)
- [ ] Non-empty, at most 1,024 characters, no XML tags or angle brackets. [A-BP; SPEC; O-SC quick_validate rejects `<` `>`] Claude Code shows `<` and `>` as `&lt;` and `&gt;`, so write `[branch]` instead of `<branch>`. [CC]
- [ ] Say **what it does AND when to use it**, with specific key terms and file types users actually say. [A-BP; SPEC; A-OV]
- [ ] Write it in **third person**, e.g. "Processes Excel files...". Do not write "I can help..." or "You can use...". The description is injected into the system prompt, and a mixed point of view hurts discovery. [A-BP]
- [ ] Put **all "when to use" information in the description, not the body.** The body only loads after the skill triggers, so a "When to use" section in it does nothing. [A-SC; O-SC]
- [ ] Put the key use case first. The Claude Code listing truncates `description` plus `when_to_use` at 1,536 characters combined. When many skills are installed, the least-used skills lose their descriptions first. The listing budget is about 1% of the context window. [CC]
- [ ] Anthropic says Claude tends to **undertrigger**, so make descriptions a little "pushy". Name adjacent contexts, e.g. "use whenever the user mentions dashboards... even if they don't say 'dashboard'". [A-SC]
- [ ] OpenAI: keep it concise, and say when to use the skill **and when to skip it**. [O-DOC] The Jane Street skill does this with "Not for one-off 'explain X' questions".
- [ ] Simple one-step requests may not trigger any skill, because Claude only consults skills for tasks it cannot easily do alone. Test with substantive prompts. [A-SC]
- [ ] Bad: "Helps with documents", "Processes data". [A-BP; SPEC]

## 3. Other frontmatter
**Portable fields** (SPEC): `name`, `description`, `license`, `compatibility` (at most 500 characters, rarely needed), `metadata` (string to string map), and `allowed-tools` (experimental, space-separated).

**Claude Code extensions** [CC]:
- `when_to_use` adds trigger phrases. It is appended to the description and counts toward the 1,536-character cap.
- `argument-hint`, `arguments`
- `disable-model-invocation: true`: only the user can invoke the skill. Its description is also dropped from context. **Use this for side-effect workflows** like deploy, commit or sending messages.
- `user-invocable: false`: hidden from the `/` menu, for background knowledge only Claude invokes.
- `allowed-tools` / `disallowed-tools`. Grants last for the invoking turn. Example: `Bash("${CLAUDE_SKILL_DIR}/scripts/x.sh" *)`.
- `model`, `effort` (low through max)
- `context: fork` with `agent:` (Explore, Plan, general-purpose or custom) and `background:`. A forked skill gets no conversation history, and a guidelines-only skill returns nothing useful in a fork.
- `hooks`, `paths` (globs that auto-activate the skill), `shell`
- Substitutions: `$ARGUMENTS`, `$0`, `$name`, `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}`, `${CLAUDE_SESSION_ID}`, `${CLAUDE_EFFORT}`
- `` !`cmd` `` and ` ```! ` blocks inject live command output before the model reads the skill. A non-zero exit aborts the skill, so append `|| true` where needed. Timeout is 2 minutes.
- Unknown fields are silently ignored. Invalid YAML loads the skill with no metadata. The opening `---` must be line 1.

**Portability warning** [CC]: claude.ai uploads, the Skills API and `package_skill.py` accept only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`. Any other key is a hard error.

**OpenAI** [O-SC; O-DOC]:
- The skill-creator says to put nothing but `name` and `description` in frontmatter. Its validator allows `name`, `description`, `license`, `allowed-tools` and `metadata`. `metadata.short-description` is used.
- Product config goes in `agents/openai.yaml` instead:
  - `interface.display_name`
  - `interface.short_description` (25-64 characters)
  - `interface.default_prompt`, which must mention `$skill-name`
  - icons, `brand_color`
  - `policy.allow_implicit_invocation`. Set `false` for explicit-only, which is the equivalent of `disable-model-invocation`.
  - `dependencies.tools` (MCP only for now)

## 4. Length limits / budget
- [ ] **SKILL.md body under 500 lines.** Split into files as you approach that. [A-BP; CC; SPEC; A-SC]
- [ ] Body under about 5k tokens. [A-OV; SPEC] OpenAI's skill-creator says under 5k *words*. [O-SC]
- [ ] Metadata is about 100 tokens (about 100 words) per skill and is always loaded. [A-OV; SPEC; A-SC; O-SC]
- [ ] Once loaded, a Claude Code skill stays in context for the whole session, so every line costs tokens on every turn. Claude Code never re-reads the file. After compaction, only the **first 5,000 tokens** of each recently invoked skill are re-attached, within 25k total. **Put the most important instructions at the top.** [CC]
- [ ] In Codex the skill list uses up to 2% of context, or 8,000 characters if the window size is unknown. `skills.max_context_tokens` raises it up to 10k. Descriptions get shortened first, then whole skills are dropped. [O-DOC]

## 5. Conciseness and content
- [ ] Assume the model is already very smart. For each paragraph, ask whether it justifies its token cost. [A-BP; O-SC, almost the same wording]
- [ ] Use one term per concept throughout. [A-BP]
- [ ] No time-sensitive statements like "before Aug 2025 use...". Put legacy details in a collapsible "Old patterns" section. [A-BP]
- [ ] Give one default with an escape hatch rather than a menu of options. [A-BP]
- [ ] Write in imperative form. [A-SC; O-SC] Claude Code says to state what to do, as you would in CLAUDE.md. [CC]
- [ ] **The two creators disagree on emphasis.** Anthropic's skill-creator says to explain *why* instead of heavy-handed ALWAYS/NEVER, and treats all-caps MUSTs as a yellow flag. [A-SC] The A-BP iteration example does suggest stronger wording ("MUST filter") when a rule keeps being missed. [A-BP]
- [ ] Use concrete examples, i.e. input/output pairs, when output style matters. Use strict templates for strict formats and flexible templates otherwise. [A-BP; A-SC]
- [ ] Do not add README, CHANGELOG, INSTALLATION_GUIDE or QUICK_REFERENCE files. Leave out notes on how the skill was made or tested. [O-SC]
- [ ] Each piece of information lives in SKILL.md or in a reference file, never both. [O-SC]
- [ ] Nothing in the skill should surprise the user if its intent were described: no malware, no hidden behavior. [A-SC]

## 6. Degrees of freedom (same in A-BP and O-SC)
- **High** (prose heuristics): many valid approaches, context-dependent. Example: code review.
- **Medium** (pseudocode or parameterized scripts): a preferred pattern with some allowed variation.
- **Low** (exact script, "do not modify the command"): fragile, consistency-critical or order-critical work. Example: DB migrations.
- The metaphor both use: a narrow bridge with cliffs needs guardrails; an open field needs only direction. [A-BP; O-SC]

## 7. Progressive disclosure and layout
```
skill-name/
  SKILL.md        # overview + navigation (required)
  references/     # docs loaded on demand
  scripts/        # executed, not loaded (only output costs tokens)
  assets/         # templates/icons/fonts used in OUTPUT, not read into context
  agents/openai.yaml   # OpenAI only
```
[SPEC; A-SC; O-SC; O-DOC]
- [ ] References go **one level deep** from SKILL.md. When files are nested, Claude may only `head -100` them and miss content. [A-BP; SPEC]
- [ ] Reference files over 100 lines get a table of contents at the top. [A-BP] The Anthropic skill-creator says over 300 lines. [A-SC] For files over 10k words, put grep patterns in SKILL.md. [O-SC; A-BP shows the grep pattern]
- [ ] Organize by domain or variant, e.g. `references/aws.md`, `gcp.md`, `azure.md`, so only the relevant file loads. [A-BP; A-SC]
- [ ] Say *when* to read each file, e.g. "For tracked changes, see REDLINING.md". [A-BP; CC; A-SC]
- [ ] Use descriptive filenames like `form_validation_rules.md`, not `doc2.md`. [A-BP]
- [ ] Use forward slashes only, never `scripts\x.py`. [A-BP]
- [ ] Use relative paths from the skill root. [SPEC] In Claude Code, use `${CLAUDE_SKILL_DIR}` for stable paths. [CC]

## 8. Scripts
- [ ] Use a script when the same code keeps getting rewritten or deterministic reliability matters. If every test run wrote a `create_docx.py`, bundle it. [O-SC; A-SC]
- [ ] Prefer plain instructions unless you need determinism or external tooling. [O-DOC]
- [ ] Scripts should solve problems, not punt them: handle errors explicitly. Justify every constant, with no "voodoo constants". [A-BP]
- [ ] Make it clear whether the model should **run** a script (the default) or **read** it as reference. [A-BP]
- [ ] Use **plan, validate, execute** with verifiable intermediate outputs, e.g. a `changes.json` checked by a script, for batch or destructive work. Validators should give specific errors. [A-BP]
- [ ] Use feedback loops: run the validator, fix, repeat, and only proceed once it passes. For complex work, give a copyable checklist. [A-BP]
- [ ] Never assume packages are installed. State the install command. [A-BP] The Claude API has no network and no installs. In Claude Code, install locally only, never globally. [A-OV]
- [ ] Call MCP tools by their fully qualified names, `Server:tool`. [A-BP]
- [ ] Actually run every script you add before shipping. [O-SC]
- [ ] If a rule must hold every time, move it from the skill into a **hook**. Skills are followed with judgment; hooks are enforced. [CC]

## 9. Testing / evals
- [ ] **Build evals before writing lots of documentation.** First run the task with no skill and record failures. Write about 3 scenarios, measure the baseline, write the minimum needed, then iterate. [A-BP]
- [ ] The Anthropic skill-creator workflow:
  - 2-3 realistic test prompts in `evals/evals.json`
  - with-skill and baseline runs side by side
  - assertions, a benchmark of pass rate against time and tokens, a blind A/B between versions, and a human review viewer [A-SC; CC]
- [ ] **Trigger evals:** about 20 realistic queries, 8-10 that should trigger and 8-10 that should not. Make the negatives near-misses, not obviously irrelevant. Write them like real users, with typos, file paths and backstory. Split 60/40 train/test, run each query 3 times, and pick the best description by test score. [A-SC]
- [ ] OpenAI: test prompts that should select the skill and similar prompts that should not. [O-DOC]
- [ ] Test on every model you will use. Haiku may need more detail; Opus should not be over-explained. [A-BP]
- [ ] Use a "Claude A writes, Claude B uses" loop. Watch real transcripts for unexpected file paths, missed references, sections read every time (move them into SKILL.md) and files never read (cut them). [A-BP]
- [ ] Claude Code baseline: test in fresh sessions with and without the skill, turning it off via `skillOverrides`. Check that it triggers and that the output is right. Use `claude plugin eval`, `claude plugin validate` and `/skill-doctor`. [CC]
- [ ] Validate structure with `skills-ref validate ./my-skill` [SPEC] or OpenAI's `scripts/quick_validate.py`. [O-SC]
- [ ] Read the transcripts, not just the final outputs, and remove whatever makes the model waste effort. Generalize from feedback instead of overfitting to the test cases. [A-SC]

## 10. Anti-patterns (consolidated)
- Vague names or descriptions; first- or second-person descriptions. [A-BP]
- A "When to use" section in the body instead of in the description. [A-SC; O-SC]
- Explaining things the model already knows. [A-BP; O-SC]
- Nested reference chains; long reference files without a table of contents. [A-BP]
- Windows backslash paths. [A-BP]
- Too many options and no default. [A-BP]
- Time-sensitive information; inconsistent terminology. [A-BP]
- Magic constants; scripts that punt errors to the model. [A-BP]
- Assuming tools are installed; unqualified MCP tool names. [A-BP]
- Auxiliary docs (README, CHANGELOG) inside the skill; content duplicated between SKILL.md and references. [O-SC]
- All-caps MUST/NEVER walls with no reasoning; overfitting to the eval examples. [A-SC]
- Auto-invocable skills with side effects. Use `disable-model-invocation: true` [CC] or `allow_implicit_invocation: false`. [O-DOC]
- Important rules buried at the bottom, where they get lost after compaction. [CC]
- Using skills from untrusted sources without auditing them, or skills that fetch external URLs, which risks injection. [A-OV]

## 11. Where Anthropic and OpenAI differ
| Topic | Anthropic | OpenAI |
|---|---|---|
| What triggers selection | `name` plus `description` are in the system prompt. Description is the main mechanism. [A-OV, A-SC] | Since Codex CLI 0.176.0, only names and locations by default (`omit_skill_descriptions`). **The name must carry the task.** [O-DOC] |
| Explicit invocation | `/skill-name`; `disable-model-invocation: true` [CC] | `$skill-name` (Codex), `@skill` (ChatGPT), `/skills`; `policy.allow_implicit_invocation: false` [O-DOC] |
| Extra metadata | More frontmatter keys in Claude Code (`when_to_use`, `allowed-tools`, `context`, `hooks`, `paths`, `model`, ...) [CC] | Separate `agents/openai.yaml` for UI, policy and deps. Frontmatter kept to name and description. [O-SC] |
| Reserved words | `anthropic`, `claude` banned in `name` [A-BP] | None stated |
| Body size | Under 500 lines, about 5k tokens [A-BP, A-OV] | Under 5k words [O-SC]; spec's 500 lines [SPEC] |
| Listing budget | About 1% of context; 1,536-character cap per entry [CC] | 2% of context, or 8,000 characters; up to 10k tokens configurable [O-DOC] |
| Locations | `~/.claude/skills`, `.claude/skills`, plugins, enterprise [CC] | `$HOME/.agents/skills`, `.agents/skills` (cwd up to repo root), `/etc/codex/skills`, system [O-DOC] |
| Naming style | Gerund preferred [A-BP] | Short verb-led; tool namespacing [O-SC] |
| Description tone | Third person, a bit "pushy" because Claude undertriggers [A-BP, A-SC] | Concise; include when *not* to use [O-DOC] |
| Writing style | Explain why; avoid all-caps MUSTs [A-SC] | Imperative steps with explicit inputs and outputs [O-DOC, O-SC] |
| Evals | Detailed eval, benchmark and trigger-optimization tooling [A-SC, A-BP, CC] | Lighter: test positive and near-negative prompts, run `quick_validate.py`, iterate on real use [O-DOC, O-SC] |
| Extra files | Not prohibited | No README or CHANGELOG etc. inside the skill [O-SC] |
| Same-name skills | Precedence: enterprise > personal > project [CC] | Not merged; both may appear [O-DOC] |
