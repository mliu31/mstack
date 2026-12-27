#!/usr/bin/env bash
# install.ps1 for macOS and Linux: links every skill into ~/.claude/skills, copies agents/ into
# ~/.claude/agents, and writes the global rule. Rerun after adding, renaming, or removing a skill,
# or editing an agent. Pass --uninstall to remove everything this script installed.
# Works with the bash 3.2 that ships with macOS.
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
skills_dst="$HOME/.claude/skills"
agents_dst="$HOME/.claude/agents"
rules_file="$HOME/.claude/rules/mstack.md"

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

mkdir -p "$skills_dst"

# Remove our links whose skill was moved, renamed, or deleted (or all of them on --uninstall).
for link in "$skills_dst"/*; do
	if is_our_link "$link" && { $uninstall || [ ! -f "$link/SKILL.md" ]; }; then
		rm "$link"
		echo "removed  $(basename "$link")"
	fi
done

if $uninstall; then
	rm -f "$rules_file"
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
	case "$desc" in
		\"*) printf '%s\n' "$desc" | grep -qE '^"([^"\\]|\\.)*"$' || problem "$name: description has an unescaped double quote; use single quotes inside it" ;;
	esac
done
[ "$problems" -eq 0 ] || { echo 'Fix the problems above, then rerun.' >&2; exit 1; }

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

mkdir -p "$agents_dst" "$(dirname "$rules_file")"
cp "$repo"/agents/*.md "$agents_dst/"

# Global rule so every session knows how mstack skills call each other and how skills get changed.
cat > "$rules_file" <<EOF
# mstack

- mstack skills are installed at \`~/.claude/skills/<name>/\` as links into the mstack repo at \`$repo/<category>/<name>/\`. When a skill says to run the **name** skill, read \`~/.claude/skills/<name>/SKILL.md\` in full and follow it.
- Before creating, editing, renaming, or deleting any skill (a SKILL.md or the files beside it, in mstack or anywhere else), read and follow the **author-skill** skill. Edit mstack skills at their source in the repo, then rerun \`$repo/install.sh\` if a skill was added, renamed, moved, or removed.
EOF

echo "linked $linked skills into $skills_dst"
echo "copied agents into $agents_dst"
echo "wrote  $rules_file"
