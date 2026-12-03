# vendor-matt-skills-03: The m view reads the bundle

Labels: ready-for-agent
Status: open
Blocked by: 01
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

`/forge`'s m button lists the lock's skills from `$.plugin.root`, wrapped ones marked "read by forge"; the shipped skills get their own group in the commands tab; no install-cache read remains

## Acceptance criteria

- [ ] The m view lists the lock's skills read through the plugin root, wrapped ones marked "read by forge"
- [ ] The shipped skills sit in a commands-tab group of their own; the help test passes
- [ ] No read of the official install cache remains

## Proof

```sh
node --test tests/forge-help.test.mjs && npm run typecheck && npm run test:mod
```

The help test passes with the shipped group, and `forge.test.tsx` shows the m view listing the lock's skills over the stand-in host.
