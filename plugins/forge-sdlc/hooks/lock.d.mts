// Types of the shared UPSTREAM.lock reader (lock.mjs) for the mod's TypeScript; the JSDoc there is the source.
export type LockEntry = {
  kind: string;
  base: { tag: string; sha: string | null };
  path: string | null;
  headings: string[];
};
export type Lock = { repo: string | null; skills: Record<string, LockEntry> };
export declare function parseLock(text: string): Lock;
export declare function shippedOf(lock: Lock): string[];
