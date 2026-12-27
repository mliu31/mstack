import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { unescape } from 'node:querystring'
import { PRIVATE_FOLDER, registrations } from './mstack/scripts/hooks.mjs'

// Every installed copy is found by this text, by older installers too, so it never changes.
const HOOK_MARKER = '# mstack-update'
const NAME_LIMIT = 64
const DESCRIPTION_LIMIT = 1024
const BODY_LINE_LIMIT = 500
const BLOCK_SCALAR = /^[>|][-+]?$/
const CONTINUED_DESCRIPTION = /^description:.*\n\s*[ \t]\S/m
const QUOTED = /^("|'([^']|'')*'$)/
const MISREAD_UNQUOTED = /^[[{@`*&!|>'%#]|: | #/

const UPDATE = { event: 'SessionStart', matcher: 'startup|resume', script: 'update.mjs', timeout: 30 }
const RULES = 'mstack/scripts/hooks.mjs'
// Codex gets the updater only: hooks.mjs reads Claude Code's event shapes and tool names.
const CLAUDE_HOOKS = [UPDATE, ...registrations.map((registration) => ({ ...registration, script: RULES, timeout: 10 }))]

const thisMachine = () => ({
	home: os.homedir(),
	repo: import.meta.dirname,
	platform: process.platform,
	codexHome: process.env.CODEX_HOME || path.join(os.homedir(), '.codex'),
})

const pathsOf = (platform) => (platform === 'win32' ? path.win32 : path.posix)

function targetsOf({ home, codexHome }) {
	const claude = path.join(home, '.claude')
	const harnesses = [{ skillsDir: path.join(claude, 'skills'), hookFile: path.join(claude, 'settings.json'), hooks: CLAUDE_HOOKS }]
	if (fs.existsSync(codexHome)) {
		harnesses.push({ skillsDir: path.join(home, '.agents', 'skills'), hookFile: path.join(codexHome, 'hooks.json'), hooks: [UPDATE] })
	}
	return { harnesses, rulesFile: path.join(claude, 'rules', 'mstack.md') }
}

export function install(place) {
	const { harnesses, rulesFile } = targetsOf(place)
	for (const { skillsDir } of harnesses) removeLinks(skillsDir, place, (link) => !isSkill(link))

	const skills = findSkills(place.repo)
	const problems = findProblems(skills, place.repo)
	if (problems.length) {
		for (const problem of problems) warn(problem)
		console.warn('Fix the problems above, then rerun.')
		return false
	}

	for (const { skillsDir, hookFile, hooks } of harnesses) {
		linkSkills(skills, skillsDir, place)
		if (replaceOurHooks(hookFile, hooks, place)) console.log(`registered ${hooks.length} hooks in ${hookFile}`)
	}

	fs.mkdirSync(path.dirname(rulesFile), { recursive: true })
	fs.writeFileSync(rulesFile, rulesText(place))
	console.log(`wrote  ${rulesFile}`)
	return true
}

export function uninstall(place) {
	const { harnesses, rulesFile } = targetsOf(place)
	for (const { skillsDir, hookFile } of harnesses) {
		removeLinks(skillsDir, place, () => true)
		replaceOurHooks(hookFile, [], place)
	}
	fs.rmSync(rulesFile, { force: true })
	console.log('mstack uninstalled.')
}

const warn = (message) => console.warn(`WARNING: ${message}`)
const isSkill = (dir) => fs.existsSync(path.join(dir, 'SKILL.md'))

export function findSkills(repo) {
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

export function findProblems(skills, repo) {
	const names = skills.map((dir) => path.basename(dir))
	const duplicates = new Set(names.filter((name, i) => names.indexOf(name) !== i))
	return [
		...[...duplicates].map((name) => `duplicate skill name: ${name}`),
		...skills.flatMap(problemsIn),
		...skills.flatMap((dir) => brokenReferences(dir, skills)),
		...skills.flatMap(unlistedPlaybooks),
		...problemsInReadme(skills, repo),
	]
}

// A SKILL.md's frontmatter as a reader of its raw one-line values, its text, and the body under it. Null with no frontmatter.
function readFrontmatter(text) {
	const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
	const end = lines.indexOf('---', 1)
	if (lines[0] !== '---' || end === -1) return null
	const front = lines.slice(1, end)
	return {
		text: front.join('\n'),
		field: (key) => front.find((line) => line.startsWith(`${key}:`))?.slice(key.length + 1).trim() ?? '',
		body: lines.slice(end + 1).join('\n'),
	}
}

const withoutQuotes = (value) => value.replace(/^(["'])(.*)\1$/, '$2')

function problemsIn(dir) {
	const folder = path.basename(dir)
	const front = readFrontmatter(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'))
	if (!front) return [`${folder}: no frontmatter`]

	const { field, text, body } = front
	const name = withoutQuotes(field('name'))
	const description = field('description')
	const { length } = withoutQuotes(description)
	const isOneLine = !BLOCK_SCALAR.test(description) && !CONTINUED_DESCRIPTION.test(text)
	const problems = []
	if (name !== folder) problems.push(`frontmatter name '${name}' does not match folder`)
	if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(folder) || folder.length > NAME_LIMIT) {
		problems.push(`name must be lowercase letters, digits and single hyphens, at most ${NAME_LIMIT} characters`)
	}
	if (/claude|anthropic/.test(folder)) problems.push("name must not contain 'claude' or 'anthropic'")
	if (length > DESCRIPTION_LIMIT) problems.push(`description is ${length} characters; the limit is ${DESCRIPTION_LIMIT}`)
	if (!isOneLine) problems.push('description must be on one line')
	else if (/[<>]/.test(description)) problems.push('description has an angle bracket; write [arg], not <arg>')
	if (isOneLine && !QUOTED.test(description) && (MISREAD_UNQUOTED.test(description) || /^description:\S/m.test(text))) {
		problems.push('description needs double quotes')
	}
	if (body.trimEnd().split('\n').length > BODY_LINE_LIMIT) problems.push(`body is over ${BODY_LINE_LIMIT} lines; move detail into a reference file`)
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

const FENCED_CODE = /^[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)?(`{3,}(?!.*`)|~{3,})[\s\S]*?(^[ \t>]*\1[`~]*[ \t]*$|(?![\s\S]))/gm
const INLINE_CODE = /(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)/g
const withoutFences = (markdown) => markdown.replace(FENCED_CODE, '')
const withoutCode = (markdown) => withoutFences(markdown).replace(INLINE_CODE, '')

// The file a markdown link names, or '' for one that names no file in the repo: a URL, an anchor, a path from ~ or /.
function linkedFile(written) {
	const target = written.replace(/^<(.*)>$/, '$1').replace(/[?#].*$/, '')
	return /^([a-z][a-z\d+.-]*:|[~/])/i.test(target) ? '' : unescape(target)
}

function linksIn(file) {
	const text = withoutCode(fs.readFileSync(file, 'utf8'))
	return [...text.matchAll(/\]\((<[^>\n]*>|([^()\s]|\([^()\s]*\))+)/g)].map((match) => ({
		written: match[1],
		target: path.resolve(path.dirname(file), linkedFile(match[1])),
	}))
}

const leadsNowhere = ({ target }) => !target || !fs.existsSync(target)

// A rename or a deleted file leaves these behind: a relative link, or an installed path, that leads nowhere.
function brokenReferences(dir, skills) {
	const installed = new Map(skills.map((skill) => [path.basename(skill), skill]))
	return filesUnder(dir)
		.filter((file) => file.endsWith('.md'))
		.flatMap((file) => {
			const text = fs.readFileSync(file, 'utf8')
			const paths = [...text.matchAll(/~\/\.claude\/skills\/([a-z0-9-]+)\/([\w./-]*\w)/g)].map((match) => ({
				written: match[0],
				target: installed.has(match[1]) ? path.join(installed.get(match[1]), match[2]) : null,
			}))
			return [...linksIn(file), ...paths]
				.filter(leadsNowhere)
				.map(({ written }) => `${path.basename(dir)}: ${path.relative(dir, file)} points at ${written}, which does not exist`)
		})
}

// A skill that keeps playbooks routes to them from a table whose last column, File, is the file's name in backticks.
function unlistedPlaybooks(dir) {
	const folder = path.join(dir, 'playbooks')
	if (!fs.existsSync(folder)) return []
	const files = fs.readdirSync(folder).filter((name) => name.endsWith('.md')).map((name) => name.slice(0, -'.md'.length))
	const text = withoutFences(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'))
	const tables = [...text.matchAll(/^\|(?:.*\|)?[ \t]*File[ \t]*\|[ \t]*\r?\n((?:\|.*\r?\n?)*)/gm)].map((match) => match[1])
	const rows = tables.flatMap((table) => [...table.matchAll(/\|\s*`([^`\s|]+?)(?:\.md)?`\s*\|\s*$/gm)].map((match) => match[1]))
	return [
		...files.filter((name) => !rows.includes(name)).map((name) => `playbooks/${name}.md has no row in SKILL.md`),
		...rows.filter((name) => !files.includes(name)).map((name) => `SKILL.md routes to playbooks/${name}.md, which does not exist`),
	].map((problem) => `${path.basename(dir)}: ${problem}`)
}

function problemsInReadme(skills, repo) {
	const readme = path.join(repo, 'README.md')
	if (!fs.existsSync(readme)) return []
	const links = linksIn(readme)
	const pathInRepo = (dir) => `/${path.relative(repo, dir).replaceAll(path.sep, '/')}/SKILL.md`
	// By the text, not the file it leads to, so that a row may link the skill's page on GitHub.
	const isLinked = (dir) => links.some(({ written }) => `/${unescape(written)}`.includes(pathInRepo(dir)))
	return [
		...skills.filter((dir) => !isLinked(dir)).map((dir) => `${path.basename(dir)}: no row in README.md; add one that links its SKILL.md`),
		...links.filter(leadsNowhere).map(({ written }) => `README.md points at ${written}, which does not exist`),
	]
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
export function hookCommand({ repo, platform }, script = UPDATE.script) {
	const file = pathsOf(platform).join(repo, ...script.split('/'))
	const portable = platform === 'win32' ? file.replaceAll('\\', '/') : file
	return `node "${portable.replace(/[\\"$`]/g, '\\$&')}" ${HOOK_MARKER}`
}

function replaceOurHooks(file, hooks, place) {
	const settings = readSettings(file)
	if (!settings) return false

	const byEvent = Object.fromEntries(
		Object.entries(settings.hooks ?? {}).map(([event, groups]) => [event, groups.map(withoutOurHook).filter((group) => group !== null)]),
	)
	for (const { event, matcher, script, timeout, ...rest } of hooks) {
		const handler = { type: 'command', ...rest, command: hookCommand(place, script), timeout }
		;(byEvent[event] ??= []).push(matcher ? { matcher, hooks: [handler] } : { hooks: [handler] })
	}
	const kept = Object.entries(byEvent).filter(([event, groups]) => groups.length || settings.hooks[event]?.length === 0)
	if (kept.length) settings.hooks = Object.fromEntries(kept)
	else delete settings.hooks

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
		warn(`${file} is not valid JSON, so the hooks were left as they were`)
		return null
	}
	const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
	if (isObject(settings) && isObject(settings.hooks ?? {}) && Object.values(settings.hooks ?? {}).every(Array.isArray)) return settings
	warn(`${file} has an unexpected shape, so the hooks were left as they were`)
	return null
}

function withoutOurHook(group) {
	if (!Array.isArray(group?.hooks)) return group
	const hooks = group.hooks.filter((hook) => !String(hook?.command).trimEnd().endsWith(HOOK_MARKER))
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
