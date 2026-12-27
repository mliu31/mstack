import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, test } from 'node:test'
import { findProblems, findSkills, hookCommand, install, isInside, rulesText, uninstall } from '../../install.mjs'

const REPO = path.resolve(import.meta.dirname, '../..')
const UPDATE = 'mstack/scripts/update.mjs'
const HOME_CHECKOUT = ['~', 'mstack'].join('/')
const OLD_HOOK = '[ ! -f /old/mstack/hook ] || bash /old/mstack/hook # mstack-update'

let place, claudeSkills, codexSkills, claudeHooks, codexHooks, rulesFile, warnings

function write(file, text) {
	fs.mkdirSync(path.dirname(file), { recursive: true })
	fs.writeFileSync(file, text)
}
const writeSkill = (folder, front) => write(path.join(place.repo, folder, 'SKILL.md'), `---\n${front}\n---\n\n# Body\n`)
const goodFront = (name) => `name: ${name}\ndescription: "Does '${name}'."\nread-only: false`
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const sessionHooks = (file) => readJson(file).hooks.SessionStart.flatMap((group) => group.hooks)
const updateHook = () => ({ type: 'command', command: hookCommand(place), timeout: 30 })
const rulesHook = (extra = {}) => ({ type: 'command', ...extra, command: hookCommand(place, 'mstack/scripts/hooks.mjs'), timeout: 10 })

function snapshot(dir) {
	return fs.readdirSync(dir, { recursive: true, withFileTypes: true }).map((entry) => {
		const full = path.join(entry.parentPath, entry.name)
		if (entry.isSymbolicLink()) return `${full} -> ${fs.readlinkSync(full)}`
		return entry.isFile() ? `${full}: ${fs.readFileSync(full, 'utf8')}` : full
	})
}

beforeEach((t) => {
	const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mstack test ')))
	t.after(() => fs.rmSync(root, { recursive: true }))
	place = {
		home: path.join(root, 'home'),
		repo: path.join(root, 'repo'),
		platform: process.platform,
		codexHome: path.join(root, 'home', '.codex'),
	}
	claudeSkills = path.join(place.home, '.claude', 'skills')
	codexSkills = path.join(place.home, '.agents', 'skills')
	claudeHooks = path.join(place.home, '.claude', 'settings.json')
	codexHooks = path.join(place.codexHome, 'hooks.json')
	rulesFile = path.join(place.home, '.claude', 'rules', 'mstack.md')
	fs.mkdirSync(place.codexHome, { recursive: true })
	writeSkill('stack', goodFront('stack'))
	writeSkill('quality/alpha', goodFront('alpha'))
	writeSkill('yours/private', goodFront('private'))

	warnings = []
	t.mock.method(console, 'warn', (line) => warnings.push(line))
	t.mock.method(console, 'log', () => {})
})

test('links every skill for Claude Code and Codex, and leaves yours/ out', () => {
	assert.equal(install(place), true)
	for (const dir of [claudeSkills, codexSkills]) {
		assert.deepEqual(fs.readdirSync(dir).sort(), ['alpha', 'stack'])
		assert.equal(fs.realpathSync(path.join(dir, 'alpha')), path.join(place.repo, 'quality', 'alpha'))
		assert.equal(fs.realpathSync(path.join(dir, 'stack')), path.join(place.repo, 'stack'))
	}
	assert.deepEqual(warnings, [])
})

test('does nothing for Codex when its home folder is absent', () => {
	fs.rmdirSync(place.codexHome)
	install(place)
	assert.equal(fs.existsSync(codexSkills), false)
	assert.equal(fs.existsSync(place.codexHome), false)
})

test('a rerun changes nothing', () => {
	install(place)
	const before = snapshot(place.home)
	assert.equal(install(place), true)
	assert.deepEqual(snapshot(place.home), before)
})

test('removes a link whose skill is gone', () => {
	install(place)
	fs.rmSync(path.join(place.repo, 'quality', 'alpha'), { recursive: true })
	install(place)
	assert.deepEqual(fs.readdirSync(claudeSkills), ['stack'])
})

