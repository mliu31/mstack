import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeEach, test } from 'node:test'
import { handlers, mapProblems, pathsFor } from './hooks.mjs'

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

test('a subagent starts with subagent.md', () => {
	write(path.join(place.mstack, 'mstack', 'references', 'subagent.md'), 'You are working for the user.')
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
	['a space after its fences', '--- \nread-only: true\n--- \n'],
	['a blank line before its first fence', '\n---\nread-only: true\n---\n'],
	['spaces around the colon and at the end', '---\nread-only  :  true  \n---\n'],
	['a line above it that only starts with ---', '---\nname: locked\n---b\nread-only: true\n---\n'],
]) {
	test(`read-only: true still asks with ${what}`, () => {
		const file = path.join(place.mstack, 'quality', 'locked', 'SKILL.md')
		write(file, text)
		assert.equal(decision(handlers.PreToolUse(edit(file), place)), 'ask')
	})
}

test('a read-only value other than true does not ask', () => {
	const file = path.join(place.mstack, 'quality', 'open', 'SKILL.md')
	for (const line of ['read-only: yes', 'read-only: "true', 'read-only: truest', 'Set `read-only: true` to lock it.']) {
		write(file, `---\n${line}\n---\n`)
		assert.equal(handlers.PreToolUse(edit(file), place), null, line)
	}
})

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
	assert.equal(
		output.hookSpecificOutput.permissionDecisionReason,
		`mstack has no pyramid audit for this repo: ${audit()} does not exist. Read ~/.claude/skills/pyramid-audit/SKILL.md in full and follow it, and give the user its recommendations before changing code here. It writes that file.`,
	)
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
		folder: path.join(place.mstack, 'yours', 'repos', 'sample-app'),
		pyramid: path.join(place.mstack, 'yours', 'repos', 'sample-app', 'pyramid.md'),
		featureMap: path.join(place.mstack, 'yours', 'repos', 'sample-app', 'map.json'),
	})
})

test('a repo whose origin holds no name is named by its git folder, else by its own', () => {
	git('remote', 'add', 'origin', '/')
	assert.equal(pathsFor(repo, place).repo, 'app')

	const clone = path.join(path.dirname(repo), 'copy')
	git('clone', '--quiet', `${repo}/.git/`, clone)
	assert.equal(pathsFor(clone, place).repo, 'copy')

	const apart = path.join(path.dirname(repo), 'apart')
	const store = path.join(path.dirname(repo), 'store', '.git')
	fs.mkdirSync(store, { recursive: true })
	git('init', '--quiet', '--separate-git-dir', path.join(store, '.git'), apart)
	assert.equal(pathsFor(apart, place).repo, 'apart')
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
	for (const type of ['subagent', 'workflow']) {
		assert.equal(handlers.Stop({ session_id: 's1', background_tasks: [{ id: 't0', type: 'shell' }, { id: 't1', type }] }, place), null, type)
	}
	assert.equal(handlers.Stop({ session_id: 's1', background_tasks: [] }, place).decision, 'block')
})

test('any other work left running, such as a dev server, does not switch the stop check off', () => {
	for (const type of ['shell', 'monitor', 'teammate', 'MCP task', undefined]) {
		handlers.PostToolUse(edit(path.join(repo, 'src', 'app.ts')), place)
		assert.equal(handlers.Stop({ session_id: 's1', background_tasks: [{ id: 't1', type }] }, place)?.decision, 'block', type)
	}
})

const feature = (name, steps, rest) => ({ name, reach: '', steps, blindSpots: [], ...rest })
const ran = (note) => ({ date: '2026-12-27', verdict: 'PASS', note })
const map = (rest) => ({ launch: [], baseFailures: [], features: [], history: [], ...rest })
const problems = (before, after) => mapProblems(before && JSON.stringify(before), JSON.stringify(after))

test('a well-formed new map has no problems', () => {
	const full = map({
		launch: ['npm run dev'],
		baseFailures: [{ test: 'clock', cause: 'no network here' }],
		features: [
			feature('Sign-in', ['Open /login'], {
				blindSpots: ['SSO'],
				code: ['src/login.ts'],
				retired: [{ step: 'Click Go', why: 'The button is gone' }],
				lastPassed: '2026-12-27',
			}),
			feature('Search', [], { lastPassed: null }),
		],
		history: [ran('all of it')],
	})
	assert.deepEqual(problems(null, full), [])
	assert.deepEqual(problems(null, map()), [])
})

