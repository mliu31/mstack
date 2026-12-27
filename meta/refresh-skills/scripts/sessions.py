#!/usr/bin/env python3
"""Rank agent sessions by token burn across harnesses, or digest one into a compact transcript.

  sessions.py list [--since ISO | --days N]         one TSV row per session, costliest first
  sessions.py digest PATH [--turn N | --grep TEXT]  the session as stretches: a human message plus the work up to the next

Tokens are every token sent or produced across a stretch's API calls, cached or not. Times are local.

Standard library only. Runs on Python 3.8+.
"""
import argparse
import glob
import json
import os
import re
import sys
import time
from datetime import datetime

HOME = os.path.expanduser("~")
CLAUDE = os.environ.get("CLAUDE_CONFIG_DIR", os.path.join(HOME, ".claude"))
CODEX = os.environ.get("CODEX_HOME", os.path.join(HOME, ".codex"))

# One entry per place a harness keeps transcripts. To cover a new harness, add its glob here and a
# parser that returns (meta, events) in the shape parse_claude does.
ROOTS = [
    ("claude-code", os.path.join(CLAUDE, "projects", "*", "*.jsonl")),
    ("codex", os.path.join(CODEX, "sessions", "**", "rollout-*.jsonl")),
    ("codex", os.path.join(CODEX, "archived_sessions", "**", "rollout-*.jsonl")),
]

# Folders of harnesses this script cannot read yet. `list` reports the ones that exist.
UNCOVERED = [".cursor", ".gemini", ".local/share/opencode", ".factory", ".continue", ".config/goose", ".copilot", ".amp"]

REMINDER = re.compile(r"<system-reminder>.*?</system-reminder>", re.S)
COMMAND = re.compile(r"<command-name>(/?[\w:-]+)</command-name>(?:.*?<command-args>(.*?)</command-args>)?", re.S)
SKILL_PATH = re.compile(r"skills/([\w-]+)/SKILL\.md|playbooks/([\w-]+)\.md")
HARNESS_NOISE = ("<local-command", "<task-notification>", "<command-message>")
REJECTED = "doesn't want to proceed with this tool use"
CODEX_FAILED = re.compile(r'"exit_code":\s*-?[1-9]|^Exit code: -?[1-9]|exited with code -?[1-9]', re.M)
BIG_RESULT = 10000  # characters; a tool result this size is worth showing as a token sink


def read_lines(path):
    with open(path, errors="replace") as f:
        for line in f:
            try:
                row = json.loads(line)
            except ValueError:
                continue
            if isinstance(row, dict):
                yield row


def text_of(content):
    if isinstance(content, str):
        return content
    if not isinstance(content, list):
        return "" if content is None else json.dumps(content)
    parts = []
    for block in content:
        if isinstance(block, str):
            parts.append(block)
        elif isinstance(block, dict) and block.get("type") in ("text", "input_text", "output_text"):
            parts.append(block.get("text") or "")
    return "\n".join(parts)


