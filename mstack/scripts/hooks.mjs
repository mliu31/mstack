// Claude Code runs this on the events in `registrations`, with the event as JSON on stdin. What a
// handler returns is printed as the hook's JSON output. `paths` and `verdict` are for skills.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const PROSE = new Set(['.md', '.mdx', '.txt', '.rst'])
const EDIT_TOOLS = ['Edit', 'Write', 'NotebookEdit']
const VERDICTS = ['PASS', 'PARTIAL', 'FAIL']
const SKILL_DEPTH = 3
const PROBLEMS_SHOWN = 10
const REPORTS_BACK = ['subagent', 'workflow']
// Any line, not parsed frontmatter, and looser than the installer's lint: a slip in the YAML must not unlock a skill.
const READ_ONLY = /^read-only[ \t]*:[ \t]*(["']?)true\1([ \t]+#.*)?[ \t]*$/im
// Gitignored, and never installed: what mstack knows about this user and their repos.
export const PRIVATE_FOLDER = 'yours'
const MAP_FILE = 'map.json'

export const registrations = [
	{ event: 'SessionStart' },
	{ event: 'SubagentStart' },
	{ event: 'PreToolUse', matcher: EDIT_TOOLS.join('|') },
	{ event: 'PostToolUse', matcher: EDIT_TOOLS.join('|') },
	{ event: 'PostToolUse', matcher: 'Bash', if: 'Bash(node *hooks.mjs verdict *)' },
	{ event: 'Stop' },
]

export const thisMachine = () => ({
	mstack: path.resolve(import.meta.dirname, '..', '..'),
	stateDir: path.join(os.tmpdir(), 'mstack-sessions'),
})

const context = (event, text) => ({ hookSpecificOutput: { hookEventName: event, additionalContext: text } })
const recorded = (verdict) => `prove-it verdict recorded: ${verdict}`
const readIfThere = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null)

export const handlers = {
	SessionStart(_input, { mstack }) {
		const file = path.join(mstack, PRIVATE_FOLDER, 'voice.md')
		const voice = readIfThere(file)
		return voice && context('SessionStart', `The user's voice file, ${file}. It says how they want you to work and write, replies included:\n\n${voice}`)
	},

	SubagentStart(_input, { mstack }) {
		const file = path.join(mstack, 'mstack', 'references', 'subagent.md')
		const rules = readIfThere(file)
		return rules && context('SubagentStart', `The user's standing rules for every subagent, from ${file}:\n\n${rules}`)
	},

	PreToolUse(input, place) {
		const file = editedFile(input)
		if (!file) return null

		const broken = isFeatureMap(file, place) ? brokenMap(input, file) : null
		if (broken) return decide('deny', broken)

		const skill = readOnlySkill(file)
		if (skill) {
			return decide('ask', `${skill} is a read-only skill (read-only: true in its SKILL.md). The user approves each change to one from its exact diff.`)
		}

		const repo = codeRepo(file)
		if (!repo) return null
		const audit = pathsFor(repo, place).pyramid
		if (fs.existsSync(audit)) return null
		return decide(
			'deny',
			`mstack has no pyramid audit for this repo: ${audit} does not exist. Read ~/.claude/skills/pyramid-audit/SKILL.md in full and follow it, and give the user its recommendations before changing code here. It writes that file.`,
		)
	},

	PostToolUse(input, place) {
		const dirty = dirtyFile(input, place)
		if (!dirty) return null
		if (input.tool_name === 'Bash') {
			const printed = String(input.tool_response?.stdout ?? '').split(/\r?\n/)
			if (VERDICTS.some((verdict) => printed.includes(recorded(verdict)))) fs.rmSync(dirty, { force: true })
			return null
		}
		const file = editedFile(input)
		if (file && codeRepo(file)) {
			fs.mkdirSync(place.stateDir, { recursive: true })
			fs.appendFileSync(dirty, `${file}\n`)
		}
		return null
	},

	// Blocks once for each batch of code edits. Reading the batch clears it, so a second stop goes through.
	Stop(input, place) {
		// A subagent or workflow reports back and the turn resumes, so the check waits for it. Anything
		// else, such as a dev server in a shell, may never end, and waiting on it would switch the check off.
		if (input.background_tasks?.some(({ type }) => REPORTS_BACK.includes(type))) return null
		const dirty = dirtyFile(input, place)
		const edited = dirty && readIfThere(dirty)
		if (!edited) return null
		fs.rmSync(dirty)
		const files = [...new Set(edited.trim().split('\n'))]
		return {
			decision: 'block',
			reason: `Code changed since the last prove-it verdict: ${files.join(', ')}. Run the prove-it skill (~/.claude/skills/prove-it/SKILL.md) before you call this done. A CI- or config-only change with no app behavior to drive is proven by its passing check. If you are stopping to ask the user something, stop again.`,
		}
	},
}

const decide = (permissionDecision, permissionDecisionReason) => ({
	hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason },
})

