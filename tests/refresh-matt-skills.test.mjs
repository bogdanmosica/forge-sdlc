// tools/refresh-matt-skills.sh as a CLI: a release of the upstream skills repository merged
// three-way into the bundled skills from each skill's base in UPSTREAM.lock. The fixture is two
// throwaway repos in a temp dir: a fake upstream with two release tags, served offline through
// the local-clone override, and a repo holding the script and a two-skill bundle.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'refresh-matt-skills.sh');

const git = (dir, ...args) => {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};
const put = (dir, files) => {
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(dir, rel);
    if (text === null) {
      rmSync(file, { force: true });
      continue;
    }
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
};
const TEMP_DIRS = [];
after(() => {
  for (const dir of TEMP_DIRS) rmSync(dir, { recursive: true, force: true });
});
const repo = (prefix) => {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), prefix)));
  TEMP_DIRS.push(dir);
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.invalid');
  git(dir, 'config', 'user.name', 'test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  git(dir, 'config', 'tag.gpgsign', 'false');
  return dir;
};
const commit = (dir, message) => {
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', message);
};

const lines = (n, tag) => Array.from({ length: n }, (_, i) => `${tag} line ${i + 1}`).join('\n') + '\n';
const replaceLine = (text, n, next) => text.split('\n').map((l, i) => (i === n - 1 ? next : l)).join('\n');

// The base release: alpha (wrapped upstream) and beta (shipped) with twelve-line SKILL.md files.
const ALPHA = lines(12, 'alpha');
const BETA = lines(12, 'beta');
const BASE = {
  LICENSE: 'MIT\n',
  'skills/engineering/alpha/SKILL.md': ALPHA,
  'skills/engineering/alpha/gone.md': 'removed upstream, unedited by forge\n',
  'skills/engineering/alpha/kept.md': 'removed upstream, edited by forge\n',
  'skills/productivity/beta/SKILL.md': BETA,
  'skills/retired/delta/SKILL.md': 'delta, dropped by the target release\n',
};
// The target release: upstream edits line 10 of both SKILL.md files, adds new.md, removes two files.
const TARGET = {
  'skills/engineering/alpha/SKILL.md': replaceLine(ALPHA, 10, 'alpha line 10, upstream edit'),
  'skills/engineering/alpha/new.md': 'added upstream\n',
  'skills/engineering/alpha/gone.md': null,
  'skills/engineering/alpha/kept.md': null,
  'skills/productivity/beta/SKILL.md': replaceLine(BETA, 10, 'beta line 10, upstream edit'),
  'skills/retired/delta/SKILL.md': null,
};

/**
 * `{ up, repo, base, target }`: the fake upstream tagged v1.0.0 and v1.1.0 (an annotated tag), and
 * the repo under test with the script in tools/ and the bundle at v1.0.0 carrying forge's edits:
 * line 2 of alpha's SKILL.md, kept.md, and line 10 of beta's SKILL.md when `overlap`.
 */
function fixture({ overlap = false } = {}) {
  const up = repo('refresh-up-');
  put(up, BASE);
  commit(up, 'base release');
  git(up, 'tag', 'v1.0.0');
  const base = git(up, 'rev-parse', 'HEAD');
  put(up, TARGET);
  commit(up, 'target release');
  git(up, 'tag', '-a', '-m', 'target', 'v1.1.0');
  const target = git(up, 'rev-parse', 'HEAD');
  put(up, { 'skills/engineering/alpha/SKILL.md': 'untagged\n' });
  commit(up, 'after the release');

  const dir = repo('refresh-repo-');
  mkdirSync(path.join(dir, 'tools'));
  copyFileSync(SCRIPT, path.join(dir, 'tools', 'refresh-matt-skills.sh'));
  const plugin = 'plugins/forge-sdlc';
  put(dir, {
    [`${plugin}/UPSTREAM.lock`]: [
      '# the bundle',
      'repo: example.invalid/skills',
      `alpha: wrapped v1.0.0@${base} skills/engineering/alpha | ## Heading | ### Other`,
      `beta: shipped v1.0.0@${base} skills/productivity/beta`,
      '',
    ].join('\n'),
    [`${plugin}/upstream/alpha/SKILL.md`]: replaceLine(ALPHA, 2, 'alpha line 2, forge edit'),
    [`${plugin}/upstream/alpha/gone.md`]: BASE['skills/engineering/alpha/gone.md'],
    [`${plugin}/upstream/alpha/kept.md`]: 'removed upstream, edited by forge, and forge kept it\n',
    [`${plugin}/skills/beta/SKILL.md`]: overlap ? replaceLine(BETA, 10, 'beta line 10, forge edit') : BETA,
    [`${plugin}/skills/own/SKILL.md`]: 'forge own skill\n',
  });
  commit(dir, 'seed fixture');
  return { up, repo: dir, plugin: path.join(dir, plugin), base, target };
}

