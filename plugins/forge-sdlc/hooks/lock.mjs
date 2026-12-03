// UPSTREAM.lock's reading, shared by bin/upstream.mjs (node) and the mod (run-pane.tsx, forge.tsx):
// pure, no imports and no Node API, so both load it as it is. Types for the mod: lock.d.mts.

/**
 * UPSTREAM.lock as `{ repo, skills: { [name]: { kind, base: { tag, sha }, path, headings } } }`.
 * `#` starts a comment; `repo: <source>` names the source repository; every other line is
 * `<name>: <wrapped|shipped> <tag>@<sha> <upstream path> | <heading> | ...`.
 */
export function parseLock(text) {
  const lock = { repo: null, skills: {} };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/^\s*#.*$/, '').trim();
    const m = /^([^:\s]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const [, key, value] = m;
    if (key === 'repo') {
      lock.repo = value;
      continue;
    }
    const [head, ...headings] = value.split(' | ');
    const [kind, base = '', where = null] = head.trim().split(/\s+/);
    const at = base.indexOf('@');
    lock.skills[key] = {
      kind,
      base: { tag: at < 0 ? base : base.slice(0, at), sha: at < 0 ? null : base.slice(at + 1) },
      path: where,
      headings: headings.map((h) => h.trim()).filter(Boolean),
    };
  }
  return lock;
}


/** The names the lock lists as shipped: Matt's skills bundled as `forge-sdlc:<name>`. */
export const shippedOf = (lock) =>
  Object.entries(lock.skills)
    .filter(([, entry]) => entry.kind === 'shipped')
    .map(([name]) => name);
