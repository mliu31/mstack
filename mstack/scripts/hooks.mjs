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
const LONG_LIVED = ['shell', 'monitor']
// Gitignored, and never installed: what mstack knows about this user and their repos.
export const PRIVATE_FOLDER = 'yours'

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
		const file = path.join(mstack, 'mstack', 'worker.md')
		const rules = readIfThere(file)
		return rules && context('SubagentStart', `The user's standing rules for every subagent, from ${file}:\n\n${rules}`)
	},

	PreToolUse(input, place) {
		const file = editedFile(input)
		if (!file) return null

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
			`mstack has no pyramid audit for this repo: ${audit} does not exist. Run the pyramid-audit skill (~/.claude/skills/pyramid-audit/SKILL.md) and give the user its recommendations before changing code here. The skill writes that file.`,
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
		// A subagent or workflow reports back and the turn resumes, so the check waits for it. A shell
		// or a monitor can be a dev server that never ends, and waiting on one would switch the check off.
		if (input.background_tasks?.some(({ type }) => !LONG_LIVED.includes(type))) return null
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

// A SKILL.md's frontmatter as a reader of its raw one-line values, and the body under it. Null with no frontmatter.
export function readFrontmatter(text) {
	const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
	const end = lines.indexOf('---', 1)
	if (lines[0] !== '---' || end === -1) return null
	const front = lines.slice(1, end)
	return {
		field: (key) => front.find((line) => line.startsWith(`${key}:`))?.slice(key.length + 1).trim() ?? '',
		body: lines.slice(end + 1).join('\n'),
	}
}

function readOnlySkill(file) {
	let dir = path.dirname(file)
	for (let depth = 0; depth < SKILL_DEPTH; depth++) {
		const front = readFrontmatter(readIfThere(path.join(dir, 'SKILL.md')) ?? '')
		// Looser than the installer's lint: a value the lint would refuse must still lock the skill.
		if (front) return /^(["']?)true\1(\s+#.*)?$/i.test(front.field('read-only')) ? path.basename(dir) : null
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

// One name per repo for everything mstack keeps about it, shared by its worktrees: the name in its
// origin URL, or its main worktree's folder.
export function pathsFor(repo, { mstack }) {
	const origin = git(repo, 'remote', 'get-url', 'origin')
	const from = origin.status === 0 ? origin : git(repo, 'rev-parse', '--path-format=absolute', '--git-common-dir')
	const name = from.stdout.trim().replace(/[\\/]\.git$/, '').split(/[\\/:]/).filter(Boolean).pop().replace(/\.git$/, '')
	return {
		repo: name,
		pyramid: path.join(mstack, PRIVATE_FOLDER, 'pyramid', `${name}.md`),
		featureMap: path.join(mstack, PRIVATE_FOLDER, 'feature-maps', `${name}.md`),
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
	let input
	try {
		input = JSON.parse(fs.readFileSync(0, 'utf8'))
	} catch {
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
