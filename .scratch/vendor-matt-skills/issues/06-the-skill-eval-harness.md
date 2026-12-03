# vendor-matt-skills-06: The skill-eval harness

Labels: ready-for-agent
Status: resolved
Blocked by: 05
Spec: `docs/efforts/vendor-matt-skills/spec.md`

## What to build

A `skills` suite with `wayfinder` and `tdd` starter suites; a scaffold helper lays the upstream base for the baseline arm from the refresh's source; `evals.test.mjs` parses and builds them, its triggering-case test limited to forge's own skills

## Acceptance criteria

- [ ] A `skills` suite with `wayfinder` and `tdd` cases in the existing case format
- [ ] A scaffold helper lays the upstream base for the baseline arm from the refresh's source
- [ ] `evals.test.mjs` parses and scaffolds them; its triggering-case test covers forge's own skills only
- [ ] The baseline-arm mechanism is settled by analysis, per the spec's fallback; the first paid `tdd` run is outside this slice

## Proof

```sh
node --test tests/evals.test.mjs && { out=$(claude plugin eval plugins/forge-sdlc --tag skills --max-cost-usd 0 2>&1); printf '%s\n' "$out"; printf '%s' "$out" | grep -q ' 4 cases' && ! printf '%s' "$out" | grep -q "Couldn't load"; }
```

The `skills` suite's `wayfinder` and `tdd` cases parse and scaffold, and the eval engine loads all four cases (two and their `-base` pairs) at no cost, none failing to load.

## Assumptions

- recommended: the proof and the run lines use `--tag skills` and `--case <glob>`, since the engine has no `--suite` (source: claude plugin eval --help)
- recommended: the proof reads the free load's output instead of its exit code: a `--max-cost-usd 0` load exits 2 by construction ("cost ceiling $0 hit"), even when every case loads, and a case that fails to load also exits 2 and prints "Couldn't load"; so the proof checks the " 4 cases" line and no "Couldn't load". No `--allow-tools`: without it every case still loads, the engine only warns that the file and Bash graders cannot pass (source: claude plugin eval run of 2026-12-03)
- recommended: the baseline arm is the spec's fallback, a `<case>-base` pair per case that loads no plugin (`plugins: []`) and whose scaffold lays the upstream base as the project skill `.claude/skills/<skill>/`, same task and graders; the plugin arm lays none. The engine's own no-plugin arm (`--ablation with-without`) cannot tell the arms apart, since one scaffold serves both, so skill runs pass `--ablation none`; the first paid `tdd` run is outside this slice's proof (source: spec, Assumptions to confirm, the baseline-arm line; coordinator note for slice 06)
- recommended: `base <skill>` reads the upstream text where the refresh script does, `MATT_SKILLS_SRC` or a fresh clone of the lock's `repo:`; the engine hands a scaffold no `MATT_SKILLS_SRC`, so an engine run clones, and `tests/evals.test.mjs` serves a stand-in clone through it (source: spec, the skill-eval harness; evals/lib/host.sh header)
- recommended: the plugin arm and its `-base` pair carry no `type: baseline` grader; the two arms are compared by their case scores, the `-base` case's score being the baseline. The engine's `baseline` grader takes a `baseline_file`, a frozen trajectory inside the suite or the plugin, and has a judge compare the run against it; it cannot name another case's run, and until a paid run records a trajectory there is no file for it to read (source: the engine's grader schema `{type: baseline, baseline_file, criteria}` in claude 2.1.335; the spec's fallback, Assumptions to confirm)
- open: plan.md `#### 06` still carries the `--suite` proof, which the spec-frozen hook denies editing in stage build; the coordinator owns that change

## Answer

Merged 393b54b. Review record: `.forge/review/vendor-matt-skills-06.md` (clean after one fix round).
