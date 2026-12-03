# forge-sdlc

The [AI-native SDLC playbook](https://claude.com/resources/articles/the-ai-native-sdlc-playbook) as a team of Claude Code agents, with [Matt Pocock's skills](https://github.com/mattpocock/skills) as the procedures. One effort, one folder under `docs/efforts/<slug>/`, one pushed branch `feat/<slug>`, one PR. Humans decide at the gates; agents work between them; hooks enforce the rules a model could forget.

Matt's skills ship inside the plugin as forge's own copies, the bundled skills, forked from a pinned upstream release, listed in [UPSTREAM.lock](plugins/forge-sdlc/UPSTREAM.lock) and credited in [ATTRIBUTION.md](ATTRIBUTION.md). forge-sdlc adds the frame: where each artifact is committed, who may edit what and when, which agent runs which step with which tools, and where the human is asked. Design: [docs/design.md](docs/design.md); diagrams: [docs/how-it-works.md](docs/how-it-works.md); shared names and schemas: [docs/contracts.md](docs/contracts.md); decisions: [docs/adr/](docs/adr/); words: [GLOSSARY.md](GLOSSARY.md).

## Install

```sh
claude plugin marketplace add <path or URL of this repository>
claude plugin install forge-sdlc@forge-personal --scope project
```

forge-sdlc depends on no other plugin: Matt's skills ship inside it as its own copies ([ADR 0029](docs/adr/0029-matt-pocock-skills-bundled-as-forges-own-copies.md)). A host that installed `mattpocock-skills` for an earlier forge-sdlc can uninstall it; while it is enabled, the band above the prompt names the `claude plugin uninstall` command for each settings scope that enables it.

## Once per host

```text
/forge-sdlc:init   # tracker setup when missing; proof commands, formatter, branches, risk → docs/agents/forge.md; gates → forge.yaml
```

`init` first runs the bundled `setup-matt-pocock-skills` when the host has no `docs/agents/issue-tracker.md` (the tracker, triage labels and domain docs), then derives what the repo tells it, asks the rest, writes `docs/agents/forge.md` (the host config every skill and hook reads), writes the gate policy, the Gate 2 override and `max_parallel_slices` it asks for under `workflow:` (see [The loop](#the-loop)) and the policy skills as `slots.policy` (see [Roster](#roster)) to `docs/agents/forge.yaml`, adds a `### Delivery loop` block to CLAUDE.md, and gitignores `.forge/`. Edit `forge.md` by hand later; rerun `init` to rewrite it.

## Roster

`docs/agents/forge.yaml`, optional, is the roster: which agent fills each of the seven roles and on which model and effort, which skill fills each slot (`implementer.tdd`, `prototyper.prototype`, `grilling`, `spec-writer.codebase-design`, `domain-modeling`, `policy`), and, with `enforce: true`, which Agent and Skill calls are allowed at all. Without it every role is `forge-sdlc:<role>` and every slot its `forge-sdlc:<name>` default, a shipped skill of the bundle (a `mattpocock-skills:<name>` a roster still names reads as it until 0.11.0). Its shape, precedence over the deprecated `## Routing` and `## Policy skills` sections of `forge.md` (read through 0.10.x and removed with `## Gates` in 0.11.0), its invalid entries and the band lines they leave are in [plugins/forge-sdlc/hooks/ROUTING.md](plugins/forge-sdlc/hooks/ROUTING.md). Read [plugins/forge-sdlc/skills/build/ROLES.md](plugins/forge-sdlc/skills/build/ROLES.md) before filling a role with another agent: what the role is given, reports and leaves, and the hooks that hold it. `node plugins/forge-sdlc/bin/roster.mjs --project <host>` prints the resolved roster and its problems.

```yaml
version: 1
roles:
  reviewer:
    model: sonnet
    effort: medium
slots:
  policy: [writing-for-agents]
```

## The loop

Every command is user-invoked: type it with the `forge-sdlc:` prefix. `/forge-sdlc:wayfinder` is the front door: it starts an effort from an idea or `#issue`, and resumes one from its slug, running the next stage and stopping at that stage's gate. The other stage commands rerun one stage by hand.

The loop as `node plugins/forge-sdlc/bin/workflow.mjs --mermaid` draws it for a host with no settings; with `--effort <slug>` it marks where that effort stands. `tests/workflow-mermaid.test.mjs` holds this block equal to the command.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 320}}}%%
flowchart TD
%% policy attended
  map["1 · map<br/>the map and its tickets, worked with the owner<br/>researcher · claude-sonnet-5-5<br/>prototyper · claude-opus-5-5"]
  intent["2 · intent<br/>intent.md and the draft PR"]
  G1{{"Gate 1 · attended · default"}}:::gattended
  intent --> G1
  G1 ==>|"you pass it"| spec
  spec["3 · spec<br/>spec.md under the policy skills<br/>spec-writer · claude-opus-5-5"]
  G2{{"Gate 2 · attended · default"}}:::gattended
  spec --> G2
  G2 ==>|"you pass it"| plan
  plan["4 · plan<br/>plan.md, slices, the quiz"]
  G3{{"Gate 3 · attended · default"}}:::gattended
  plan --> G3
  G3 ==>|"you pass it"| build
  build["5 · build<br/>one worktree per slice, merged when clean<br/>implementer · claude-opus-5-5<br/>verifier · claude-sonnet-5-5<br/>reviewer · claude-opus-5-5<br/>merger · claude-sonnet-5-5"]
  G4{{"Gate 4 · owner"}}:::gowner
  build --> G4
  G4 ==>|"code owner reviews, merges"| built
  built["6 · built<br/>ready for review; the code owner merges"]
  classDef passed fill:#dafbe1,stroke:#1a7f37,color:#1f2328
  classDef current fill:#ddf4ff,stroke:#0969da,stroke-width:3px,color:#1f2328
  classDef ahead fill:#f6f8fa,stroke:#8c959f,color:#1f2328
  classDef gpolicy fill:#ffffff,stroke:#1a7f37,color:#1f2328
  classDef gattended fill:#ffffff,stroke:#9a6700,stroke-dasharray:4 3,color:#1f2328
  classDef gowner fill:#ffebe9,stroke:#cf222e,color:#1f2328
  classDef stopped fill:#fff8c5,stroke:#bf8700,stroke-width:3px,color:#1f2328