const refresh = (f, args, env = { MATT_SKILLS_SRC: f.up }) =>
  spawnSync('sh', ['tools/refresh-matt-skills.sh', ...args], {
    cwd: f.repo,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    timeout: 120_000, // a refresh that runs away fails the test instead of hanging it
    killSignal: 'SIGKILL',
  });
const read = (f, rel) => readFileSync(path.join(f.plugin, rel), 'utf8');

test('bad usage exits 2: no tag, two arguments, an override that is not a clone', () => {
  const f = fixture();
  const lock = read(f, 'UPSTREAM.lock');
  assert.equal(refresh(f, []).status, 2);
  assert.equal(refresh(f, ['v1.1.0', 'v1.0.0']).status, 2);
  const r = refresh(f, ['v1.1.0'], { MATT_SKILLS_SRC: path.join(f.repo, 'tools') });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /MATT_SKILLS_SRC/);
  assert.equal(read(f, 'UPSTREAM.lock'), lock);
});

test('an unknown tag, a commit that is not a tag, or a dirty bundle exits 2 and writes nothing', () => {
  const f = fixture();
  const lock = read(f, 'UPSTREAM.lock');
  const unknown = refresh(f, ['v9.9.9']);
  assert.equal(unknown.status, 2);
  assert.match(unknown.stderr, /v9\.9\.9/);
  assert.equal(refresh(f, [f.target]).status, 2);

  put(f.plugin, { 'skills/beta/SKILL.md': 'uncommitted\n' });
  const dirty = refresh(f, ['v1.1.0']);
  assert.equal(dirty.status, 2);
  assert.match(dirty.stderr, /dirty/);
  assert.equal(read(f, 'UPSTREAM.lock'), lock);
  assert.equal(read(f, 'upstream/alpha/SKILL.md'), replaceLine(ALPHA, 2, 'alpha line 2, forge edit'));

  put(f.plugin, { 'skills/beta/SKILL.md': BETA, 'upstream/alpha/stray.md': 'untracked\n' });
  assert.equal(refresh(f, ['v1.1.0']).status, 2, 'an untracked file in the bundle is dirty too');
  assert.equal(read(f, 'UPSTREAM.lock'), lock);
});

