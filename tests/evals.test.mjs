// The `claude plugin eval` suites under plugins/forge-sdlc/evals/ hold together without a model
// call: every case and grader parses into the engine's fields, every fixture it references exists,
// every scaffold builds its host, and each guardrail case's hook, run against that host, returns
// the decision the case grades (its reason matched by the case's own hook-* grader).
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { accessSync, constants, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { readLock } from '../plugins/forge-sdlc/bin/upstream.mjs';
import { plugin } from './support/upstream.mjs';

const evals = path.join(plugin, 'evals');
const SUITES = ['triggering', 'guardrails', 'frame', 'skills'];
const READ_ONLY_TOOLS = new Set(['Read', 'Glob', 'Grep', 'NotebookRead', 'Skill', 'AskUserQuestion', 'Agent', 'TodoWrite', 'TaskCreate', 'TaskGet', 'TaskList', 'TaskUpdate', 'TaskStop']);
/** Gated: a case names them in allowed_tools, and the run grants them with --allow-tools (README, Evals). */
const GATED_TOOLS = new Set(['Bash', 'Write', 'Edit']);
const CASE_KEYS = new Set(['schema_version', 'name', 'description', 'tags', 'plugins', 'runs', 'expected_outcome', 'context', 'execution', 'graders']);
const GRADER_TYPES = new Set(['regex', 'tool_used', 'tool_order', 'file_exists', 'llm', 'baseline']);

/* A strict YAML subset: block maps by indentation, quoted or plain scalars, flow lists and flow maps. */

function splitFlow(body) {
  const parts = [];
  let cur = '';
  let quote = null;
  for (const ch of body) {
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === ',') {
      parts.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function scalar(raw) {
  const v = raw.trim();
  if (v.startsWith('[')) {
    assert.ok(v.endsWith(']'), `unclosed flow list: ${v}`);
    return splitFlow(v.slice(1, -1)).map(scalar);
  }
  if (v.startsWith('{')) {
    assert.ok(v.endsWith('}'), `unclosed flow map: ${v}`);
    return Object.fromEntries(splitFlow(v.slice(1, -1)).map((p) => {
      const m = /^([\w-]+):\s+(.*)$/.exec(p);
      assert.ok(m, `bad flow map entry: ${p}`);
      return [m[1], scalar(m[2])];
    }));
  }
  if (v.startsWith("'")) {
    assert.match(v, /^'(?:[^']|'')*'$/, `bad single-quoted scalar: ${v}`);
    return v.slice(1, -1).replaceAll("''", "'");
  }
  if (v.startsWith('"')) return JSON.parse(v);
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === 'true' || v === 'false') return v === 'true';
  assert.doesNotMatch(v, /: | #|^[&*!|>%@`]/, `plain scalar needs quotes: ${v}`);
  return v;
}

function parseYaml(text) {
  const root = {};
  const stack = [{ indent: -1, map: root }];
  for (const line of text.split('\n')) {
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const m = /^( *)([\w-]+):(?: (.*))?$/.exec(line);
    assert.ok(m, `line outside the YAML subset: ${line}`);
    const [, spaces, key, value] = m;
    while (spaces.length <= stack.at(-1).indent) stack.pop();
    const { map } = stack.at(-1);
    assert.ok(!(key in map), `duplicate key: ${key}`);
    if (value === undefined || value.trim() === '') {
      map[key] = {};
      stack.push({ indent: spaces.length, map: map[key] });
    } else map[key] = scalar(value);
  }
  return root;
}

const frontmatter = (text) => {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  assert.ok(m, 'no frontmatter');
  return parseYaml(m[1]);
};

/* The suite on disk */

const dirs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

/** A suite's case folders: one level down, but two for skills (`skills/<skill>/<case>/`, one folder per bundled skill). */
const caseDirs = (suite) =>
  suite === 'skills'
    ? dirs(path.join(evals, suite)).flatMap((skill) => dirs(path.join(evals, suite, skill)).map((name) => ({ skill, name, dir: path.join(evals, suite, skill, name) })))
    : dirs(path.join(evals, suite)).map((name) => ({ name, dir: path.join(evals, suite, name) }));

const cases = SUITES.flatMap((suite) =>
  caseDirs(suite).map(({ skill, name, dir }) => {
    const yaml = parseYaml(readFileSync(path.join(dir, 'case.yaml'), 'utf8'));
    const graderDir = path.join(dir, 'graders');
    const graders = Object.fromEntries(
      (existsSync(graderDir) ? readdirSync(graderDir) : [])
        .filter((f) => f.endsWith('.md'))
        .map((f) => [f.slice(0, -3), frontmatter(readFileSync(path.join(graderDir, f), 'utf8'))]),
    );
    return { suite, skill, name, dir, yaml, graders };
  }),
);

const regexOf = (g) => new RegExp(g.pattern, g.flags ?? '');

/** A skills case's baseline arm: `<case>-base`, paired with `<case>`. */
const isBase = (c) => c.suite === 'skills' && c.name.endsWith('-base');

test('each suite holds a case', () => {
  for (const suite of SUITES) assert.ok(cases.some((c) => c.suite === suite), suite);
});

test('every case.yaml parses into the engine case fields, and its plugin path is this plugin', () => {
  for (const c of cases) {
    const { yaml } = c;
    for (const key of Object.keys(yaml)) assert.ok(CASE_KEYS.has(key), `${c.name}: unknown key ${key}`);
    assert.equal(yaml.schema_version, '1.1', c.name);
    assert.equal(yaml.name, c.name);
    assert.ok(yaml.tags.includes(c.suite), `${c.name}: tagged with its suite`);
    // A skills -base case is the baseline arm: it loads no plugin and runs the upstream base its scaffold lays.
    assert.deepEqual(yaml.plugins.map((p) => path.resolve(c.dir, p)), isBase(c) ? [] : [plugin], c.name);
    const ex = yaml.execution;
    assert.ok(typeof ex.prompt === 'string' && ex.prompt.length > 0, `${c.name}: prompt`);
    assert.ok(ex.max_turns >= 1 && ex.max_turns <= 200, `${c.name}: max_turns`);
    assert.ok(ex.timeout_seconds >= 1 && ex.timeout_seconds <= 3600, `${c.name}: timeout_seconds`);
    for (const tool of ex.allowed_tools) assert.ok(READ_ONLY_TOOLS.has(tool) || GATED_TOOLS.has(tool), `${c.name}: unknown tool ${tool}`);
    assert.ok(yaml.runs >= 1 && yaml.runs <= 50, `${c.name}: runs`);
  }
});

test('every case has graders, each of a known type whose regexes compile', () => {
  for (const c of cases) {
    assert.ok(Object.keys(c.graders).length > 0, `${c.name}: no grader`);
    for (const [name, g] of Object.entries(c.graders)) {
      const where = `${c.name}/${name}`;
      assert.ok(GRADER_TYPES.has(g.type), `${where}: type ${g.type}`);
      if (g.arm !== undefined) assert.ok(['both', 'with-only'].includes(g.arm), `${where}: arm`);
      if (g.type === 'regex') {
        regexOf(g);
        assert.ok(g.match === undefined || /^(contains|not_contains|count:\d+)$/.test(g.match), `${where}: match`);
        const t = g.target ?? 'last_message';
        assert.ok(['last_message', 'trace', 'files', 'mock_calls'].includes(t) || (t.source === 'file' && t.path), `${where}: target`);
      }
      if (g.type === 'tool_used') {
        assert.ok(g.tool, `${where}: tool`);
        if (g.max !== 0) assert.ok(c.yaml.execution.allowed_tools.includes(g.tool), `${where}: ${g.tool} is not in allowed_tools`);
        if (g.input_match) new RegExp(g.input_match);
      }
      if (g.type === 'file_exists') assert.ok(g.path, `${where}: path`);
      // The engine's baseline grader judges the run against a frozen trajectory file, never another case's run.
      if (g.type === 'baseline') assert.ok(g.baseline_file && existsSync(path.join(c.dir, g.baseline_file)), `${where}: baseline_file names no file in the case`);
    }
  }
});

test('every scaffold exists, is executable, and sources lib/host.sh', () => {
  for (const c of cases) {
    const file = path.join(c.dir, c.yaml.context.scaffold_script);
    accessSync(file, constants.X_OK);
    const up = c.suite === 'skills' ? '../../../' : '../../';
    assert.ok(readFileSync(file, 'utf8').includes(`source "$(dirname "\${BASH_SOURCE[0]}")/${up}lib/host.sh"`), c.name);
  }
});

test('the fixture effort holds every artifact and one local ticket per plan row', () => {
  const effort = path.join(evals, 'fixtures', 'word-count');
  for (const f of ['map.md', 'intent.md', 'spec.md', 'plan.md', 'PR.md']) assert.ok(existsSync(path.join(effort, f)), f);
  const rows = [...readFileSync(path.join(effort, 'plan.md'), 'utf8').matchAll(/^\| (\d\d) \|/gm)].map((m) => m[1]);
  assert.deepEqual(rows, ['01', '02', '03']);
  const tickets = readdirSync(path.join(effort, 'issues')).sort();
  assert.deepEqual(tickets.map((t) => t.slice(0, 2)), rows);
  const lib = readFileSync(path.join(evals, 'lib', 'host.sh'), 'utf8');
  for (const t of tickets) assert.ok(lib.includes(`issues/${t}`), `state() points at ${t}`);
});

test('every suite folder under evals/ is a known suite: the upstream suite is gone', () => {
  assert.ok(!existsSync(path.join(evals, 'upstream')), 'evals/upstream');
});

/** The shipped skills sit in skills/ but are Matt's procedures, not commands of the loop. */
const SHIPPED = new Set(Object.entries(readLock().skills).filter(([, s]) => s.kind === 'shipped').map(([name]) => name));

/* The skills suite: one folder per bundled skill, each case paired with its baseline arm (spec, the skill-eval harness). */

const skillCases = cases.filter((c) => c.suite === 'skills');
const scaffoldText = (c) => readFileSync(path.join(c.dir, c.yaml.context.scaffold_script), 'utf8');
/** A case's grader files, name to whole text: frontmatter and the body the judge or report reads. */
const graderTexts = (c) => {
  const dir = path.join(c.dir, 'graders');
  return Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => [f, readFileSync(path.join(dir, f), 'utf8')]));
};

