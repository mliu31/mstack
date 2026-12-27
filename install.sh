#!/usr/bin/env bash
# install.ps1 for macOS and Linux: links every skill into ~/.claude/skills, and into
# ~/.agents/skills when Codex is on this machine, copies agents/ into ~/.claude/agents, writes the
# global rule, and registers update.sh as a session-start hook in both. Rerun after adding,
# renaming, or removing a skill, or editing an agent. Pass --uninstall to remove everything this
# script installed.
# Works with the bash 3.2 that ships with macOS.
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
agents_dst="$HOME/.claude/agents"
rules_file="$HOME/.claude/rules/mstack.md"
codex_home="${CODEX_HOME:-$HOME/.codex}"

# Where each harness looks for skills, and the file that holds its hooks. Codex is included only
# when its home folder exists.
skills_dsts=("$HOME/.claude/skills")
hook_files=("$HOME/.claude/settings.json")
if [ -d "$codex_home" ]; then
	skills_dsts+=("$HOME/.agents/skills")
	hook_files+=("$codex_home/hooks.json")
fi

# Adds, or with "remove" deletes, the session-start hook that runs update.sh. Every other key in
# the file is kept. The trailing "# mstack-update" marks the hook as ours.
set_update_hook() {
	local file="$1" action="$2"
	[ "$action" = add ] || [ -f "$file" ] || return 0
	if ! command -v python3 >/dev/null 2>&1; then
		echo "WARNING: python3 not found, so the update hook in $file was left as it was" >&2
		return 0
	fi
	python3 - "$file" "$action" "$repo/update.sh" <<'PY'
import json, os, shlex, sys

path, action, script = sys.argv[1:4]
marker = "# mstack-update"
try:
    with open(path) as f:
        settings = json.load(f)
except FileNotFoundError:
    settings = {}
except ValueError:
    sys.exit("WARNING: %s is not valid JSON, so the update hook was left as it was" % path)
if not isinstance(settings, dict) or not isinstance(settings.get("hooks", {}), dict):
    sys.exit("WARNING: %s has an unexpected shape, so the update hook was left as it was" % path)

groups = settings.get("hooks", {}).get("SessionStart", [])
kept = []
for group in groups:
    if isinstance(group, dict) and isinstance(group.get("hooks"), list):
        ours = [h for h in group["hooks"] if isinstance(h, dict) and marker in str(h.get("command", ""))]
        if ours:
            group = dict(group, hooks=[h for h in group["hooks"] if h not in ours])
            if not group["hooks"]:
                continue
    kept.append(group)
if action == "add":
    quoted = shlex.quote(script)
    command = "[ ! -f %s ] || bash %s %s" % (quoted, quoted, marker)
    kept.append({"matcher": "startup|resume", "hooks": [{"type": "command", "command": command, "timeout": 30}]})

if kept:
    settings.setdefault("hooks", {})["SessionStart"] = kept
elif "hooks" in settings:
    settings["hooks"].pop("SessionStart", None)
    if not settings["hooks"]:
        del settings["hooks"]
if not settings and action != "add":
    os.remove(path)
    sys.exit(0)
os.makedirs(os.path.dirname(path), exist_ok=True)
with open(path + ".tmp", "w") as f:
    json.dump(settings, f, indent=2)
    f.write("\n")
os.replace(path + ".tmp", path)
PY
}

