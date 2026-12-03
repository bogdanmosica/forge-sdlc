# vendor-matt-skills-07: One plugin: the dependency goes

Labels: ready-for-agent
Status: open
Blocked by: 02, 03, 04
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

`plugin.json` 0.10.0 without `dependencies`; `marketplace.json` without the allowlist; this repo's `.claude/settings.json` without the enable flag; the hidden-commands module, its hooks and tests removed; init sends no one to `setup-matt-pocock-skills`

## Acceptance criteria

- [ ] `plugin.json` reads 0.10.0 with no `dependencies`
- [ ] `marketplace.json` has no cross-marketplace allowlist or "Depends on" sentence; `.claude/settings.json` has no official enable flag
- [ ] The hidden-commands module, its hooks and tests are removed
- [ ] Init sends no one to `setup-matt-pocock-skills`

## Proof

```sh
npm run validate && node --test tests/manifests.test.mjs && ! grep -rn mattpocock-skills plugins/forge-sdlc/.claude-plugin .claude-plugin .claude/settings.json && ! test -e plugins/forge-sdlc/hooks/run-pane/hidden-commands.ts
```

`validate --strict` passes with no dependency, the manifests test asserts 0.10.0 alone, and the hidden-commands module is gone.
