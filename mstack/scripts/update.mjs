// Claude Code and Codex run this when a session starts. What it prints goes into the session's
// context, and a non-zero exit shows as a hook error.
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const repo = path.resolve(import.meta.dirname, '../..')

const env = {
	...process.env,
	GIT_TERMINAL_PROMPT: '0',
	GIT_SSH_COMMAND: `${process.env.GIT_SSH_COMMAND || 'ssh'} -o BatchMode=yes -o ConnectTimeout=5`,
	// Git for Windows opens a sign-in window of its own, whatever GIT_TERMINAL_PROMPT says.
	GCM_INTERACTIVE: 'never',
}

function git(...args) {
	const { status, stdout } = spawnSync('git', args, { cwd: repo, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
	return { ok: status === 0, output: stdout?.trim() }
}

function update() {
	if (!git('fetch', '--quiet', 'origin', 'main').ok) return 'could not reach origin, so the update check was skipped.'

	const behind = Number(git('rev-list', '--count', 'HEAD..origin/main').output)
	if (!behind) return null

	const branch = git('symbolic-ref', '--quiet', '--short', 'HEAD').output || 'a detached commit'
	if (branch !== 'main') return `origin/main is ${behind} commits ahead of this checkout, which is on ${branch}. Not updated.`

	if (!git('merge', '--ff-only', '--quiet', 'origin/main').ok) {
		return `${behind} commits behind origin/main, and local commits or edits block a fast-forward. Not updated.`
	}
	const installer = spawnSync(process.execPath, [path.join(repo, 'install.mjs')], { stdio: 'ignore' })
	return installer.status === 0
		? `pulled ${behind} commits from origin/main and reinstalled.`
		: `pulled ${behind} commits from origin/main, but install.mjs failed. Run it to see why.`
}

const news = update()
if (news) console.log(`mstack: ${news}`)
