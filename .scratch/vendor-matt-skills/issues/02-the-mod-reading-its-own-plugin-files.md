# The mod reading its own plugin files

Type: research
Status: open
Labels: wayfinder:research
Blocked by: none
Map: ../map.md

## Question

The run pane mod (`plugins/forge-sdlc/hooks/run-pane.tsx` and its modules, declarations in `hooks/types/claude-code.d.ts`) is to read bundled files from its own plugin folder: the band's handoff prompt from `upstream/handoff/SKILL.md` (replacing the copy in `hooks/run-band.tsx`), and the `m` button's list from `UPSTREAM.lock` and the bundled skills' frontmatter (replacing `hooks/forge.tsx`'s read of the official install cache). Can `$.fs.read` / `$.fs.list` reach the plugin's own folder, through what root (a `$.plugin`/`$.env` value, `CLAUDE_PLUGIN_ROOT`, `import.meta`), and does that hold when the plugin is installed from the marketplace cache as well as from a local path? How do the stand-in hosts in `run-pane.fixture.tsx` and `workbench.fixture.tsx` serve such a read in tests? Cite the declarations and an experiment. Note: `docs/research/vendor-matt-skills/mod-plugin-files.md`.