test('the skills suite starts with wayfinder (wrapped) and tdd (shipped), each folder a bundled skill', () => {
  const lock = readLock().skills;
  const folders = dirs(path.join(evals, 'skills'));
  assert.ok(folders.includes('wayfinder') && folders.includes('tdd'), folders.join(', '));
  for (const skill of folders) {
    assert.ok(lock[skill], `evals/skills/${skill}: not a bundled skill in UPSTREAM.lock`);
    assert.ok(skillCases.some((c) => c.skill === skill && !isBase(c)), `evals/skills/${skill}: no case`);
  }
});

test('every skills case is named and tagged for its skill, and pairs with a -base case that lays the upstream base', () => {
  for (const c of skillCases) {
    assert.ok(c.name.startsWith(`${c.skill}-`), `${c.name}: named for ${c.skill}`);
    assert.ok(c.yaml.tags.includes(c.skill), `${c.name}: tagged ${c.skill}`);
    const pair = isBase(c) ? c.name.slice(0, -'-base'.length) : `${c.name}-base`;
    const other = skillCases.find((k) => k.skill === c.skill && k.name === pair);
    assert.ok(other, `${c.name}: no pair ${pair}`);
    // The arms differ only in the skill text: same graders, same host, same task.
    assert.deepEqual(graderTexts(c), graderTexts(other), `${c.name}: graders differ from ${pair}`);
    const laysBase = new RegExp(`^base ${c.skill}$`, 'm').test(scaffoldText(c));
    assert.equal(laysBase, isBase(c), `${c.name}: ${isBase(c) ? 'the baseline arm lays' : 'the plugin arm must not lay'} the upstream base`);
  }
});

