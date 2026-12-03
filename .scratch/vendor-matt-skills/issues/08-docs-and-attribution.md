# vendor-matt-skills-08: Docs and attribution

Labels: ready-for-agent
Status: open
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
