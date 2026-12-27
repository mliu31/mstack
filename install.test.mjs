import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, test } from 'node:test'
import { hookCommand, install, isInside, rulesText, uninstall } from './install.mjs'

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
	write(path.join(place.repo, 'agents', 'critic.md'), 'critic')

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
	assert.equal(fs.readFileSync(path.join(place.home, '.claude', 'agents', 'critic.md'), 'utf8'), 'critic')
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
	write(claudeHooks, JSON.stringify({ model: 'x', hooks: { Stop: [], SessionStart: [{ hooks: [{ type: 'command', command: 'echo hi' }] }] } }, null, 2) + '\n')
	write(path.join(claudeSkills, 'mine', 'SKILL.md'), 'mine')
	write(path.join(place.home, '.claude', 'agents', 'other.md'), 'other')
	const settingsBefore = fs.readFileSync(claudeHooks, 'utf8')
	install(place)
	uninstall(place)
	assert.deepEqual(fs.readdirSync(claudeSkills), ['mine'])
	assert.deepEqual(fs.readdirSync(codexSkills), [])
	assert.deepEqual(fs.readdirSync(path.join(place.home, '.claude', 'agents')), ['other.md'])
	assert.equal(fs.readFileSync(claudeHooks, 'utf8'), settingsBefore)
	assert.equal(fs.existsSync(codexHooks), false)
	assert.equal(fs.existsSync(rulesFile), false)
})

test('replaces the hook the old installer registered and keeps its neighbours', () => {
	const neighbour = { type: 'command', command: 'echo hi' }
	write(claudeHooks, JSON.stringify({ model: 'x', hooks: { SessionStart: [{ matcher: 'startup', hooks: [neighbour, { type: 'command', command: OLD_HOOK }] }] } }))
	install(place)
	assert.equal(readJson(claudeHooks).model, 'x')
	assert.deepEqual(sessionHooks(claudeHooks), [neighbour, { type: 'command', command: hookCommand(place), timeout: 30 }])
	assert.deepEqual(sessionHooks(codexHooks), [{ type: 'command', command: hookCommand(place), timeout: 30 }])
})

for (const [what, text] of [
	['is not valid JSON', '{ "model": "x", }'],
	['has an unexpected shape', '[]'],
	['has an unexpected shape', '{"hooks":{"SessionStart":"x"}}'],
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
	['a hardcoded ~/mstack', `${goodFront('alpha')}\nsource: ~/mstack/x`, /hardcodes ~\/mstack/],
]) {
	test(`refuses a skill with ${what}`, () => {
		writeSkill('quality/alpha', front)
		assert.equal(install(place), false)
		assert.match(warnings.join('\n'), expected)
		assert.equal(fs.existsSync(claudeSkills), false)
		assert.equal(fs.existsSync(rulesFile), false)
	})
}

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

test('accepts a SKILL.md with Windows line endings', () => {
	const file = path.join(place.repo, 'quality', 'alpha', 'SKILL.md')
	fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replaceAll('\n', '\r\n'))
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
	assert.equal(hookCommand(windows), 'node "C:/Users/me/my code/mstack/update.mjs" # mstack-update')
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
	for (const file of ['install.mjs', 'update.mjs']) fs.copyFileSync(path.join(import.meta.dirname, file), path.join(place.repo, file))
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
	const { status, stdout, stderr } = run('update.mjs')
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