const dirtyFile = ({ session_id }, { stateDir }) =>
	session_id ? path.join(stateDir, `${String(session_id).replace(/[^A-Za-z0-9_-]/g, '_')}.dirty`) : null

function editedFile({ tool_name, tool_input }) {
	if (!EDIT_TOOLS.includes(tool_name)) return null
	const file = tool_input?.file_path ?? tool_input?.notebook_path
	return file && typeof file === 'string' ? path.resolve(file) : null
}

function readOnlySkill(file) {
	let dir = path.dirname(file)
	for (let depth = 0; depth < SKILL_DEPTH; depth++) {
		if (READ_ONLY.test(readIfThere(path.join(dir, 'SKILL.md')) ?? '')) return path.basename(dir)
		dir = path.dirname(dir)
	}
	return null
}

// The repo a code file belongs to, or null for prose, a file outside any repo, and a file git ignores.
function codeRepo(file) {
	if (PROSE.has(path.extname(file).toLowerCase())) return null
	let existing = path.dirname(file)
	while (!fs.existsSync(existing) && path.dirname(existing) !== existing) existing = path.dirname(existing)
	// check-ignore fails on a path that crosses a symlink. `native` expands Windows short names, as git does.
	const folder = fs.realpathSync.native(existing)
	const repo = repoOf(folder)
	if (!repo) return null
	const ignored = git(repo, 'check-ignore', '--quiet', '--', path.join(folder, path.relative(existing, file)))
	return ignored.status === 1 ? repo : null
}

function repoOf(dir) {
	const { status, stdout } = git(dir, 'rev-parse', '--show-toplevel')
	return status === 0 ? stdout.trim() : null
}

// A git hook that starts Claude Code sets these, and they would point every call at that one repo.
const { GIT_DIR, GIT_WORK_TREE, ...env } = process.env
const git = (cwd, ...args) => spawnSync('git', args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })

// The path with its symlinks resolved, for a file that may not exist yet.
function realPath(file) {
	if (fs.existsSync(file)) return fs.realpathSync.native(file)
	const dir = path.dirname(file)
	return dir === file ? file : path.join(realPath(dir), path.basename(file))
}

const reposFolder = ({ mstack }) => path.join(mstack, PRIVATE_FOLDER, 'repos')

function isFeatureMap(file, place) {
	const real = realPath(file)
	return path.basename(real) === MAP_FILE && path.dirname(path.dirname(real)) === realPath(reposFolder(place))
}

// Why this edit may not go through, or null when it may, or when the tool itself will refuse it.
function brokenMap({ tool_name, tool_input }, file) {
	const before = readIfThere(file)
	const after = tool_name === 'Write' ? tool_input.content : textAfter(before ?? '', tool_input)
	const problems = after === null ? [] : mapProblems(before, after)
	if (!problems.length) return null
	const more = problems.length - PROBLEMS_SHOWN
	return [
		`This would break the feature map ${file}:`,
		...problems.slice(0, PROBLEMS_SHOWN).map((problem) => `- ${problem}`),
		...(more > 0 ? [`- and ${more} more`] : []),
		`Steps are never deleted: to change or drop one, move its old text to that feature's "retired" list with a "why". History is only added to.`,
	].join('\n')
}

// The text an Edit leaves, or null when old_string is not there. An empty one creates the file.
function textAfter(before, { old_string, new_string, replace_all }) {
	if (!before.includes(old_string)) return null
	// A function, because replace would expand a `$&` in a plain string.
	return replace_all ? before.replaceAll(old_string, () => new_string) : before.replace(old_string, () => new_string)
}

// A check takes a value and where it is, and returns what is wrong with it.
const must = (be, test) => (value, at) => (test(value) ? [] : [`${at} must be ${be}`])
const listOf = (check) => (value, at) =>
	Array.isArray(value) ? value.flatMap((item, i) => check(item, `${at}[${i}]`)) : [`${at} must be a list`]
const record = (required, optional = {}) => (value, at) => {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) return [`${at || 'the map'} must be an object`]
	const checks = { ...required, ...optional }
	const label = at && value.name && typeof value.name === 'string' ? `${at} "${value.name}"` : at
	const inside = label && `${label}: `
	return [
		...Object.keys(required).filter((key) => !Object.hasOwn(value, key)).map((key) => `${inside}${key} is missing`),
		...Object.keys(value).flatMap((key) =>
			Object.hasOwn(checks, key) ? checks[key](value[key], `${inside}${key}`) : [`${inside}unknown key "${key}"`],
		),
	]
}