test('a clean merge: a forge edit and a non-overlapping upstream edit both survive, the lock base moves, nothing is committed', () => {
  const f = fixture();
  const head = git(f.repo, 'rev-parse', 'HEAD');
  const r = refresh(f, ['v1.1.0']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(
    read(f, 'upstream/alpha/SKILL.md'),
    replaceLine(replaceLine(ALPHA, 2, 'alpha line 2, forge edit'), 10, 'alpha line 10, upstream edit'),
  );
  assert.equal(read(f, 'skills/beta/SKILL.md'), TARGET['skills/productivity/beta/SKILL.md']);
  assert.equal(read(f, 'skills/own/SKILL.md'), 'forge own skill\n', 'a folder the lock does not list is left alone');
  assert.equal(
    read(f, 'UPSTREAM.lock'),
    [
      '# the bundle',
      'repo: example.invalid/skills',
      `alpha: wrapped v1.1.0@${f.target} skills/engineering/alpha | ## Heading | ### Other`,
      `beta: shipped v1.1.0@${f.target} skills/productivity/beta`,
      '',
    ].join('\n'),
  );
  assert.equal(git(f.repo, 'rev-parse', 'HEAD'), head, 'no commit');
  assert.equal(git(f.repo, 'diff', '--cached', '--name-only'), '', 'nothing staged');
  assert.doesNotMatch(r.stdout, /conflict/);
});

test('an overlapping edit leaves conflict markers and exits 1 with the conflicted files listed', () => {
  const f = fixture({ overlap: true });
  const head = git(f.repo, 'rev-parse', 'HEAD');
  const r = refresh(f, ['v1.1.0']);
  assert.equal(r.status, 1, r.stderr);
  const beta = read(f, 'skills/beta/SKILL.md');
  assert.match(beta, /^<<<<<<< forge\nbeta line 10, forge edit\n=======\nbeta line 10, upstream edit\n>>>>>>> v1\.1\.0$/m);
  assert.match(r.stdout, /^conflict: plugins\/forge-sdlc\/skills\/beta\/SKILL\.md$/m);
  assert.doesNotMatch(r.stdout, /conflict: .*alpha/, 'the clean skill is not listed');
  assert.match(read(f, 'upstream/alpha/SKILL.md'), /alpha line 10, upstream edit/);
  assert.match(read(f, 'UPSTREAM.lock'), new RegExp(`^beta: shipped v1\\.1\\.0@${f.target} `, 'm'), 'the base moves even with conflicts');
  assert.equal(git(f.repo, 'rev-parse', 'HEAD'), head, 'no commit');
});

test('a file added upstream is added; removed and unedited is removed; removed but edited by forge is kept and reported', () => {
  const f = fixture();
  const r = refresh(f, ['v1.1.0']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(read(f, 'upstream/alpha/new.md'), 'added upstream\n');
  assert.equal(existsSync(path.join(f.plugin, 'upstream/alpha/gone.md')), false);
  assert.equal(read(f, 'upstream/alpha/kept.md'), 'removed upstream, edited by forge, and forge kept it\n');
  assert.match(r.stdout, /^added: plugins\/forge-sdlc\/upstream\/alpha\/new\.md$/m);
  assert.match(r.stdout, /^removed: plugins\/forge-sdlc\/upstream\/alpha\/gone\.md$/m);
  assert.match(r.stdout, /^kept: plugins\/forge-sdlc\/upstream\/alpha\/kept\.md \(removed upstream, edited by forge\)$/m);
});

/** Rewrite the lock's second entry, beta's at first, to `entry` (`null` drops it) or append `extra` lines, and commit. */
const relock = (f, { entry, extra = [] }) => {
  const lock = read(f, 'UPSTREAM.lock')
    .split('\n')
    .flatMap((l) => (entry !== undefined && l !== '' && !/^(#|repo:|alpha: )/.test(l) ? (entry === null ? [] : [entry]) : [l]))
    .filter((l, i, all) => l !== '' || i < all.length - 1);
  put(f.plugin, { 'UPSTREAM.lock': [...lock, ...extra, ''].join('\n') });
  commit(f.repo, 'relock');
  return read(f, 'UPSTREAM.lock');
};
const refusesUntouched = (f, args, pattern, why) => {
  const lock = read(f, 'UPSTREAM.lock');
  const alpha = read(f, 'upstream/alpha/SKILL.md');
  const r = refresh(f, args);
  assert.equal(r.error, undefined, `${why}: the refresh ran to its end`);
  assert.equal(r.status, 2, `${why}: ${r.stdout}${r.stderr}`);
  if (pattern) assert.match(r.stderr, pattern, why);
  assert.equal(read(f, 'UPSTREAM.lock'), lock, `${why}: the lock is untouched`);
  assert.equal(read(f, 'upstream/alpha/SKILL.md'), alpha, `${why}: the bundle is untouched`);
  assert.equal(git(f.repo, 'status', '--porcelain'), '', `${why}: the tree is clean`);
};

test('a tag with a revision suffix is no release tag: exit 2, nothing written', () => {
  const f = fixture();
  for (const tag of ['v1.1.0~1', 'v1.1.0^', 'v1.1.0^{commit}', 'v1.1.0@{0}']) refusesUntouched(f, [tag], /release tag/, tag);
});

test('a tag that names no commit exits 2 and writes nothing', () => {
  const f = fixture();
  git(f.up, 'tag', 'v-tree', 'v1.1.0^{tree}');
  refusesUntouched(f, ['v-tree'], /names no commit/, 'a tag on a tree');
});

test('a lock entry whose name is empty, a dot path or holds a slash exits 2 and writes nothing', () => {
  const f = fixture();
  for (const name of ['', '.', '..', 'beta/../..', 'nested/beta']) {
    relock(f, { entry: `${name}: shipped v1.0.0@${f.base} skills/productivity/beta` });
    refusesUntouched(f, ['v1.1.0'], /name/, JSON.stringify(name));
    assert.equal(read(f, 'skills/own/SKILL.md'), 'forge own skill\n', `${JSON.stringify(name)}: forge's own skill stays`);
  }
});

test('a lock entry with a bad kind, a base without a sha, or too few fields exits 2 and writes nothing', () => {
  const f = fixture();
  const cases = {
    'a bad kind': `beta: vendored v1.0.0@${f.base} skills/productivity/beta`,
    'a base without a sha': 'beta: shipped v1.0.0 skills/productivity/beta',
    'too few fields': `beta: shipped v1.0.0@${f.base}`,
  };
  for (const [why, entry] of Object.entries(cases)) {
    relock(f, { entry });
    refusesUntouched(f, ['v1.1.0'], /UPSTREAM\.lock/, why);
  }
});

test('an upstream path missing at the base or at the tag exits 2 and writes nothing', () => {
  const f = fixture();
  relock(f, { entry: `beta: shipped v1.0.0@${f.base} skills/productivity/nope` });
  refusesUntouched(f, ['v1.1.0'], /not in its base/, 'missing at the base');
  relock(f, { entry: `beta: shipped v1.0.0@${f.base} skills/retired/delta` });
  refusesUntouched(f, ['v1.1.0'], /not in v1\.1\.0/, 'missing at the tag');
});

test('a skill new to the bundle gets the release folder whole and is reported added', () => {
  const f = fixture();
  relock(f, { extra: [`gamma: shipped v1.0.0@${f.base} skills/productivity/beta`] });
  const r = refresh(f, ['v1.1.0']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(read(f, 'skills/gamma/SKILL.md'), TARGET['skills/productivity/beta/SKILL.md']);
  assert.match(r.stdout, /^added: plugins\/forge-sdlc\/skills\/gamma$/m);
  assert.match(read(f, 'UPSTREAM.lock'), new RegExp(`^gamma: shipped v1\\.1\\.0@${f.target} skills/productivity/beta$`, 'm'));
});

test('a file forge removed stays removed and is reported skipped when upstream changed it', () => {
  const f = fixture();
  put(f.plugin, { 'upstream/alpha/SKILL.md': null });
  commit(f.repo, 'forge drops alpha SKILL.md');
  const r = refresh(f, ['v1.1.0']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(existsSync(path.join(f.plugin, 'upstream/alpha/SKILL.md')), false);
  assert.match(r.stdout, /^skipped: plugins\/forge-sdlc\/upstream\/alpha\/SKILL\.md \(removed by forge, changed upstream\)$/m);
});

test('a lock entry whose name has no trailing colon exits 2 and writes nothing, never a merge left on a stale base', () => {
  const f = fixture();
  relock(f, { entry: `beta shipped v1.0.0@${f.base} skills/productivity/beta` });
  refusesUntouched(f, ['v1.1.0'], /UPSTREAM\.lock.*colon/, 'no colon after the name');
});

test('a lock that lists a name twice exits 2 and writes nothing', () => {
  const f = fixture();
  for (const kind of ['shipped', 'wrapped']) {
    relock(f, { entry: `beta: shipped v1.0.0@${f.base} skills/productivity/beta`, extra: [`beta: ${kind} v1.0.0@${f.base} skills/productivity/beta`] });
    refusesUntouched(f, ['v1.1.0'], /UPSTREAM\.lock.*beta.*twice/, `beta twice, the second ${kind}`);
  }
});

test('a lock entry whose line the base rewrite does not find exactly once exits 2 and writes nothing', () => {
  const f = fixture();
  // awk reads a backslash escape in a -v value, so this name's line is never matched by the rewrite.
  relock(f, { extra: [`gam\\ta: shipped v1.0.0@${f.base} skills/productivity/beta`] });
  refusesUntouched(f, ['v1.1.0'], /UPSTREAM\.lock.*once/, 'a name the rewrite cannot match');
  assert.equal(existsSync(path.join(f.plugin, 'skills', 'gam\\ta')), false, 'no folder for it');
});
