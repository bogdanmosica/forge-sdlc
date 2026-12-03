# vendor-matt-skills-04: The band: bundled handoff, uninstall line

Labels: ready-for-agent
Status: resolved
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

## Assumptions

- recommended: the band's "two fork lines" are its own save line ("Reply with the document only … saved to the temporary directory … for you") and its facts-only line, so the prompt is the bundled body, less frontmatter, save sentence and arguments line, then those two lines (source: spec l.101 "keeps its two fork lines"; run-band.tsx HANDOFF_PROMPT)
- recommended: the uninstall line reads `enabledPlugins` per source for the scopes `claude plugin uninstall --scope` takes (user, project, local), one key read each; a flag or policy enable gets no line, since no uninstall command removes it (source: spec l.102 "naming claude plugin uninstall … --scope <scope>, with the scope where it was found")
- recommended: a plugin key `mattpocock-skills@<marketplace>` true in several scopes is one problem per scope, each naming its own command (source: spec l.102 "the scope where it was found")
- recommended: the two handoff texts the band strips are named in a comment of UPSTREAM.lock and held by tests/upstream.test.mjs, not listed as lock headings, since handoff lists no headings and the hidden-command list follows the headed entries (source: spec l.218 "`pr` and `handoff` list no headings, since their readers take the whole body"; review round 0 Standards)

## Comments

resolved: reviewed clean, merged 4ea516a. Review record: /Users/mosica.bogdan/Desktop/personal/forge-sdlc/.forge/review/vendor-matt-skills-04.md