const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
const string = must('a string', (value) => typeof value === 'string')
const text = must('a non-empty string', (value) => typeof value === 'string' && value.trim() !== '')
const retiredStep = record({ step: text, why: text })
const historyEntry = record({
	date: must('a YYYY-MM-DD date', isDay),
	verdict: must('PASS, PARTIAL or FAIL', (value) => VERDICTS.includes(value)),
	note: text,
})
const featureMap = record({
	launch: listOf(string),
	baseFailures: listOf(record({ test: text, cause: text })),
	features: listOf(
		record(
			{ name: text, reach: string, steps: listOf(text), blindSpots: listOf(text) },
			{
				code: listOf(string),
				retired: listOf(retiredStep),
				lastPassed: must('a YYYY-MM-DD date or null', (value) => value === null || isDay(value)),
			},
		),
	),
	history: listOf(historyEntry),
})

// What is wrong with replacing the map text `before`, or null, with `after`: its shape, and what it loses.
export function mapProblems(before, after) {
	const map = parsed(after)
	if (map === undefined) return ['the file is not valid JSON']
	const was = recordsIn(parsed(before))
	const now = recordsIn(map)
	const steps = new Set([...now.steps, ...now.retired.map(({ step }) => step)])
	const retired = new Set(now.retired.map(retiredKey))
	const history = new Set(now.history.map(historyKey))
	return [
		...featureMap(map, ''),
		...now.names.flatMap((name, i) => {
			const first = now.names.indexOf(name)
			return name && first < i ? [`features[${i}] "${name}": name is already taken by features[${first}]`] : []
		}),
		...was.steps.filter((step) => !steps.has(step)).map((step) => `lost step: ${start(step)}`),
		...was.retired.filter((entry) => !retired.has(retiredKey(entry))).map(({ step }) => `lost retired step: ${start(step)}`),
		...was.history.filter((entry) => !history.has(historyKey(entry))).map((entry) => `lost history entry: ${start(historyKey(entry))}`),
	]
}

const retiredKey = ({ step, why }) => JSON.stringify([step, why])
const historyKey = ({ date, verdict, note }) => `${date} ${verdict} ${note}`
const start = (words) => `"${words.slice(0, 80)}"`

function parsed(json) {
	try {
		return JSON.parse(json)
	} catch {
		return undefined
	}
}

// Only well-formed records: a malformed one could never be kept, so holding on to it would block its repair.
function recordsIn(map) {
	const list = (value, check) => (Array.isArray(value) ? value.filter((item) => !check(item, '').length) : [])
	const features = Array.isArray(map?.features) ? map.features : []
	return {
		names: features.map((feature) => feature?.name),
		steps: features.flatMap((feature) => list(feature?.steps, text)),
		retired: features.flatMap((feature) => list(feature?.retired, retiredStep)),
		history: list(map?.history, historyEntry),
	}
}

// The last name in the path or URL that git printed, without .git, or '' when there is none.
const nameIn = ({ stdout }) => stdout.trim().replace(/[\\/]\.git$/, '').split(/[\\/:]/).filter(Boolean).pop()?.replace(/\.git$/, '') ?? ''

// One name per repo for everything mstack keeps about it, shared by its worktrees: the name in its
// origin URL, or its main worktree's folder, or its own folder.
export function pathsFor(repo, place) {
	const name =
		nameIn(git(repo, 'remote', 'get-url', 'origin')) ||
		nameIn(git(repo, 'rev-parse', '--path-format=absolute', '--git-common-dir')) ||
		path.basename(repo)
	const folder = path.join(reposFolder(place), name)
	return { repo: name, folder, pyramid: path.join(folder, 'pyramid.md'), featureMap: path.join(folder, MAP_FILE) }
}

// Null when stdin is not a JSON object.
function readEvent() {
	try {
		const event = JSON.parse(fs.readFileSync(0, 'utf8'))
		return typeof event === 'object' && !Array.isArray(event) ? event : null
	} catch {
		return null
	}
}

function main([command, argument]) {
	const place = thisMachine()
	if (command === 'paths') {
		const repo = repoOf(process.cwd())
		if (!repo) {
			console.error('not in a git repo')
			return 1
		}
		console.log(JSON.stringify(pathsFor(repo, place), null, 2))
		return 0
	}
	if (command === 'verdict') {
		if (!VERDICTS.includes(argument)) {
			console.error(`usage: node hooks.mjs verdict ${VERDICTS.join('|')}`)
			return 2
		}
		console.log(recorded(argument))
		return 0
	}
	const input = readEvent()
	if (!input) {
		console.error('hooks.mjs: stdin is not a hook event in JSON')
		// Claude Code blocks the tool call on exit 2, and only reports exit 1.
		return 1
	}
	const { hook_event_name: event } = input
	const output = Object.hasOwn(handlers, event) ? handlers[event](input, place) : null
	if (output) console.log(JSON.stringify(output))
	return 0
}

const isCommand = process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename
if (isCommand) process.exitCode = main(process.argv.slice(2))
