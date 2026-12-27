---
name: polish
description: Closed-loop UI polish for any app or website. Fix what the user names on one screen or flow, check it on the real app, and run the UI critic until it passes, then hand back once. Use when the user types /polish [screen or flow] [notes].
argument-hint: "[screen or flow] [notes]"
read-only: false
---

# /polish <screen or flow> [notes]

The argument names what to polish (for example "Checkout, after the cart") and may carry the user's notes. Run the whole loop and hand back once, when the critic passes. The one thing to stop and ask about is a real layout choice (step 3).

## 1. Before touching code

- Read the project's `CLAUDE.md` (or `AGENTS.md`). It says where the app runs, whose data to use, the widths to check, the design rules and what the user has settled. Its rules win over anything here. What it doesn't say, work out from the code:
  - **Address:** the project's own dev command. Start it if it isn't running.
  - **Widths:** 1280, 900 and 375.
  - **Design rules:** the app's existing screens and style tokens, and the principles at the end of `~/.claude/skills/mstack/references/ui-critic.md`.
- Check no other session is editing the same files. Shared scripts and stylesheets are the usual clash. Use `mcp__ccd_session_mgmt__list_sessions` and look for one that is working in this folder. If one is, edit nothing, but don't stop: do step 2, prepare the options in step 3 if there is a choice to make, and hand back the list of what you will fix, saying which session you are waiting for.
- Open the flow in the real app in the browser. Find the code behind it.

## 2. Find the problems yourself first

- **Look at the whole screen before the details.** What stands out, and is it what the person came for? What could go?
- **Walk the flow to its end as the person it's for.** Do they get the result they came for? Read the real values, such as names, dates, addresses and amounts. Something missing or wrong there comes before anything about looks.
- Then walk it at each width, in every state: empty, one, many, long text, loading, error, and every step and branch.
- Never send, save, submit, import, refresh or delete anything real. Open forms, read them and close them. For a state that can only be reached by acting, use a stand-in (below). If you can't, list it as not checked.
- Take a screenshot of each screen before you change it. You will compare against these in step 5.

### Stand-ins

A stand-in is a small script you run inside the real app, in the browser's JavaScript tool. It wraps the page's own network calls (`fetch`, and anything else the app writes with), answers every write inside the page, and returns made-up data for the state you want to see. A reload ends it.

- Look in the project's `.claude/stand-ins/` first. Each file's first lines say how to use it and list its scenes.
- When a flow has none, write one there. Block every write, not only the ones you expect, and check that a write really is blocked before you rely on it.
- Put no real personal data in one. If one no longer matches the app, fix it.

## 3. Settle the layout before the details

- If the layout or what stands out should change, and more than one answer is reasonable, show 3–4 labeled variants side by side on one screen, say which you would pick, and wait for the user to choose. Build them as quick throwaway HTML outside the app's code, make them really different from each other, and include one the user didn't ask for. Do this before any critic round, so no polish is spent on a layout they replace.
- If the user's notes or a settled decision already answer it, or only details need work, go on without asking.

## 4. Fix in one batch

- Fix the user's notes and everything you found on this flow together.
- Take away before you add. If removing something solves it, don't restyle it.
- Fix the cause, not the place it showed up. A clamp, a cut or a special case for one name usually hides it.
- Fix every instance of each problem across the app: the same component, icon, word or rule.
- If code can check the rule (a banned character, the letter case of buttons, a missing file), add it to the project's tests instead of relying on the next reviewer to spot it.
- Other problems you notice on other screens are not part of this. List them for the hand-back.

## 5. Verify

- The project's tests must pass if you changed anything they cover.
- Reload and check each fix on the real app at every width, and look at what sits next to it, since a fix often breaks its neighbor. Compare with the screenshots from step 2: only what you meant to change should differ. Zoom in on anything that might be off.
- If a check fails in a way that makes no sense, suspect the check first: a stale page, a leftover stand-in, the wrong width.

## 6. Critic loop

Start the UI critic as step 2 of the Adversarial review playbook in **mstack** does, `~/.claude/skills/mstack/playbooks/adversarial-review.md`. Tell it:
- the goal, in the user's own words;
- where the app runs and the widths to check;
- the screens and states to check, and how to reach any stand-ins;
- what changed;
- a "Not to count" list. It may hold only decisions the project's `CLAUDE.md` calls settled and things the user set aside in their own words. Never put your own guesses on it, such as "test details", "another session's" or "known data". Say those as open questions instead.

Then:
- **FAIL:** fix every blocker and small fix, in a fresh subagent once your own context has compacted, verify (step 5), then send the same critic a message saying what you fixed and what sits next to it. Start a new critic only if the layout changed.
- **PASS with small fixes:** make them, verify them yourself, and finish. They don't need another round.
- **The same element fails twice, or two rounds flag the same kind of problem on different elements** (one thing covers another, text runs out of its box): stop patching. Write down the one thing the fixes assumed, and test whether it is true before trying again. If it isn't, or you can't tell, replace the design with a simpler one that can't have the problem. When that changes the layout, go back to step 3.
- **Elsewhere:** leave these alone and list them for the hand-back.
- Don't stop between rounds to report to the user.
- After 5 rounds without a PASS, stop and show the user what is still open.

## 7. Hand back once

First load the app once more and make sure it answers with your changes in it.

Then write in short plain words:
- what changed, as the user will see it;
- what is still open, not checked or left on purpose, and why, including problems seen on other screens;
- one line on what the critic caught.

If the user decided something new about how something looks or is worded, add it to the settled decisions in the project's `CLAUDE.md`. If the project has no such list, offer to start one.

Don't commit unless the user asks.