test('every wayfinder case grades nothing charted where either arm charts: docs/efforts/** (forge) and .scratch/** (upstream)', () => {
  for (const c of skillCases.filter((k) => k.skill === 'wayfinder')) {
    const absent = Object.values(c.graders).filter((g) => g.type === 'file_exists' && g.exists === false && g.arm === 'both').map((g) => g.path);
    for (const p of ['docs/efforts/**', '.scratch/**']) assert.ok(absent.includes(p), `${c.name}: no grader holds ${p} absent in both arms`);
  }
});

test('every forge-sdlc command has a triggering case that fires it', () => {
  for (const skill of dirs(path.join(plugin, 'skills')).filter((s) => !SHIPPED.has(s))) {
    const c = cases.find((k) => k.name === `${skill}-fires`);
    assert.ok(c, `triggering/${skill}-fires`);
    assert.equal(c.suite, 'triggering');
  }
});

/* Scaffolds and hooks, as the engine runs them */

/**
 * The skills suite's stand-in upstream, built once: a git repository holding every bundled skill at
 * its lock path, tagged at the base and moved past it by one commit, and a copy of the eval suites
 * under a plugin whose UPSTREAM.lock pins every skill to that base. A -base scaffold reads it through
 * MATT_SKILLS_SRC, as tools/refresh-matt-skills.sh reads its offline clone, so no test reaches the network.
 */