def parse_claude(path, sidechain=False):
    meta = {"id": os.path.basename(path)[:-len(".jsonl")]}
    events, calls = [], {}
    for row in read_lines(path):
        kind = row.get("type")
        if kind == "custom-title":
            meta["title"] = row.get("customTitle")
        elif kind == "cost-state":
            meta["usd"] = row.get("totalCostUSD")
        if bool(row.get("isSidechain")) != sidechain:
            continue
        if kind == "system" and row.get("subtype") == "voice_call_talk":
            # Speech from a voice call beside the session. Unchecked, and it can include bystanders.
            said = str(row.get("content") or "").split("]\n", 1)[-1].strip()
            if said.startswith("User (voice):"):
                events.append({"k": "voice", "text": said[len("User (voice):"):].strip()})
        if kind not in ("user", "assistant"):
            continue
        if row.get("cwd"):
            meta.setdefault("cwd", row["cwd"])
        message = row.get("message") or {}
        content = message.get("content")
        blocks = content if isinstance(content, list) else [{"type": "text", "text": content or ""}]
        blocks = [b for b in blocks if isinstance(b, dict)]
        if kind == "assistant":
            usage = message.get("usage")
            if usage:
                # One API response is stored as several rows, one per content block, sharing an id.
                key = message.get("id") or row.get("uuid")
                call = calls.get(key)
                if call is None:
                    call = calls[key] = {"k": "call", "ctx": 0, "out": 0}
                    events.append(call)
                ctx = sum(usage.get(f) or 0 for f in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
                call["ctx"] = max(call["ctx"], ctx)
                call["out"] = max(call["out"], usage.get("output_tokens") or 0)
            for block in blocks:
                if block.get("type") == "text" and (block.get("text") or "").strip():
                    events.append({"k": "say", "text": block["text"]})
                elif block.get("type") == "tool_use":
                    events.append({"k": "tool", "name": block.get("name") or "?", "input": block.get("input")})
            continue
        results = [b for b in blocks if b.get("type") == "tool_result"]
        if results:
            for block in results:
                body = text_of(block.get("content"))
                events.append({"k": "result", "err": bool(block.get("is_error")), "text": body})
                if REJECTED in body:
                    events.append({"k": "stop"})
            continue
        if row.get("isCompactSummary"):
            events.append({"k": "compact"})
            continue
        text = REMINDER.sub("", text_of(blocks)).strip()
        if text.startswith("[Request interrupted"):
            events.append({"k": "stop"})
            continue
        command = COMMAND.search(text)
        if command:
            text = (command.group(1) + " " + (command.group(2) or "")).strip()
            if not text.startswith("/"):
                text = "/" + text
        elif row.get("isMeta") or not text or text.startswith(HARNESS_NOISE):
            continue
        elif (row.get("origin") or {}).get("kind") not in (None, "human"):
            continue
        events.append({"k": "user", "ts": row.get("timestamp"), "text": text})
    return meta, events


def parse_codex(path):
    meta = {"id": os.path.basename(path)[:-len(".jsonl")]}
    events, last_total = [], None
    for row in read_lines(path):
        payload = row.get("payload")
        if not isinstance(payload, dict):
            continue
        kind, sub = row.get("type"), payload.get("type")
        if kind == "session_meta":
            meta["id"] = payload.get("id") or meta["id"]
            meta["cwd"] = payload.get("cwd")
        elif kind == "compacted":
            events.append({"k": "compact"})
        elif kind == "event_msg" and sub == "token_count":
            info = payload.get("info") or {}
            total = (info.get("total_token_usage") or {}).get("total_tokens")
            usage = info.get("last_token_usage") or {}
            if usage and total != last_total:
                last_total = total
                events.append({"k": "call", "ctx": usage.get("input_tokens") or 0, "out": usage.get("output_tokens") or 0})
        elif kind == "event_msg" and sub == "turn_aborted":
            events.append({"k": "stop"})
        elif kind == "response_item" and sub == "message":
            text = text_of(payload.get("content")).strip()
            if payload.get("role") == "assistant" and text:
                events.append({"k": "say", "text": text})
            elif payload.get("role") == "user" and text and not text.startswith("<"):
                events.append({"k": "user", "ts": row.get("timestamp"), "text": text})
        elif kind == "response_item" and sub in ("function_call", "custom_tool_call", "local_shell_call"):
            raw = payload.get("arguments") or payload.get("input") or payload.get("action")
            try:
                raw = json.loads(raw) if isinstance(raw, str) else raw
            except ValueError:
                pass
            events.append({"k": "tool", "name": payload.get("name") or sub, "input": raw})
        elif kind == "response_item" and sub in ("function_call_output", "custom_tool_call_output"):
            body = payload.get("output")
            body = body if isinstance(body, str) else json.dumps(body)
            events.append({"k": "result", "err": bool(CODEX_FAILED.search(body)), "text": body})
    return meta, events


def parse(path, harness=None):
    if harness is None:
        first = next(read_lines(path), {})
        harness = "codex" if "payload" in first else "claude-code"
    if harness == "codex":
        meta, events = parse_codex(path)
    else:
        meta, events = parse_claude(path, sidechain=os.sep + "subagents" + os.sep in path)
    meta["harness"] = harness
    return meta, events


def subagents(path):
    """(tokens, path) for each subagent of a Claude Code session. They live beside its transcript."""
    found = []
    for sub in glob.glob(os.path.join(path[:-len(".jsonl")], "subagents", "*.jsonl")):
        _, events = parse_claude(sub, sidechain=True)
        found.append((tally(events)["tokens"], sub))
    return sorted(found, reverse=True)


def stretches(events):
    """Split a session at each human message. Stretch 0 is whatever came before the first one."""
    out = [{"user": None, "ts": None, "events": []}]
    for event in events:
        if event["k"] == "user":
            out.append({"user": event["text"], "ts": event["ts"], "events": []})
        else:
            out[-1]["events"].append(event)
    return out


def tally(events):
    calls = [e for e in events if e["k"] == "call"]
    ctx, out = sum(e["ctx"] for e in calls), sum(e["out"] for e in calls)
    return {
        "calls": len(calls),
        "out": out,
        "tokens": ctx + out,
        "per_call": ctx // len(calls) if calls else 0,
        "errors": sum(1 for e in events if e["k"] == "result" and e["err"]),
        "stops": sum(1 for e in events if e["k"] == "stop"),
        "compactions": sum(1 for e in events if e["k"] == "compact"),
    }


def skills_touched(events):
    found = set()
    for event in events:
        if event["k"] == "user" and event["text"].startswith("/"):
            found.add(event["text"].split()[0])
        elif event["k"] == "tool":
            if event["name"] == "Skill" and isinstance(event["input"], dict):
                found.add("/" + str(event["input"].get("skill")))
            for skill, playbook in SKILL_PATH.findall(json.dumps(event["input"])):
                found.add(skill or "playbook:" + playbook)
    return sorted(found)


def human(n):
    for size, unit in ((1e6, "M"), (1e3, "k")):
        if n >= size:
            return "%.1f%s" % (n / size, unit)
    return str(int(n))


def clip(text, limit):
    text = " ".join(str(text).split())
    return text if len(text) <= limit else "%s ...[+%d chars]" % (text[:limit], len(text) - limit)


def local(stamp):
    try:
        return datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone().strftime("%Y-%m-%d %H:%M")
    except (AttributeError, ValueError):
        return str(stamp or "")[:16]


def brief(tool_input):
    if isinstance(tool_input, dict):
        if tool_input.get("prompt") and tool_input.get("description"):
            return "[%s %s] %s: %s" % (tool_input.get("subagent_type") or "agent", tool_input.get("model") or "default model",
                                       tool_input["description"], tool_input["prompt"])
        for key in ("command", "cmd", "file_path", "path", "pattern", "skill", "description", "query", "url", "prompt"):
            value = tool_input.get(key)
            if value:
                return " ".join(map(str, value)) if isinstance(value, list) else str(value)
        return json.dumps(tool_input)
    return "" if tool_input is None else str(tool_input)


def since_seconds(args):
    if args.since:
        stamp = datetime.fromisoformat(args.since.strip().replace("Z", "+00:00"))
        return stamp.timestamp()
    return time.time() - args.days * 86400


def cmd_list(args):
    cutoff = since_seconds(args)
    rows, counts, top, starts = [], {}, [], {}
    for harness, pattern in ROOTS:
        counts.setdefault(harness, 0)
        for path in glob.glob(pattern, recursive=True):
            modified = os.path.getmtime(path)
            if modified < cutoff:
                continue
            meta, events = parse(path, harness)
            total = tally(events)
            if not total["calls"]:
                continue
            counts[harness] += 1
            below = sum(tokens for tokens, _ in subagents(path)) if harness == "claude-code" else 0
            parts = stretches(events)
            humans = [part["user"] for part in parts[1:]]
            for number, part in enumerate(parts):
                top.append((tally(part["events"])["tokens"], meta["id"][:8], number))
            if len(parts) > 1:
                starts.setdefault((parts[1]["ts"], parts[1]["user"]), []).append(meta["id"][:8])
            rows.append((total["tokens"] + below, [
                harness,
                meta["id"][:8],
                time.strftime("%Y-%m-%d %H:%M", time.localtime(modified)),
                human(total["tokens"] + below),
                human(below),
                len(humans),
                total["calls"],
                total["errors"],
                total["stops"],
                total["compactions"],
                ",".join(skills_touched(events)) or "-",
                clip(meta.get("title") or (humans[0] if humans else "-"), 70),
                path,
            ]))
    print("# window: since %s local time" % time.strftime("%Y-%m-%d %H:%M", time.localtime(cutoff)))
    for harness, count in counts.items():
        places = ", ".join(pattern for name, pattern in ROOTS if name == harness)
        print("# %s: %d sessions (%s)" % (harness, count, places))
    for folder in UNCOVERED:
        if os.path.exists(os.path.join(HOME, folder)):
            print("# not covered: ~/%s exists and this script cannot read it" % folder)
    print("# costliest stretches: " + ", ".join("%s U%d %s" % (sid, number, human(tokens)) for tokens, sid, number in sorted(top, reverse=True)[:5]))
    for ids in starts.values():
        if len(ids) > 1:
            print("# shared history: %s open with the same message, so they are a fork and its parent" % " and ".join(ids))
    print("\t".join(["harness", "id", "modified", "tokens", "of_which_subagents", "human_turns", "api_calls",
                     "tool_errors", "stops", "compactions", "commands_skills_playbooks", "title", "path"]))
    for _, row in sorted(rows, key=lambda r: -r[0]):
        print("\t".join(map(str, row)))


def event_text(event):
    if event["k"] == "tool":
        return "%s %s" % (event["name"], brief(event["input"]))
    return event.get("text") or ""


def cmd_grep(parts, needle):
    """Print each place the text occurs, with the stretch it is in and 200 characters either side."""
    needle, shown = needle.lower(), 0
    for number, part in enumerate(parts):
        for kind, text in [("human", part["user"] or "")] + [(e["k"], event_text(e)) for e in part["events"]]:
            flat = " ".join(text.split())
            at = flat.lower().find(needle)
            while at != -1 and shown < 30:
                shown += 1
                print("U%d %s: ...%s..." % (number, kind, flat[max(0, at - 200):at + len(needle) + 200]))
                at = flat.lower().find(needle, at + len(needle))
    if not shown:
        sys.exit("no match")


def cmd_digest(args):
    if not os.path.isfile(args.path):
        sys.exit("no such transcript: %s" % args.path)
    meta, events = parse(args.path)
    parts = stretches(events)
    if args.grep:
        return cmd_grep(parts, args.grep)
    if args.turn is not None and not 0 <= args.turn < len(parts):
        sys.exit("no stretch U%d: this session has U0 to U%d" % (args.turn, len(parts) - 1))
    total = tally(events)
    wide = 8 if args.turn is not None else 1
    print("# %s %s | %s | cwd %s" % (meta["harness"], meta["id"], meta.get("title") or "untitled", meta.get("cwd") or "?"))
    print("# %d human turns, %d API calls, %s tokens, %d tool errors, %d stops, %d compactions" % (
        len(parts) - 1, total["calls"], human(total["tokens"]), total["errors"], total["stops"], total["compactions"]))
    costs = [tally(part["events"])["tokens"] for part in parts]
    ranked = [i for i in sorted(range(len(parts)), key=lambda i: -costs[i]) if costs[i]][:5]
    print("# costliest stretches: " + ", ".join("U%d %s" % (i, human(costs[i])) for i in ranked))
    below = subagents(args.path) if meta["harness"] == "claude-code" else []
    if below:
        print("# %d subagents spent %s tokens on top of that. Each has its own transcript to digest:" % (len(below), human(sum(t for t, _ in below))))
        for tokens, path in below[:20]:
            print("#   %s %s" % (human(tokens), path))
    print("# Tokens are every token sent or produced across the stretch's API calls, cached or not. Times are local.")
    print("# '->' a tool call, '!!' a failed call's result, '<-' a large result, '(voice)' unchecked speech from a call, which can include bystanders.")
    for number, part in enumerate(parts):
        if args.turn is not None and number != args.turn:
            continue
        if number == 0 and not part["events"]:
            continue
        cost = tally(part["events"])
        print("\n## U%d %s | %d API calls | %s tokens, %s per call | %d errors | %d stops" % (
            number, local(part["ts"]), cost["calls"], human(cost["tokens"]), human(cost["per_call"]), cost["errors"], cost["stops"]))
        print("> " + (clip(part["user"], 1500 * wide) if part["user"] is not None else "(before the first human message)"))
        for event in part["events"]:
            if event["k"] == "say":
                print("A: " + clip(event["text"], 300 * wide))
            elif event["k"] == "voice":
                print("(voice) " + clip(event["text"], 400 * wide))
            elif event["k"] == "tool":
                print("  -> %s: %s" % (event["name"], clip(brief(event["input"]), 160 * wide)))
            elif event["k"] == "result" and event["err"]:
                print("  !! " + clip(event["text"], 300 * wide))
            elif event["k"] == "result" and len(event["text"]) >= BIG_RESULT:
                print("  <- %s chars" % human(len(event["text"])))
            elif event["k"] == "stop":
                print("  [the user interrupted or rejected a tool call]")
            elif event["k"] == "compact":
                print("  [context compacted]")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    lister = commands.add_parser("list")
    lister.add_argument("--since", help="ISO 8601 time; only sessions modified after it")
    lister.add_argument("--days", type=float, default=7, help="window when --since is not given (default 7)")
    lister.set_defaults(run=cmd_list)
    digester = commands.add_parser("digest")
    digester.add_argument("path")
    digester.add_argument("--turn", type=int, help="print only this stretch, at 8x the detail")
    digester.add_argument("--grep", help="print only the places this text occurs, with context")
    digester.set_defaults(run=cmd_digest)
    args = parser.parse_args()
    try:
        args.run(args)
    except BrokenPipeError:
        sys.exit(0)


if __name__ == "__main__":
    main()
