import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const HOOK_MARKER = '# mstack-update'
const PRIVATE_FOLDER = 'yours'

const thisMachine = () => ({
	home: os.homedir(),
	repo: import.meta.dirname,
	platform: process.platform,
	codexHome: process.env.CODEX_HOME || path.join(os.homedir(), '.codex'),
})

const pathsOf = (platform) => (platform === 'win32' ? path.win32 : path.posix)

function targetsOf({ home, codexHome }) {
	const claude = path.join(home, '.claude')
	const harnesses = [{ skillsDir: path.join(claude, 'skills'), hookFile: path.join(claude, 'settings.json') }]
	if (fs.existsSync(codexHome)) {
		harnesses.push({ skillsDir: path.join(home, '.agents', 'skills'), hookFile: path.join(codexHome, 'hooks.json') })
	}
	return { harnesses, agentsDir: path.join(claude, 'agents'), rulesFile: path.join(claude, 'rules', 'mstack.md') }
}

export function install(place) {
	const { harnesses, agentsDir, rulesFile } = targetsOf(place)
	for (const { skillsDir } of harnesses) removeLinks(skillsDir, place, (link) => !isSkill(link))

	const skills = findSkills(place.repo)
	const problems = findProblems(skills)
	if (problems.length) {
		for (const problem of problems) warn(problem)
		console.warn('Fix the problems above, then rerun.')
		return false
	}

	for (const { skillsDir, hookFile } of harnesses) {
		linkSkills(skills, skillsDir, place)
		if (replaceOurHook(hookFile, hookCommand(place))) console.log(`hooked update.mjs into ${hookFile}`)
	}

	fs.mkdirSync(agentsDir, { recursive: true })
	for (const agent of agentFiles(place.repo)) fs.copyFileSync(path.join(place.repo, 'agents', agent), path.join(agentsDir, agent))
	console.log(`copied agents into ${agentsDir} (a session already open loads new ones after a restart)`)

	fs.mkdirSync(path.dirname(rulesFile), { recursive: true })
	fs.writeFileSync(rulesFile, rulesText(place))
	console.log(`wrote  ${rulesFile}`)
	return true
}

export function uninstall(place) {
	const { harnesses, agentsDir, rulesFile } = targetsOf(place)
	for (const { skillsDir, hookFile } of harnesses) {
		removeLinks(skillsDir, place, () => true)
		replaceOurHook(hookFile, null)
	}
	for (const agent of agentFiles(place.repo)) fs.rmSync(path.join(agentsDir, agent), { force: true })
	fs.rmSync(rulesFile, { force: true })
	console.log('mstack uninstalled.')
}

const warn = (message) => console.warn(`WARNING: ${message}`)
const isSkill = (dir) => fs.existsSync(path.join(dir, 'SKILL.md'))
const agentFiles = (repo) => fs.readdirSync(path.join(repo, 'agents')).filter((name) => name.endsWith('.md'))

function findSkills(repo) {
	return foldersIn(repo)
		.filter((dir) => path.basename(dir) !== PRIVATE_FOLDER)
		.flatMap((dir) => (isSkill(dir) ? [dir] : foldersIn(dir).filter(isSkill)))
}

function foldersIn(dir) {
	return fs
		.readdirSync(dir, { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
		.map((entry) => path.join(dir, entry.name))
}

function findProblems(skills) {
	const names = skills.map((dir) => path.basename(dir))
	const duplicates = new Set(names.filter((name, i) => names.indexOf(name) !== i))
	return [...[...duplicates].map((name) => `duplicate skill name: ${name}`), ...skills.flatMap(problemsIn)]
}

function problemsIn(dir) {
	const folder = path.basename(dir)
	const text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n')
	const front = text.match(/^---\n([\s\S]*?\n)---(\n|$)/)?.[1]
	if (!front) return [`${folder}: no frontmatter`]

	const field = (key) => front.match(new RegExp(`^${key}:(.*)$`, 'm'))?.[1].trim() ?? ''
	const name = field('name')
	const description = field('description')
	const problems = []
	if (name !== folder) problems.push(`frontmatter name '${name}' does not match folder`)
	if (!/^(true|false)$/.test(field('read-only'))) problems.push('needs read-only: true or false')
	if (!description) problems.push('no description')
	// Claude Code silently drops all the frontmatter when an unescaped " breaks its YAML.
	if (description.startsWith('"') && !/^"([^"\\]|\\.)*"$/.test(description)) {
		problems.push('description has an unescaped double quote; use single quotes inside it')
	}
	const hardcoded = filesUnder(dir).filter((file) => fs.readFileSync(file).includes('~/mstack'))
	if (hardcoded.length) {
		problems.push(`hardcodes ~/mstack; point at the repo path in ~/.claude/rules/mstack.md instead: ${hardcoded.join(', ')}`)
	}
	return problems.map((problem) => `${folder}: ${problem}`)
}

function filesUnder(dir) {
	return fs
		.readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => path.join(entry.parentPath, entry.name))
}