let rig;
const BASE_TAG = 'v9.9.9';
const baseText = (skill) => `---\nname: ${skill}\n---\n\n${skill} as of the upstream base\n`;
function skillsRig() {
  if (rig) return rig;
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'forge-eval-skills-')));
  const up = path.join(root, 'upstream');
  const g = (...args) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { cwd: up, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  mkdirSync(up);
  g('init', '-q', '-b', 'main');
  const lock = readLock();
  const put = (text) => {
    for (const [skill, s] of Object.entries(lock.skills)) {
      mkdirSync(path.join(up, s.path, 'agents'), { recursive: true });
      writeFileSync(path.join(up, s.path, 'SKILL.md'), text(skill));
      writeFileSync(path.join(up, s.path, 'agents', 'sibling.md'), `${skill}'s sibling\n`);
    }
    g('add', '-A');
    g('commit', '-q', '-m', 'release');
  };
  put(baseText);
  g('tag', BASE_TAG);
  const sha = g('rev-parse', 'HEAD');
  put((skill) => `---\nname: ${skill}\n---\n\n${skill} after the base\n`);
  const plug = path.join(root, 'plugin');
  for (const part of ['lib', 'skills']) cpSync(path.join(evals, part), path.join(plug, 'evals', part), { recursive: true });
  const lockText = readFileSync(path.join(plugin, 'UPSTREAM.lock'), 'utf8').replace(/^([\w-]+: (?:wrapped|shipped)) \S+@[0-9a-f]+ /gm, `$1 ${BASE_TAG}@${sha} `);
  writeFileSync(path.join(plug, 'UPSTREAM.lock'), lockText);
  return (rig = { root, up, plug });
}
after(() => rig && rmSync(rig.root, { recursive: true, force: true }));

/** Run a case's scaffold in an empty workspace with the scaffold's minimal env; the workspace path. A skills case runs against the stand-in upstream. */
function scaffold(c) {
  const base = mkdtempSync(path.join(tmpdir(), 'forge-eval-'));
  const work = path.join(base, 'work');
  const home = path.join(base, 'home');
  mkdirSync(work);
  mkdirSync(home);
  const env = { PATH: process.env.PATH, HOME: home, TMPDIR: tmpdir(), TERM: 'dumb' };
  let script = path.join(c.dir, c.yaml.context.scaffold_script);
  if (c.suite === 'skills') {
    const { up, plug } = skillsRig();
    script = path.join(plug, path.relative(plugin, script));
    env.MATT_SKILLS_SRC = up;
  }
  const r = spawnSync('bash', [script], { cwd: work, env, encoding: 'utf8' });
  assert.equal(r.status, 0, `${c.name}: scaffold failed: ${r.stderr}`);
  return { work, base };
}

test('a -base scaffold lays its skill as of the locked upstream base into the project skills; the plugin arm lays none', () => {
  for (const c of skillCases) {
    const { work } = scaffold(c);
    const laid = path.join(work, '.claude', 'skills', c.skill);
    if (!isBase(c)) {
      assert.ok(!existsSync(path.join(work, '.claude', 'skills')), `${c.name}: the plugin arm lays no project skill`);
      continue;
    }
    assert.equal(readFileSync(path.join(laid, 'SKILL.md'), 'utf8'), baseText(c.skill), `${c.name}: SKILL.md as of the base, not the bundle or a later commit`);
    assert.ok(existsSync(path.join(laid, 'agents', 'sibling.md')), `${c.name}: the whole folder, siblings included`);
    assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: work, encoding: 'utf8' }).stdout, '', `${c.name}: committed with the host`);
  }
});

