// The vendored skills' documentation (spec vendor-matt-skills, "Docs"): ADR 0029 and the ADRs it
// supersedes and amends, ADR 0026's removals re-dated to 0.11.0, the design's Decision lines, the
// always-loaded CLAUDE.md pointing at the lock, the reference docs, the frame files and ATTRIBUTION.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plugin = path.join(repo, 'plugins', 'forge-sdlc');
const read = (...parts) => readFileSync(path.join(...parts), 'utf8');
const adrFile = (n) => readdirSync(path.join(repo, 'docs', 'adr')).find((f) => f.startsWith(`${n}-`));
const status = (n) => /^Status: .*$/m.exec(read(repo, 'docs', 'adr', adrFile(n)))[0];

test('ADR 0029 bundles the skills: supersedes 0002 and 0024, amends 0013 and 0015, re-dates 0026', () => {
  const file = adrFile('0029');
  assert.ok(file, 'docs/adr/0029-*.md');
  const adr = read(repo, 'docs', 'adr', file);
  assert.match(adr, /^# 29\. /m);
  assert.match(status('0029'), /^Status: accepted, \d{4}-\d{2}-\d{2}; supersedes ADR 0002 and ADR 0024; amends ADR 0013[^;]*and ADR 0015/);
  for (const heading of ['Context', 'Decision', 'Consequences']) assert.match(adr, new RegExp(`^## ${heading}$`, 'm'), heading);
  for (const term of ['UPSTREAM.lock', 'bin/skill-path.mjs', 'tools/refresh-matt-skills.sh', 'forge-sdlc:<name>', '-base', '0.10.0', '0.11.0'])
    assert.ok(adr.includes(term), term);
  assert.doesNotMatch(adr, /^- [^\n]*\b(tdd|grilling|prototype), (tdd|grilling|prototype|codebase-design|domain-modeling|research), /m, 'points at the lock, never lists the set');
});

test('the ADRs ADR 0029 replaces say so on their Status line', () => {
  assert.match(status('0002'), /superseded by ADR 0029/);
  assert.match(status('0024'), /superseded by ADR 0029/);
  assert.match(status('0013'), /amended by ADR 0029/);
  assert.match(status('0015'), /amended by ADR 0029/);
});

test('ADR 0026\'s removals are re-dated to 0.11.0 wherever the window is stated', () => {
  assert.match(status('0026'), /0\.11\.0[^\n]*ADR 0029|ADR 0029[^\n]*0\.11\.0/);
  const deprecated = read(plugin, 'hooks', 'ROUTING.md').split(/^## Deprecated$/m)[1].split(/^## /m)[0];
  const places = {
    'ADR 0026': read(repo, 'docs', 'adr', adrFile('0026')),
    'ADR 0025': read(repo, 'docs', 'adr', adrFile('0025')),
    'README.md': read(repo, 'README.md'),
    'docs/design.md': read(repo, 'docs', 'design.md'),
    'ROUTING.md ## Deprecated': deprecated,
  };
  for (const [name, text] of Object.entries(places)) {
    assert.doesNotMatch(text, /removed[^.\n]*\bin (the next minor, )?0\.10\.0|read through 0\.9\.x/, name);
    assert.match(text, /removed[^.\n]*0\.11\.0/, name);
  }
});
