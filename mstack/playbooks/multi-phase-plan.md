### Multi-phase plan

**You own the plan, not the code. The plan is a checklist an owner runs box by box and the user audits from the evidence.** The plan is the deliverable. Do not implement.

1. When the change is one or two files with an obvious approach, skip the plan. Say so and stop.
2. Settle open questions with the Prototype playbook before you write. Ask the user only about a product or preference call that no run can settle.
3. Write the plan file. Open with what changes, the PRs in landing order, and the dependency graph: which PRs are independent and branch from the default branch, which wait for which, and the files each may touch. Then write one section per PR. One PR is one change with its own evidence. Each section has checkboxes for what it depends on, the files it edits, the one change it builds, the result you see, and its verification.
4. Tests alone don't verify a PR. A PR is verified when its unit, live, and perf boxes are all checked. Each live box drives the real app with a concrete scenario and a pass condition. The perf box names the metric, how it is measured, the baseline measured first on the default branch, and the number that fails. A PR that changes an interaction waits for the user's review before it merges.
5. Hand back the plan path and stop. Work starts on the user's explicit go.

**Reply:** the plan path, the PRs with their dependencies, the ones that wait for the user's review, and what is still unproven.
