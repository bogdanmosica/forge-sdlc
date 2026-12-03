// The plugin's manifests agree with its files: every registered hook script exists, the
// marketplace names this plugin, and the plugin depends on nothing: Matt's skills are bundled.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readLock } from '../plugins/forge-sdlc/bin/upstream.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.join(repo, 'plugins', 'forge-sdlc');
const json = (rel) => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));

test('plugin.json: name, version 0.10.0, and no dependencies', () => {
  const plugin = json('.claude-plugin/plugin.json');
  assert.equal(plugin.name, 'forge-sdlc');
  assert.equal(plugin.version, '0.10.0');
  assert.equal(plugin.dependencies, undefined, 'the bundled skills replace the official plugin');
});

test('marketplace.json at the repository root lists forge-sdlc under plugins/', () => {
  const market = JSON.parse(readFileSync(path.join(repo, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.equal(market.name, 'forge-personal');
  const entry = market.plugins.find((p) => p.name === 'forge-sdlc');
  assert.ok(entry);
  assert.equal(entry.source, './plugins/forge-sdlc');
  assert.ok(existsSync(path.join(repo, entry.source, '.claude-plugin', 'plugin.json')));
});

test('marketplace.json allowlists no other marketplace and names no dependency', () => {
  // ADR 0015's allowlist served the official dependency alone; one install from one marketplace now.
  const market = JSON.parse(readFileSync(path.join(repo, '.claude-plugin', 'marketplace.json'), 'utf8'));
  assert.equal(market.allowCrossMarketplaceDependenciesOn, undefined);
  const entry = market.plugins.find((p) => p.name === 'forge-sdlc');
  assert.doesNotMatch(entry.description, /Depends on/);
});

test("this repository's .claude/settings.json enables forge-sdlc and not the official plugin", () => {
  const settings = JSON.parse(readFileSync(path.join(repo, '.claude', 'settings.json'), 'utf8'));
  assert.equal(settings.enabledPlugins['forge-sdlc@forge-personal'], true);
  assert.deepEqual(Object.keys(settings.enabledPlugins).filter((k) => k.startsWith('mattpocock-skills@')), []);
});

test('hooks.json: every script it names exists, every hook is exec-form with a timeout', () => {
  const hooks = json('hooks/hooks.json').hooks;
  const scripts = new Set();
  for (const event of Object.values(hooks)) {
    for (const group of event) {
      for (const h of group.hooks) {
        assert.equal(h.type, 'command');
        assert.equal(h.command, 'node');
        assert.ok(h.timeout > 0);
        const script = h.args[0].replace('${CLAUDE_PLUGIN_ROOT}/', '');
        assert.ok(existsSync(path.join(root, script)), script);
        scripts.add(path.basename(script));
      }
    }
  }
  const onDisk = readdirSync(path.join(root, 'hooks', 'scripts')).filter((f) => f.endsWith('.mjs') && f !== 'lib.mjs');
  assert.deepEqual([...scripts].sort(), onDisk.sort());
});

test('every skill folder has a SKILL.md with a name matching its folder; forge\'s own are user-invoked, the shipped ones model-invocable', () => {
  const skills = path.join(root, 'skills');
  const lock = readLock().skills;
  for (const name of readdirSync(skills)) {
    const file = path.join(skills, name, 'SKILL.md');
    assert.ok(existsSync(file), file);
    const text = readFileSync(file, 'utf8');
    assert.match(text, new RegExp(`^name: ${name}$`, 'm'));
    if (lock[name]?.kind === 'shipped') assert.doesNotMatch(text, /^disable-model-invocation: true$/m, `shipped ${name} reaches the Skill tool`);
    else assert.match(text, /^disable-model-invocation: true$/m, name);
  }
});
