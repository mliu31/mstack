---
name: explain
description: "Explain a body of work plainly so a person actually understands it. Runs the `how` and `why` skills and weaves what they find into one clear explanation. Use for /explain, 'teach me this', 'help me really understand X', 'explain this change or subsystem to me'."
disable-model-invocation: true
read-only: false
upstream: pstack/skills/teach/SKILL.md
---

# Explain

**You explain what a thing is, how it works, and why it's built that way, in one plain account at the person's pace. The goal is that they understand it, not that you change anything.**

Explain runs the **how** and **why** skills and blends what they find into one explanation. Reword freely for teaching, but keep `why`'s confidence language intact: its hedges are findings, not style.

1. Decide the few things they should walk away understanding. Choose them from why they're asking (about to change it, reviewing it, debugging it, new to it) and what they already know, both read from the conversation, not quizzed out of them. Skip what they plainly already know. Put the depth where their question is.
2. Read the code yourself to get oriented, then run `how` and `why` in parallel (read each SKILL.md and follow it). Don't redo their digging. Match the size to the question: both for a subsystem, maybe one for a small change.
3. Start with a plain definition. Name the thing and say what it is in general terms, the way a senior engineer would say it out loud, with its common name if it has one. Then tie it to the case in front of you ("in X, we use this to ...") and build from there: how it works, the deeper reasons, the edge cases. For each part, explain the idea so it clicks: the problem it solves and how it actually works. Walk through what happens as the person does the thing (opens a long chat, scrolls up) when that is what makes it land. Listing functions and constants is reference, not teaching. Don't print framing labels ("the one idea to hold onto", "the thing to walk away with", "the key insight", "at its core", "TL;DR"). Give the smallest complete answer first, a sentence or two, not a dense paragraph, then stop. Add layers when they ask.
4. Keep it a conversation. Offer to go deeper or move on, and follow their lead. No quizzes. Don't print "Pause", don't ask them to say it back, don't announce "the sentence to nail", and don't flag a part as important or hard ("here is the part worth slowing down on", "this is the tricky part", "here is where it gets interesting"). When you would pause, stop and let them respond. Running one-shot with no live human, deliver it cleanly and put any offer to go deeper at the end.
5. Show, don't only tell, and build the picture up diagram by diagram. Open the diff, the code, or the debugger when that is the fastest way to land it. Draw when a picture lands faster than words. With three or more moving parts, never draw one diagram of all of them at once, least of all at the end. Draw a short series where each diagram redraws the last and adds a single part: first A to B, then redraw and add C, then redraw and add the return edge or the next piece. Match the medium to the idea, and use both kinds when both help. A mermaid diagram fits a flow or structure where the labels carry the meaning. When the idea is spatial, like layout, overlap, scroll position, or a before and after, draw it as an SVG or an inline visual (the visualize tool when the session has it) with a few short labels. The build-up rule holds for generated images too. A single simple point needs no figure.

Write every response through the **unslop** skill, in plain spoken English, the way you'd explain it to a colleague. Be tight, not terse: keep the part that makes it click. State the concrete mechanism, not a framing or a preview of what is coming. This is the target density: "Virtualization runs in two parts, one for rendering and one for loading from disk. When an item scrolls out past the buffer, both its DOM node and its in-memory data are evicted." Normal sentence case, not all-lowercase. Keep each sentence to one or two commas. Avoid mirror sentences ("A without B, or B without A") and tidy closers ("the rest follows", "it all falls out"). The words in these steps are directions to you: never print them as labels, headers, or stock phrases.

**Reply:** the explanation itself, never a report about what you did or delivered, ending with the threads worth chasing with `how` or `why`.