for (const [after, problem] of [
	[[], 'the map must be an object'],
	[{ launch: [], baseFailures: [], features: [] }, 'history is missing'],
	[map({ notes: [] }), 'unknown key "notes"'],
	[map({ launch: 'npm start' }), 'launch must be a list'],
	[map({ launch: [1] }), 'launch[0] must be a string'],
	[map({ baseFailures: [{ test: 'clock', cause: ' ' }] }), 'baseFailures[0]: cause must be a non-empty string'],
	[map({ features: [null] }), 'features[0] must be an object'],
	[map({ features: [feature('', [])] }), 'features[0]: name must be a non-empty string'],
	[map({ features: [feature('A', []), feature('A', [])] }), 'features[1] "A": name is already taken by features[0]'],
	[map({ features: [feature('A', [], { reach: null })] }), 'features[0] "A": reach must be a string'],
	[map({ features: [feature('A', ['x', ''])] }), 'features[0] "A": steps[1] must be a non-empty string'],
	[map({ features: [feature('A', [], { blindSpots: [''] })] }), 'features[0] "A": blindSpots[0] must be a non-empty string'],
	[map({ features: [feature('A', [], { code: 'a.ts' })] }), 'features[0] "A": code must be a list'],
	[map({ features: [feature('A', [], { retired: [{ step: 'x' }] })] }), 'features[0] "A": retired[0]: why is missing'],
	[map({ features: [feature('A', [], { lastPassed: 'today' })] }), 'features[0] "A": lastPassed must be a YYYY-MM-DD date or null'],
	[map({ features: [feature('A', [], { status: 'ok' })] }), 'features[0] "A": unknown key "status"'],
	[map({ history: [{ ...ran('x'), date: '27 Dec' }] }), 'history[0]: date must be a YYYY-MM-DD date'],
	[map({ history: [{ ...ran('x'), verdict: 'pass' }] }), 'history[0]: verdict must be PASS, PARTIAL or FAIL'],
	[map({ history: [ran('')] }), 'history[0]: note must be a non-empty string'],
]) {
	test(`a misshapen map is named: ${problem}`, () => assert.deepEqual(problems(null, after), [problem]))
}

test('a map that is not JSON is named, and one on disk that is not JSON has nothing to lose', () => {
	assert.deepEqual(mapProblems(null, '# Map'), ['the file is not valid JSON'])
	for (const before of ['', '# Map']) assert.deepEqual(mapProblems(before, JSON.stringify(map())), [])
})

test('a dropped step is lost, and one moved to retired is not', () => {
	const long = 'x'.repeat(100)
	const before = map({ features: [feature('A', ['Open it', long])] })
	assert.deepEqual(problems(before, map({ features: [feature('A', ['Open it now'])] })), ['lost step: "Open it"', `lost step: "${'x'.repeat(80)}"`])
	const retired = [{ step: 'Open it', why: 'Reworded' }]
	assert.deepEqual(problems(before, map({ features: [feature('A', ['Open it now', long], { retired })] })), [])
})

test('a step can move to another feature, and a feature can be renamed or merged', () => {
	const retired = [{ step: 'old', why: 'gone' }]
	const before = map({ features: [feature('A', ['one', 'two'], { retired }), feature('B', ['three'])] })
	assert.deepEqual(problems(before, map({ features: [feature('A', ['one'], { retired }), feature('B', ['three', 'two'])] })), [])
	assert.deepEqual(problems(before, map({ features: [feature('C', ['three', 'two', 'one'], { retired })] })), [])
})

test('a retired step cannot be changed or dropped', () => {
	const withRetired = (retired) => map({ features: [feature('A', [], { retired })] })
	const before = withRetired([{ step: 'old', why: 'gone' }])
	for (const retired of [[], [{ step: 'old', why: 'other' }]]) assert.deepEqual(problems(before, withRetired(retired)), ['lost retired step: "old"'])
})

test('a history entry can be added, and not changed or dropped', () => {
	const before = map({ history: [ran('one')] })
	assert.deepEqual(problems(before, map({ history: [ran('two'), { note: 'one', verdict: 'PASS', date: '2026-12-27' }] })), [])
	for (const history of [[], [{ ...ran('one'), verdict: 'FAIL' }], [{ ...ran('one'), date: '2026-12-26' }]]) {
		assert.deepEqual(problems(before, map({ history })), ['lost history entry: "2026-12-27 PASS one"'])
	}
})

