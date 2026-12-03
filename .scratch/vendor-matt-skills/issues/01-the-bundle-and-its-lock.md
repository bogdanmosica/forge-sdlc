# vendor-matt-skills-01: The bundle and its lock

Labels: ready-for-agent
Status: resolved
Blocked by: none
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

The 16 skills copied from 1.3.1 into `upstream/` (8 wrapped) and `skills/` (8 shipped); `UPSTREAM.lock` in the per-skill format; `upstream.mjs` narrowed to `readLock`/`skillFile`; `skill-path` resolves inside the plugin, exits 2 for an unlisted name, loses `--check`; the `skills-version` hook, its eval case and test, the `upstream` suite and every `MATTPOCOCK_SKILLS_ROOT` skip go; stage tests compare against the bundle

## Acceptance criteria

- [ ] Every lock entry has its folder in the place its kind says, and every bundled folder has an entry
- [ ] Every wrapped skill's headings open a line of its SKILL.md; every shipped skill's frontmatter name equals its folder
- [ ] `skill-path <name>` prints the bundled file; an unlisted name exits 2; `--check` is gone
- [ ] The skills-version hook, its hooks.json entry, eval case and test, and the upstream eval suite are removed
- [ ] Stage comparison tests read the bundle and none skips

## Proof

```sh
env -u MATTPOCOCK_SKILLS_ROOT node --test tests/upstream.test.mjs tests/wayfinder.test.mjs tests/intent.test.mjs tests/spec.test.mjs tests/plan.test.mjs tests/build.test.mjs tests/evals.test.mjs && ! grep -rn MATTPOCOCK_SKILLS_ROOT tests plugins/forge-sdlc
```

The bundle-against-lock tests and the stage comparisons pass with no upstream install in reach, and no skip on `MATTPOCOCK_SKILLS_ROOT` remains.

## Comments

- clean: review record .forge/review/vendor-matt-skills-01.md, merged 508d684 into feat/vendor-matt-skills.