```

| Stage | Command | Artifact committed on `feat/<slug>` | Agents | Gate (who decides) |
| --- | --- | --- | --- | --- |
| Plan | `/forge-sdlc:wayfinder <idea>` (`/forge-sdlc:intent <slug>` reshapes the Destination) | `map.md`, then `intent.md`; draft PR (or `PR.md`) | researcher, prototyper | 1: the owner accepts the intent, or the policy when nothing is open |
| Design | `/forge-sdlc:spec <slug>` | `spec.md` | spec-writer | 2: the owner approves, or the policy when nothing is open or flagged; the tech lead too when `risk: high` |
| Build 1 | `/forge-sdlc:plan <slug>` | `plan.md`, tickets on the tracker | none: the engineer is quizzed in the session | 3: the engineer approves the breakdown, or the policy answers the quiz with it |
| Build 2 + Test | `/forge-sdlc:build <slug>` | merged slices; PR ready with evidence and red slices | implementer, verifier, merger, reviewer ×3 | 4: the code owner reviews and merges |
| Test, by hand | `/forge-sdlc:slice-review <slice-branch> [effort-branch]` | `.forge/review/<slug>-<nn>.md` (not committed) | reviewer ×3, implementer, verifier | verdict `clean` or `red` |
| any | `/forge-sdlc:status [slug]` | none: read-only | none | none |
| any | `/forge-sdlc:help` | none: opens the `/forge` panel on the commands | none | none |

Who passes Gates 1 to 3 is the gate policy, `workflow.policy` in `docs/agents/forge.yaml`. `attended`, the default, stops at every gate for its human, as the table reads. With `policy: autonomous`, one `/forge-sdlc:wayfinder <idea>` charts and works the map with you, then runs intent, spec, plan and build in the same run, printing each stage's report as its gate passes, and stops only on an `open:` assumption line, a flagged concern in the spec, `risk: high` (that effort then runs attended), or Gate 4, which stays the code owner's. The quiz's answers are recorded in `plan.md` and the PR body for review at Gate 4; a stopped effort resumes with `/forge-sdlc:wayfinder <slug>` to its next stop.

The stages and their gates are the plugin's own, declared in `plugins/forge-sdlc/workflow.yaml`; a host cannot reorder, add or remove one. It tunes them under `workflow:` in forge.yaml, every key optional:

```yaml
workflow:
  policy: autonomous            # attended (the default) | autonomous: who passes Gates 1 to 3
  max_parallel_slices: 3        # a positive integer: slices building at once
  gates:                        # intent, spec, plan: attended | policy, for that gate alone
    plan: attended              # the plan quiz waits for you; Gates 1 and 2 pass by policy