test('leaves a real folder and a link to somewhere else alone, with a warning', () => {
	write(path.join(claudeSkills, 'alpha', 'note'), 'mine')
	fs.symlinkSync(`${place.repo}-other`, path.join(claudeSkills, 'stack'), 'junction')
	install(place)
	assert.equal(fs.readFileSync(path.join(claudeSkills, 'alpha', 'note'), 'utf8'), 'mine')
	assert.equal(fs.readlinkSync(path.join(claudeSkills, 'stack')).startsWith(`${place.repo}-other`), true)
	assert.equal(warnings.filter((line) => line.includes('is not an mstack link')).length, 2)
})

test('uninstall removes only what install added', () => {
	write(claudeHooks, JSON.stringify({ model: 'x', hooks: { Notification: [], SessionStart: [{ hooks: [{ type: 'command', command: 'echo hi' }] }] } }, null, 2) + '\n')
	write(path.join(claudeSkills, 'mine', 'SKILL.md'), 'mine')
	const settingsBefore = fs.readFileSync(claudeHooks, 'utf8')
	install(place)
	uninstall(place)
	assert.deepEqual(fs.readdirSync(claudeSkills), ['mine'])
	assert.deepEqual(fs.readdirSync(codexSkills), [])
	assert.equal(fs.readFileSync(claudeHooks, 'utf8'), settingsBefore)
	assert.equal(fs.existsSync(codexHooks), false)
	assert.equal(fs.existsSync(rulesFile), false)
})

test('replaces the hook the old installer registered and keeps its neighbours', () => {
	const neighbour = { type: 'command', command: 'echo hi' }
	write(claudeHooks, JSON.stringify({ model: 'x', hooks: { SessionStart: [{ matcher: 'startup', hooks: [neighbour, { type: 'command', command: OLD_HOOK }] }] } }))
	install(place)
	assert.equal(readJson(claudeHooks).model, 'x')
	assert.deepEqual(sessionHooks(claudeHooks), [neighbour, updateHook(), rulesHook()])
	assert.deepEqual(sessionHooks(codexHooks), [updateHook()])
})

test('moves the update hook an earlier install registered at the top of the repo to its new path', () => {
	const old = { matcher: 'startup|resume', hooks: [{ type: 'command', command: hookCommand(place, 'update.mjs'), timeout: 30 }] }
	for (const file of [claudeHooks, codexHooks]) write(file, JSON.stringify({ hooks: { SessionStart: [old] } }))
	install(place)
	const moved = { type: 'command', command: hookCommand(place, UPDATE), timeout: 30 }
	assert.deepEqual(sessionHooks(claudeHooks), [moved, rulesHook()])
	assert.deepEqual(sessionHooks(codexHooks), [moved])
})

test('registers the rule hooks for Claude Code only, each on its event and matcher', () => {
	install(place)
	const edits = 'Edit|Write|NotebookEdit'
	assert.deepEqual(readJson(claudeHooks).hooks, {
		SessionStart: [{ matcher: 'startup|resume', hooks: [updateHook()] }, { hooks: [rulesHook()] }],
		SubagentStart: [{ hooks: [rulesHook()] }],
		PreToolUse: [{ matcher: edits, hooks: [rulesHook()] }],
		PostToolUse: [
			{ matcher: edits, hooks: [rulesHook()] },
			{ matcher: 'Bash', hooks: [rulesHook({ if: 'Bash(node *hooks.mjs verdict *)' })] },
		],
		Stop: [{ hooks: [rulesHook()] }],
	})
	assert.deepEqual(Object.keys(readJson(codexHooks).hooks), ['SessionStart'])
})

test("keeps the user's own hooks on the events it shares", () => {
	const mine = { matcher: 'Bash', hooks: [{ type: 'command', command: 'echo mine' }] }
	write(claudeHooks, JSON.stringify({ hooks: { PreToolUse: [mine], Stop: [{ hooks: [{ type: 'command', command: 'say done' }] }] } }))
	install(place)
	assert.deepEqual(readJson(claudeHooks).hooks.PreToolUse[0], mine)
	assert.equal(readJson(claudeHooks).hooks.Stop.length, 2)
	uninstall(place)
	assert.deepEqual(readJson(claudeHooks).hooks, { PreToolUse: [mine], Stop: [{ hooks: [{ type: 'command', command: 'say done' }] }] })
})