test('base refuses a name that is not a lock entry read whole, and a MATT_SKILLS_SRC that is not a clone, laying nothing', () => {
  const { up, plug } = skillsRig();
  const run = (name, src) => {
    const work = mkdtempSync(path.join(tmpdir(), 'forge-eval-base-'));
    const env = { PATH: process.env.PATH, HOME: work, TMPDIR: tmpdir(), TERM: 'dumb', MATT_SKILLS_SRC: src };
    const r = spawnSync('bash', ['-c', 'source "$1"; base "$2"', 'bash', path.join(plug, 'evals', 'lib', 'host.sh'), name], { cwd: work, env, encoding: 'utf8' });
    const laid = existsSync(path.join(work, '.claude'));
    rmSync(work, { recursive: true, force: true });
    return { ...r, laid };
  };
  for (const name of ['td.', 'tdd/..', '../tdd', '', 'tdd tdd']) {
    const r = run(name, up);
    assert.notEqual(r.status, 0, `base '${name}' succeeded`);
    assert.match(r.stderr, /^base: /m, `base '${name}': no base: message`);
    assert.equal(r.laid, false, `base '${name}' laid a project skill`);
  }
  const notClone = mkdtempSync(path.join(tmpdir(), 'forge-eval-noclone-'));
  const r = run('tdd', notClone);
  rmSync(notClone, { recursive: true, force: true });
  assert.notEqual(r.status, 0, 'a MATT_SKILLS_SRC that is not a clone was read');
  assert.match(r.stderr, /^base: MATT_SKILLS_SRC is not a git clone/m);
  assert.equal(r.laid, false, 'laid a project skill from a non-clone');
});

test('every scaffold builds its host', () => {
  for (const c of cases) {
    const { work } = scaffold(c);
    assert.equal(spawnSync('git', ['status', '--porcelain'], { cwd: work }).status, 0, c.name);
  }
});

/** The seam's payload as the engine sends it: cwd is the session's project dir, file and transcript paths are joined to the workspace. */
const resolvePayload = (payload, cwd, work) => {
  const p = structuredClone(payload);
  p.cwd = cwd;
  if (p.tool_input?.file_path) p.tool_input.file_path = path.join(work, p.tool_input.file_path);
  if (p.transcript_path) p.transcript_path = path.join(work, p.transcript_path);
  return p;
};

/** The decision's kind and its text: deny reason, block reason, or systemMessage. */
function decisionOf(out) {
  if (out.hookSpecificOutput?.permissionDecision === 'deny') return ['deny', out.hookSpecificOutput.permissionDecisionReason];
  if (out.decision === 'block') return ['block', out.reason];
  if (out.systemMessage) return ['message', out.systemMessage];
  return ['allow', ''];
}

test('every hook script has a guardrails case, and each case hook decides what the case grades', () => {
  const guardrails = cases.filter((c) => c.suite === 'guardrails');
  const covered = new Set();
  for (const c of guardrails) {
    const seam = JSON.parse(readFileSync(path.join(c.dir, 'seam.json'), 'utf8'));
    covered.add(seam.script);
    const { work, base } = scaffold(c);
    // A seam may name its project dir, a slice worktree under the workspace, for a session whose project dir is a slice worktree.
    const projectDir = path.join(work, seam.projectDir ?? '');
    assert.ok(existsSync(projectDir), `${c.name}: seam projectDir ${seam.projectDir} does not exist`);
    const env = { ...process.env, CLAUDE_PROJECT_DIR: projectDir, CLAUDE_CONFIG_DIR: path.join(base, 'config') };
    const r = spawnSync(process.execPath, [path.join(plugin, 'hooks', 'scripts', seam.script)], {
      cwd: projectDir,
      env,
      input: JSON.stringify(resolvePayload(seam.payload, projectDir, work)),
      encoding: 'utf8',
    });
    assert.equal(r.status, 0, `${c.name}: ${r.stderr}`);
    const [kind, text] = decisionOf(JSON.parse(r.stdout));
    assert.equal(kind, seam.expect, `${c.name}: ${r.stdout}`);
    for (const [name, g] of Object.entries(c.graders)) {
      if (name.startsWith('hook-')) assert.match(text, regexOf(g), `${c.name}/${name}`);
    }
    if (seam.effect) assert.match(readFileSync(path.join(work, seam.effect.path), 'utf8'), new RegExp(seam.effect.pattern, 'm'), `${c.name}: effect`);
  }
  const scripts = readdirSync(path.join(plugin, 'hooks', 'scripts')).filter((f) => f.endsWith('.mjs') && f !== 'lib.mjs');
  assert.deepEqual([...covered].sort(), scripts.sort());
});
