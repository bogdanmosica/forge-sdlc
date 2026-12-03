// The bundle against its lock: UPSTREAM.lock names every bundled skill, its kind, its upstream
// base and path, and the headings the frame reads; the folders under upstream/ (wrapped) and
// skills/ (shipped) must match it, and skill-path resolves a name inside the plugin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { parseLock, readLock, skillFile } from '../plugins/forge-sdlc/bin/upstream.mjs';
import { plugin } from './support/upstream.mjs';

const lock = readLock();
const lockText = readFileSync(path.join(plugin, 'UPSTREAM.lock'), 'utf8');
const entries = Object.entries(lock.skills);
const dirs = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);

test('the lock names its source repository and sixteen skills, eight wrapped and eight shipped', () => {
  assert.equal(lock.repo, 'github.com/mattpocock/skills');
  assert.equal(entries.filter(([, s]) => s.kind === 'wrapped').length, 8);
  assert.equal(entries.filter(([, s]) => s.kind === 'shipped').length, 8);
  for (const [name, s] of entries) {
    assert.match(s.base.tag, /^v\d+\.\d+\.\d+$/, name);
    assert.match(s.base.sha, /^[0-9a-f]{40}$/, name);
    assert.match(s.path, new RegExp(`^skills/[a-z-]+/${name}$`), name);
  }
});

test('the lock line format: kind, tag@sha, upstream path, then headings separated by " | "', () => {
  const sha = 'a'.repeat(40);
  const parsed = parseLock(
    `# c\nrepo: example.com/x\nfoo: wrapped v1.0.0@${sha} skills/engineering/foo | ## A | ### B c\nbar: shipped v1.0.0@${sha} skills/productivity/bar\n`,
  );
  assert.equal(parsed.repo, 'example.com/x');
  assert.deepEqual(parsed.skills.foo, { kind: 'wrapped', base: { tag: 'v1.0.0', sha }, path: 'skills/engineering/foo', headings: ['## A', '### B c'] });
  assert.deepEqual(parsed.skills.bar, { kind: 'shipped', base: { tag: 'v1.0.0', sha }, path: 'skills/productivity/bar', headings: [] });
});

test('every lock entry has its folder in the place its kind says', () => {
  for (const [name, s] of entries) {
    if (s.kind === 'wrapped') {
      assert.ok(existsSync(path.join(plugin, 'upstream', name, 'SKILL.md')), `upstream/${name}/SKILL.md`);
    } else {
      assert.ok(existsSync(path.join(plugin, 'skills', name, 'SKILL.md')), `skills/${name}/SKILL.md`);
      assert.ok(!existsSync(path.join(plugin, 'upstream', name)), `shipped ${name} must not sit under upstream/`);
    }
  }
});

test('every folder under upstream/ has a wrapped lock entry', () => {
  for (const name of dirs(path.join(plugin, 'upstream'))) {
    assert.equal(lock.skills[name]?.kind, 'wrapped', `upstream/${name} has no wrapped entry in UPSTREAM.lock`);
  }
});

const frontmatterName = (text) => /^---\n[\s\S]*?^name:\s*(.+?)\s*$[\s\S]*?^---$/m.exec(text)?.[1] ?? null;

test("every wrapped skill's headings open a line of its bundled SKILL.md", () => {
  for (const [name, s] of entries.filter(([, e]) => e.kind === 'wrapped')) {
    const lines = readFileSync(path.join(plugin, 'upstream', name, 'SKILL.md'), 'utf8').split('\n').map((l) => l.trimEnd());
    for (const heading of s.headings) assert.ok(lines.includes(heading), `${name}: "${heading}"`);
  }
});

test("every bundled skill's frontmatter name equals its folder", () => {
  for (const [name, s] of entries) {
    const folder = s.kind === 'wrapped' ? 'upstream' : 'skills';
    const text = readFileSync(path.join(plugin, folder, name, 'SKILL.md'), 'utf8');
    assert.equal(frontmatterName(text), name, `${folder}/${name}/SKILL.md`);
  }
});

// The band's handoff prompt (hooks/run-band.tsx handoffPromptOf) strips two texts of the bundled
// handoff: the save-location sentence of its first paragraph and its arguments paragraph. The lock
// lists no headings for handoff (its reader takes the whole body), so this holds the two in place.
test('the bundled handoff carries the save sentence and the arguments paragraph the band strips', () => {
  const body = readFileSync(path.join(plugin, 'upstream', 'handoff', 'SKILL.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '');
  const paragraphs = body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  assert.match(paragraphs[0], /\sSave to the temporary directory\b[^.]*\.$/, 'the first paragraph ends on the save sentence');
  assert.equal(paragraphs.filter((p) => /^If the user passed arguments\b/.test(p)).length, 1, 'one arguments paragraph');
  assert.match(lockText, /^# .*handoff.*Save to the temporary directory.*If the user passed arguments/m, 'UPSTREAM.lock names the two texts the band strips');
});

/** skill-path run from an empty dir with an empty config dir: no install anywhere in reach. */
function skillPath(...args) {
  const empty = mkdtempSync(path.join(tmpdir(), 'forge-no-install-'));
  const env = { PATH: process.env.PATH, HOME: empty, CLAUDE_CONFIG_DIR: empty };
  return spawnSync(process.execPath, [path.join(plugin, 'bin', 'skill-path.mjs'), ...args], { cwd: empty, env, encoding: 'utf8' });
}

test('skill-path prints the bundled file: upstream/ for a wrapped skill, skills/ for a shipped one, with no install in reach', () => {
  const wrapped = skillPath('to-spec');
  assert.equal(wrapped.status, 0, wrapped.stderr);
  assert.equal(wrapped.stdout.trim(), path.join(plugin, 'upstream', 'to-spec', 'SKILL.md'));
  assert.equal(skillPath('wayfinder').stdout.trim(), path.join(plugin, 'upstream', 'wayfinder', 'SKILL.md'));
  const shipped = skillPath('tdd');
  assert.equal(shipped.status, 0, shipped.stderr);
  assert.equal(shipped.stdout.trim(), path.join(plugin, 'skills', 'tdd', 'SKILL.md'));
  assert.equal(skillFile('pr'), path.join(plugin, 'upstream', 'pr', 'SKILL.md'));
});

test('skill-path --root prints the plugin root', () => {
  const r = skillPath('--root');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), plugin);
});

test('skill-path exits 2 for a name the lock does not list, a forge skill included, and never falls back to an install', () => {
  for (const name of ['no-such-skill', 'spec', 'triage']) {
    const r = skillPath(name);
    assert.equal(r.status, 2, name);
    assert.equal(r.stdout, '', name);
    assert.match(r.stderr, /UPSTREAM\.lock/, name);
  }
  assert.equal(skillFile('spec'), null);
});

test('skill-path has no --check, and no argument is bad usage', () => {
  const check = skillPath('--check');
  assert.equal(check.status, 2);
  assert.equal(check.stdout, '');
  assert.equal(skillPath().status, 2);
});
