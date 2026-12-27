import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, test } from 'node:test'
import { handlers, pathsFor } from './hooks.mjs'

let place, repo

function write(file, text) {
	fs.mkdirSync(path.dirname(file), { recursive: true })
	fs.writeFileSync(file, text)
}
const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' })
const edit = (file, tool = 'Edit') => ({ session_id: 's1', tool_name: tool, tool_input: { file_path: file } })
const bash = (command, stdout = '') => ({ session_id: 's1', tool_name: 'Bash', tool_input: { command }, tool_response: { stdout } })
const decision = (output) => output?.hookSpecificOutput.permissionDecision
const audit = () => pathsFor(repo, place).pyramid

beforeEach((t) => {
	const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'mstack hooks ')))
	t.after(() => fs.rmSync(root, { recursive: true }))
	place = { mstack: path.join(root, 'mstack'), stateDir: path.join(root, 'state') }
	repo = path.join(root, 'app')
	write(path.join(repo, '.gitignore'), 'dist/\n')
	git('init', '--quiet')
})

test('session start carries the voice file, and says nothing without one', () => {
	assert.equal(handlers.SessionStart({}, place), null)
	write(path.join(place.mstack, 'yours', 'voice.md'), 'lowercase only')
	assert.match(handlers.SessionStart({}, place).hookSpecificOutput.additionalContext, /lowercase only/)
})

test('a subagent starts with worker.md', () => {
	write(path.join(place.mstack, 'mstack', 'worker.md'), 'You are working for the user.')
	const { hookEventName, additionalContext } = handlers.SubagentStart({}, place).hookSpecificOutput
	assert.equal(hookEventName, 'SubagentStart')
	assert.match(additionalContext, /You are working for the user\./)
})

test('an edit to a read-only skill, or a file beside it, asks the user', () => {
	const skill = path.join(place.mstack, 'principles', 'principle-x')
	write(path.join(skill, 'SKILL.md'), '---\nname: principle-x\nread-only: true\n---\n')
	assert.equal(decision(handlers.PreToolUse(edit(path.join(skill, 'SKILL.md')), place)), 'ask')
	assert.equal(decision(handlers.PreToolUse(edit(path.join(skill, 'references', 'more.md'), 'Write'), place)), 'ask')
	assert.match(handlers.PreToolUse(edit(path.join(skill, 'SKILL.md')), place).hookSpecificOutput.permissionDecisionReason, /^principle-x is a read-only skill/)
})

test('an edit to a skill that is not read-only, or to a new skill, goes through', () => {
	const skill = path.join(place.mstack, 'quality', 'open')
	write(path.join(skill, 'SKILL.md'), '---\nname: open\nread-only: false\n---\n')
	assert.equal(handlers.PreToolUse(edit(path.join(skill, 'SKILL.md')), place), null)
	assert.equal(handlers.PreToolUse(edit(path.join(place.mstack, 'quality', 'new', 'SKILL.md'), 'Write'), place), null)
})

for (const [what, text] of [
	['a comment after it', '---\nread-only: true # locked\n---\n'],
	['quotes', '---\nread-only: "true"\n---\n'],
	['a capital', '---\nread-only: True\n---\n'],
	['a byte order mark and Windows line endings', '\uFEFF---\r\nread-only: true\r\n---\r\n'],
	['a line above it that only starts with ---', '---\nname: locked\n---b\nread-only: true\n---\n'],
]) {
	test(`read-only: true still asks with ${what}`, () => {
		const file = path.join(place.mstack, 'quality', 'locked', 'SKILL.md')
		write(file, text)
		assert.equal(decision(handlers.PreToolUse(edit(file), place)), 'ask')
	})
}

test('a relative path to a file in a read-only skill asks', () => {
	const skill = path.join(place.mstack, 'quality', 'locked')
	write(path.join(skill, 'SKILL.md'), '---\nread-only: true\n---\n')
	const event = { hook_event_name: 'PreToolUse', ...edit('notes.md') }
	fs.mkdirSync(path.join(skill, 'references'))
	const asked = run(script('hooks.mjs'), [], { cwd: path.join(skill, 'references'), input: JSON.stringify(event) })
	assert.equal(decision(JSON.parse(asked.stdout)), 'ask')
})

test('the first code edit in a repo with no pyramid audit is denied, and names the file to write', () => {
	const output = handlers.PreToolUse(edit(path.join(repo, 'src', 'new', 'app.ts'), 'Write'), place)
	assert.equal(decision(output), 'deny')
	assert.ok(output.hookSpecificOutput.permissionDecisionReason.includes(audit()))
	write(audit(), 'audited')
	assert.equal(handlers.PreToolUse(edit(path.join(repo, 'src', 'new', 'app.ts'), 'Write'), place), null)
})