test("keeps the user's own hooks that mention mstack", () => {
	const mine = [{ hooks: ['echo two # mstack', "grep -c '# mstack notes' ~/todo.md", 'echo "# mstack-update" >> log'].map((command) => ({ type: 'command', command })) }]
	write(claudeHooks, JSON.stringify({ hooks: { Stop: mine } }))
	install(place)
	assert.deepEqual(readJson(claudeHooks).hooks.Stop, [...mine, { hooks: [rulesHook()] }])
	uninstall(place)
	assert.deepEqual(readJson(claudeHooks).hooks, { Stop: mine })
})

test("this repo's own skills have no problems", () => {
	const skills = findSkills(REPO)
	assert.notEqual(skills.length, 0)
	assert.deepEqual(findProblems(skills, REPO), [])
})

for (const [what, text] of [
	['is not valid JSON', '{ "model": "x", }'],
	['has an unexpected shape', '[]'],
	['has an unexpected shape', '{"hooks":{"SessionStart":"x"}}'],
	['has an unexpected shape', '{"hooks":{"Stop":{}}}'],
]) {
	test(`leaves settings.json as it was when it ${what}: ${text}`, () => {
		write(claudeHooks, text)
		assert.equal(install(place), true)
		uninstall(place)
		assert.equal(fs.readFileSync(claudeHooks, 'utf8'), text)
		assert.equal(warnings.filter((line) => line.includes(what)).length, 2)
	})
}

for (const [what, front, expected] of [
	['a name that is not the folder', goodFront('beta'), /'beta' does not match folder/],
	['no description', 'name: alpha\nread-only: false', /no description/],
	['no read-only key', 'name: alpha\ndescription: x', /needs read-only/],
	['an unescaped double quote', 'name: alpha\ndescription: "a "b" c"\nread-only: false', /unescaped double quote/],
	[`a hardcoded ${HOME_CHECKOUT}`, `${goodFront('alpha')}\nsource: ${HOME_CHECKOUT}/x`, /hardcodes ~\/mstack/],
	['a description over the limit', `name: alpha\ndescription: ${'x'.repeat(1025)}\nread-only: false`, /description is 1025 characters/],
	['an angle bracket in its description', 'name: alpha\ndescription: Takes <arg>.\nread-only: false', /angle bracket/],
	['a description in a folded block', 'name: alpha\ndescription: >\n  x\nread-only: false', /^WARNING: alpha: description must be on one line$/m],
	['a description in a literal block', 'name: alpha\ndescription: |-\n  x\nread-only: false', /^WARNING: alpha: description must be on one line$/m],
	['a description that goes on after its line', 'name: alpha\ndescription: Does x.\n  Use for y.\nread-only: false', /^WARNING: alpha: description must be on one line$/m],
	['a quoted description over the limit', `name: alpha\ndescription: "${'x'.repeat(1025)}"\nread-only: false`, /description is 1025 characters/],
	['a read-only value that only the hook accepts', 'name: alpha\ndescription: x\nread-only: "true" # locked', /needs read-only/],
]) {
	test(`refuses a skill with ${what}`, () => {
		writeSkill('quality/alpha', front)
		assert.equal(install(place), false)
		assert.match(warnings.join('\n'), expected)
		assert.equal(fs.existsSync(claudeSkills), false)
		assert.equal(fs.existsSync(rulesFile), false)
	})
}

test('refuses an unquoted description that YAML would misread', () => {
	const starts = [...'[{@`*&!|>\'%#'].map((character) => ` ${character}x`)
	for (const value of [' Use when: x', ' Fixes issue #12', ' Fixes #12 # now', " 'it's broken'", 'Does x', ...starts]) {
		warnings.length = 0
		writeSkill('quality/alpha', `name: alpha\ndescription:${value}\nread-only: false`)
		assert.equal(install(place), false, value)
		assert.ok(warnings.includes('WARNING: alpha: description needs double quotes'), value)
	}
})

test('accepts a quoted description with any character, and a plain one with none that YAML reads', () => {
	for (const value of ['"Use when: x #1"', '"[beta] x"', "'Use when: it''s \"x\" #1'", 'Use for a:b, c#d and /x [y].', `"${'x'.repeat(1024)}"`]) {
		writeSkill('quality/alpha', `name: alpha\ndescription: ${value}\nread-only: false`)
		install(place)
		assert.deepEqual(warnings, [], value)
	}
})

