// The bundled skills' documentation (spec vendor-matt-skills, "Docs"): ADR 0029 and the ADRs it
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
const lockNames = () => read(plugin, 'UPSTREAM.lock').split('\n').map((l) => /^([a-z][a-z-]*): (wrapped|shipped) /.exec(l)?.[1]).filter(Boolean);
// No line of a doc names three or more of the lock's skills in backticks: the doc points at the lock instead.
const noLineListsTheSet = (text, where) => {
  const names = lockNames();
  assert.ok(names.length >= 10, 'the lock lists the bundle');
  for (const line of text.split('\n')) {
    const named = names.filter((n) => new RegExp(`\`(?:[a-z-]+:)?${n}\``).test(line));
    assert.ok(named.length < 3, `a ${where} line restates the set: ${named.join(', ')}`);
  }
};

test('ADR 0029 bundles the skills: supersedes 0002 and 0024, amends 0013 and 0015, re-dates 0026', () => {
  const file = adrFile('0029');
  assert.ok(file, 'docs/adr/0029-*.md');
  const adr = read(repo, 'docs', 'adr', file);
  assert.match(adr, /^# 29\. /m);
  assert.match(status('0029'), /^Status: accepted, \d{4}-\d{2}-\d{2}; supersedes ADR 0002 and ADR 0024; amends ADR 0013[^;]*and ADR 0015/);
  for (const heading of ['Context', 'Decision', 'Consequences']) assert.match(adr, new RegExp(`^## ${heading}$`, 'm'), heading);
  for (const term of ['UPSTREAM.lock', 'bin/skill-path.mjs', 'tools/refresh-matt-skills.sh', 'forge-sdlc:<name>', '-base', '0.10.0', '0.11.0'])
    assert.ok(adr.includes(term), term);
  noLineListsTheSet(adr, 'ADR 0029');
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

const ADR29 = 'adr/0029-matt-pocock-skills-bundled-as-forges-own-copies.md';
const section = (doc, n) => new RegExp(`^## ${n}\\. [^\\n]*\\n([\\s\\S]*?)^## ${n + 1}\\. `, 'm').exec(doc)[1];
const decision = (text, label) => text.split('\n').find((l) => l.startsWith(`Decision (${label})`));

test('docs/design.md: Decision lines for design rule 3, section 10 and the release link ADR 0029', () => {
  const design = read(repo, 'docs', 'design.md');
  const links = (line) => line.includes(`](${ADR29})`);
  const one = section(design, 1);
  const rule3 = one.split('\n').find((l) => l.startsWith('3. '));
  assert.doesNotMatch(rule3, /unmodified/i);
  assert.match(rule3, /bundled/);
  assert.ok(links(decision(one, 'design rule 3') ?? ''), 'Decision (design rule 3) in section 1 links ADR 0029');
  const ten = section(design, 10);
  assert.match(/^## 10\. .*$/m.exec(design)[0], /^## 10\. Bundling Matt Pocock's skills$/);
  assert.ok(links(decision(ten, 'bundled skills') ?? ''), 'Decision (bundled skills) in section 10');
  const release = decision(ten, 'release 0.10.0') ?? '';
  assert.ok(links(release), 'Decision (release 0.10.0) in section 10');
  assert.match(release, /0\.11\.0/);
  assert.match(ten, /UPSTREAM\.lock/);
  assert.match(ten, /tools\/refresh-matt-skills\.sh/);
  assert.doesNotMatch(ten, /allowCrossMarketplaceDependenciesOn|hidden-commands\.ts|registry|install line/, 'the dependency is gone from section 10');
});

test('docs/design.md: no dependency, tripwire hook or upstream suite left, and the -base baseline is a Decision', () => {
  const design = read(repo, 'docs', 'design.md');
  assert.doesNotMatch(design, /skills-version|skill-path\.mjs[^\n]*--check|MATTPOCOCK_SKILLS_ROOT|mattpocock-skills@claude-plugins-official|\/mattpocock-skills:|mattpocock-skills:(tdd|wayfinder)\b/);
  assert.doesNotMatch(design, /dependencies: \[/, 'plugin.json in the layout declares none');
  assert.match(section(design, 11), /upstream\//, 'the layout shows the wrapped skills');
  const twelve = section(design, 12);
  assert.doesNotMatch(twelve, /\*upstream\*/, 'the upstream suite is gone');
  assert.match(twelve, /\*skills\*/);
  assert.match(decision(twelve, 'skill baseline') ?? '', /-base[^\n]*\]\(adr\/0029-/);
});

test('CLAUDE.md: the skills are forge\'s own copies edited against evals, the lock holds the set, and no line lists it', () => {
  const claude = read(repo, 'CLAUDE.md');
  assert.doesNotMatch(claude, /used unmodified|MATTPOCOCK_SKILLS_ROOT|--check|hidden-commands\.ts|install cache|loads every case for free/);
  const convention = claude.split('\n').find((l) => l.startsWith('- ') && /forge's own copies/.test(l));
  assert.ok(convention, 'a Conventions line on the bundled skills as forge\'s own copies');
  assert.match(convention, /UPSTREAM\.lock/);
  assert.match(convention, /evals?/);
  noLineListsTheSet(claude, 'CLAUDE.md');
  const skillPath = claude.split('\n').find((l) => l.startsWith('- `node plugins/forge-sdlc/bin/skill-path.mjs'));
  assert.ok(skillPath, 'a Commands line for bin/skill-path.mjs');
  assert.match(skillPath, /exit[^\n]*2[^\n]*(not list|unlisted)/, 'skill-path exits 2 for a name the lock does not list');
  const refresh = claude.split('\n').find((l) => l.startsWith('- `tools/refresh-matt-skills.sh'));
  assert.match(refresh ?? '', /exit 0[^\n]*1[^\n]*2[^\n]*3/, 'the refresh command and its exit codes');
  assert.match(claude, /claude plugin uninstall/, 'the band names the uninstall line');
});

test('README, contracts, how-it-works and the glossary drop the dependency, the tripwire hook and the root override', () => {
  const docs = {
    'README.md': read(repo, 'README.md'),
    'docs/contracts.md': read(repo, 'docs', 'contracts.md'),
    'docs/how-it-works.md': read(repo, 'docs', 'how-it-works.md'),
    'GLOSSARY.md': read(repo, 'GLOSSARY.md'),
  };
  for (const [name, text] of Object.entries(docs))
    assert.doesNotMatch(text, /used unmodified|skills-version|skill-path\.mjs --check|MATTPOCOCK_SKILLS_ROOT|mattpocock-skills@claude-plugins-official|allowCrossMarketplaceDependenciesOn|\/mattpocock-skills:|fakeUpstream/, name);
  const readme = docs['README.md'];
  assert.match(readme, /\]\(ATTRIBUTION\.md\)/, 'the README links the attribution');
  assert.match(readme, /tools\/refresh-matt-skills\.sh[\s\S]*exit[^\n]*3/i, 'the refresh script\'s exit codes, 3 included');
  assert.match(readme, /wayfinder[^\n]*frame[^\n]*bundled[^\n]*bare upstream|frame[^\n]*bundled[^\n]*bare upstream[^\n]*wayfinder/, 'the wayfinder pair compares the frame plus the copy against bare upstream');
  const row = docs['docs/contracts.md'].split('\n').find((l) => l.startsWith('| Bundled skills |'));
  assert.ok(row, 'a Bundled skills row in contracts.md');
  assert.match(row, /UPSTREAM\.lock/);
  assert.match(row, /skill-path\.mjs/);
  assert.doesNotMatch(docs['docs/contracts.md'], /never copied/);
  const tripwire = docs['GLOSSARY.md'].split('\n').find((l) => l.startsWith('- **tripwire**'));
  assert.ok(tripwire, 'a **tripwire** entry in GLOSSARY.md');
  assert.match(tripwire, /npm test/);
  assert.match(tripwire, /UPSTREAM\.lock/);
});

const lockBases = () => [...new Set(read(plugin, 'UPSTREAM.lock').split('\n').map((l) => /^[a-z][a-z-]*: (?:wrapped|shipped) (v[^@\s]+)@([0-9a-f]{40}) /.exec(l)).filter(Boolean).map((m) => `${m[1]}@${m[2]}`))];
const ownSkills = () => {
  const shipped = new Set(read(plugin, 'UPSTREAM.lock').split('\n').map((l) => /^([a-z][a-z-]*): shipped /.exec(l)?.[1]).filter(Boolean));
  return readdirSync(path.join(plugin, 'skills')).filter((d) => !shipped.has(d));
};
const mdUnder = (dir) => readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => path.join(dir, f));

test('frame files: no "used unmodified" anywhere the proof greps, no upstream-file wording in the frame, no stale skill name in the agents', () => {
  const swept = [path.join(repo, 'CLAUDE.md'), path.join(repo, 'README.md'), path.join(repo, 'docs', 'design.md'),
    ...readdirSync(plugin, { recursive: true }).filter((f) => !f.includes('node_modules')).map((f) => path.join(plugin, f)).filter((f) => /\.(md|mjs|ts|tsx|yaml|json|sh)$/.test(f))];
  for (const f of swept) assert.doesNotMatch(read(f), /used unmodified/, path.relative(repo, f));
  const frame = [...ownSkills().flatMap((d) => mdUnder(path.join(plugin, 'skills', d))), ...mdUnder(path.join(plugin, 'agents'))];
  assert.ok(frame.some((f) => f.endsWith(path.join('wayfinder', 'SKILL.md'))) && frame.some((f) => f.endsWith('SPEC-EXTRAS.md')), 'the frame files are swept');
  for (const f of frame) {
    const text = read(f);
    assert.doesNotMatch(text, /upstream file|\b[Uu]pstream's\b|per upstream\b/, path.relative(repo, f));
    assert.doesNotMatch(text, /mattpocock-skills:/, path.relative(repo, f));
  }
  assert.match(read(plugin, 'skills', 'wayfinder', 'SKILL.md'), /the bundled `wayfinder`/);
  assert.match(read(plugin, 'agents', 'researcher.md'), /forge-sdlc:research/);
});

test('ATTRIBUTION.md credits the bundle under MIT at its upstream base, at the root and identically in the plugin an install carries', () => {
  const root = path.join(repo, 'ATTRIBUTION.md');
  const shipped = path.join(plugin, 'ATTRIBUTION.md');
  assert.ok(existsSync(root), 'ATTRIBUTION.md at the repository root');
  assert.ok(existsSync(shipped), 'plugins/forge-sdlc/ATTRIBUTION.md, carried by an install');
  const text = read(root);
  assert.equal(read(shipped), text, 'the two copies are equal');
  assert.match(text, /github\.com\/mattpocock\/skills/);
  assert.match(text, /\bMIT\b/);
  const bases = lockBases();
  assert.ok(bases.length >= 1);
  for (const base of bases) assert.ok(text.includes(`upstream base \`${base}\``), `names the upstream base ${base} as the upstream base`);
  for (const [, target] of text.matchAll(/\]\(([^)]+)\)/g))
    assert.match(target, /^https:\/\//, `a relative link (${target}) breaks in one of the two copies: use a full URL or code text`);
  assert.match(text, /UPSTREAM\.lock/, 'points at the lock for the set and its changes');
  assert.match(text, /^Copyright \(c\) 2026 Matt Pocock$/m);
  assert.match(text, /Permission is hereby granted, free of charge, to any person obtaining a copy/);
  assert.match(text, /The above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software\./);
  assert.match(text, /THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR/);
});

// Every doc the effort touched closes each code fence it opens: an odd count of line-start fences
// leaves a block open and renders the rest of the doc as code.
test('the touched docs close every code fence they open', () => {
  const docs = ['README.md', 'CLAUDE.md', 'GLOSSARY.md', 'ATTRIBUTION.md', 'docs/design.md', 'docs/contracts.md', 'docs/how-it-works.md',
    'plugins/forge-sdlc/ATTRIBUTION.md', 'plugins/forge-sdlc/agents/researcher.md', 'plugins/forge-sdlc/hooks/ROUTING.md',
    'plugins/forge-sdlc/skills/spec/SPEC-EXTRAS.md', 'plugins/forge-sdlc/skills/wayfinder/SKILL.md',
    ...readdirSync(path.join(repo, 'docs', 'adr')).filter((f) => /^00(02|13|15|24|25|26|29)-/.test(f)).map((f) => `docs/adr/${f}`)];
  for (const doc of docs) {
    const fences = read(repo, doc).split('\n').filter((l) => /^\s*(```|~~~)/.test(l)).length;
    assert.equal(fences % 2, 0, `${doc} has ${fences} line-start code fences, an odd count leaves one open`);
  }
});