test('prose, ignored files, files outside a repo and other tools are never gated', () => {
	const outside = path.join(path.dirname(repo), 'scratch', 'x.ts')
	for (const file of [path.join(repo, 'README.md'), path.join(repo, 'dist', 'app.js'), outside]) {
		assert.equal(handlers.PreToolUse(edit(file), place), null)
		handlers.PostToolUse(edit(file), place)
	}
	assert.equal(handlers.PreToolUse(bash('rm -rf src'), place), null)
	assert.equal(handlers.Stop({ session_id: 's1' }, place), null)
})

test('a file reached through a symlink is gated only when its repo does not ignore it', () => {
	const link = path.join(path.dirname(repo), 'link')
	fs.mkdirSync(path.join(repo, 'pkg'))
	fs.symlinkSync(path.join(repo, 'pkg'), link, 'junction')
	assert.equal(handlers.PreToolUse(edit(path.join(link, 'dist', 'app.js')), place), null)
	assert.equal(decision(handlers.PreToolUse(edit(path.join(link, 'src', 'app.ts')), place)), 'deny')
})

test('a file git cannot answer for is not gated', () => {
	write(path.join(repo, '.git', 'index'), 'not an index')
	assert.equal(handlers.PreToolUse(edit(path.join(repo, 'src', 'app.ts')), place), null)
})

test('a repo is named by its origin, else by its folder', () => {
	assert.equal(pathsFor(repo, place).repo, 'app')
	git('remote', 'add', 'origin', 'git@github.com:someone/sample-app.git')
	assert.deepEqual(pathsFor(repo, place), {
		repo: 'sample-app',
		pyramid: path.join(place.mstack, 'yours', 'pyramid', 'sample-app.md'),
		featureMap: path.join(place.mstack, 'yours', 'feature-maps', 'sample-app.md'),
	})
})

test('a worktree and a submodule are named like their own repo when there is no origin', () => {
	const commit = ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '--quiet', '--allow-empty', '-m', 'one']
	git(...commit)
	const worktree = path.join(repo, '.claude', 'worktrees', 'agent-x')
	git('worktree', 'add', '--quiet', worktree)
	assert.equal(pathsFor(worktree, place).repo, 'app')

	const outer = path.join(path.dirname(repo), 'outer')
	git('init', '--quiet', outer)
	git('-C', outer, '-c', 'protocol.file.allow=always', 'submodule', '--quiet', 'add', repo, 'libs/inner')
	git('-C', path.join(outer, 'libs', 'inner'), 'remote', 'remove', 'origin')
	assert.equal(pathsFor(path.join(outer, 'libs', 'inner'), place).repo, 'inner')
})

test('stop blocks once after a code edit, names the files, then lets the next stop through', () => {
	const file = path.join(repo, 'src', 'app.ts')
	handlers.PostToolUse(edit(file), place)
	handlers.PostToolUse(edit(file), place)
	assert.equal(handlers.Stop({ session_id: 'other' }, place), null)
	const output = handlers.Stop({ session_id: 's1' }, place)
	assert.equal(output.decision, 'block')
	assert.match(output.reason, /Run the prove-it skill/)
	assert.equal(output.reason.split(file).length, 2)
	assert.equal(handlers.Stop({ session_id: 's1' }, place), null)
})

test('a printed verdict clears the edits, however the command was written', () => {
	for (const [command, stdout] of [
		['node hooks.mjs verdict "PASS"', 'prove-it verdict recorded: PASS\n'],
		['cd /x && node hooks.mjs verdict PARTIAL', 'prove-it verdict recorded: PARTIAL'],
		['node hooks.mjs verdict FAIL; ls', 'prove-it verdict recorded: FAIL\r\nREADME.md\r\n'],
	]) {
		handlers.PostToolUse(edit(path.join(repo, 'src', 'app.ts')), place)
		handlers.PostToolUse(bash(command, stdout), place)
		assert.equal(handlers.Stop({ session_id: 's1' }, place), null, command)
	}
})

test('a command that names a verdict without recording one clears nothing', () => {
	const record = 'node ~/.claude/skills/mstack/scripts/hooks.mjs verdict PASS'
	handlers.PostToolUse(edit(path.join(repo, 'src', 'app.ts')), place)
	for (const [command, stdout] of [
		[`echo ${record}`, `${record}\n`],
		[`ls # ${record}`, 'README.md\n'],
		[`git commit -m "${record}"`, `[main 1234567] ${record}\n`],
		[`false && ${record}`, ''],
		[`${record}-ish`, ''],
		['grep -r recorded .', 'notes.md:prove-it verdict recorded: PASS\n'],
	]) {
		handlers.PostToolUse(bash(command, stdout), place)
		assert.equal(fs.existsSync(path.join(place.stateDir, 's1.dirty')), true, command)
	}
	handlers.PostToolUse({ ...bash(record), tool_response: undefined }, place)
	assert.equal(handlers.Stop({ session_id: 's1' }, place).decision, 'block')
})

