# Installs mstack: links every <category>/<name>/ skill folder in this repo flat into
# ~/.claude/skills/<name> as a directory junction, so edits here are live at once. Rerun after
# adding, renaming, or removing a skill. Agents in agents/ are copied to ~/.claude/agents, so rerun
# after editing one too. Pass -Uninstall to remove everything this script installed.
param([switch]$Uninstall)

$ErrorActionPreference = 'Stop'
$repo = $PSScriptRoot
$skillsDst = Join-Path $HOME '.claude\skills'
$rulesFile = Join-Path $HOME '.claude\rules\mstack.md'
$agentsDst = Join-Path $HOME '.claude\agents'
$agents = @(Get-ChildItem -LiteralPath (Join-Path $repo 'agents') -Filter '*.md' -File)

function Test-OurLink($path) {
	$item = Get-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
	if (-not $item -or $item.LinkType -ne 'Junction') { return $false }
	$target = @($item.Target)[0]
	return $target -and $target.StartsWith($repo, [StringComparison]::OrdinalIgnoreCase)
}

New-Item -ItemType Directory -Force -Path $skillsDst | Out-Null

# Remove our links whose skill was moved, renamed, or deleted (or all of them on -Uninstall).
foreach ($link in Get-ChildItem -LiteralPath $skillsDst -Force -Directory) {
	if (Test-OurLink $link.FullName) {
		$target = @((Get-Item -LiteralPath $link.FullName -Force).Target)[0]
		if ($Uninstall -or -not (Test-Path -LiteralPath (Join-Path $target 'SKILL.md'))) {
			[IO.Directory]::Delete($link.FullName)  # removes the junction only, never its target
			Write-Host "removed  $($link.Name)"
		}
	}
}

if ($Uninstall) {
	Remove-Item -LiteralPath $rulesFile -Force -ErrorAction SilentlyContinue
	foreach ($agent in $agents) { Remove-Item -LiteralPath (Join-Path $agentsDst $agent.Name) -Force -ErrorAction SilentlyContinue }
	Write-Host 'mstack uninstalled.'
	return
}

# A skill is a folder with a SKILL.md, either at the repo root (like mstack) or one level down
# in a category folder (<category>/<name>/). Dot folders and yours/ (private, gitignored) are skipped.
$isSkill = { Test-Path -LiteralPath (Join-Path $_.FullName 'SKILL.md') }
$top = Get-ChildItem -LiteralPath $repo -Directory | Where-Object { -not $_.Name.StartsWith('.') -and $_.Name -ne 'yours' }
$skills = @($top | Where-Object $isSkill) + @($top | Where-Object { -not (& $isSkill) } |
	ForEach-Object { Get-ChildItem -LiteralPath $_.FullName -Directory } | Where-Object $isSkill)

$problems = @()
foreach ($group in $skills | Group-Object Name | Where-Object Count -gt 1) {
	$problems += "duplicate skill name '$($group.Name)': $($group.Group.FullName -join ', ')"
}
foreach ($dir in $skills) {
	$text = Get-Content -LiteralPath (Join-Path $dir.FullName 'SKILL.md') -Raw -Encoding UTF8
	if ($text -notmatch '(?s)^---\r?\n(.*?)\r?\n---') { $problems += "$($dir.Name): no frontmatter"; continue }
	$front = $Matches[1]
	if ($front -notmatch '(?m)^name:\s*(\S+)\s*$') { $problems += "$($dir.Name): no name"; continue }
	if ($Matches[1] -ne $dir.Name) { $problems += "$($dir.Name): frontmatter name '$($Matches[1])' does not match folder" }
	if ($front -notmatch '(?m)^read-only: (true|false)\s*$') { $problems += "$($dir.Name): needs read-only: true or false" }
	if ($front -notmatch '(?m)^description:\s*(.*)$') { $problems += "$($dir.Name): no description"; continue }
	# An unescaped " inside a "..." description breaks the YAML, and Claude Code then silently drops all frontmatter.
	$desc = $Matches[1].Trim()
	if ($desc.StartsWith('"') -and ($desc.Length -lt 2 -or -not $desc.EndsWith('"') -or $desc.Substring(1, $desc.Length - 2) -match '(?<!\\)"')) {
		$problems += "$($dir.Name): description has an unescaped double quote; use single quotes inside it"
	}
}
if ($problems) { $problems | ForEach-Object { Write-Warning $_ }; throw 'Fix the problems above, then rerun.' }

$linked = 0
foreach ($dir in $skills) {
	$dst = Join-Path $skillsDst $dir.Name
	if (Test-Path -LiteralPath $dst) {
		if (-not (Test-OurLink $dst)) { Write-Warning "skipped  $($dir.Name): $dst exists and is not an mstack link"; continue }
		[IO.Directory]::Delete($dst)
	}
	New-Item -ItemType Junction -Path $dst -Target $dir.FullName | Out-Null
	$linked++
}

New-Item -ItemType Directory -Force -Path $agentsDst | Out-Null
foreach ($agent in $agents) { Copy-Item -LiteralPath $agent.FullName -Destination $agentsDst -Force }

# Global rule so every session knows how mstack skills call each other and how skills get changed.
New-Item -ItemType Directory -Force -Path (Split-Path $rulesFile) | Out-Null
@"
# mstack

- mstack skills are installed at ``~/.claude/skills/<name>/`` as links into the mstack repo at ``$repo\<category>\<name>\``. When a skill says to run the **name** skill, read ``~/.claude/skills/<name>/SKILL.md`` in full and follow it.
- Before creating, editing, renaming, or deleting any skill (a SKILL.md or the files beside it, in mstack or anywhere else), read and follow the **author-skill** skill. Edit mstack skills at their source in the repo, then rerun ``$repo\install.ps1`` if a skill was added, renamed, moved, or removed.
"@ | Set-Content -LiteralPath $rulesFile -Encoding UTF8

Write-Host "linked $linked skills into $skillsDst"
Write-Host "copied $($agents.Count) agents into $agentsDst"
Write-Host "wrote  $rulesFile"
