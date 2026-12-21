---
name: prototype
description: "Throwaway prototype that settles a design or behavior question cheaply: which layout, which interaction, which approach, which timing. Builds variants behind a switcher and recommends one. Use for /prototype, 'mock this up', 'try a few versions', or any fork an experiment can settle."
argument-hint: "[the decision to make]"
disable-model-invocation: true
metadata:
  read-only: "no"
  upstream: "https://github.com/cursor/plugins/blob/c6a1d764ee9eb0308ee099e17c04e566c76128b9/pstack/skills/poteto-mode/playbooks/prototype.md"
---

# Prototype

**You own the design decision, not the code. The prototype is a throwaway instrument. The real build follows the feature workflow.**

The one workflow where speed beats polish. Code quality does not matter and there is no plan. The rigor is in choosing the right design cheaply. Propose variations the user didn't ask for. Throw an approach away and try another (**principle-fafo**).

1. Name the decision the prototype exists to make: which layout, which interaction, which density, or for an empirical fork, which behavior, timing, or approach. No decision means no prototype. Route to **feature**.
2. Gather references when the design space is open. Search for prior art, summarize the themes, palettes, and layouts you found, and let the user pick directions before you build. Skip this when the direction is set.
3. Build throwaway in a scratch directory, apart from production source. For a visual decision, use vanilla HTML, CSS, and JS or the lightest stack that renders the idea. For a behavior or timing decision, write the smallest script that exercises the question. No production framework, no tests, no abstractions.
4. Put alternatives behind one switcher (buttons or a keypress), each variant labeled. Build two or three, not one.
5. Observe each variant. For a visual decision, open it in the browser pane, screenshot each variant, and drive the interaction. For a behavior decision, log the timing, print the output, or watch the render. The observation is the test.
6. Present the alternatives, the tradeoffs, and a recommendation. Hand the chosen direction to **feature** for the real build.

**Reply:** the variants, the evidence (screenshots or observed output), the tradeoffs, your pick, and the scratch path. Say plainly that the prototype is throwaway.
