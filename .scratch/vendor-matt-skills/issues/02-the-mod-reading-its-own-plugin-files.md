# The mod reading its own plugin files

Type: research
Status: resolved
Labels: wayfinder:research
Blocked by: none
Map: ../map.md

## Question

The run pane mod (`plugins/forge-sdlc/hooks/run-pane.tsx` and its modules, declarations in `hooks/types/claude-code.d.ts`) is to read bundled files from its own plugin folder: the band's handoff prompt from `upstream/handoff/SKILL.md` (replacing the copy in `hooks/run-band.tsx`), and the `m` button's list from `UPSTREAM.lock` and the bundled skills' frontmatter (replacing `hooks/forge.tsx`'s read of the official install cache). Can `$.fs.read` / `$.fs.list` reach the plugin's own folder, through what root (a `$.plugin`/`$.env` value, `CLAUDE_PLUGIN_ROOT`, `import.meta`), and does that hold when the plugin is installed from the marketplace cache as well as from a local path? How do the stand-in hosts in `run-pane.fixture.tsx` and `workbench.fixture.tsx` serve such a read in tests? Cite the declarations and an experiment. Note: `docs/research/vendor-matt-skills/mod-plugin-files.md`.

## Answer

Resolved 2026-12-02 by the researcher (Uhura); note `docs/research/vendor-matt-skills/mod-plugin-files.md`. Yes: `$.plugin.root` is the absolute folder holding `plugin.json`, and `$.fs.read` / `$.fs.list` take absolute paths, so `${$.plugin.root}/upstream/handoff/SKILL.md` and `${$.plugin.root}/UPSTREAM.lock` are reachable the way the mod already reads `agents/*.md`, `prices.json` and `crew.json`; no `import.meta` or `CLAUDE_PLUGIN_ROOT`. The marketplace cache holds the whole plugin folder, so the same root works installed. The stand-in hosts need a change: `run-pane.fixture.tsx`'s `virtualFs` normalises only a few paths, so `upstream/...` and `UPSTREAM.lock` reads need cases there; `forge.test.tsx` already seats plugin files under the root and is the model. Desk research only (no shell); open hypotheses: a new `upstream/` folder is copied into the cache (with ticket 01), a local-path load reports the checkout as the root, symlinks are not followed, another plugin's `fs.*` hook could refuse a read.
