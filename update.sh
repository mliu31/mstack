#!/usr/bin/env bash
# Session-start hook for Claude Code and Codex, registered by install.sh. Fast-forwards this
# checkout to origin/main and reruns the installer when it was behind. Prints one line only when
# something happened or could not happen, and that line goes into the session's context.
# Never blocks a session: every path exits 0.

# The body is a function so bash parses all of it before the merge can replace this file.
main() {
	local repo behind branch
	repo="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)" || return 0
	cd "$repo" || return 0

	# No prompts and a short connect timeout: a session start must not hang on a passphrase.
	export GIT_TERMINAL_PROMPT=0
	export GIT_SSH_COMMAND="${GIT_SSH_COMMAND:-ssh} -o BatchMode=yes -o ConnectTimeout=5"
	if ! git fetch --quiet origin main 2>/dev/null; then
		echo "mstack: could not reach origin, so the update check was skipped."
		return 0
	fi

	behind="$(git rev-list --count HEAD..origin/main 2>/dev/null)" || return 0
	[ "${behind:-0}" -gt 0 ] || return 0

	branch="$(git symbolic-ref --quiet --short HEAD || echo 'a detached commit')"
	if [ "$branch" != main ]; then
		echo "mstack: origin/main is $behind commits ahead of this checkout, which is on $branch. Not updated."
		return 0
	fi
	if ! git merge --ff-only --quiet origin/main 2>/dev/null; then
		echo "mstack: $behind commits behind origin/main, and local commits or edits block a fast-forward. Not updated."
		return 0
	fi
	if bash "$repo/install.sh" >/dev/null 2>&1; then
		echo "mstack: pulled $behind commits from origin/main and reinstalled."
	else
		echo "mstack: pulled $behind commits from origin/main, but install.sh failed. Run it to see why."
	fi
}

main
exit 0
