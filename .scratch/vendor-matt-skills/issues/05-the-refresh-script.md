# vendor-matt-skills-05: The refresh script

Labels: ready-for-agent
Status: resolved
Blocked by: 01
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

`tools/refresh-matt-skills.sh <tag>` merges a release three-way per file from each skill's base, rewrites the lock's bases, never commits; exit 0/1/2; offline clone override; tested over a temp repo with two tags

## Acceptance criteria

- [ ] A forge edit and a non-overlapping upstream edit both survive
- [ ] An overlapping edit leaves conflict markers and exits 1 with the conflicted files listed
- [ ] Added file added; removed unedited file removed; removed edited file kept and reported
- [ ] The lock's base is rewritten; nothing is committed
- [ ] An unknown tag or a dirty bundle exits 2; a local-clone override serves offline runs
- [ ] No private names, paths or checks from the work plugin's script

## Proof

```sh
node --test tests/refresh-matt-skills.test.mjs
```

The CLI test passes over a temp repo with two tags: both edits survive, overlap leaves markers and exit 1, add/remove/kept-and-reported hold, the lock base is rewritten, no commit, unknown tag and dirty bundle exit 2.

## Assumptions

- recommended: the local-clone override is `MATT_SKILLS_SRC=<clone>`, the name slice 06's scaffold reads for the same source (source: spec, "an environment override naming a local clone")
- recommended: every refusal before a write (no lock, a malformed entry, a path missing at the base or the tag, a failed clone) exits 2 like an unknown tag, and nothing is written (source: spec, "exit ... 2 for bad usage, an unknown tag or a dirty bundle")
- recommended: a lock entry with no bundled folder gets the release's folder whole, and a file forge removed stays removed, reported as `skipped:` when upstream changed it (source: spec, "a skill is added later by one line in UPSTREAM.lock and a refresh")


## Comments

merged 869a44b. Review record: .forge/review/vendor-matt-skills-05.md (clean after 2 fix rounds).
