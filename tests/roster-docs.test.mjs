// The roster's documentation (spec roster-as-code, "Docs" and "Version"): the plugin
// description naming the roster, the ADR and design Decision behind the second host config file, the
// one CLAUDE.md clause, and the references an owner reads before writing docs/agents/forge.yaml.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plugin = path.join(repo, 'plugins', 'forge-sdlc');
const read = (...parts) => readFileSync(path.join(...parts), 'utf8');

test('plugin.json: the roster in its description (the version check moved to workflow-docs.test.mjs)', () => {
  const manifest = JSON.parse(read(plugin, '.claude-plugin', 'plugin.json'));
  assert.match(manifest.description, /roster[^.]*docs\/agents\/forge\.yaml/);
});

const ADR = 'adr/0025-the-roster-in-forge-yaml.md';

test('ADR 0025 records the roster in forge.yaml: context, decision, consequences', () => {
  const file = path.join(repo, 'docs', ADR);
  assert.ok(existsSync(file), ADR);
  const adr = readFileSync(file, 'utf8');
  assert.match(adr, /^# 25\. The roster in forge\.yaml$/m);
  assert.match(adr, /^Status: accepted, \d{4}-\d{2}-\d{2}/m);
  for (const heading of ['Context', 'Decision', 'Consequences']) assert.match(adr, new RegExp(`^## ${heading}$`, 'm'), heading);
  assert.match(adr, /`docs\/agents\/forge\.md` only/, 'names the convention it amends');
  assert.match(adr, /`agent\.spawn`/, 'roles swap at spawn');
  assert.match(adr, /bin\/roster\.mjs/, 'slots resolve through the roster command');
  assert.match(adr, /roster-guard/, 'enforcement is the guard hook');
});

test('docs/design.md section 8: a Decision line for the roster links ADR 0025', () => {
  const design = read(repo, 'docs', 'design.md');
  const config = /^## 8\. Host configuration\n([\s\S]*?)^## 9\. /m.exec(design)[1];
  const decision = config.split('\n').find((l) => l.startsWith('Decision (roster)'));
  assert.ok(decision, 'Decision (roster) line in section 8');
  assert.match(decision, /docs\/agents\/forge\.yaml/);
  assert.match(decision, new RegExp(`\\]\\(${ADR.replace(/[.]/g, '\\.')}\\)`), 'links the ADR');
  assert.doesNotMatch(config, /^## Policy skills$/m, 'init no longer writes ## Policy skills into forge.md');
});

test('docs/design.md section 6: the agent table notes frontmatter is the default the roster overrides', () => {
  const design = read(repo, 'docs', 'design.md');
  const agents = /^## 6\. The agents\n([\s\S]*?)^### Who does what/m.exec(design)[1];
  assert.match(agents, /frontmatter is the default[^\n]*roster|roster[^\n]*frontmatter is the default/);
});

test('CLAUDE.md: the host-config convention names forge.md plus the optional forge.yaml, the detail in ROUTING.md', () => {
  const claude = read(repo, 'CLAUDE.md');
  const clause = claude.split('\n').find((l) => l.startsWith('- Hosts configure the plugin in'));
  assert.ok(clause, 'the host-config convention');
  assert.match(clause, /`docs\/agents\/forge\.md`[^\n]*optional[^\n]*`docs\/agents\/forge\.yaml`/);
  assert.match(clause, /hooks\/ROUTING\.md/);
  assert.match(clause, /never writes a permission rule/, 'keeps the rest of the clause');
  assert.match(claude, /`node plugins\/forge-sdlc\/bin\/roster\.mjs [^`]*--project <host>`/, 'lists the roster command');
  assert.match(claude, /`\/forge` help panel[^)]*roster/, 'the /forge description names what the panel shows of the roster');
});

test('hooks/ROUTING.md is the roster and routing reference: shape, precedence, deprecation, invalid entries, the mark', () => {
  const doc = read(plugin, 'hooks', 'ROUTING.md');
  assert.match(doc, /^# [^\n]*[Rr]oster/m, 'the title names the roster');
  for (const heading of ['Shape', 'Precedence', 'Deprecated', 'Invalid entries', 'Enforcement', 'In the pane'])
    assert.match(doc, new RegExp(`^## ${heading}`, 'm'), heading);
  assert.match(doc, /```yaml\nversion: 1/, 'a forge.yaml example');
  assert.match(doc, /before filling a role with another agent[^\n]*ROLES\.md|ROLES\.md[^\n]*before filling a role with another agent/);
  assert.match(doc, /⇄ routed/);
  assert.match(doc, /0\.9\.0/, 'when the deprecated sections go');
  assert.match(doc, /agent\.offer/, 'a swap needs an offered type');
  assert.match(doc, /hot reload/i, 'the offered set does not survive a hot reload');
  // the roster's own words, so the reference quotes what the band shows
  assert.match(doc, /## Routing: model\.implementer is deprecated; move it to roles\.implementer\.model in docs\/agents\/forge\.yaml/);
  assert.match(doc, /names no offered agent/);
});

test('README: a roster section linking ROLES.md, the roster-guard row, init and the run pane pointed at forge.yaml', () => {
  const readme = read(repo, 'README.md');
  assert.match(readme, /^## Roster$/m, 'a roster section');
  const section = readme.split(/^## Roster$/m)[1].split(/^## /m)[0];
  assert.match(section, /docs\/agents\/forge\.yaml/);
  assert.match(section, /before filling a role with another agent[^\n]*ROLES\.md|ROLES\.md[^\n]*before filling a role with another agent/);
  assert.match(section, /hooks\/ROUTING\.md/);
  assert.match(readme, /^\| roster-guard \|[^\n]*bare[^\n]*any plugin/m, 'the Hooks table row warns that a bare allow entry matches any plugin');
  assert.match(readme, /`init`[^\n]*docs\/agents\/forge\.yaml/, 'init writes slots.policy to forge.yaml');
  assert.match(readme, /`\/forge agents`[^\n]*roster/, 'the panel shows the roster');
  assert.doesNotMatch(readme, /Two optional sections of `docs\/agents\/forge\.md` feed it\. `## Routing` routes/, 'routing is pointed at forge.yaml');
});

test('ROLES.md: roster-guard holds every member under enforce, the spec-writer is given its codebase-design slot, the reviewer keeps Bash', () => {
  const roles = read(plugin, 'skills', 'build', 'ROLES.md');
  assert.match(roles, /roster-guard[^\n]*enforce: true|enforce: true[^\n]*roster-guard/, 'roster-guard among the hooks on every member');
  const specWriter = roles.split(/^## spec-writer$/m)[1].split(/^## /m)[0];
  assert.match(specWriter, /\*\*Inputs\.\*\*[^\n]*spec-writer\.codebase-design/, 'the slot is on the Inputs line');
  assert.doesNotMatch(roles, /without Bash \(the spec-writer, the reviewer\)/, 'agents/reviewer.md keeps Bash');
});

test('GLOSSARY.md: forge.md\'s sections no longer list the deprecated policy skills', () => {
  const host = read(repo, 'GLOSSARY.md').split('\n').find((l) => l.startsWith('- **host config**'));
  assert.ok(host);
  assert.doesNotMatch(host, /policy skills/);
});

test('docs/contracts.md: Names rows for the roster file and bin/roster.mjs', () => {
  const contracts = read(repo, 'docs', 'contracts.md');
  assert.match(contracts, /^\| Roster \| `docs\/agents\/forge\.yaml`/m);
  assert.match(contracts, /^\| Slot skill \| `node "\$\{CLAUDE_PLUGIN_ROOT\}\/bin\/roster\.mjs" <slot> --project <host>`/m);
});

test('the slot defaults read forge-sdlc:<name> in ROUTING.md, ROLES.md and the agents, and no slot default names mattpocock-skills', () => {
  const routing = read(plugin, 'hooks', 'ROUTING.md');
  const roles = read(plugin, 'skills', 'build', 'ROLES.md');
  for (const skill of ['tdd', 'prototype', 'grilling', 'codebase-design', 'domain-modeling']) {
    assert.match(routing, new RegExp(`\`forge-sdlc:${skill}\``), `ROUTING.md: ${skill}`);
    assert.match(roles, new RegExp(`\\| \`forge-sdlc:${skill}\` \\|`), `ROLES.md: ${skill}`);
  }
  assert.match(read(plugin, 'agents', 'implementer.md'), /default `forge-sdlc:tdd`/);
  assert.match(read(plugin, 'agents', 'prototyper.md'), /default `forge-sdlc:prototype`/);
  assert.match(read(plugin, 'agents', 'spec-writer.md'), /default `forge-sdlc:codebase-design`/);
  for (const [name, text] of [['ROUTING.md', routing], ['ROLES.md', roles]])
    assert.doesNotMatch(text, /default[^\n]{0,3}`mattpocock-skills:/, name);
});

test('ROUTING.md: the mattpocock-skills alias until 0.11.0, and enforcement passes forge\'s own skills only', () => {
  const doc = read(plugin, 'hooks', 'ROUTING.md');
  const deprecated = doc.split(/^## Deprecated$/m)[1].split(/^## /m)[0];
  // the roster's own words, so the reference quotes what the band shows
  assert.match(deprecated, /roster: slots\.implementer\.tdd "mattpocock-skills:tdd" is deprecated; read as forge-sdlc:tdd until 0\.11\.0, write forge-sdlc:tdd instead/);
  assert.match(deprecated, /slots\.policy[^\n]*allow\.skills|allow\.skills[^\n]*slots\.policy/, 'the alias covers slots.policy and allow.skills');
  assert.match(deprecated, /UPSTREAM\.lock/, 'only a skill the lock ships is aliased');
  const enforcement = doc.split(/^## Enforcement$/m)[1].split(/^## /m)[0];
  assert.doesNotMatch(enforcement, /any `forge-sdlc:\*` skill/);
  assert.match(enforcement, /shipped/, 'a shipped skill passes only when the roster accounts for it');
});

test('README and design.md: the roster-guard rows pass forge\'s own skills, not any forge-sdlc:* skill', () => {
  const rows = [read(repo, 'README.md'), read(repo, 'docs', 'design.md')].map((t) => t.split('\n').find((l) => l.startsWith('| roster-guard |')));
  for (const row of rows) {
    assert.ok(row);
    assert.doesNotMatch(row, /any `forge-sdlc:\*` skill|`forge-sdlc:\*` skill or/);
    assert.match(row, /shipped/);
  }
});