for (const [what, folder, expected] of [
	['capitals', 'quality/Beta', /Beta: name must be lowercase/],
	['a doubled hyphen', 'quality/al--pha', /al--pha: name must be lowercase/],
	['a reserved word', 'quality/claude-helper', /must not contain 'claude'/],
]) {
	test(`refuses a skill whose name has ${what}`, () => {
		writeSkill(folder, goodFront(path.basename(folder)))
		assert.equal(install(place), false)
		assert.match(warnings.join('\n'), expected)
	})
}

test('refuses a skill whose body is over the line limit, not counting blank lines at the end', () => {
	write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n${'line\n'.repeat(500)}\n\n`)
	assert.equal(install(place), true)
	write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n${'line\n'.repeat(501)}`)
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /alpha: body is over 500 lines/)
})

for (const [what, body, expected] of [
	['a relative link to a file that is gone', 'See [the notes](references/gone.md).', /alpha: SKILL\.md points at references\/gone\.md/],
	['an installed path to a skill that is gone', 'Read `~/.claude/skills/gone/SKILL.md`.', /points at ~\/\.claude\/skills\/gone\/SKILL\.md/],
	['an installed path to a file that is gone', 'Run `~/.claude/skills/stack/scripts/gone.mjs`.', /points at ~\/\.claude\/skills\/stack\/scripts\/gone\.mjs/],
]) {
	test(`refuses a skill with ${what}`, () => {
		write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n\n${body}\n`)
		assert.equal(install(place), false)
		assert.match(warnings.join('\n'), expected)
	})
}

test('accepts links and installed paths that resolve, and web links', () => {
	write(path.join(place.repo, 'quality', 'alpha', 'references', 'notes.md'), 'notes')
	const body = 'See [the notes](references/notes.md), [stack](../../stack/SKILL.md), [docs](https://example.com/x.md) and `~/.claude/skills/stack/SKILL.md`.'
	write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n\n${body}\n`)
	assert.equal(install(place), true)
	assert.deepEqual(warnings, [])
})

for (const [what, body] of [
	['a link in a fenced block', '```md\n[label](./gone.md)\n\n[label](./gone.md)\n```'],
	['a link in a fenced block that opens on a numbered step', '1. Copy it.\n2. ```md\n   [label](./gone.md)\n   ```\n3. Done.'],
	['a link in inline code', 'Write `[label](./gone.md)` or ``[`x`](./gone.md)``.'],
	['links with any URL scheme', '[a](obsidian://open) [b](HTTPS://example.com/x.md) [c](tel:555) [d](mailto:a@b.c)'],
	['a link to an anchor, and one with a query or an anchor', '[a](#part) [b](./my%20ref.md?plain=1) [c](my%20ref.md#part "title")'],
	['links from the home folder and the root', '[a](~/gone.md) [b](/gone.md)'],
	['a link in angle brackets', '[a](<./my ref.md>) [b](<my ref.md#part>)'],
	['a link with parentheses or a bare percent sign in it', '[a](./a(1).md) [b](./100%.md)'],
]) {
	test(`accepts ${what}`, () => {
		const skill = path.join(place.repo, 'quality', 'alpha')
		for (const name of ['my ref.md', 'a(1).md', '100%.md']) write(path.join(skill, name), 'notes')
		write(path.join(skill, 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n\n${body}\n`)
		install(place)
		assert.deepEqual(warnings, [])
	})
}

test('refuses a broken link in every form, also beside code', () => {
	const body = '```\ncode\n```\n`code` [a](<./gone 1.md>) [`b`](gone%202.md#part) [c](./gone3.md?x) `code`\n\nRun `~/.claude/skills/gone/x.md`.'
	write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n\n${body}\n`)
	assert.equal(install(place), false)
	for (const written of ['<./gone 1.md>', 'gone%202.md#part', './gone3.md?x', '~/.claude/skills/gone/x.md']) {
		assert.ok(warnings.some((line) => line.includes(`points at ${written}, which does not exist`)), written)
	}
})

for (const [what, body] of [
	...['-', '*', '+', '1.', '  12)'].map((marker) => [`a fence that opens after ${marker}`, `${marker} \`\`\`sh\n  ls\n  \`\`\`\n\nRead [a](./gone.md).`]),
	['stray backticks in list items', '- the ` key\n- read [a](./gone.md)\n- another ` key'],
	['stray backticks in table rows', '| a |\n| --- |\n| ` |\n| [a](./gone.md) |\n| ` |'],
	['stray backticks in headings', '# the ` key\nread [a](./gone.md)\n# a ` b'],
]) {
	test(`refuses a broken link beside ${what}`, () => {
		write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), `---\n${goodFront('alpha')}\n---\n\n${body}\n`)
		assert.equal(install(place), false)
		assert.match(warnings.join('\n'), /points at \.\/gone\.md, which does not exist/)
	})
}

