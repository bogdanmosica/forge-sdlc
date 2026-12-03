# vendor-matt-skills-03: The m view reads the bundle

Labels: ready-for-agent
Status: resolved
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

## Assumptions

- recommended: the m view lists the bundled skills in UPSTREAM.lock's order as one group titled Bundled; a shipped skill shows as its `/forge-sdlc:<name>` command, a wrapped one by its bare name with the hint "(read by forge)", since it is never a command; a lock entry whose SKILL.md is unreadable is left out, as the panel leaves out any unreadable skill (source: spec, "The `m` button reads the bundle"; story 12)
- recommended: the m button reads "bundled (<n>)" / "hide bundled", and it is absent without a lock, as it was absent without a cached release (source: spec, "The `m` button reads the bundle")
- recommended: the commands tab keeps slice 01's "Skills" group for the shipped skills; the help test holds it to exactly the lock's shipped names (source: spec, "the shipped skills appear in the commands tab under a group of their own")
- recommended: hooks/lock.mjs and lock.d.mts are added byte-for-byte as slice 02 adds them (with bin/upstream.mjs re-exporting parseLock), so one parser serves both and the merge of the two adds is clean (source: the build note on slice 02's lock.mjs)

## Answer

Merged '2333bf9'. Review record: `.forge/review/vendor-matt-skills-03.md` (clean after one fix round).
