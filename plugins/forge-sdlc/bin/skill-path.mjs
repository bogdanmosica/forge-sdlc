#!/usr/bin/env node
// Resolve a bundled skill file: `node bin/skill-path.mjs <skill>` prints the absolute path of its
// SKILL.md inside this plugin, under upstream/ for a wrapped skill and skills/ for a shipped one,
// as UPSTREAM.lock lists it. The loop's commands read the file this prints and follow it.
//   --root     print the plugin root instead
// Exit 0 with the path; 2 for no argument or a name the lock does not list. It never reads an install.

import { LOCK_FILE, PLUGIN_ROOT, skillFile } from './upstream.mjs';

const [arg] = process.argv.slice(2);

if (arg === '--help') {
  process.stdout.write('usage: skill-path.mjs <skill> | --root\n');
  process.exit(0);
}
if (!arg) {
  process.stderr.write('usage: skill-path.mjs <skill> | --root\n');
  process.exit(2);
}

if (arg === '--root') {
  process.stdout.write(`${PLUGIN_ROOT}\n`);
  process.exit(0);
}

const file = skillFile(arg);
if (!file) {
  process.stderr.write(`skill-path: "${arg}" is not a bundled skill in ${LOCK_FILE} (UPSTREAM.lock); use a name it lists\n`);
  process.exit(2);
}
process.stdout.write(`${file}\n`);
