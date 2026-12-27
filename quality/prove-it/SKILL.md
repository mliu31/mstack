---
name: prove-it
description: "Proves a code change works on the real app: builds and launches it, drives each changed behavior the way a user would, then has a fresh adversary try to break it. Returns PASS, PARTIAL, or FAIL with evidence, and keeps a per-app feature map of how to run and reach everything. Use after any significant code change before calling it done, and for /prove-it, 'test it', 'make sure it works', 'does it actually work'. Not for review without running the app (interrogate) or a one-line config tweak a single command settles."
argument-hint: "[what changed, or blank for the current diff]"
read-only: false
---

# Prove it

**No claim of done without fresh evidence from the real app.** Tests and type checks support a verdict. They never make one. Words like "should", "seems", and "probably" mean you haven't checked.

prove-it reports. It doesn't fix. The workflow that called it fixes what failed and runs it again.

## 1. Load the feature map

Run `node ~/.claude/skills/mstack/scripts/hooks.mjs paths` in the repo. `featureMap` is the map, a JSON file, and the scripts that drive the app are in `drives/` under `folder`. The map has four lists:

- `launch`: how to build, start, and sign in, one fact or command each. Use test accounts from the repo's seed files, never secrets.
- `baseFailures`: each `test` that already fails on this machine without the change, and its `cause`, so no run has to prove that again.
- `features`: each has a `name`, how to `reach` it, the `steps` that prove it, its `blindSpots`, the `code` files it covers, and the date it `lastPassed`.
- `history`: one entry per run, with its `date`, `verdict`, and a `note` on what was and wasn't covered.

If there's no map, find the recipe in the README, `package.json`, `Makefile`, or `.claude/launch.json`. Write the map in step 7.

## 2. Inventory the claims

From the diff and the request, list each claim you will make ("saving a draft keeps it after reload"). Give each one a check and the evidence it expects. Add at least two off-happy-path checks, and the neighboring features the diff touches. For a bug fix, the first check is the original symptom.

## 3. Launch and smoke

Build and start from a clean state using the recipe: `preview_start` when `.claude/launch.json` has an entry for it, otherwise a background `Bash` command. A failed build is FAIL. Before testing the change, confirm the basic path works, so you don't blame the change for an app that was already broken.

## 4. Drive the happy path

Drive each claim through its real surface with real input: click and type in the browser pane, run the CLI, send the HTTP request. Raw HTTP is fine for input the UI can't send. Setting state through JavaScript in the page is setup and never counts as proof. Check a visual claim by what is drawn, a screenshot or the computed style: an attribute or class you set proves only that you set it. Check the output and the effect that lasts, like the row written, the file saved, or the state after a reload. Watch console, server logs, and network errors the whole time. Keep output files in the scratchpad and note every screenshot's path.

## 5. Attack it with a fresh adversary

You grade your own work too kindly. Spawn one `general-purpose` subagent that has not seen this conversation. Give it the diff, the inventory, and the map's launch recipe, with this brief. If the app keeps state in memory or in a shared database, have it start its own instance on another port so its attacks don't touch your data.

> Break this change through the real app. Try empty, one, and many; values at their real limits (column sizes, validators, max lengths); bad input that breaks one rule while keeping the rest valid; double submits and rapid repeats; refresh, back, or restart mid-flow; stale state; the features next to the change. Use only test data, never real accounts or production. For each failure give the exact steps, what happened, and what should have. Report what you tried that held, too. Leave out anything you didn't run.

Rerun each failure it reports yourself. A failure that reproduces counts, and you can't argue it away. When the change touches auth, payments, data that can be lost, or many files, use **interrogate** instead of one adversary.

## 6. Verdict

- **PASS**: every claim has fresh evidence and the adversary's failures didn't reproduce.
- **PARTIAL**: something blocked a check (sign-in, an outside service, a native dialog the tools can't see). Name what wasn't covered.
- **FAIL**: any claim failed, or any adversary failure reproduced.

Record it: `node ~/.claude/skills/mstack/scripts/hooks.mjs verdict PASS`, or `PARTIAL` or `FAIL`. After a code change with no verdict recorded, a hook stops the turn from ending, once.

## 7. Update the map and clean up

Add to the map what you learned: a new feature, a better way to reach one, a blind spot, a test that fails on the untouched base and its cause, today's date in `lastPassed`, and one `history` entry for this run. Make the change with Edit or Write: a hook refuses one that breaks the map's shape, loses a step, or changes history. Change a step only when it failed, by moving its old text to the feature's `retired` list with a `why`. Keep a script that drives the app in `drives/`. Stop the servers you started.

**Reply:** the verdict first, then a table of claim, check, evidence (command and output, or screenshot path), and result. Then the root cause of each failure, what the adversary tried that held, what wasn't covered, and any map change.
