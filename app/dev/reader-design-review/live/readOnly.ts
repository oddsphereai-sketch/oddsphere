import { AsyncLocalStorage } from "node:async_hooks";

const scope = new AsyncLocalStorage<boolean>();
let installed = false;
/** Request-scoped guard: local previews may read, never refresh or publish. */
export async function withReadOnlyPreview<T>(read: () => Promise<T>): Promise<T> {
  if (process.env.NODE_ENV !== "development") throw new Error("Private preview is development-only");
  if (!installed) {
    const original = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      if (scope.getStore()) {
        const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
        if (!["GET", "HEAD"].includes(method)) throw new Error("Private reader preview blocked a non-read request");
        const url = new URL(input instanceof Request ? input.url : String(input));
        if (/balldontlie\.io$/.test(url.hostname) && /\/(mlb|wnba)\//i.test(url.pathname)) throw new Error("Offseason subscriptions are disabled in this preview");
      }
      return original(input, init);
    };
    installed = true;
  }
  return scope.run(true, read);
}

/** Coalesced read cache, bounded in memory only. No database/cache writer. */
const reads = new Map<string, { expires: number; value: Promise<unknown> }>();
export function previewRead<T>(key: string, ttl: number, read: () => Promise<T>): Promise<T> {
  const cached = reads.get(key);
  if (cached && cached.expires > Date.now()) return cached.value as Promise<T>;
  if (reads.size >= 200) reads.delete(reads.keys().next().value!);
  const value = read().catch(error => { reads.delete(key); throw error; });
  reads.set(key, { expires: Date.now() + ttl, value });
  return value;
}
