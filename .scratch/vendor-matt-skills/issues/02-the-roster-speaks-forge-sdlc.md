# vendor-matt-skills-02: The roster speaks forge-sdlc:

Labels: ready-for-agent
Status: resolved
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

## Assumptions

- recommended: implementer.tdd is a required slot and cannot be disabled; the guard tests show the criterion by filling implementer.tdd with another skill (denies forge-sdlc:tdd) and by domain-modeling: disabled (denies forge-sdlc:domain-modeling), forge-sdlc:spec passing in both (source: spec, "The roster guard keeps its meaning")
- recommended: the alias also covers the deprecated "## Policy skills" section of forge.md (source: spec, "Roster aliasing in the roster reader")
- recommended: resolveRoster takes an optional { shipped }; callers pass the lock's shipped names and roster.mjs stays pure, reading no file (source: spec, "Roster aliasing in the roster reader")
- recommended: the stage skills' call sites (spec, intent, wayfinder) and their tests move to the new defaults, held by roster-slots.test.mjs (source: spec, "The five slot defaults become forge-sdlc:<name>")

## Comments

resolved: merged 7b7187c into feat/vendor-matt-skills; review record .forge/review/vendor-matt-skills-02.md (clean).