test('accepts a name in quotes', () => {
	for (const quote of ['"', "'"]) {
		writeSkill('quality/alpha', `name: ${quote}alpha${quote}\ndescription: x\nread-only: false`)
		install(place)
	}
	assert.deepEqual(warnings, [])
})

test('refuses a playbook with no row in its skill, and a row with no playbook', () => {
	const skill = path.join(place.repo, 'stack')
	write(path.join(skill, 'playbooks', 'bug-fix.md'), 'steps')
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /stack: playbooks\/bug-fix\.md has no row in SKILL\.md/)
	write(path.join(skill, 'SKILL.md'), `---\n${goodFront('stack')}\n---\n\n| The task is | Playbook | File |\n| --- | --- | --- |\n| Something broken | Bug fix | \`bug-fix\` |\n| New behavior | Feature | \`feature\` |\n\n| Step | Command |\n| --- | --- |\n| Test | \`npm-test\` |\n`)
	assert.equal(install(place), false)
	assert.match(warnings.at(-2), /stack: SKILL\.md routes to playbooks\/feature\.md, which does not exist/)
	write(path.join(skill, 'playbooks', 'feature.md'), 'steps')
	assert.equal(install(place), true)
})

test('a playbook row names its file in full, and a table in a fenced block routes nowhere', () => {
	const skill = path.join(place.repo, 'stack')
	const table = (...names) => `| Task | File |\n| --- | --- |\n${names.map((name) => `| x | \`${name}\` |\n`).join('')}`
	const writeBody = (body) => write(path.join(skill, 'SKILL.md'), `---\n${goodFront('stack')}\n---\n\n${body}`)
	for (const name of ['bug_fix', 'Bug.v2', 'plain']) write(path.join(skill, 'playbooks', `${name}.md`), 'steps')

	writeBody(`${table('bug_fix', 'Bug.v2', 'plain.md')}\n\`\`\`md\n${table('example')}\`\`\`\n`)
	install(place)
	assert.deepEqual(warnings, [])

	writeBody(`${table('bug_fix', 'bug.v2', 'gone_one.md')}\n\`\`\`md\n${table('plain')}\`\`\`\n`)
	assert.equal(install(place), false)
	for (const problem of ['playbooks/Bug.v2.md has no row', 'playbooks/plain.md has no row', 'routes to playbooks/bug.v2.md', 'routes to playbooks/gone_one.md']) {
		assert.ok(warnings.some((line) => line.includes(problem)), problem)
	}
})

test('refuses a skill the README has no row for, when there is a README', () => {
	write(path.join(place.repo, 'README.md'), '[stack](./stack/SKILL.md)\n')
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /alpha: no row in README\.md/)
	write(path.join(place.repo, 'README.md'), '[stack](./stack/SKILL.md) [alpha](./quality/alpha/SKILL.md)\n')
	assert.equal(install(place), true)
	write(path.join(place.repo, 'README.md'), '[stack](./stack/SKILL.md) [alpha](./quality/alpha/SKILL.md#usage)\n')
	assert.equal(install(place), true)
})

test('refuses a README row that links where the skill used to be, or a skill that is gone', () => {
	const readme = path.join(place.repo, 'README.md')
	write(readme, '[stack](./stack/SKILL.md) [alpha](./old/alpha/SKILL.md)\n')
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /alpha: no row in README\.md/)
	assert.match(warnings.join('\n'), /README\.md points at \.\/old\/alpha\/SKILL\.md, which does not exist/)

	warnings.length = 0
	write(readme, '[stack](./stack/SKILL.md) [alpha](./quality/alpha/SKILL.md) [gone](./quality/gone/SKILL.md)\n')
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /README\.md points at \.\/quality\/gone\/SKILL\.md, which does not exist/)
})