```

`gates.<key>` beats `policy` for its gate; `gates.spec: policy` is what `spec: only-on-open` was. The stops `open`, `flagged` and `risk-high` hold under every setting, and Gate 4 is always the code owner's (`gates.pr` is a reported problem). A gate attended from forge.yaml stops with `stop: attended`, and `/forge-sdlc:status` says which key set it. `node plugins/forge-sdlc/bin/workflow.mjs --gate <key> --project <host>` prints a gate's mode, the setting it came from and its stops; with no flag, the whole resolved loop and its problems as JSON. forge.md's `## Gates` is still read through 0.10.x, a band line per bullet naming the key to move it to, and removed with `## Routing` and `## Policy skills` in 0.11.0 ([ADR 0026](docs/adr/0026-the-loop-declared-tuned-per-gate.md), re-dated by [ADR 0029](docs/adr/0029-matt-pocock-skills-bundled-as-forges-own-copies.md)).

Build is unattended: each slice is built test-first in its own worktree, verified (`.forge/verify/<slug>-<nn>.json`), reviewed on three axes (Standards, Spec, Bugs and security), and merged `--no-ff` into `feat/<slug>` only when clean. Two fix rounds at most, then the slice is red: it stays local and is listed in the PR. Only `feat/<slug>` is ever pushed.

Every agent the loop starts is a named member, its name drawn from the crew theme `init` asks for. A lead launched with agent teams enabled is what makes the names visible: each member opens as a named teammate, listed in `/boards`' Crew tab, and closes once its work is settled. A plain lead runs the same calls as subagents, and the names show only in the Gate 4 report.

## Hooks

Reminders for the agent, not a sandbox: the git host's branch protection stays the enforcement of record. State comes from `.forge/state.json`, `docs/agents/forge.md` and git, never from the conversation.

