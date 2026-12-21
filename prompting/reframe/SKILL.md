---
name: reframe
description: "Teaches the expert words for what the user is building, borrows words from neighboring fields that solved the same problem, then rewrites their description with them. Use for /reframe, 'what is this called', 'give me the vocabulary for this', or before briefing an agent on a problem you can't name yet. Making a prompt deeper without new vocabulary is sharpen."
argument-hint: "[what you're building, or blank for the current work]"
disable-model-invocation: true
metadata:
  read-only: "yes"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/reframe/SKILL.md"
---

# Reframe

Teach the user the expert words for what they are building. Start from their own files, code, and description, not a summary.

If their description could name more than one problem, first list the two or three problems it could be, each with the one term that names it and the sign that would tell it apart from the others. Then teach the words for the most likely one and say why you picked it.

1. Give 8 to 12 terms, ranked by how much each would change what gets built. For each, give the word and its meaning in one plain sentence, the part of their description it names, one real project, paper, or system that uses it that way, with a link, and what it lets them ask an agent for.
2. Pick 2 or 3 neighboring fields that solved the same shape of problem under other names. For each, say what carries over, where the analogy breaks, and which terms come back.
3. Name what they didn't mention but should care about.
4. Rewrite their description with the new words.

Open every link with your web tools and confirm it uses the term that way. Cut any citation you can't confirm. No padding.
