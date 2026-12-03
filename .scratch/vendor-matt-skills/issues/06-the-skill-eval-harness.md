# vendor-matt-skills-06: The skill-eval harness

Labels: ready-for-agent
Status: open
Blocked by: 05
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

A `skills` suite with `wayfinder` and `tdd` starter suites; a scaffold helper lays the upstream base for the baseline arm from the refresh's source; `evals.test.mjs` parses and builds them, its triggering-case test limited to forge's own skills

## Acceptance criteria

- [ ] A `skills` suite with `wayfinder` and `tdd` cases in the existing case format
- [ ] A scaffold helper lays the upstream base for the baseline arm from the refresh's source
- [ ] `evals.test.mjs` parses and scaffolds them; its triggering-case test covers forge's own skills only
- [ ] The baseline-arm mechanism is settled by the first `tdd` run, per the spec's fallback

## Proof

```sh
node --test tests/evals.test.mjs && claude plugin eval plugins/forge-sdlc --suite skills --max-cost-usd 0
```

The `skills` suite's `wayfinder` and `tdd` cases parse and scaffold, and the eval engine loads every case at no cost.
