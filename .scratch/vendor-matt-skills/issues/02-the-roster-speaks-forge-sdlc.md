# vendor-matt-skills-02: The roster speaks forge-sdlc:

Labels: ready-for-agent
Status: open
Blocked by: 01
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

Five slot defaults read `forge-sdlc:<name>`; a `mattpocock-skills:<name>` the lock ships is aliased in slots, `slots.policy` and `allow.skills` with one deprecation problem each; the roster guard auto-passes forge's own skills only; agents, ROLES.md and ROUTING.md name the new defaults

## Acceptance criteria

- [ ] The five slot defaults read `forge-sdlc:<name>`
- [ ] A shipped `mattpocock-skills:<name>` in a slot, `slots.policy` or `allow.skills` resolves to `forge-sdlc:<name>` with one deprecation problem each; an unbundled one is left as written
- [ ] An enforced roster with `implementer.tdd: disabled` denies `forge-sdlc:tdd` and still passes `forge-sdlc:spec`
- [ ] Agents, ROLES.md and ROUTING.md name the new defaults

## Proof

```sh
node --test tests/roster-reader.test.mjs tests/roster-guard.test.mjs tests/roster-bin.test.mjs tests/roster-docs.test.mjs && test "$(node plugins/forge-sdlc/bin/roster.mjs implementer.tdd --project .)" = forge-sdlc:tdd
```

The alias, deprecation-problem and guard tests pass, and this repo's implementer slot resolves to `forge-sdlc:tdd`.
