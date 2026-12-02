---
effort: vendor-matt-skills
stage: intent
status: draft
risk: high
updated: 2026-12-02
---

# Intent: Vendor Matt's skills: one source of truth inside forge-sdlc

Map: [map.md](map.md)

## Problem

forge-sdlc depends on a second plugin it does not control, `mattpocock-skills@claude-plugins-official` (ADR 0002). Installing forge-sdlc pulls a plugin from another marketplace; the `/` typeahead shows both `/forge-sdlc:*` and `/mattpocock-skills:*`, two ways in, which the hidden-commands hooks of ADR 0024 only paper over (and from 0.7.4 to 0.9.2 did not hide at all); and an upstream release can change the loop's procedures under it, caught only by the session-start tripwire's warning.

## Outcome

Matt's skills ship inside forge-sdlc, byte-identical to a pinned upstream release, and the plugin depends on nothing else. The **wrapped skills** (the ones the frame reads by file: `wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `code-review`, `pr`, `setup-matt-pocock-skills`, `handoff`) live under `plugins/forge-sdlc/upstream/<name>/` and are never commands. The **shipped skills** (`tdd`, `prototype`, `grilling`, `domain-modeling`, `codebase-design`, `research`, `diagnosing-bugs`, `writing-for-agents`) live under `plugins/forge-sdlc/skills/<name>/` as `forge-sdlc:<name>`. One `UPSTREAM.lock` names the tag, the sha, the bundled set and the headings the frame reads; `tools/refresh-matt-skills.sh <tag>` re-copies it; tests hold the copy to the lock.

Observable: on a host with only forge-sdlc installed, `/wayfinder` lists one command, `/forge-sdlc:wayfinder`; `/forge-sdlc:tdd` runs Matt's tdd; the implementer's slot default reads `forge-sdlc:tdd`; `npm test` runs the upstream comparisons with no `MATTPOCOCK_SKILLS_ROOT` and none skip; with the official plugin still enabled, the band names the uninstall command.

## Users

The owner of a host installing forge-sdlc, who gets one plugin and one way in. The maintainer (this repository), who bumps Matt's skills by running one script and reading the diff. Hosts whose `forge.yaml` names `mattpocock-skills:<name>` in a slot, who get a deprecation line and keep working through 0.10.x.

## Constraints

- Matt's files are copied unmodified, whole folders (sibling files, `agents/openai.yaml`), with his MIT notice in `ATTRIBUTION.md`; the frame stays in forge's own files (design rule 3).
- The frame's procedures do not change: every skill that reads a wrapped skill by file keeps doing so through `bin/skill-path.mjs`.
- Public repo: the refresh script is adapted from the work plugin's, carrying no private names, paths or checks.
- The plugin goes to 0.10.0 (the dependency dropped, the slot defaults renamed). 0.10.0 is also when `## Routing`, `## Gates` and `## Policy skills` are due to go (ADR 0026); the two must not ride one release by accident.
- Decisions that change `docs/design.md` get `Decision:` lines and ADR 0029, superseding ADRs 0002 and 0024.

## Open questions

none

## Decisions so far

- Destination settled by grilling on 2026-12-02, three rounds, 25 questions, every recommendation accepted:
  - Problem: a second plugin forge does not control, two ways in, and silent upstream change. Destination: `intent.md` through the normal loop (risk high).
  - Matt's skills stay unmodified, byte-identical to a pinned release; whole folders, MIT notice in `ATTRIBUTION.md`.
  - Wrapped skills under `upstream/<name>/`, read by file, never commands; the hidden-commands module, its hooks and tests go, ADR 0024 superseded.
  - Shipped skills as `forge-sdlc:<name>`: the five slot defaults plus `research`, `diagnosing-bugs`, `writing-for-agents`; the lock is the set.
  - `setup-matt-pocock-skills` and `handoff` wrapped; `/forge-sdlc:init` does setup's job; the band reads `handoff` from the bundled file instead of its copy; `triage` not bundled.
  - One `UPSTREAM.lock` (tag, sha, set with wrapped or shipped, headings); `tools/refresh-matt-skills.sh <tag>` adapted without the work plugin's template check; never commits.
  - The session-start `skills-version` hook, its eval cases and `skill-path.mjs --check` go; tests hold the bundle to the lock; `skill-path.mjs` stays, resolving inside the plugin; `MATTPOCOCK_SKILLS_ROOT` goes and no upstream comparison skips.
  - Old `mattpocock-skills:<name>` slot values read as `forge-sdlc:<name>` with a band deprecation line, removed in 0.11.0; the plugin goes to 0.10.0.
  - The `m` button lists the bundled set, wrapped skills marked read by forge.
  - The official plugin still enabled on a host: a band problem line naming the uninstall command, no hiding.
  - This repository drops the dependency from `plugin.json`, `allowCrossMarketplaceDependenciesOn` and the description from `marketplace.json`, and the official plugin's enable flag from `.claude/settings.json`.
  - ADR 0029 supersedes ADRs 0002 and 0024; `Decision:` lines in `design.md`.
  - Glossary: **wrapped skill**, **shipped skill**, **bundled skills**.
- [The mod reading its own plugin files](../../../.scratch/vendor-matt-skills/issues/02-the-mod-reading-its-own-plugin-files.md): `$.plugin.root` plus `$.fs.read` reaches `upstream/` and `UPSTREAM.lock`, installed or local; the run pane's stand-in host needs cases for the new paths.
- [A non-skill folder in the plugin](../../../.scratch/vendor-matt-skills/issues/01-a-non-skill-folder-in-the-plugin.md): `upstream/` and whole copied skill folders pass `validate --strict` with no warning; the loader reads only `skills/<name>/` and manifest paths; the cache keeps non-skill folders.

## Out of scope

- emag-sdlc's own copy (its separate `pocock-skills` plugin): a later effort there, noted in the port queue.
- Editing Matt's text, or adopting skills forge neither wraps nor ships (`triage`, `implement`, `retro`, the in-progress set).
- Hiding the official plugin's commands on a host that keeps it installed.

Risk is high: the change touches `plugins/forge-sdlc/hooks/**` (the hidden-commands hooks, the band, the `m` button, the skills-version hook) and `plugins/forge-sdlc/.claude-plugin/**` (the dependency), both `risk.high` globs in `docs/agents/forge.md`.

## Assumptions to confirm

- recommended: this effort ships as forge-sdlc 0.10.0, and ADR 0026's removal of `## Routing`, `## Gates` and `## Policy skills` moves to 0.11.0 together with the `mattpocock-skills:<name>` slot alias, so one release carries one breaking change (source: none)
- recommended: the shipped set is the eight skills named in the Outcome; a skill is added later by one line in `UPSTREAM.lock` and a refresh (source: grilling round 2, Q1)
- recommended: the researcher agent keeps its own procedure; shipping `forge-sdlc:research` does not make it call that skill (source: none)
- recommended: the refresh script reads a clone of `github.com/mattpocock/skills` at a release tag through `git archive`, with a local-clone override for offline runs and tests, as the work plugin's does (source: grilling round 2, Q4)
- recommended: the band learns the official plugin is still enabled from the same place `claude plugin list` reads (the user's and the project's enabled plugins), the spec naming the exact source (source: none)
- recommended: that `/` lists no `upstream/` skill and the Skill tool offers none is checked in a host session during build, `validate --strict` already passing (source: A non-skill folder in the plugin)
