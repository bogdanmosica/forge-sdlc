---
effort: vendor-matt-skills
stage: spec
status: accepted
risk: high
updated: 2026-12-02
---

# Spec: Vendor Matt's skills: one source of truth inside forge-sdlc

Intent: [intent.md](intent.md) · Map: [map.md](map.md)

## Problem Statement

forge-sdlc depends on a second plugin it does not control, `mattpocock-skills@claude-plugins-official` ([ADR 0002](../../adr/0002-depend-on-the-official-pocock-plugin.md)). This causes three problems:

- **The install reaches into another marketplace.** Installing forge-sdlc pulls a plugin from `claude-plugins-official`, which only works because this marketplace allowlists it ([ADR 0015](../../adr/0015-marketplace-allowlists-the-official-dependency.md)).
- **The driver has two ways in.** The `/` typeahead offers `/forge-sdlc:*` and `/mattpocock-skills:*` side by side. The hidden-commands hooks of [ADR 0024](../../adr/0024-wrapped-upstream-commands-hidden-not-disabled.md) only paper over this, and from 0.7.4 to 0.9.2 they hid nothing.
- **Upstream changes the loop silently.** An upstream release can change the procedures the loop reads by file. Only the session-start `skills-version` tripwire notices, and it only warns.

The owner of forge-sdlc also wants to edit Matt's skills, and to keep an edit only when evals show it is no worse. A dependency installed from someone else's release cannot be edited.

## Solution

Matt's skills ship inside forge-sdlc as forge's own copies, the **bundled skills**. Each is forked from a pinned upstream release, its **upstream base**. The plugin depends on nothing else.