is_our_link() {
	[ -L "$1" ] || return 1
	case "$(readlink "$1")" in "$repo"/*) return 0 ;; *) return 1 ;; esac
}

uninstall=false
case "${1:-}" in
	'') ;;
	--uninstall) uninstall=true ;;
	*) echo "usage: install.sh [--uninstall]" >&2; exit 2 ;;
esac

# Remove our links whose skill was moved, renamed, or deleted (or all of them on --uninstall).
for skills_dst in "${skills_dsts[@]}"; do
	mkdir -p "$skills_dst"
	for link in "$skills_dst"/*; do
		if is_our_link "$link" && { $uninstall || [ ! -f "$link/SKILL.md" ]; }; then
			rm "$link"
			echo "removed  $link"
		fi
	done
done

if $uninstall; then
	rm -f "$rules_file"
	for hook_file in "${hook_files[@]}"; do set_update_hook "$hook_file" remove || true; done
	for agent in "$repo"/agents/*.md; do rm -f "$agents_dst/$(basename "$agent")"; done
	echo 'mstack uninstalled.'
	exit 0
fi

# A skill is a folder with a SKILL.md, either at the repo root or one level down in a category
# folder. Dot folders and yours/ are skipped.
skills=()
for top in "$repo"/*/; do
	top="${top%/}"
	[ "$(basename "$top")" = yours ] && continue
	if [ -f "$top/SKILL.md" ]; then
		skills+=("$top")
	else
		for dir in "$top"/*/; do
			if [ -f "${dir}SKILL.md" ]; then skills+=("${dir%/}"); fi
		done
	fi
done

problems=0
problem() { echo "WARNING: $1" >&2; problems=1; }

duplicates="$(for dir in "${skills[@]}"; do basename "$dir"; done | sort | uniq -d)"
[ -z "$duplicates" ] || problem "duplicate skill names: $duplicates"

for dir in "${skills[@]}"; do
	name="$(basename "$dir")"
	front="$(awk '{ sub(/\r$/, "") } NR == 1 { if ($0 != "---") exit; next } $0 == "---" { closed = 1; exit } { body = body $0 "\n" } END { if (closed) printf "%s", body }' "$dir/SKILL.md")"
	[ -n "$front" ] || { problem "$name: no frontmatter"; continue; }
	found="$(printf '%s\n' "$front" | sed -n 's/^name:[[:space:]]*//p' | sed 's/[[:space:]]*$//')"
	[ "$found" = "$name" ] || problem "$name: frontmatter name '$found' does not match folder"
	printf '%s\n' "$front" | grep -qE '^read-only: (true|false)[[:space:]]*$' || problem "$name: needs read-only: true or false"
	desc="$(printf '%s\n' "$front" | sed -n 's/^description:[[:space:]]*//p' | sed 's/[[:space:]]*$//')"
	[ -n "$desc" ] || problem "$name: no description"
	# An unescaped " inside a "..." description breaks the YAML, and Claude Code then silently drops all frontmatter.
	stale="$(grep -rlF '~/mstack' "$dir" 2>/dev/null || true)"
	[ -z "$stale" ] || problem "$name: hardcodes ~/mstack; point at the repo path in ~/.claude/rules/mstack.md instead: $stale"
	case "$desc" in
		\"*) printf '%s\n' "$desc" | grep -qE '^"([^"\\]|\\.)*"$' || problem "$name: description has an unescaped double quote; use single quotes inside it" ;;
	esac
done
[ "$problems" -eq 0 ] || { echo 'Fix the problems above, then rerun.' >&2; exit 1; }

for skills_dst in "${skills_dsts[@]}"; do
	linked=0
	for dir in "${skills[@]}"; do
		dst="$skills_dst/$(basename "$dir")"
		if is_our_link "$dst"; then
			rm "$dst"
		elif [ -e "$dst" ] || [ -L "$dst" ]; then
			echo "WARNING: skipped  $(basename "$dir"): $dst exists and is not an mstack link" >&2
			continue
		fi
		ln -s "$dir" "$dst"
		linked=$((linked + 1))
	done
	echo "linked $linked skills into $skills_dst"
done

mkdir -p "$agents_dst" "$(dirname "$rules_file")"
cp "$repo"/agents/*.md "$agents_dst/"

# Global rule so every session knows how mstack skills call each other and how skills get changed.
cat > "$rules_file" <<EOF
# mstack

- mstack skills are installed at \`~/.claude/skills/<name>/\` as links into the mstack repo at \`$repo/<category>/<name>/\`. When a skill says to run the **name** skill, read \`~/.claude/skills/<name>/SKILL.md\` in full and follow it.
- Before creating, editing, renaming, or deleting any skill (a SKILL.md or the files beside it, in mstack or anywhere else), read and follow the **author-skill** skill. Edit mstack skills at their source in the repo, then rerun \`$repo/install.sh\` if a skill was added, renamed, moved, or removed.
EOF

for hook_file in "${hook_files[@]}"; do
	if set_update_hook "$hook_file" add; then echo "hooked update.sh into $hook_file"; fi
done

echo "copied agents into $agents_dst"
echo "wrote  $rules_file"
