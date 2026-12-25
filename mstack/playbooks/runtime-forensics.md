### Runtime forensics

**You own the diagnosis. Instrument the live process, don't theorize from source.** The deliverable is a cited diagnosis, not a fix.

1. Capture the live signal on the surface where it happens: a CPU profile for a spinning process, a heap snapshot for a leak, a performance trace from the browser pane for a visual glitch. Get a real artifact, not a guess.
2. Reduce the artifact to the smoking gun: the function on the hot path, the retainer chain from the leaked object to a GC root, the loop that fires without input. Parse a large artifact in a subagent and keep only the reduced finding here.
3. Prove the mechanism before you believe it. Add instrumentation to the running process, with the browser pane's JavaScript tool or `node --inspect`, and confirm the hypothesis cheaply.
4. Map the finding to source: the file, the symbol, and the line that allocates or schedules.

**Reply:** the signal you captured, the reduced finding, how you proved the mechanism, the source location, and the artifact paths. No fix unless asked. Hand back to the Bug fix or Perf issue playbook once the cause is known.
