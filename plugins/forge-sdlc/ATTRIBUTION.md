# Attribution

forge-sdlc bundles Matt Pocock's skills, from [github.com/mattpocock/skills](https://github.com/mattpocock/skills), as its own copies: the wrapped ones under `plugins/forge-sdlc/upstream/`, the shipped ones under `plugins/forge-sdlc/skills/`. They were copied from the v1.3.1 release, commit `v1.3.1@24fe0ef7737efae15c87225755e9f6f5965e4888`, and are used under the MIT License below.

[`plugins/forge-sdlc/UPSTREAM.lock`](plugins/forge-sdlc/UPSTREAM.lock) is the list of the bundled skills, with each skill's upstream base (the release tag and commit it was last merged from) and upstream path. forge-sdlc changes its copies: `git log` on a skill's folder shows each change since its base, and `tools/refresh-matt-skills.sh` merges a newer release in. The frame around them (the stage skills, the agents, the hooks and the bin scripts) is forge-sdlc's own work.

This file sits at the repository root and, identical, in `plugins/forge-sdlc/`, so the notice travels with every install of the plugin.

## MIT License (mattpocock/skills)

Copyright (c) 2026 Matt Pocock

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
