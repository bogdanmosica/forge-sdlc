# vendor-matt-skills-08: Docs and attribution

Labels: ready-for-agent
Status: resolved
Blocked by: 06, 07
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

ADR 0029 (supersedes 0002, 0024; amends 0013, 0015); `Decision:` lines in design.md; ADR 0026 removals re-dated 0.11.0; CLAUDE.md points at the lock; README, contracts, how-it-works, glossary tripwire; "used unmodified" gone from frame files; `ATTRIBUTION.md` added

## Acceptance criteria

- [ ] ADR 0029 supersedes 0002 and 0024 and amends 0013 and 0015; ADR 0026's removals re-dated 0.11.0
- [ ] `docs/design.md` has `Decision:` lines for design rule 3, section 10 and the release notes
- [ ] CLAUDE.md points at the lock and never lists the set; README, contracts, how-it-works and the glossary's tripwire updated
- [ ] "used unmodified" gone from frame files; ATTRIBUTION.md credits the bundle (MIT) at its upstream base
- [ ] Gate 4 evidence: a host session shows `/` lists no `upstream/` skill

## Proof

```sh
npm test && test -f ATTRIBUTION.md && ls docs/adr/0029-*.md && ! grep -rn "used unmodified" CLAUDE.md README.md docs/design.md plugins/forge-sdlc
```

The whole suite is green, ADR 0029 and the attribution exist, and no frame file or always-loaded doc still claims "used unmodified".

## Assumptions

- recommended: ATTRIBUTION.md at the repo root and an identical copy in the plugin folder, since an install carries only the plugin (source: spec story 40; MIT notice condition)
- recommended: the release-notes Decision line is "Decision (release 0.10.0)" in design.md §10, since the repository has no CHANGELOG or release-notes heading (source: spec l.115-118)
- recommended: the upstream base named in ATTRIBUTION.md is v1.3.1@24fe0ef7737efae15c87225755e9f6f5965e4888, as UPSTREAM.lock records it; the MIT text is the one in the installed 1.3.1 cache's LICENSE (source: spec, "copied from the 1.3.1 release")
- recommended: ADR 0029 is dated 2026-12-03, the day it was written (source: the ADR format of docs/adr/)
- recommended: story 46, a host session's `/` listing no `upstream/` skill, is the owner's manual check at Gate 4; no agent run can show the typeahead, so this slice leaves it undone (source: spec story 46)

## Comments

clean: review record /Users/mosica.bogdan/Desktop/personal/forge-sdlc/.forge/review/vendor-matt-skills-08.md; merged 21e162d3cc01febb8984bd0976c281a659321745 into feat/vendor-matt-skills.
