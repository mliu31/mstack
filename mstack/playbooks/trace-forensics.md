### Trace forensics

**You own the diagnosis from the artifact.**

The capture already exists: a CPU profile, a heap snapshot, a trace file, a spindump, a log. It is a fixed dataset. Read it, don't rerun it. When there is a live process to instrument, use the Runtime forensics playbook.

1. Identify the format and load it with the right tool. Parse a large artifact in a subagent and keep only the reduced finding here.
2. Turn the raw artifact into something you can query before you read it. Dump the trace or snapshot into SQLite, one row per sample, frame, or node.
3. Narrow to the cause. Query for the frames that hold the most time and walk the call tree to the hot path. For a leak, follow the retainer chain from the leaked object to a GC root. For a hang, find the thread that is stuck on the CPU or blocked, and its wait reason.
4. Attribute it to source. Map the hot frame to a file, symbol, and line through the artifact's own symbols. A frame with no source mapping is not yet a diagnosis. Resolve the symbols, or say plainly that the artifact does not carry them.
5. With a paired capture, diff the before and after artifacts to confirm. Without one, report the finding as the strongest hypothesis the artifact supports, not a confirmed cause.

**Reply:** the artifact and its format, the reduced finding, the source location, the artifact paths, and whether a paired capture confirmed it. No fix unless asked. Hand back to the Bug fix or Perf issue playbook once the cause is known.
