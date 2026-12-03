// The bundle seam: UPSTREAM.lock, the one list of the bundled skills (forge's own copies of Matt
// Pocock's skills), and where each one's SKILL.md sits inside this plugin. A wrapped skill lives
// in upstream/<name>/, a shipped one in skills/<name>/. Used by bin/skill-path.mjs and the tests.
// Nothing here reads an install or spawns a shell.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseLock } from '../hooks/lock.mjs';

export { parseLock };

export const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LOCK_FILE = path.join(PLUGIN_ROOT, 'UPSTREAM.lock');

/** Where a skill of each kind lives, relative to the plugin root. */
const FOLDER = { wrapped: 'upstream', shipped: 'skills' };

export const readLock = (file = LOCK_FILE) => parseLock(readFileSync(file, 'utf8'));

/** The bundled SKILL.md of `name` inside the plugin at `root`, or null when the lock does not list it. */
export function skillFile(name, { lock = readLock(), root = PLUGIN_ROOT } = {}) {
  const entry = Object.hasOwn(lock.skills, name) ? lock.skills[name] : null;
  const folder = entry && FOLDER[entry.kind];
  if (!folder) return null;
  const file = path.join(root, folder, name, 'SKILL.md');
  return existsSync(file) ? file : null;
}
