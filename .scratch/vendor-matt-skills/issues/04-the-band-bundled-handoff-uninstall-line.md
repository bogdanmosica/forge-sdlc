# vendor-matt-skills-04: The band: bundled handoff, uninstall line

Labels: ready-for-agent
Status: open
Blocked by: 01
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

H handoff prompt is the bundled `handoff` body with the band's save line and fork lines; with `mattpocock-skills@*` enabled in any settings scope the band shows the `claude plugin uninstall … --scope <scope>` line

## Acceptance criteria

- [ ] The H handoff prompt is the bundled handoff body with the band's save line and two fork lines
- [ ] With `mattpocock-skills@*` enabled in any settings scope, the band shows one uninstall line naming that scope; absent otherwise
- [ ] The band hides nothing

## Proof

```sh
npm run typecheck && npm run test:mod
```

`run-band.test.tsx` passes: the handoff prompt is the bundled body, and the uninstall line appears only when the stand-in enables the official plugin.