test('accepts a README row in any form of link to the skill', () => {
	for (const link of ['quality/alpha/SKILL.md', '<./quality/alpha/SKILL.md>', './quality/alpha/SKILL.md "title"', 'https://github.com/x/y/blob/main/quality/alpha/SKILL.md']) {
		write(path.join(place.repo, 'README.md'), `[stack](./stack/SKILL.md) [alpha](${link})\n`)
		install(place)
		assert.deepEqual(warnings, [], link)
	}
})

test('refuses a skill with no frontmatter', () => {
	write(path.join(place.repo, 'quality', 'alpha', 'SKILL.md'), '# Alpha\n')
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /alpha: no frontmatter/)
})

test('refuses two skills with one name', () => {
	writeSkill('design/alpha', goodFront('alpha'))
	assert.equal(install(place), false)
	assert.match(warnings.join('\n'), /duplicate skill name: alpha/)
})

test('accepts a SKILL.md with a byte order mark and Windows line endings', () => {
	const file = path.join(place.repo, 'quality', 'alpha', 'SKILL.md')
	fs.writeFileSync(file, `\uFEFF${fs.readFileSync(file, 'utf8')}`.replaceAll('\n', '\r\n'))
	assert.equal(install(place), true)
})

test('the rules name the mstack skill, the repo and this installer', () => {
	install(place)
	const text = fs.readFileSync(rulesFile, 'utf8')
	assert.equal(text, rulesText(place))
	assert.equal(
		rulesText({ repo: '/code/mstack', platform: 'linux' }),
		`# mstack

- For any development task (a change to code, a bug, a review, a PR), run the **mstack** skill before anything else.
- mstack skills are installed at \`~/.claude/skills/<name>/\` as links into the mstack repo at \`/code/mstack/<category>/<name>/\`. When a skill says to run the **name** skill, read \`~/.claude/skills/<name>/SKILL.md\` in full and follow it.
- Before creating, editing, renaming, or deleting any skill (a SKILL.md or the files beside it, in mstack or anywhere else), read and follow the **author-skill** skill. Edit mstack skills at their source in the repo, then rerun \`node /code/mstack/install.mjs\` if a skill was added, renamed, moved, or removed.
`,
	)
})

test('Windows: asks for junctions, and a rerun and uninstall know them', (t) => {
	place.platform = 'win32'
	const symlink = t.mock.method(fs, 'symlinkSync')
	install(place)
	assert.deepEqual([...new Set(symlink.mock.calls.map((call) => call.arguments[2]))], ['junction'])
	install(place)
	assert.deepEqual(warnings, [])
	uninstall(place)
	assert.deepEqual(fs.readdirSync(claudeSkills), [])
})

test('Windows: paths in the rules and the hook', () => {
	const windows = { repo: 'C:\\Users\\me\\my code\\mstack', platform: 'win32' }
	assert.match(rulesText(windows), /`C:\\Users\\me\\my code\\mstack\\<category>\\<name>\\`/)
	assert.match(rulesText(windows), /`node C:\\Users\\me\\my code\\mstack\\install\.mjs`/)
	assert.equal(hookCommand(windows), 'node "C:/Users/me/my code/mstack/mstack/scripts/update.mjs" # mstack-update')
	assert.equal(hookCommand(windows, 'mstack/scripts/hooks.mjs'), 'node "C:/Users/me/my code/mstack/mstack/scripts/hooks.mjs" # mstack-update')
})

test('a target is inside the repo only below it, and Windows ignores case', () => {
	assert.equal(isInside('/code/mstack/quality/how', '/code/mstack', 'linux'), true)
	assert.equal(isInside('/code/mstack2/how', '/code/mstack', 'linux'), false)
	assert.equal(isInside('/code/MSTACK/how', '/code/mstack', 'linux'), false)
	assert.equal(isInside('c:\\code\\MSTACK\\how\\', 'C:\\code\\mstack', 'win32'), true)
	assert.equal(isInside('C:\\code\\mstack2\\how', 'C:\\code\\mstack', 'win32'), false)
	assert.equal(isInside('D:\\code\\mstack\\how', 'C:\\code\\mstack', 'win32'), false)
})

// From here on the scripts run as a person or a session start runs them: as commands, in a temp home.