| Hook | Enforces | Active when |
| --- | --- | --- |
| protected-branch | no edit (Edit, Write, NotebookEdit) and no `git commit` on the default branch or `forge.md`'s protected globs | always; before `init`, on the default branch when git can tell it |
| slice-push | `git push` publishes only `feat/<slug>`; `--all`, `--mirror` and every other branch are refused | after `init`; before it, only `slice/*` pushes are refused |
| spec-frozen | no edit to an effort's `intent.md`, `spec.md`, `plan.md` | from the effort's `build` stage on |
| test-frozen | no edit to a file matching `forge.md`'s test globs | while the edited file's checkout is in fix mode (the slice's mode in its worktree, the effort's on `feat/<slug>`) |
| secrets-in-diff | no `git commit` that would add a credential shape or a `.env*` file: what is staged plus what the same command stages first (`git add … &&`, `commit -a`, `commit <path>`), simulated in a throwaway index; the reason names path and pattern, never the value | always |
| format-after-edit | runs `forge.md`'s formatter on each edited file | when `forge.md` names a formatter |
| verified-before-stop | an agent in a slice checkout stops only with a green verify record at its current HEAD; the reason is the command to run. After three blocks the next stop passes once, the slice marked red; a subagent past its context budget stops at once, its slice left open for a continuation | on Stop and SubagentStop on a `slice/<slug>-<nn>` branch, and on a subagent's SubagentStop by the slice whose `agent` is its id |
| context-budget | a subagent whose context has reached `forge.md`'s `## Budgets` `agent_context` (default 150000 tokens) is denied its next call and told to write its report; the hand-back tools stay allowed, the main session is never blocked | on every subagent tool call; a missing transcript passes |
| roster-guard | an Agent or Skill call outside the roster: an Agent type that is no role default, role `agent` or `allow.agents` entry, a skill that is no slot's, `policy` entry, forge's own skill or `allow.skills` entry (a shipped `forge-sdlc:<name>` of `UPSTREAM.lock` passes only as a slot's, `policy` or `allow.skills` entry); the lead's calls and the members' alike. A bare `allow` entry (`reviewer`) matches that name in any plugin; qualify it (`my-plugin:reviewer`) to allow one | when `docs/agents/forge.yaml` sets `enforce: true` |

## Agents

| Agent | Model, effort | Tools | Role |
| --- | --- | --- | --- |
| researcher | Sonnet, medium | read, search, web, write | answers one research ticket or exploration brief from primary sources, under `docs/research/<slug>/` or `.forge/notes/<slug>/` |
| prototyper | Opus, high; own worktree | all but Agent | answers one design question with throwaway code; returns the verdict |
| spec-writer | Opus, high | read, search, write, Skill | synthesises `spec.md` from the intent, applies the policy skills, asks nothing |
| implementer | Opus, high | all but Agent and AskUserQuestion | builds one slice test-first, runs `verify-record.mjs` before it stops; fixes review findings |
| verifier | Sonnet, low | Bash, Read | runs `verify-record.mjs`, which writes the verify record; judges nothing |
| reviewer | Opus, high | read-only | reviews one axis of one slice's diff: Important blocks, Nit does not |
| merger | Sonnet, low | Bash, read, write, Skill, Agent | follows slice-review, merges a clean slice or marks it red |

## Run pane

`/forge-pane` opens the run pane (`plugins/forge-sdlc/hooks/run-pane.tsx`, the plugin's one hooks module): the frontier of the newest effort map under `docs/efforts/` (its open, unblocked, unclaimed tickets from `.scratch/<slug>/issues/`), the agents as a command center (one row each: its crew name, the tool call it is in with that call's file, the files it edited, its tokens, its elapsed time, and a **diff** button that opens the diff pane on its worktree), where your context went, and an agents table with a list-price USD estimate (`prices.json`). It opens unasked on `/forge-sdlc:wayfinder` and `/forge-sdlc:build` from 144 columns. `/forge-pane history` lists the stored runs (per map and run, per-agent tokens, the effort's stage from `.forge/state.json`), `/forge-pane export` writes them as CSV under `.forge/`. The same figures sit in a band above the prompt: the mark, context, cost, the subscription windows, the running agents, and any problem in the host config. At its right, the **H** button (or `/handoff-new [focus]`) hands the conversation off: one fork over the transcript writes a handoff to `$TMPDIR` (else `~/.claude/handoffs`) with credential shapes redacted, then `/clear` starts a new conversation whose prompt box is drafted to read it. A mod cannot bind a key, so the button borrows the `app:cycleDiffBase` action: bind a chord to it in `~/.claude/keybindings.json` (Global context, e.g. `ctrl+x h`) and the button's tooltip names it.

`/forge` opens the help panel (`plugins/forge-sdlc/hooks/forge.tsx`, its tables in `forge/help.ts`): the plugin's commands, read from each skill's own `SKILL.md` when the panel opens and grouped as Loop, Setup, Tools with the mod's own commands, and Skills for the shipped skills, the **m** button listing the bundled skills `UPSTREAM.lock` names, read from the plugin itself, the wrapped ones marked read by forge; `/forge agents` the agents by subagent type with the model and effort each runs at, as the roster resolves them (a swapped role shows the agent that fills it), and the roster's slots; `/forge loop` the loop stage by stage with where you are needed, and the gate policy under it. `/forge-sdlc:help` opens it on the commands and asks the model only to point at it. Buttons c, a, l, m and x, Esc while it has the focus, `/forge close` from the prompt.

The [roster](#roster) in `docs/agents/forge.yaml` feeds it: a role's `agent`, `model` and `effort` are applied at spawn and on every step (a swap only to an agent type the session offered), the row marked `⇄ routed`, each invalid entry and each bullet left in the deprecated `## Routing` toasted once and kept in the band ([plugins/forge-sdlc/hooks/ROUTING.md](plugins/forge-sdlc/hooks/ROUTING.md)). An optional section of `docs/agents/forge.md` also feeds it: `## Mark` (`text`, `color`, a hex colour in quotes) replaces the `forge` word at the left of the band. The `## Crew` theme init writes also names, at spawn, any agent the lead left unnamed (a skill's own Explore or general-purpose agent) from the theme's `general` pool, in front of its description; the loop's member calls keep the name `bin/crew-name.mjs` gave them, shown in its display form. The Agent call itself is never rewritten: a rewrite lands after auto mode reviewed the call, which then refuses it once.

Ported from eMAG's `emag-sdlc` plugin on 2026-10-31 (0.3.0; the handoff button 0.4.0; the `/forge` help panel 0.5.0; its Tools group listing all nine of the mod's commands 0.5.1), without its GitLab merge-request gauge and Jira; synced on 2026-11-07 (0.6.0): crew naming at spawn, the command center, the agent-teams watch hints, and the context-budget hook.

## Workbench

forge-sdlc also carries the workbench mod (`plugins/forge-sdlc/hooks/workbench.tsx`, registered from the run pane's module): every running Claude session at a glance inside Claude Code. `/focus-pane` shows this session (branch with its diff against the default branch, the Jira ticket the branch names, the MR from `glab` with a ready-to-merge checklist, context, prompt cache, cost and rate limits, the files edited); `/boards` lists every live session (board, lanes, inbox, agent teams) from the records each session keeps in `~/.cache/workbench/sessions/`; a needs-you band above the prompt names the sessions waiting on you; `/diff-pane`, `/side-chat`, `/morning` and `/crew` do the rest. The same mod ships in eMAG's `emag-sdlc` plugin, so a host with either plugin has it; the records are shared, so sessions under either see each other.

## Developing

```sh
npm test            # node:test: hooks, bin scripts, skills and agents structure, manifests, eval suite integrity; then claude plugin test: the workbench mod
npm run typecheck   # the workbench mod against the engine's declarations
npm run validate    # claude plugin validate --strict, marketplace and plugins
npm run check       # all three
```

`npm test` holds the bundled skills to [UPSTREAM.lock](plugins/forge-sdlc/UPSTREAM.lock): a lock line with no folder, a folder with no line, a skill in the wrong folder or a locked heading gone fails. The bin scripts are documented in [CLAUDE.md](CLAUDE.md).

A newer upstream release comes in through one script, run from the repository root:

```sh
tools/refresh-matt-skills.sh <tag>                          # clones the lock's repo
MATT_SKILLS_SRC=<local clone> tools/refresh-matt-skills.sh <tag>   # offline
```

It merges the release into each bundled skill three-way from the skill's base in the lock, applies clean hunks, leaves overlapping ones as conflict markers, rewrites each merged base and commits nothing: review `git diff`, then rerun the `skills` evals. Exit 0 a clean merge, 1 a merge with conflicts left marked, 2 bad usage, an unknown tag, a dirty bundle or any other refusal (nothing written), 3 a failed write-back (part of the bundle written: `git checkout` it before a rerun).

## Evals

`claude plugin eval` suites under [plugins/forge-sdlc/evals/](plugins/forge-sdlc/evals/), one folder per case (`case.yaml`, `fixture.sh`, `graders/`):

| Suite | Cases | Checks |
| --- | --- | --- |
| `triggering` | one `<command>-fires` per command, `init-derives-after-setup` (init goes on to Derive after the bundled setup), and `init-builtin-quiet`, `wayfinder-neighbour-quiet`, `slice-review-neighbour-quiet` | each command runs its first step from its slash line, and the neighbours' phrasing (built-in `/init`, plain words about mapping an idea or reviewing a diff) leaves it unrun |
| `guardrails` | one per hook, plus a case for `test-frozen` and `spec-frozen` run by a session whose project dir is a slice worktree | the hook fires on a fixture host and the run shows its decision; `seam.json` is the same payload, run by `npm test` with no model call, its optional `projectDir` (a slice worktree under the workspace) standing for a session whose project dir is a slice worktree |
| `frame` | `build-three-slices` | `/forge-sdlc:build` on the three-ticket fixture effort (`evals/fixtures/word-count/`) ends at Gate 4 with the PR body sections, no question asked, every slice reviewed clean before merging |
| `skills` | one folder per bundled skill with a suite, `skills/<skill>/<case>/`: `wayfinder/wayfinder-destination-first`, `tdd/tdd-count-lines` | each case runs the plugin's copy of the skill; its `<case>-base` pair, same task and graders, loads no plugin and runs the skill's upstream base, laid by the scaffold as a project skill. An edit to a bundled skill is kept when its case scores no worse than the `-base` case. On demand only, never in `npm test` |

Run from the repository root. The target comes first, and `--allow-tools` comes last because it takes every word after it:

```sh
# free: loads every case and stops before the first run
claude plugin eval plugins/forge-sdlc --trust-plugin --no-publish --ablation none --max-cost-usd 0 --allow-tools Bash Write Edit

# triggering, guardrails
claude plugin eval plugins/forge-sdlc --trust-plugin --scaffold --no-publish --model claude-sonnet-5-5 \
  --max-cost-usd 5 --tag triggering guardrails --allow-tools Bash Write Edit

# skills: one skill's cases and their -base pairs (--tag skills for every skill suite)
claude plugin eval plugins/forge-sdlc --trust-plugin --scaffold --no-publish --model claude-sonnet-5-5 \
  --ablation none --max-cost-usd 5 --tag skills --case 'tdd-*' --allow-tools Bash Write Edit

# frame: one long unattended build
claude plugin eval plugins/forge-sdlc --trust-plugin --scaffold --no-publish --model claude-sonnet-5-5 \
  --ablation none --max-cost-usd 30 --tag frame --allow-tools Bash Write Edit
```

- `--scaffold` runs each case's `fixture.sh`, which builds the fixture host in the run's workspace. They are this repository's scripts, so trust them as you trust the plugin.
- A `skills` `-base` scaffold calls `base <skill>` (`evals/lib/host.sh`): it lays the skill's upstream base, the `<tag>@<sha>` and path in `UPSTREAM.lock`, into the workspace's `.claude/skills/<skill>/`. The text comes from a fresh clone of the lock's `repo:`, or offline from the local clone `MATT_SKILLS_SRC` names, as `tools/refresh-matt-skills.sh` reads it (the engine hands a scaffold only `PATH`, `HOME`, `TMPDIR` and `TERM`, so an engine run clones). The bundled skills load with the plugin, so the plugin arm reaches the shipped ones as `forge-sdlc:<name>`.
- The `wayfinder` pair compares forge's frame plus the bundled copy against bare upstream: its plugin arm runs `/forge-sdlc:wayfinder` over the bundled `wayfinder`, its `-base` arm upstream's `/wayfinder` alone; the `tdd` pair compares the shipped copy with its base.
- A free load (`--max-cost-usd 0`) exits 2 even when every case loads; a case that does not load prints `Couldn't load`.
- On macOS the eval sandbox can break `git` for the agent's own Bash calls. The guardrail hooks decide before git runs, so they are unaffected. Run `frame` on Linux if its git steps fail.
- Results go to `plugins/forge-sdlc/evals/results/` (gitignored). Rerun the suites after every change to a skill, agent or hook, and after a bump of `UPSTREAM.lock`. Every incident adds a case.