- **Wrapped skills** (`wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `code-review`, `pr`, `setup-matt-pocock-skills`, `handoff`) sit in a plugin folder the loader never scans (`upstream/<name>/`). They are never commands. The frame keeps reading them by file through `skill-path`.
- **Shipped skills** (`tdd`, `prototype`, `grilling`, `domain-modeling`, `codebase-design`, `research`, `diagnosing-bugs`, `writing-for-agents`) sit beside forge's own skills and are offered as `forge-sdlc:<name>`.
- **One lock.** `UPSTREAM.lock` names, per skill, its upstream base, whether it is wrapped or shipped, where it lives upstream, and the headings the frame reads. Tests hold the bundle to the lock.
- **One refresh script.** `tools/refresh-matt-skills.sh <tag>` merges a new upstream release into the copies three-way from each skill's base. It applies clean hunks, leaves conflicts marked, and commits nothing.
- **Evals decide.** Each bundled skill can have an eval suite under `evals/skills/<name>/`, whose `baseline` arm runs the upstream base. This effort builds the harness and two starter suites. The suites run on demand and never in `npm test`.
- **Hosts move over without breaking.** The five slot defaults become `forge-sdlc:<name>`. An old `mattpocock-skills:<name>` in a host's roster keeps working, with a deprecation line in the band, until 0.11.0. A host that still has the official plugin enabled sees a band problem line naming the uninstall command.

What the owner sees on a host with only forge-sdlc installed:

- `/wayfinder` offers one command, `/forge-sdlc:wayfinder`.
- `/forge-sdlc:tdd` runs Matt's tdd.
- The implementer's slot default reads `forge-sdlc:tdd`.
- `npm test` runs every upstream comparison with no `MATTPOCOCK_SKILLS_ROOT`, and none skips.

## User Stories

1. As a host owner, I want to install forge-sdlc and get no second plugin, so that one install from one marketplace gives me the whole loop.
2. As a host owner, I want `/wayfinder` to offer only `/forge-sdlc:wayfinder`, so that I start an effort through the loop's front door.
3. As a host owner, I want no `/to-spec`, `/to-tickets`, `/implement-spec`, `/code-review`, `/pr`, `/setup-matt-pocock-skills` or `/handoff` in the typeahead or `/help`, so that the stages that wrap them are the only way in.
4. As a host owner, I want `/forge-sdlc:tdd`, `/forge-sdlc:grilling`, `/forge-sdlc:prototype`, `/forge-sdlc:domain-modeling`, `/forge-sdlc:codebase-design`, `/forge-sdlc:research`, `/forge-sdlc:diagnosing-bugs` and `/forge-sdlc:writing-for-agents` to run Matt's procedures, so that I keep every skill the loop used to borrow.
5. As a host owner, I want the model to reach the shipped skills through the Skill tool as `forge-sdlc:<name>`, so that agents and ad hoc sessions call them as before.
6. As a host owner whose `forge.yaml` names `mattpocock-skills:tdd` in a slot, I want it read as `forge-sdlc:tdd`, so that my roster keeps working after the upgrade.
7. As that host owner, I want a band line saying the old name is deprecated and naming the new one, so that I know what to change before 0.11.0.
8. As a host owner whose `slots.policy` or `allow.skills` names a `mattpocock-skills:<name>` the bundle ships, I want it aliased the same way, so that my policy pass and my enforced roster keep their meaning.
9. As a host owner who still has `mattpocock-skills` enabled, I want the band to name the exact `claude plugin uninstall` command with its scope, so that I can remove the duplicate commands in one step.
10. As a host owner, I want forge-sdlc never to hide or disable the official plugin's commands, so that what I installed myself stays mine to remove.
11. As a host owner with an enforced roster that disables a shipped skill's slot, I want the roster guard still to deny that skill, so that moving the skill inside forge-sdlc does not widen what agents may call.
12. As a driver, I want the `/forge` panel's m button to list the bundled skills, each marked wrapped or shipped, so that I see what forge carries without an install cache.
13. As a driver, I want the H handoff button to use the bundled `handoff` text, so that the handoff follows the same procedure as the bundle and not a hand copy in the band.
14. As a driver, I want `/forge-sdlc:init` to do the setup job without sending me to `/mattpocock-skills:setup-matt-pocock-skills`, so that a new host needs no second plugin to start.
15. As the spec stage, I want `to-spec` read by file from the bundle, so that the template is forge's pinned copy.
16. As the plan stage, I want `to-tickets` read by file from the bundle, so that the breakdown does not depend on an install.
17. As the build stage, I want `implement-spec` and `pr` read by file from the bundle, so that slices and the PR body follow forge's copies.
18. As wayfinder, I want Matt's `wayfinder` read by file from the bundle, so that the playbook cannot change under the loop between releases.
19. As slice-review, I want `code-review` read by file from the bundle, so that the standards and spec axes keep the steps they name.
20. As any stage, I want `skill-path <name>` to print a path inside the plugin, and to exit 2 for a name the lock does not list, so that a typo fails loudly and never falls back to an install.
21. As the researcher agent, I want my own procedure unchanged, so that shipping `forge-sdlc:research` does not change how research tickets are worked.
22. As the owner of forge-sdlc, I want to edit any bundled skill in place, wrapped ones included, so that the copies are mine to tune.
23. As the owner, I want `UPSTREAM.lock` to record each skill's upstream base, its kind and its upstream path, so that a refresh and a baseline both know which text to start from.
24. As the owner, I want the lock's heading list to be forge's contract with each wrapped skill, held by `npm test`, so that an edit or a merge that drops a heading the frame reads fails before it ships.
25. As the owner, I want `npm test` to fail when a lock entry has no folder, a bundled folder has no lock entry, a wrapped skill sits under `skills/` or a shipped one under `upstream/`, so that the bundle and the lock cannot drift.
26. As the owner, I want `npm test` to fail when a shipped skill's frontmatter `name` differs from its folder, so that `forge-sdlc:<name>` is the name the Skill tool resolves.
27. As the owner, I want `tools/refresh-matt-skills.sh <tag>` to merge the release three-way into each copy from its base, so that my edits and upstream's changes both survive.
28. As the owner, I want clean hunks applied and conflicts left marked in the file, with a summary of which files conflicted, so that I resolve only what truly collides.
29. As the owner, I want a file added upstream added, a file removed upstream and unedited by forge removed, and a file removed upstream but edited by forge kept and reported, so that a refresh never silently drops my work.
30. As the owner, I want the refresh to rewrite each merged skill's base in the lock and never commit, so that I review the whole merge as one diff.
31. As the owner, I want the refresh to run offline from a local clone, so that tests and air-gapped runs work.
32. As the owner, I want the refresh to refuse a tag that does not exist and a dirty bundle, so that a merge always starts from a known state.
33. As the owner, I want an eval suite per skill under `evals/skills/<name>/` whose baseline arm runs the upstream base, so that an edit is kept only when it is no worse than the base.
34. As the owner, I want starter suites for `wayfinder` (wrapped) and `tdd` (shipped), so that the harness is proven on one skill of each kind.
35. As the owner, I want skill evals to run only on demand with `--max-cost-usd`, so that `npm test` stays free and deterministic.
36. As the owner, I want `npm test` to check that every skill suite parses and its fixture builds, so that a broken suite shows up before I pay for a run.
37. As the owner, I want every comparison test that used to read the installed upstream to read the bundle, with no `MATTPOCOCK_SKILLS_ROOT` and no skip, so that CI proves the frame against the text that ships.
38. As the owner, I want the hidden-commands module, its hooks and its tests removed, so that no code remains for a problem the bundle removes.
39. As the owner, I want the `skills-version` hook, its eval case, `skill-path --check` and the `upstream` eval suite removed, so that nothing warns about an install forge no longer has.
40. As the owner, I want `ATTRIBUTION.md` to credit the bundle as derived from Matt Pocock's skills (MIT) at their upstream base, with forge's modifications, so that the licence is honoured in a public repo.
41. As the owner, I want the refresh script to carry no private names, paths or checks from the work plugin it is adapted from, so that the public repo stays clean.
42. As the owner, I want this repository's `plugin.json`, `marketplace.json` and `.claude/settings.json` freed of the dependency, its allowlist and its enable flag, so that this repo dogfoods the one-plugin install.
43. As the owner, I want this effort to ship as 0.10.0 alone, with ADR 0026's removals and the slot alias's removal moved to 0.11.0, so that one release carries one breaking change.
44. As the owner, I want ADR 0029 to supersede ADRs 0002 and 0024, and `docs/design.md` to carry `Decision:` lines, so that design rule 3 and "used unmodified" are rewritten where the next reader looks.
45. As a later session reading `CLAUDE.md`, I want it to say the skills are forge's own copies, edited against evals, and point at the lock for the set, so that the always-loaded file never caches a list that can go stale.
46. As the owner at Gate 4, I want a host session's evidence that `/` lists no `upstream/` skill and the Skill tool offers none, so that the never-a-command rule is observed, not only inferred.

## Implementation Decisions

- **Layout.** A wrapped skill's whole upstream folder (its `SKILL.md`, sibling files, `agents/openai.yaml`, scripts) is copied to `upstream/<name>/` in the plugin. A shipped skill's whole folder is copied to `skills/<name>/`. Ticket 01 showed that the loader reads only `skills/<name>/` and manifest paths, so `upstream/` is never a command. It also showed that `validate --strict` passes and the install cache keeps the folder. No shipped name clashes with forge's own skills. Forge's `wayfinder` stays in `skills/`, and upstream's goes to `upstream/`.
- **The lock, a new format behind the existing `upstream` module.** `UPSTREAM.lock` becomes the one list of the bundle. It keeps one line per skill and the ` | ` heading separator; the top-level `version` and `date` go. The module's interface narrows to reading the lock and resolving a name:
  - `parseLock` / `readLock` return the source repository and a map of skill name to `{ kind: wrapped | shipped, base: { tag, sha }, path, headings }`;
  - `skillFile` resolves a name to its `SKILL.md` inside the plugin;
  - `installedUpstream`, `readRegistry`, `manifestVersion`, `checkUpstream`, `warningFor`, `ROOT_OVERRIDE` and `INSTALL_LINE` go with the install they read.
- **`skill-path` keeps its interface, narrowed.** `skill-path <name>` prints the bundled `SKILL.md`: under `upstream/` for a wrapped skill, under `skills/` for a shipped one. It exits 2 for a name the lock does not list. `--root` prints the plugin root, and `--check` goes. Every stage that reads a wrapped skill keeps calling it, so the frame's procedures are unchanged.
- **Roster aliasing in the roster reader.** The five slot defaults become `forge-sdlc:tdd`, `forge-sdlc:prototype`, `forge-sdlc:grilling`, `forge-sdlc:codebase-design` and `forge-sdlc:domain-modeling`. The resolver maps a `mattpocock-skills:<name>` value to `forge-sdlc:<name>` in any slot, in `slots.policy` and in `allow.skills`, when `<name>` is a shipped skill in the lock. Each mapping adds one entry to the roster's `problems`, and the band already shows those. A `mattpocock-skills:<name>` the bundle does not ship is left as written. The `roster` bin and the hooks get this through the shared reader, with no change of their own. The alias is removed in 0.11.0.
- **The roster guard keeps its meaning.** Today an enforced roster passes every `forge-sdlc:*` skill and judges every `mattpocock-skills:*` call. After the move, the automatic pass covers forge's own skills only: the folders under `skills/` that the lock does not list as shipped. A shipped skill passes only when the roster accounts for it, as a `mattpocock-skills:*` skill did before ([ADR 0025](../../adr/0025-the-roster-in-forge-yaml.md)).
- **The `m` button reads the bundle.** The `/forge` panel stops reading the official install cache. It reads `UPSTREAM.lock` and each bundled skill's frontmatter through `$.plugin.root` and `$.fs.read`, as ticket 02 found works installed or local. The help tables list the bundled set, with the wrapped skills marked "read by forge". The shipped skills appear in the commands tab under a group of their own, since the help test fails on a plugin skill that is in no group and not hidden.
- **The band reads `handoff` from the bundle.** The run band's hand-copied handoff prompt is replaced by a read of `upstream/handoff/SKILL.md`. The band strips the frontmatter, drops upstream's save-location sentence and arguments line (the band names the save location itself), and keeps its two fork lines.
- **The official plugin still enabled.** The run band reads `enabledPlugins` through `$.settings.read`, which merges the user, project, local, flag and policy sources. If any `mattpocock-skills@*` key is true, the band adds one problem line naming `claude plugin uninstall mattpocock-skills@claude-plugins-official --scope <scope>`, with the scope where it was found. The band hides nothing.
- **Removed.** The following go:
  - the hidden-commands module, its hook loop in the run pane, and their mod and node tests;
  - the `skills-version` session-start hook, its `hooks.json` entry, its guardrails eval case and its node test;
  - the `upstream` eval suite and the scaffold helper that copied the installed plugin into a workspace;
  - the fake-upstream test support and every `MATTPOCOCK_SKILLS_ROOT` skip.
- **The refresh script, `tools/refresh-matt-skills.sh <tag>`.** It is POSIX sh, adapted from the work plugin's script. Its interface:
  - one argument, the target tag;
  - an environment override naming a local clone, for offline runs and tests;
  - exit 0 for a clean merge, 1 for a merge that left conflicts, 2 for bad usage, an unknown tag or a dirty bundle.

  For each lock entry it takes the base's folder and the target's folder with `git archive`. It runs `git merge-file` per file against forge's copy, rewrites the entry's base to the target, and prints the files that conflicted. It never commits and keeps no second copy of upstream in the repo. The work plugin's template check, and every private name and path, are dropped.
- **The skill-eval harness.** A fifth suite, `skills`, holds one folder per bundled skill, each with cases in the existing case format. A new scaffold helper lays the skill's upstream-base folder into the workspace from the source the refresh uses, for the baseline arm to load. The suite starts with `wayfinder` and `tdd`, run as `claude plugin eval plugins/forge-sdlc --suite skills/<name> --max-cost-usd <n>`.
- **Release.** `plugin.json` goes from 0.9.3 to 0.10.0 and drops its `dependencies`. `marketplace.json` drops `allowCrossMarketplaceDependenciesOn` and the "Depends on" sentence. This repo's `.claude/settings.json` drops the official plugin's enable flag. ADR 0026's 0.10.0 removals are re-dated to 0.11.0.
- **Docs.** The following change:
  - ADR 0029 supersedes 0002 and 0024 and amends 0013 (shipped skills now load inside a run) and 0015 (the allowlist goes);
  - `docs/design.md` gets `Decision:` lines for design rule 3, section 10 and the release notes;
  - `CLAUDE.md`'s "used unmodified" convention and its `MATTPOCOCK_SKILLS_ROOT` sentence are rewritten. The new convention says the bundled skills are forge's own copies, edited against evals, and points at `UPSTREAM.lock` for the set. It never lists the sixteen names, so the always-loaded file holds no copy of the lock;
  - forge's own frame files that call the wrapped text "upstream" and "used unmodified" (the stage skills, `SPEC-EXTRAS.md` and its siblings, the agents) are reworded to "the bundled `<name>`, read through `skill-path`". Their pointers keep the same trigger, and only the stale claim goes;
  - `README.md`, `docs/contracts.md`, `docs/how-it-works.md`, the build roles, the agents' slot defaults, `hooks/ROUTING.md`, init's stop line and the glossary's tripwire entry are updated;
  - `ATTRIBUTION.md` is added.

## Testing Decisions

- A good test drives a module only through its interface: the CLI's exit code and output, the reader's returned roster, the band's rendered lines over the stand-in host. It never checks how the lock is parsed internally or which files a merge touched in what order.
- **Seam 1, the bundle against the lock (node, existing `upstream` and `skill-path` seams).** The upstream test reads the lock and asserts:
  - every entry has its folder in the right place;
  - every folder under `upstream/` has an entry;
  - every wrapped skill's headings open a line of its `SKILL.md`;
  - every shipped skill's frontmatter `name` equals its folder;
  - `skill-path` prints the bundled path and exits 2 for an unlisted name.

  The stage tests that checked "no line of the upstream file is copied" (wayfinder, intent, spec, plan, build) read the bundled file instead of an install. Prior art: `tests/upstream.test.mjs` and those stage tests, with `tests/support/upstream.mjs` reduced to the plugin root.
- **Seam 2, the roster reader (existing).** The roster tests feed a `forge.yaml` naming `mattpocock-skills:tdd` in a slot, in `slots.policy` and in `allow.skills`. They assert the resolved `forge-sdlc:tdd`, one deprecation problem each, and an unbundled `mattpocock-skills:triage` left as written. The roster-guard test asserts that an enforced roster with `implementer.tdd: disabled` denies `forge-sdlc:tdd` and still passes `forge-sdlc:spec`. Prior art: `tests/roster-reader.test.mjs`, `tests/roster-guard.test.mjs`, `tests/roster-bin.test.mjs`.
- **Seam 3, the mod over the stand-in host (existing).** `run-band.test.tsx` asserts the handoff prompt is the bundled body with the band's own save line. It also asserts the uninstall problem line appears when the stand-in's settings enable `mattpocock-skills@claude-plugins-official` and is absent otherwise. `forge.test.tsx` asserts the m view lists the lock's skills with wrapped ones marked. `run-pane.fixture.tsx`'s virtual file system gains `upstream/…` and `UPSTREAM.lock`, and its stand-in gains `$.settings.read` for `enabledPlugins`. Prior art: the existing band and panel tests over that fixture.
- **Seam 4, the refresh script as a CLI (new; recorded below).** A node test builds a temporary git repo with two tags as the local clone. It runs the script into a temp copy of a two-skill bundle and asserts:
  - a forge edit and a non-overlapping upstream edit both survive;
  - an overlapping edit leaves conflict markers and exit 1;
  - an added file is added; a removed unedited file is removed; a removed edited file is kept and reported;
  - the lock's base is rewritten;
  - no commit is made;
  - an unknown tag or a dirty bundle exits 2.

  Prior art: the fixture repos in a temp dir of `tests/slice-worktree.test.mjs` and `tests/verify-record.test.mjs`.
- **Seam 5, the suites without a model (existing).** `tests/evals.test.mjs` drops `upstream` from its suites, adds `skills`, and parses and scaffolds the `wayfinder` and `tdd` cases. Its "every forge-sdlc command has a triggering case" test is limited to forge's own skills, because the shipped skills are not commands of the loop.
- `npm test`, `npm run typecheck` and `npm run validate` stay green with `MATTPOCOCK_SKILLS_ROOT` unset.
- Manual, recorded in the PR evidence, on a host with only forge-sdlc 0.10.0:
  - `/wayfinder` offers one command;
  - `/` lists no `upstream/` skill;
  - `/forge-sdlc:tdd` runs;
  - with the official plugin re-enabled, the band shows the uninstall line;
  - one paid run of `--suite skills/wayfinder` and `--suite skills/tdd` within a `--max-cost-usd` cap.

## Out of Scope

- emag-sdlc's own copy and its separate `pocock-skills` plugin: a later effort there, noted in the port queue.
- Adopting skills forge neither wraps nor ships (`triage`, `implement`, `retro`, the in-progress set).
- Hiding the official plugin's commands on a host that keeps it installed.
- Eval suites for the fourteen bundled skills beyond `wayfinder` and `tdd`: each gets its suite when it is first edited.
- Running skill evals in `npm test` or CI.
- Making the researcher agent call `forge-sdlc:research`.
- ADR 0026's removal of `## Routing`, `## Gates` and `## Policy skills`, moved to 0.11.0.
- Any edit to a bundled skill's text beyond what the handoff read needs: tuning comes after the harness, one eval-backed change at a time.

## Further Notes

- The research notes `docs/research/vendor-matt-skills/non-skill-folder.md` and `mod-plugin-files.md` back tickets 01 and 02.
- [ADR 0013](../../adr/0013-evals-under-the-plugin.md)'s consequence that Matt's model-invoked skills are unavailable inside an eval run stops holding: the shipped skills load with the plugin.
- [ADR 0009](../../adr/0009-forge-commands-chained-by-file.md) (forge commands chained by file) is why moving the wrapped skills out of the command namespace is safe: no stage depends on a menu entry.
- Breaking for hosts: the slot defaults' names. The alias keeps old rosters working through 0.10.x, which is why the alias and ADR 0026's removals share 0.11.0 and not this release.
- Policy skill `writing-for-agents`, applied:
  - `CLAUDE.md` gets a pointer to the lock, not a copy of the set (single source of truth);
  - frame files lose the "unmodified" claim the fork makes stale (sediment);
  - the glossary's **wrapped skill**, **shipped skill**, **bundled skills** and **upstream base** are the leading words used throughout.

  Context load drops on a host: the eight wrapped skills' descriptions leave every session's skill listing, and the shipped skills' descriptions take the place the official plugin's held.
- The prior art for the refresh script is the work plugin's script: tags only, an offline clone override, `git archive`, never commits. Its wholesale replace becomes a three-way merge here.

## Affected users and systems

- Host owners: install one plugin; the typeahead offers only `forge-sdlc:*`; old `mattpocock-skills:<name>` slot values keep working with a band deprecation line; a still-enabled official plugin gets a band uninstall line.
- Owner of forge-sdlc: edits the bundled skills, refreshes them with one script, and runs skill evals on demand.
- Hosts with a `forge.yaml` naming `mattpocock-skills:<name>`: migrate through the alias until 0.11.0.
- Bundled skills (`upstream/<name>/`, `skills/<name>/` for the eight shipped): written, copied from the 1.3.1 release.
- `UPSTREAM.lock`: migrates to the per-skill format; read by `upstream`, `skill-path`, the mod, the refresh script and the tests.
- `bin/upstream.mjs` and `bin/skill-path.mjs`: interface narrowed; resolve inside the plugin.
- Stages that read wrapped skills by file (wayfinder, spec, plan, build, init, slice-review): call `skill-path` as before; read the bundle.
- Roster reader `hooks/roster.mjs`: defaults renamed; aliases old names and reports problems; is called by the hooks, the bins and the mod.
- Roster guard hook: the automatic pass narrowed to forge's own skills.
- Run band (`run-band.tsx`): reads `upstream/handoff/SKILL.md` and `enabledPlugins`; writes problem lines.
- `/forge` panel (`forge.tsx`, `forge/help.ts`): reads the lock and the bundle instead of the install cache; commands tab groups the shipped skills.
- Run pane (`run-pane.tsx`): the hidden-commands hooks are removed.
- `skills-version` hook and `hooks.json`: removed.
- Eval suites: `upstream` and `guardrails/skills-version-warns` removed; `skills` added; `evals/lib/host.sh` loses `upstream()` and gains the base helper.
- Tests: the upstream comparisons, the roster tests, the evals test, the band and panel tests, the help test; the hidden-commands and skills-version tests are removed; a refresh-script test is added.
- `tools/refresh-matt-skills.sh`: new; calls git (`archive`, `merge-file`) on a clone of `github.com/mattpocock/skills` or a local override.
- `github.com/mattpocock/skills`: read by the refresh script and the eval scaffold at a tag; never by the plugin at run time.
- `mattpocock-skills@claude-plugins-official`: no longer a dependency; detected when still enabled.
- `plugin.json`, `marketplace.json`, this repo's `.claude/settings.json`: write the release and drop the dependency.
- Docs (`CLAUDE.md`, `README.md`, `docs/design.md`, `docs/contracts.md`, `docs/how-it-works.md`, `GLOSSARY.md`, `ATTRIBUTION.md`, ADRs 0002, 0013, 0015, 0024, 0026, 0029): written.

## Flagged concerns

- none

## Assumptions to confirm

- recommended: this effort ships as forge-sdlc 0.10.0, and ADR 0026's removal of `## Routing`, `## Gates` and `## Policy skills` moves to 0.11.0 together with the `mattpocock-skills:<name>` slot alias, so one release carries one breaking change (source: none)
- recommended: this effort builds the skill-eval harness (the `evals/skills/<name>/` layout and the baseline arm on the upstream base) with starter suites for two tracers, `wayfinder` (wrapped) and `tdd` (shipped); the other skills get their suites when they are first edited (source: none)
- recommended: the base's text, for the merge and for the baseline arm, comes from a clone of `github.com/mattpocock/skills` at the base tag through `git archive`, never a second copy committed in the repo; a local-clone override serves offline runs and tests (source: Owning and tuning the bundled skills; grilling round 2, Q4)
- recommended: the merge runs `git merge-file` per file; a file added upstream is added, a file removed upstream and unedited by forge is removed, one removed upstream but edited by forge is kept and reported (source: none)
- recommended: the shipped set is the eight skills named in the Outcome; a skill is added later by one line in `UPSTREAM.lock` and a refresh (source: grilling round 2, Q1)
- recommended: the researcher agent keeps its own procedure; shipping `forge-sdlc:research` does not make it call that skill (source: none)
- recommended: the band learns the official plugin is still enabled from the same place `claude plugin list` reads (the user's and the project's enabled plugins), the spec naming the exact source (source: none)
- recommended: that `/` lists no `upstream/` skill and the Skill tool offers none is checked in a host session during build, `validate --strict` already passing (source: A non-skill folder in the plugin)
- recommended: the lock is one line per skill, `<name>: <wrapped|shipped> <tag>@<sha> <upstream path> | <heading> | ...`, under one `repo:` line naming the source repository; the top-level `version` and `date` go (source: map "Not yet specified"; the current lock's line format)
- recommended: `pr` and `handoff` list no headings, since their readers take the whole body; the test holds them to existing with a frontmatter `name` (source: build SKILL.md; run-band.tsx)
- recommended: `skill-path` keeps `<name>` and `--root`, drops `--check`, and exits 2 for a name the lock does not list (source: Decisions so far, intent)
- recommended: the `mattpocock-skills:<name>` alias applies to slots, `slots.policy` and `allow.skills` alike, only for shipped skills, one roster problem per aliased value (source: Decisions so far, intent)
- recommended: the roster guard's automatic pass covers forge's own skills only; a shipped skill passes an enforced roster only when the roster accounts for it, as a `mattpocock-skills:*` skill did (source: ADR 0025)
- recommended: the band learns of the official plugin from `$.settings.read({ key: "enabledPlugins" })`, which merges user, project, local, flag and policy settings, and names the scope it was found in (source: hooks/types/claude-code.d.ts, settings.read)
- recommended: the m view reads `UPSTREAM.lock` and the bundled frontmatter through `$.plugin.root` and `$.fs.read`; the shipped skills get their own group in the commands tab (source: The mod reading its own plugin files; tests/forge-help.test.mjs)
- recommended: the band's handoff prompt is the bundled `handoff` body, with its frontmatter, save-location sentence and arguments line removed and the band's own save line and two fork lines kept (source: run-band.tsx HANDOFF_PROMPT)
- recommended: the refresh script exits 0 clean, 1 with conflicts, 2 for bad usage, an unknown tag or a dirty bundle, and is tested as a CLI over a temp git repo with two tags (source: CLAUDE.md bin exit-code convention; tests/slice-worktree.test.mjs)
- recommended: a skill suite's baseline arm is the engine's arm without the plugin, and the case's scaffold lays the base's folder into the workspace's project skills for it; if the scaffold cannot tell the arms apart, the suite instead pairs each case with a `-base` case loading no plugin, compared by a `baseline` grader; which one works is settled by the first `tdd` run during build (source: tests/evals.test.mjs grader arms and types; ADR 0013)
- recommended: `tests/evals.test.mjs`'s "every forge-sdlc command has a triggering case" covers forge's own skills only, not the shipped ones (source: tests/evals.test.mjs)
- recommended: `CLAUDE.md` and the frame files point at `UPSTREAM.lock` and `skill-path` for the bundled set and never restate it; the "used unmodified" wording goes wherever it appears (source: writing-for-agents, single source of truth and sediment; intent Constraints)
- recommended: five test seams, all existing but the refresh script's CLI: the lock against the bundle, the roster reader, the mod over the stand-in host, the refresh CLI, the suites without a model (source: to-spec seam discipline)