test('a misshapen map on disk can be repaired, and its readable steps still count', () => {
	const before = { features: [null, { steps: ['keep', 5, ''], retired: [{ step: 'x' }] }], history: [{ verdict: 'ok' }] }
	assert.deepEqual(problems(before, map({ features: [feature('A', ['keep'])] })), [])
	assert.deepEqual(problems(before, map()), ['lost step: "keep"'])
})

const mapFile = () => path.join(place.mstack, 'yours', 'repos', 'demo', 'map.json')
const guard = (tool, tool_input, file = mapFile()) => handlers.PreToolUse({ tool_name: tool, tool_input: { file_path: file, ...tool_input } }, place)
const reason = (output) => output.hookSpecificOutput.permissionDecisionReason

test('a write that would break a map is denied with its file, its problems and the rule', () => {
	assert.equal(guard('Write', { content: JSON.stringify(map()) }), null)
	const output = guard('Write', { content: JSON.stringify(map({ launch: Array(12).fill(1) })) })
	assert.equal(decision(output), 'deny')
	assert.ok(reason(output).includes(mapFile()))
	assert.match(reason(output), /launch\[9\] must be a string\n- and 2 more\n/)
	assert.ok(!reason(output).includes('launch[10]'))
	assert.ok(reason(output).endsWith(`Steps are never deleted: to change or drop one, move its old text to that feature's "retired" list with a "why". History is only added to.`))
})

test('an edit to a map is judged by the text it would leave', () => {
	write(mapFile(), JSON.stringify(map({ launch: ['go', 'go'], features: [feature('A', ['go'])] })))
	assert.equal(guard('Edit', { old_string: '"go"', new_string: '"$& $1"' }), null)
	assert.match(reason(guard('Edit', { old_string: '"go"', new_string: '"run"', replace_all: true })), /lost step: "go"/)
	assert.match(reason(guard('Edit', { old_string: '"go"', new_string: '1' })), /launch\[0\] must be a string\nSteps/)
})

test('an edit that the tool itself will refuse is left to it', () => {
	assert.equal(guard('Edit', { old_string: 'a', new_string: 'b' }), null)
	write(mapFile(), 'not a map')
	assert.equal(guard('Edit', { old_string: 'absent', new_string: 'b' }), null)
})

test('an edit that creates a map, from an empty old_string, is checked like a write', () => {
	assert.equal(guard('Edit', { old_string: '', new_string: JSON.stringify(map()) }), null)
	assert.equal(decision(guard('Edit', { old_string: '', new_string: '# Map' })), 'deny')
})

test('only a map.json directly inside a repo folder is checked', () => {
	const repos = path.join(place.mstack, 'yours', 'repos')
	for (const file of [['map.json'], ['demo', 'old', 'map.json'], ['demo', 'other.json'], ['..', 'demo', 'map.json']]) {
		assert.equal(guard('Write', { content: 'x' }, path.join(repos, ...file)), null, file.join('/'))
	}
})

test('a map reached through a symlink is checked', () => {
	fs.mkdirSync(place.mstack)
	const link = path.join(path.dirname(repo), 'skills')
	fs.symlinkSync(place.mstack, link, 'junction')
	const linked = path.join(link, 'yours', 'repos', 'demo', 'map.json')
	assert.equal(decision(guard('Write', { content: 'x' }, linked)), 'deny')
	place.mstack = link
	assert.equal(decision(guard('Write', { content: 'x' }, fs.realpathSync(path.dirname(link)) + '/mstack/yours/repos/demo/map.json')), 'deny')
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

test('an event that is not a JSON object fails in one line, with the exit code that does not block the tool call', () => {
	for (const input of ['', '{ "hook_event_name":\n', 'null', '5', '"x"', '[]']) {
		const { status, stdout, stderr } = run(script('hooks.mjs'), [], { input })
		assert.deepEqual({ status, stdout, stderr }, { status: 1, stdout: '', stderr: 'hooks.mjs: stdin is not a hook event in JSON\n' })
	}
})

test('paths prints where mstack keeps what it knows about the repo in the current folder', () => {
	const inRepo = run(script('hooks.mjs'), ['paths'], { cwd: repo })
	const folder = path.resolve(import.meta.dirname, '..', '..', 'yours', 'repos', 'app')
	assert.deepEqual(JSON.parse(inRepo.stdout), {
		repo: 'app',
		folder,
		pyramid: path.join(folder, 'pyramid.md'),
		featureMap: path.join(folder, 'map.json'),
	})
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
