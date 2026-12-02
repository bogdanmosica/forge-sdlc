# A non-skill folder in the plugin

Type: research
Status: resolved
Labels: wayfinder:research
Blocked by: none
Map: ../map.md

## Question

The wrapped skills are to live under `plugins/forge-sdlc/upstream/<name>/` (each a whole upstream folder: `SKILL.md` with `name`/`description` frontmatter, sibling `.md` files, `agents/openai.yaml`), read by file and never offered as commands or to the Skill tool. Does the Claude Code plugin loader ignore a folder named `upstream/` at the plugin root, or does it discover `SKILL.md` files anywhere? Does `claude plugin validate --strict` (this repo's `npm run validate`) pass with it, or warn on an unknown folder or on the nested `agents/openai.yaml`? Same questions for the shipped skills copied into `skills/<name>/` with their `agents/openai.yaml` and sibling files. Settle by experiment in a throwaway copy of the plugin, and cite the docs or the validator's output. Note: `docs/research/vendor-matt-skills/non-skill-folder.md`.

## Answer

Resolved 2026-12-02 by the researcher (Uhura), desk research, note `docs/research/vendor-matt-skills/non-skill-folder.md`, then settled by the lead's experiment. The loader reads `skills/<name>/SKILL.md` and manifest-named paths only; the official plugin lists its nested folders under `skills` in its `plugin.json`, so nothing is discovered by search. Experiment: a copy of `plugins/forge-sdlc` with `upstream/wayfinder`, `upstream/handoff` and `skills/tdd` added whole (sibling files and `agents/openai.yaml`) passes `claude plugin validate --strict --json` with `success: true` and no error or warning, as the unmodified plugin does. The official plugin's install cache keeps its non-skill folders (`docs/`, `scripts/`), so `upstream/` reaches a host's cache. Left to verify in a host session at build: `/` lists no `upstream/` skill and the Skill tool offers none.
