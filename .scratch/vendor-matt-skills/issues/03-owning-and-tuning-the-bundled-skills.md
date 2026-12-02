# Owning and tuning the bundled skills

Type: grilling
Status: resolved
Labels: wayfinder:grilling
Blocked by: none
Map: ../map.md

## Question

The owner, at Gate 1 (2026-12-02): "me as owner of sdlc i want to update my copies of Matt's skills, also based on evals". This overturns the decision that the bundled skills stay byte-identical to upstream (grilling round 1, Q3; design rule 3). How are forge's copies owned and edited, how does an upstream release still reach them, and how do evals decide whether an edit (or an upstream change) is kept?

## Answer

Resolved 2026-12-02 by grilling with the owner, six questions, every recommendation accepted:

1. The copies are a fork the owner edits freely. `UPSTREAM.lock` records each skill's **upstream base**; a refresh to a new tag merges three-way per file (base → forge's copy, base → the new release), applies clean hunks, leaves conflicts marked, commits nothing.
2. Every bundled skill is editable, wrapped ones included; the lock's heading list becomes forge's own contract between a wrapped skill and the frame, held by tests.
3. Each bundled skill gets an eval suite under `plugins/forge-sdlc/evals/skills/<name>/` with a `baseline` arm running its upstream base: an edit is kept when it is no worse than the base, and a refresh shows the same for an upstream change before it is merged.
4. Skill evals run on demand (`claude plugin eval plugins/forge-sdlc --suite skills/<name>` with `--max-cost-usd`), never in `npm test`, which keeps checking that suites parse and fixtures build.
5. `ATTRIBUTION.md` credits the skills as derived from Matt Pocock's (MIT) at their base, with modifications; names stay `forge-sdlc:<name>`; ADR 0029 rewrites design rule 3 and `CLAUDE.md`'s "used unmodified".
6. Glossary: **bundled skills** redefined as forge's own copies forked from a pinned release; **upstream base** added.
