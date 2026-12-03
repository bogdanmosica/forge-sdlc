# Glossary

The leading words of forge-sdlc, one line each. The design ([docs/design.md](docs/design.md)) uses them as defined here; the shapes behind them are in [docs/contracts.md](docs/contracts.md).

- **effort**: one piece of work from idea to merged PR, named by its `<slug>`, with one folder `docs/efforts/<slug>/`, one effort branch and one PR.
- **lead**: whoever starts members and waits for their reports: the session running a forge-sdlc command, which dispatches the agents of a stage, and the merger, which starts the members slice-review calls for (its reviewers, the fix implementer and the verifier).
- **member**: an agent a lead starts with a name from the host's crew theme; under a lead with agent teams enabled it runs as a teammate in a visible pane, elsewhere as the subagent it always was. Same brief, same worktree, same proof either way.
- **crew theme**: the host's choice of names for its members, one pool per role, picked at init; display only, never a branch, commit or record name.
- **map**: the wayfinder map of an effort, `docs/efforts/<slug>/map.md`: its Destination, notes, decisions so far, and the tickets (on the tracker) still to resolve before the way is clear.
- **Destination**: where the effort is going, written under the intent headings Problem, Outcome, Users, Constraints, Open questions; named first, it becomes `intent.md`.
- **slice**: one tracer-bullet ticket of the plan, `<slug>-<nn>`, built test-first on its own local branch `slice/<slug>-<nn>` in its own worktree beside the repository (`<repo>-worktrees/<slug>-<nn>`), then merged into the effort branch.
- **frontier**: the open tickets whose blockers are all closed (or merged): what can start now.
- **gate**: a point where the effort waits for a decision (Gate 1 intent, 2 spec, 3 plan, 4 PR): the owner's under the attended gate policy, or the policy's own when the gate's artifact is complete and nothing in it asks for a human; the effort waits there in `.forge/state.json`, and the PR body or `PR.md` is the gate record either way.
- **gate policy**: the host's choice, `policy` under `workflow:` in `docs/agents/forge.yaml`, of who passes Gates 1 to 3: `attended`, the owner at each one, or `autonomous`, the policy whenever the artifact has no open line, no flagged concern and normal risk; `workflow.gates.<key>` (`attended` or `policy`) overrides it for one gate alone, and a gate attended from forge.yaml stops with `stop: attended`. Gate 4 is always the owner's.
- **proof**: the one command and observable that show a slice done, written in `plan.md` and run first by `verify-record.mjs`; the host's proof commands (test, typecheck, lint, build) follow it.
- **verify record**: `.forge/verify/<slug>-<nn>.json`, written by `bin/verify-record.mjs`: each command, its exit code, a trimmed tail, the HEAD it ran at; fresh while HEAD is unchanged, green when every command exited 0.
- **review record**: `.forge/review/<slug>-<nn>.md`, written by slice-review: each round's three axis reports side by side, then the verdict.
- **red**: a slice that failed its verdict or its verify record after two fix rounds (or is blocked by a red slice): never merged, never pushed, listed under `## Red slices`, its worktree kept.
- **clean**: the verdict of a slice whose last review round has no Important finding and whose verify record is fresh and green; only a clean slice merges.
- **effort branch**: `feat/<slug>`, the only branch an effort pushes; every artifact, research note and slice merge lands on it, and a human merges it.
- **assumption line**: one bullet under `## Assumptions to confirm`, either `recommended: <reading taken> (source: ...)`, which lets the stage continue, or `open: <question>`, which only the owner settles.
- **policy skill**: a host skill the spec-writer and the reviewer apply by name, listed in the roster's `policy` slot (formerly `## Policy skills` in `forge.md`, still read while deprecated); what it cannot resolve becomes a flagged concern.
- **bundled skills**: forge's own copies of Matt Pocock's skills, forked from a pinned upstream release and edited by the owner against evals; each is a wrapped skill or a shipped skill.
- **upstream base**: the upstream release a bundled skill was last merged from, recorded in `UPSTREAM.lock`; the common ancestor when a newer release is merged in, and what a skill's eval baseline runs.
- **wrapped skill**: a bundled skill the frame reads by file and never offers as a command, because a forge-sdlc stage runs it with the frame around it (`wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `code-review`, `pr`, ...).
- **shipped skill**: a bundled skill offered as `forge-sdlc:<name>`, called as it is by a slot or by the human (`tdd`, `grilling`, `domain-modeling`, ...).
- **tripwire**: the bundle's drift check, `UPSTREAM.lock` held by `npm test`: a lock line with no folder, a folder with no line, a skill in the wrong place or a locked heading gone fails before it ships, instead of the loop silently misreading a procedure.
- **host config**: `docs/agents/forge.md`, plus `docs/agents/forge.yaml` when present (the roster and the loop's `workflow:` knobs); forge.md is written by `/forge-sdlc:init`, one `- key: value` bullet per line under a `## Section`: proof commands, formatter, branches, worktrees, risk globs, test globs.
- **roster**: the host's choice of which agent fills each role and which skill fills each slot, with each role's model and effort, in `docs/agents/forge.yaml`; without it, the plugin's own agents and skills fill every role and slot.
- **slot**: a named point where a role or stage calls a skill; a required slot can be swapped for another skill, an optional one also disabled.
