# 29. Matt Pocock's skills bundled as forge's own copies

Status: accepted, 2026-12-03; supersedes ADR 0002 and ADR 0024; amends ADR 0013 (the shipped skills load inside an eval run) and ADR 0015 (the allowlist goes); re-dates ADR 0026's removals to 0.11.0

## Context

forge-sdlc depended on a plugin it does not control, `mattpocock-skills@claude-plugins-official` ([ADR 0002](0002-depend-on-the-official-pocock-plugin.md)). The install reached into another marketplace, and only worked because this one allowlisted it ([ADR 0015](0015-marketplace-allowlists-the-official-dependency.md)). The `/` typeahead offered `/forge-sdlc:*` and `/mattpocock-skills:*` side by side, and the hidden-commands hooks of [ADR 0024](0024-wrapped-upstream-commands-hidden-not-disabled.md) only papered over it: from 0.7.4 to 0.9.2 they hid nothing. An upstream release could change the procedures the loop reads by file, and only the session-start `skills-version` tripwire noticed, with a warning. The owner also wants to edit Matt's skills and keep an edit only when evals show it is no worse, and a dependency installed from someone else's release cannot be edited.

## Decision

- **Bundled skills.** Matt's skills ship inside forge-sdlc as forge's own copies, each forked from a pinned upstream release, its **upstream base** (a release tag and its commit). A **wrapped** skill, one the frame reads by file, lives under `plugins/forge-sdlc/upstream/<name>/` and is never a command; a **shipped** skill lives under `plugins/forge-sdlc/skills/<name>/` and is offered as `forge-sdlc:<name>`. The plugin depends on nothing else: `plugin.json` has no `dependencies`, and `marketplace.json` no `allowCrossMarketplaceDependenciesOn`.
- **One lock.** `plugins/forge-sdlc/UPSTREAM.lock` is the one list of the bundle: per skill its kind, its base, its upstream path and the headings the frame reads. `npm test` holds the bundle to the lock (`tests/upstream.test.mjs`): a lock line with no folder, a folder with no line, a skill in the wrong place or a dropped heading fails before it ships. Documents point at the lock and never restate the set.
- **The resolver narrows.** `bin/skill-path.mjs <name>` prints the bundled `SKILL.md` (under `upstream/` for a wrapped skill, `skills/` for a shipped one) and exits 2 for a name the lock does not list; `--root` stays. `--check`, the `skills-version` hook and `MATTPOCOCK_SKILLS_ROOT` go with the install they read.
- **Edited against evals.** The owner edits a bundled skill and keeps the edit only when its case in the `skills` eval suite scores no worse than the paired `-base` case, which loads no plugin and runs the skill's upstream base.
- **One refresh.** `tools/refresh-matt-skills.sh <tag>` merges a newer upstream release into the copies three-way per file from each skill's base, rewrites the merged bases in the lock, leaves conflicts marked and commits nothing.
- **One way in.** The wrapped skills are not commands, so nothing needs hiding: the run pane's `command.describe` hooks and `hidden-commands.ts` go. A host that still has the official plugin enabled sees one band problem per settings scope, naming the `claude plugin uninstall` command for it.
- **Hosts move over without breaking.** The slot defaults become `forge-sdlc:<name>`. A `mattpocock-skills:<name>` a roster still names reads as `forge-sdlc:<name>` when the lock ships `<name>`, with one band line each, until 0.11.0.
- **One breaking change per release.** This ships as 0.10.0 alone. ADR 0026's removal of `## Routing`, `## Policy skills` and `## Gates` moves from 0.10.0 to 0.11.0, together with the slot alias.

## Consequences

- Installing forge-sdlc installs one plugin from one marketplace; ADR 0015's allowlist and its manual install line are gone.
- Upstream changes reach the loop only through a refresh the owner reviews as one diff, so the procedures cannot change under a running loop between releases. The tripwire is now `npm test`, not a session warning.
- ADR 0013's consequence that Matt's model-invoked skills are unavailable inside an eval run stops holding: the shipped skills load with the plugin. Its `upstream` suite goes; the `skills` suite takes its place.
- ADR 0024's hooks are removed rather than repaired. ADR 0009 (forge commands chained by file) is why this is safe: no stage depends on a menu entry.
- `ATTRIBUTION.md` at the repository root credits the bundle as derived from Matt Pocock's skills (MIT) at their upstream base.
- A host with `mattpocock-skills:<name>` in its `forge.yaml` has until 0.11.0 to write `forge-sdlc:<name>`; a host on 0.9.x has until 0.11.0 to move its deprecated `forge.md` sections.