function linkSkills(skills, skillsDir, place) {
	fs.mkdirSync(skillsDir, { recursive: true })
	let linked = 0
	for (const dir of skills) {
		const link = path.join(skillsDir, path.basename(dir))
		if (isOurLink(link, place)) {
			fs.unlinkSync(link)
		} else if (fs.lstatSync(link, { throwIfNoEntry: false })) {
			warn(`skipped  ${path.basename(dir)}: ${link} exists and is not an mstack link`)
			continue
		}
		// Windows lets only an administrator make a symlink, but anyone make a junction.
		fs.symlinkSync(dir, link, place.platform === 'win32' ? 'junction' : 'dir')
		linked++
	}
	console.log(`linked ${linked} skills into ${skillsDir}`)
}

function removeLinks(skillsDir, place, shouldRemove) {
	if (!fs.existsSync(skillsDir)) return
	for (const name of fs.readdirSync(skillsDir)) {
		const link = path.join(skillsDir, name)
		if (!isOurLink(link, place) || !shouldRemove(link)) continue
		fs.unlinkSync(link)
		console.log(`removed  ${link}`)
	}
}

function isOurLink(link, { repo, platform }) {
	if (!fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) return false
	return isInside(path.resolve(path.dirname(link), fs.readlinkSync(link)), repo, platform)
}

export function isInside(target, repo, platform) {
	const { relative, isAbsolute } = pathsOf(platform)
	const fromRepo = relative(repo, target)
	return fromRepo !== '' && !fromRepo.startsWith('..') && !isAbsolute(fromRepo)
}

// The marker is a comment to bash and PowerShell, and an argument update.mjs ignores to cmd.
// Forward slashes, because Claude Code on Windows may run the hook in Git Bash.
export function hookCommand({ repo, platform }) {
	const script = pathsOf(platform).join(repo, 'update.mjs')
	const portable = platform === 'win32' ? script.replaceAll('\\', '/') : script
	return `node "${portable.replace(/[\\"$`]/g, '\\$&')}" ${HOOK_MARKER}`
}

function replaceOurHook(file, newCommand) {
	const settings = readSettings(file)
	if (!settings) return false

	const groups = (settings.hooks?.SessionStart ?? []).map(withoutOurHook).filter((group) => group !== null)
	if (newCommand) groups.push({ matcher: 'startup|resume', hooks: [{ type: 'command', command: newCommand, timeout: 30 }] })

	if (groups.length) {
		settings.hooks = { ...settings.hooks, SessionStart: groups }
	} else if (settings.hooks) {
		delete settings.hooks.SessionStart
		if (!Object.keys(settings.hooks).length) delete settings.hooks
	}

	if (!Object.keys(settings).length) {
		fs.rmSync(file, { force: true })
	} else {
		fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(settings, null, 2)}\n`)
		fs.renameSync(`${file}.tmp`, file)
	}
	return true
}

function readSettings(file) {
	if (!fs.existsSync(file)) return {}
	let settings
	try {
		settings = JSON.parse(fs.readFileSync(file, 'utf8'))
	} catch {
		warn(`${file} is not valid JSON, so the update hook was left as it was`)
		return null
	}
	const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
	if (isObject(settings) && isObject(settings.hooks ?? {}) && Array.isArray(settings.hooks?.SessionStart ?? [])) return settings
	warn(`${file} has an unexpected shape, so the update hook was left as it was`)
	return null
}

function withoutOurHook(group) {
	if (!Array.isArray(group?.hooks)) return group
	const hooks = group.hooks.filter((hook) => !String(hook?.command).includes(HOOK_MARKER))
	if (hooks.length === group.hooks.length) return group
	return hooks.length ? { ...group, hooks } : null
}

export function rulesText({ repo, platform }) {
	const { join, sep } = pathsOf(platform)
	return `# mstack

- For any development task (a change to code, a bug, a review, a PR), run the **mstack** skill before anything else.
- mstack skills are installed at \`~/.claude/skills/<name>/\` as links into the mstack repo at \`${join(repo, '<category>', '<name>')}${sep}\`. When a skill says to run the **name** skill, read \`~/.claude/skills/<name>/SKILL.md\` in full and follow it.
- Before creating, editing, renaming, or deleting any skill (a SKILL.md or the files beside it, in mstack or anywhere else), read and follow the **author-skill** skill. Edit mstack skills at their source in the repo, then rerun \`node ${join(repo, 'install.mjs')}\` if a skill was added, renamed, moved, or removed.
`
}

function checkGitHubCli() {
	const { error, status } = spawnSync('gh', ['auth', 'token'], { stdio: 'ignore' })
	if (error) warn('the GitHub CLI (gh) is not installed. The Opening a PR and Babysit playbooks need it.')
	else if (status !== 0) warn('gh is not signed in. Run: gh auth login')
}

function main(args) {
	if (args.length === 0) {
		if (!install(thisMachine())) return 1
		checkGitHubCli()
		return 0
	}
	if (args.length === 1 && args[0] === '--uninstall') {
		uninstall(thisMachine())
		return 0
	}
	console.error('usage: node install.mjs [--uninstall]')
	return 2
}

const isCommand = process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename
if (isCommand) process.exitCode = main(process.argv.slice(2))
