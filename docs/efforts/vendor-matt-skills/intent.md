---
effort: vendor-matt-skills
stage: intent
status: accepted
risk: high
updated: 2026-12-02
---

# Intent: Vendor Matt's skills: one source of truth inside forge-sdlc

Map: [map.md](map.md)

## Problem

forge-sdlc depends on a second plugin it does not control, `mattpocock-skills@claude-plugins-official` (ADR 0002). Installing forge-sdlc pulls a plugin from another marketplace; the `/` typeahead shows both `/forge-sdlc:*` and `/mattpocock-skills:*`, two ways in, which the hidden-commands hooks of ADR 0024 only paper over (and from 0.7.4 to 0.9.2 did not hide at all); and an upstream release can change the loop's procedures under it, caught only by the session-start tripwire's warning.

## Outcome

Matt's skills ship inside forge-sdlc as forge's own copies, forked from a pinned upstream release that each skill's **upstream base** records, and the plugin depends on nothing else. The owner edits the copies freely; an upstream release reaches them by a three-way merge from the base, and evals decide whether an edit, or an upstream change, is kept. The **wrapped skills** (the ones the frame reads by file: `wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `code-review`, `pr`, `setup-matt-pocock-skills`, `handoff`) live under `plugins/forge-sdlc/upstream/<name>/` and are never commands. The **shipped skills** (`tdd`, `prototype`, `grilling`, `domain-modeling`, `codebase-design`, `research`, `diagnosing-bugs`, `writing-for-agents`) live under `plugins/forge-sdlc/skills/<name>/` as `forge-sdlc:<name>`. One `UPSTREAM.lock` names each skill's upstream base, whether it is wrapped or shipped, and the headings the frame reads; `tools/refresh-matt-skills.sh <tag>` merges a new release into the copies (clean hunks applied, conflicts marked, nothing committed); tests hold the wrapped skills to their headings. Each bundled skill has an eval suite under `plugins/forge-sdlc/evals/skills/<name>/` whose `baseline` arm runs the upstream base, run on demand.

Observable: on a host with only forge-sdlc installed, `/wayfinder` lists one command, `/forge-sdlc:wayfinder`; `/forge-sdlc:tdd` runs Matt's tdd; the implementer's slot default reads `forge-sdlc:tdd`; `npm test` runs the upstream comparisons with no `MATTPOCOCK_SKILLS_ROOT` and none skip; with the official plugin still enabled, the band names the uninstall command; an edit to `upstream/wayfinder/SKILL.md` is kept only when `claude plugin eval plugins/forge-sdlc --suite skills/wayfinder` shows it no worse than its baseline.

## Users

The owner of a host installing forge-sdlc, who gets one plugin and one way in. The owner of forge-sdlc (this repository), who tunes the copies against evals and merges upstream releases by running one script and resolving what conflicts. Hosts whose `forge.yaml` names `mattpocock-skills:<name>` in a slot, who get a deprecation line and keep working through 0.10.x.

## Constraints

- The copies are imported as whole folders (sibling files, `agents/openai.yaml`) and are forge's to edit; `ATTRIBUTION.md` credits them as derived from Matt Pocock's skills (MIT) at their upstream base, with forge's modifications. Design rule 3 and `CLAUDE.md`'s "used unmodified" are rewritten by ADR 0029.
- Skill evals cost money and vary run to run: they run on demand with `--max-cost-usd`, never in `npm test`, which keeps checking only that the suites parse and their fixtures build.
- The frame's procedures do not change: every skill that reads a wrapped skill by file keeps doing so through `bin/skill-path.mjs`.
- Public repo: the refresh script is adapted from the work plugin's, carrying no private names, paths or checks.
- The plugin goes to 0.10.0 (the dependency dropped, the slot defaults renamed). 0.10.0 is also when `## Routing`, `## Gates` and `## Policy skills` are due to go (ADR 0026); the two must not ride one release by accident.
- Decisions that change `docs/design.md` get `Decision:` lines and ADR 0029, superseding ADRs 0002 and 0024.

## Open questions

none

## Decisions so far

- Destination settled by grilling on 2026-12-02, three rounds, 25 questions, every recommendation accepted:
  - Problem: a second plugin forge does not control, two ways in, and silent upstream change. Destination: `intent.md` through the normal loop (risk high).
  - Matt's skills stay unmodified, byte-identical to a pinned release; whole folders, MIT notice in `ATTRIBUTION.md` (overturned at Gate 1: see Owning and tuning the bundled skills).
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
- [Owning and tuning the bundled skills](../../../.scratch/vendor-matt-skills/issues/03-owning-and-tuning-the-bundled-skills.md): reopened at Gate 1; the copies are a fork the owner edits, every skill wrapped or shipped; upstream reaches them by a three-way merge from each skill's upstream base; per-skill eval suites with a baseline arm on the base decide edits and upstream changes, on demand; credited as derived (MIT); `bundled skills` redefined, `upstream base` added.

## Out of scope

- emag-sdlc's own copy (its separate `pocock-skills` plugin): a later effort there, noted in the port queue.
- Adopting skills forge neither wraps nor ships (`triage`, `implement`, `retro`, the in-progress set).
- Hiding the official plugin's commands on a host that keeps it installed.

Risk is high: the change touches `plugins/forge-sdlc/hooks/**` (the hidden-commands hooks, the band, the `m` button, the skills-version hook) and `plugins/forge-sdlc/.claude-plugin/**` (the dependency), both `risk.high` globs in `docs/agents/forge.md`.

## Assumptions to confirm

- recommended: this effort ships as forge-sdlc 0.10.0, and ADR 0026's removal of `## Routing`, `## Gates` and `## Policy skills` moves to 0.11.0 together with the `mattpocock-skills:<name>` slot alias, so one release carries one breaking change (source: none)
- recommended: this effort builds the skill-eval harness (the `evals/skills/<name>/` layout and the baseline arm on the upstream base) with starter suites for two tracers, `wayfinder` (wrapped) and `tdd` (shipped); the other skills get their suites when they are first edited (source: none)
- recommended: the base's text, for the merge and for the baseline arm, comes from a clone of `github.com/mattpocock/skills` at the base tag through `git archive`, never a second copy committed in the repo; a local-clone override serves offline runs and tests (source: Owning and tuning the bundled skills; grilling round 2, Q4)
- recommended: the merge runs `git merge-file` per file; a file added upstream is added, a file removed upstream and unedited by forge is removed, one removed upstream but edited by forge is kept and reported (source: none)
- recommended: the shipped set is the eight skills named in the Outcome; a skill is added later by one line in `UPSTREAM.lock` and a refresh (source: grilling round 2, Q1)
- recommended: the researcher agent keeps its own procedure; shipping `forge-sdlc:research` does not make it call that skill (source: none)
- recommended: the band learns the official plugin is still enabled from the same place `claude plugin list` reads (the user's and the project's enabled plugins), the spec naming the exact source (source: none)
- recommended: that `/` lists no `upstream/` skill and the Skill tool offers none is checked in a host session during build, `validate --strict` already passing (source: A non-skill folder in the plugin)
