---
name: recall
description: "Rebuild the user's recent working context from their Claude Code history, live repo state, and the shared record (issues, PRs, docs), then hand back a tight current-state brief. Use for /recall, 'recall my work on X', 'what have I been working on', 'where did I leave off', before starting or resuming work."
argument-hint: "[topic] [window, default 7 days]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/recall/SKILL.md"
---

# Recall

**Before work starts or resumes, rebuild the user's recent context and hand back a tight capsule of where things stand and what to do next.**

Read only what the in-scope threads need, then stop.

Context lives in two records. Chat history holds what was done and decided. The shared record (git history, PRs, issues, docs, error trackers) holds what happened around the same code under other names: reported symptoms, fixes that shipped and got reverted.

Transcripts live at `~/.claude/projects/<slug>/<session>.jsonl`. The slug is the workspace path with each `\`, `/`, `:`, and `.` turned into `-` (so `C:\Users\you\proj` becomes `C--Users-you-proj`). Each line is one JSON event. Subagent transcripts sit in `<session>/subagents/`. In the desktop app, the session tools (`list_sessions`, `search_session_transcripts`) are faster than raw files when the session has them.

1. **Route.** Resuming one specific prior chat is **session-pickup**. Turning habits into skills is **personalize** or **reflect**. If the user already gave a full state capsule (paths, branch, the change), use it and skip the mining.
2. **Lock the scope.** Pin the window (default the last 7 days), the topic if named, and the workspace (default the current one; read another project's history only when asked). State the scope back. Never quietly turn "all" into "recent N".
3. **Mine the history.** For more than two chats, spawn parallel subagents (`subagent_type: "Explore"`, `model: "haiku"` or `"sonnet"`), each taking a slice. Tell each to order files by modification time (`ls -t`), grep the topic first, read only matching chats and their relevant parts, and skip the current chat and subagent or test noise. Each returns one block per chat: topic, the user's goal, decisions, open threads, corrections, and artifacts (PRs, branches, files), citing the session id. Raw transcripts stay in the subagents.
4. **Sweep the shared record** whenever the topic names a feature, file, area, or bug. Ask "what's the current state, what has been tried and didn't hold, what is still reported". Null results are findings. Skip a source you can't reach and say so. Skip this step only for pure activity recall ("what did I do this week").
5. **Verify against live state.** Check the surfaced PRs, branches, and files with `git` and `gh`.
6. **Write the brief** to the contract below, through the **unslop** skill.

## Output contract

- **Capsule.** At most 5 bullets: what this work is and where it stands.
- **Threads.** One line each, with exactly one tag: `[merged #N]`, `[open PR #N]`, `[in flight <branch>]`, `[verified, uncommitted]`, `[reverted #N]`, `[planned, not started]`.
- **Problems.** At most 5 recurring ones, including fixes that shipped and were reverted, so the next attempt starts where the last one failed.
- **Next move.** The single most useful next action.

When the brief outgrows a screen, cut detail before cutting threads.