const environment = () => ({
	...process.env,
	HOME: place.home,
	USERPROFILE: place.home,
	CODEX_HOME: place.codexHome,
	GIT_CONFIG_GLOBAL: path.join(place.home, 'gitconfig'),
	GIT_CONFIG_NOSYSTEM: '1',
})
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: environment(), stdio: 'pipe' })
const run = (script, args = [], env = {}) =>
	spawnSync(process.execPath, [path.join(place.repo, script), ...args], { encoding: 'utf8', env: { ...environment(), ...env } })

function publishRepo() {
	for (const file of ['install.mjs', UPDATE, 'mstack/scripts/hooks.mjs']) {
		write(path.join(place.repo, file), fs.readFileSync(path.join(REPO, file), 'utf8'))
	}
	write(path.join(place.home, 'gitconfig'), '[user]\n\tname = t\n\temail = t@example.com\n')
	const origin = `${place.repo}-origin`
	const other = `${place.repo}-other`
	git(place.repo, 'init', '--quiet', '--initial-branch=main')
	git(place.repo, 'add', '.')
	git(place.repo, 'commit', '--quiet', '-m', 'one')
	git(place.repo, 'clone', '--quiet', '--bare', '.', origin)
	git(place.repo, 'remote', 'add', 'origin', origin)
	git(place.repo, 'clone', '--quiet', origin, other)
	return {
		push(folder, front) {
			write(path.join(other, folder, 'SKILL.md'), `---\n${front}\n---\n`)
			git(other, 'add', '.')
			git(other, 'commit', '--quiet', '-m', folder)
			git(other, 'push', '--quiet', 'origin', 'main')
		},
	}
}

function assertUpdatePrints(expected) {
	const { status, stdout, stderr } = run(UPDATE)
	assert.deepEqual({ status, stdout, stderr }, { status: 0, stdout: expected, stderr: '' })
}

test('the command installs, uninstalls, and refuses an unknown option', () => {
	publishRepo()
	assert.equal(run('install.mjs').status, 0)
	assert.equal(fs.existsSync(path.join(claudeSkills, 'alpha')), true)
	assert.equal(run('install.mjs', ['--uninstall']).status, 0)
	assert.equal(fs.existsSync(path.join(claudeSkills, 'alpha')), false)
	assert.equal(run('install.mjs', ['--wrong']).status, 2)
	writeSkill('quality/alpha', goodFront('beta'))
	assert.equal(run('install.mjs').status, 1)
})

test('the command warns when gh is missing', () => {
	publishRepo()
	const { status, stderr } = run('install.mjs', [], { PATH: place.home, Path: place.home })
	assert.equal(status, 0)
	assert.match(stderr, /GitHub CLI \(gh\) is not installed/)
})

test('update is silent when up to date, and pulls and reinstalls when behind', () => {
	const { push } = publishRepo()
	assertUpdatePrints('')
	push('quality/gamma', goodFront('gamma'))
	assertUpdatePrints('mstack: pulled 1 commits from origin/main and reinstalled.\n')
	assert.equal(fs.existsSync(path.join(claudeSkills, 'gamma', 'SKILL.md')), true)
	assertUpdatePrints('')
})

test('update says when the pulled version does not install', () => {
	const { push } = publishRepo()
	push('quality/gamma', goodFront('wrong'))
	assertUpdatePrints('mstack: pulled 1 commits from origin/main, but install.mjs failed. Run it to see why.\n')
})

test('update changes nothing on another branch, with local work in the way, or offline', () => {
	const { push } = publishRepo()
	push('quality/gamma', goodFront('gamma'))
	git(place.repo, 'checkout', '--quiet', '-b', 'work')
	assertUpdatePrints('mstack: origin/main is 1 commits ahead of this checkout, which is on work. Not updated.\n')
	git(place.repo, 'checkout', '--quiet', 'main')
	writeSkill('quality/gamma', goodFront('local'))
	assertUpdatePrints('mstack: 1 commits behind origin/main, and local commits or edits block a fast-forward. Not updated.\n')
	git(place.repo, 'remote', 'set-url', 'origin', `${place.repo}-gone`)
	assertUpdatePrints('mstack: could not reach origin, so the update check was skipped.\n')
	assert.equal(fs.existsSync(claudeSkills), false)
})
