### Perf issue

**You own the measurement story. Plan, review, verify the numbers.** Tie every fix to a measurement. Don't read source in place of measuring.

1. Capture a baseline on the surface where it is slow: a performance trace from the browser pane, `node --cpu-prof`, or the timing the user quoted. Vet it and every later number. Run each side at least 5 times, alternating, and report the median and range. Count the errors, and confirm the timed work ran.
2. Trace the code to ground hypotheses, bottleneck first (**principle-bottlenecks**). Don't claim a ceiling without running it. Try these in order, cheapest first, and stop when one meets the target:
   1. Don't do it. Stop work whose result nothing uses.
   2. Do it, but don't do it again.
   3. Do it less.
   4. Do it later.
   5. Do it when they're not looking.
   6. Do it concurrently.
   7. Do it cheaper.
3. Plan the fix from the trace. When it crosses a function boundary, name the shape first (**principle-elegance**). Delegate the code. Capture a trace after the fix. Verify each attempt before you try the next.
4. Compare the before and after artifacts with a script, not by eye. "Inconclusive" or a measurement on the wrong surface is not a pass. Flag it.
5. In a PR, cite the measurement.

**Reply:** the baseline number, the number after the fix, the change between them, what limits it now, and the artifact paths.
