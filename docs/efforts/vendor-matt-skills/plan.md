---
effort: vendor-matt-skills
stage: plan
status: accepted
risk: high
updated: 2026-12-03
---

# Plan: Vendor Matt's skills: one source of truth inside forge-sdlc

Spec: [spec.md](spec.md). Tickets: `.scratch/vendor-matt-skills/issues/` (`01`…`08` slice files beside the map's resolved tickets). The tracker carries the live state (claims, frontier, closed); this file is the approved breakdown.

## Slices

| nn | title | blocked by | delivers |
| --- | --- | --- | --- |
| 01 | The bundle and its lock | none | The 16 skills copied from 1.3.1 into `upstream/` (8 wrapped) and `skills/` (8 shipped); `UPSTREAM.lock` in the per-skill format; `upstream.mjs` narrowed to `readLock`/`skillFile`; `skill-path` resolves inside the plugin, exits 2 for an unlisted name, loses `--check`; the `skills-version` hook, its eval case and test, the `upstream` suite and every `MATTPOCOCK_SKILLS_ROOT` skip go; stage tests compare against the bundle |
| 02 | The roster speaks forge-sdlc: | 01 | Five slot defaults read `forge-sdlc:<name>`; a `mattpocock-skills:<name>` the lock ships is aliased in slots, `slots.policy` and `allow.skills` with one deprecation problem each; the roster guard auto-passes forge's own skills only; agents, ROLES.md and ROUTING.md name the new defaults |
| 03 | The m view reads the bundle | 01 | `/forge`'s m button lists the lock's skills from `$.plugin.root`, wrapped ones marked "read by forge"; the shipped skills get their own group in the commands tab; no install-cache read remains |
| 04 | The band: bundled handoff, uninstall line | 01 | H handoff prompt is the bundled `handoff` body with the band's save line and fork lines; with `mattpocock-skills@*` enabled in any settings scope the band shows the `claude plugin uninstall … --scope <scope>` line |
| 05 | The refresh script | 01 | `tools/refresh-matt-skills.sh <tag>` merges a release three-way per file from each skill's base, rewrites the lock's bases, never commits; exit 0/1/2; offline clone override; tested over a temp repo with two tags |
| 06 | The skill-eval harness | 05 | A `skills` suite with `wayfinder` and `tdd` starter suites; a scaffold helper lays the upstream base for the baseline arm from the refresh's source; `evals.test.mjs` parses and builds them, its triggering-case test limited to forge's own skills |
| 07 | One plugin: the dependency goes | 02, 03, 04 | `plugin.json` 0.10.0 without `dependencies`; `marketplace.json` without the allowlist; this repo's `.claude/settings.json` without the enable flag; the hidden-commands module, its hooks and tests removed; init sends no one to `setup-matt-pocock-skills` |
| 08 | Docs and attribution | 06, 07 | ADR 0029 (supersedes 0002, 0024; amends 0013, 0015); `Decision:` lines in design.md; ADR 0026 removals re-dated 0.11.0; CLAUDE.md points at the lock; README, contracts, how-it-works, glossary tripwire; "used unmodified" gone from frame files; `ATTRIBUTION.md` added |

### Proofs

#### 01

```sh
env -u MATTPOCOCK_SKILLS_ROOT node --test tests/upstream.test.mjs tests/wayfinder.test.mjs tests/intent.test.mjs tests/spec.test.mjs tests/plan.test.mjs tests/build.test.mjs tests/evals.test.mjs && ! grep -rn MATTPOCOCK_SKILLS_ROOT tests plugins/forge-sdlc
```

The bundle-against-lock tests and the stage comparisons pass with no upstream install in reach, and no skip on `MATTPOCOCK_SKILLS_ROOT` remains.

#### 02

```sh
node --test tests/roster-reader.test.mjs tests/roster-guard.test.mjs tests/roster-bin.test.mjs tests/roster-docs.test.mjs && test "$(node plugins/forge-sdlc/bin/roster.mjs implementer.tdd --project .)" = forge-sdlc:tdd
```

The alias, deprecation-problem and guard tests pass, and this repo's implementer slot resolves to `forge-sdlc:tdd`.

#### 03

```sh
node --test tests/forge-help.test.mjs && npm run typecheck && npm run test:mod
```

The help test passes with the shipped group, and `forge.test.tsx` shows the m view listing the lock's skills over the stand-in host.

#### 04

```sh
npm run typecheck && npm run test:mod
```

`run-band.test.tsx` passes: the handoff prompt is the bundled body, and the uninstall line appears only when the stand-in enables the official plugin.

#### 05

```sh
node --test tests/refresh-matt-skills.test.mjs
```

The CLI test passes over a temp repo with two tags: both edits survive, overlap leaves markers and exit 1, add/remove/kept-and-reported hold, the lock base is rewritten, no commit, unknown tag and dirty bundle exit 2.

#### 06

```sh
node --test tests/evals.test.mjs && claude plugin eval plugins/forge-sdlc --suite skills --max-cost-usd 0
```

The `skills` suite's `wayfinder` and `tdd` cases parse and scaffold, and the eval engine loads every case at no cost.

#### 07

```sh
npm run validate && node --test tests/manifests.test.mjs && ! grep -rn mattpocock-skills plugins/forge-sdlc/.claude-plugin .claude-plugin .claude/settings.json && ! test -e plugins/forge-sdlc/hooks/run-pane/hidden-commands.ts
```

`validate --strict` passes with no dependency, the manifests test asserts 0.10.0 alone, and the hidden-commands module is gone.

#### 08

```sh
npm test && test -f ATTRIBUTION.md && ls docs/adr/0029-*.md && ! grep -rn "used unmodified" CLAUDE.md README.md docs/design.md plugins/forge-sdlc
```

The whole suite is green, ADR 0029 and the attribution exist, and no frame file or always-loaded doc still claims "used unmodified".

## Order of work

- Frontier at start: 01
- 02, 03, 04 and 05 after 01, in parallel
- 06 after 05
- 07 after 02, 03 and 04
- 08 after 06 and 07

## Risks

- 01 is the largest slice (16 folders, the lock, the module, and the removals that depend on the old lock): the copy is mechanical, and the implementer starts a continuation if it hits its context budget.
- Slices 02, 03, 04 and 07 touch `risk.high` paths (`plugins/forge-sdlc/hooks/**`, `.claude-plugin/**`): every slice-review runs all three axes, and the effort stays attended.
- The baseline arm's mechanism is the spec's least certain line: 06 settles it on the first `tdd` run, with the paired `-base` case as the fallback.
- The refresh script is adapted from the work plugin: 05's acceptance holds it to no private names, paths or checks, and slice-review's standards axis checks it.
- The never-a-command rule for `upstream/` is observed only in a host session: 08 records it as Gate 4 evidence.
- Parallel slices 03 and 04 both extend `run-pane.fixture.tsx`: the merger takes the second merge's conflict there.

## Prefactoring

- 01 is the prefactor: narrowing the `upstream` module to the lock and the bundle makes every later slice read one source.