test('a session id never leaves the state folder, and an event without one records nothing', () => {
	const file = path.join(repo, 'src', 'app.ts')
	for (const id of ['../x', 'a/b']) handlers.PostToolUse({ ...edit(file), session_id: id }, place)
	handlers.PostToolUse({ ...edit(file), session_id: undefined }, place)
	assert.deepEqual(fs.readdirSync(place.stateDir).sort(), ['___x.dirty', 'a_b.dirty'])
	assert.equal(handlers.Stop({}, place), null)
	assert.equal(handlers.Stop({ session_id: '../x' }, place).decision, 'block')
})

test('a file path that is not text is no file', () => {
	for (const file of [5, {}, ['a.ts']]) {
		assert.equal(handlers.PreToolUse(edit(file), place), null)
		assert.equal(handlers.PostToolUse(edit(file), place), null)
	}
})

test('stop waits while work that will report back is still running', () => {
	handlers.PostToolUse(edit(path.join(repo, 'src', 'app.ts')), place)
	assert.equal(handlers.Stop({ session_id: 's1', background_tasks: [{ id: 't1', type: 'subagent' }] }, place), null)
	assert.equal(handlers.Stop({ session_id: 's1', background_tasks: [] }, place).decision, 'block')
})

test('a dev server left running does not switch the stop check off', () => {
	handlers.PostToolUse(edit(path.join(repo, 'src', 'app.ts')), place)
	const running = [{ id: 't1', type: 'shell', command: 'npm run dev' }, { id: 't2', type: 'monitor' }]
	assert.equal(handlers.Stop({ session_id: 's1', background_tasks: running }, place).decision, 'block')
})

// From here on the scripts run as Claude Code runs them: as commands, with the event on stdin.

const script = (name) => path.join(import.meta.dirname, name)
const run = (file, args, options) => spawnSync(process.execPath, [file, ...args], { encoding: 'utf8', ...options })

test('the command answers an event on stdin, and stays silent for one it has no handler for', () => {
	const skill = path.join(repo, 'skills', 'locked')
	write(path.join(skill, 'SKILL.md'), '---\nname: locked\nread-only: true\n---\n')
	const event = { hook_event_name: 'PreToolUse', session_id: 's1', tool_name: 'Edit', tool_input: { file_path: path.join(skill, 'SKILL.md') } }
	const asked = run(script('hooks.mjs'), [], { input: JSON.stringify(event) })
	assert.equal(asked.status, 0)
	assert.equal(JSON.parse(asked.stdout).hookSpecificOutput.permissionDecision, 'ask')
	for (const name of ['SessionEnd', 'constructor']) {
		const { status, stdout, stderr } = run(script('hooks.mjs'), [], { input: JSON.stringify({ hook_event_name: name }) })
		assert.deepEqual({ status, stdout, stderr }, { status: 0, stdout: '', stderr: '' })
	}
})

test('an event that is not JSON fails in one line, with the exit code that does not block the tool call', () => {
	for (const input of ['', '{ "hook_event_name":\n']) {
		const { status, stdout, stderr } = run(script('hooks.mjs'), [], { input })
		assert.deepEqual({ status, stdout, stderr }, { status: 1, stdout: '', stderr: 'hooks.mjs: stdin is not a hook event in JSON\n' })
	}
})

test('paths prints where mstack keeps what it knows about the repo in the current folder', () => {
	const inRepo = run(script('hooks.mjs'), ['paths'], { cwd: repo })
	assert.equal(JSON.parse(inRepo.stdout).repo, 'app')
	assert.equal(run(script('hooks.mjs'), ['paths'], { cwd: os.tmpdir() }).status, 1)
})

test('paths names the repo in the current folder when git variables point at another', () => {
	const other = path.join(path.dirname(repo), 'other')
	git('init', '--quiet', other)
	const env = { ...process.env, GIT_DIR: path.join(other, '.git'), GIT_WORK_TREE: other }
	assert.equal(JSON.parse(run(script('hooks.mjs'), ['paths'], { cwd: repo, env }).stdout).repo, 'app')
})

test('verdict accepts the three verdicts and refuses anything else', () => {
	for (const verdict of ['PASS', 'PARTIAL', 'FAIL']) {
		const { status, stdout } = run(script('hooks.mjs'), ['verdict', verdict])
		assert.deepEqual({ status, stdout }, { status: 0, stdout: `prove-it verdict recorded: ${verdict}\n` })
	}
	for (const args of [['verdict', 'pass'], ['verdict', 'PASS-ish'], ['verdict']]) {
		const { status, stdout, stderr } = run(script('hooks.mjs'), args)
		assert.deepEqual({ status, stdout, stderr }, { status: 2, stdout: '', stderr: 'usage: node hooks.mjs verdict PASS|PARTIAL|FAIL\n' })
	}
})
