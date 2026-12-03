// The repository and the plugin root, for tests that read the plugin's files.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const plugin = path.join(repo, 'plugins', 'forge-sdlc');
