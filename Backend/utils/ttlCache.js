const store = new Map();
const MAX_CACHE_ENTRIES = 200;

export function getCache(key) {
  const entry = store.get(key);
  if (!entry) return undefined;

  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return undefined;
  }

  return entry.value;
}

export function setCache(key, value, ttlMs = 30000) {
  if (store.size >= MAX_CACHE_ENTRIES && !store.has(key)) {
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }

  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });

  return value;
}

export async function getOrSetCache(key, ttlMs, loader) {
  const cached = getCache(key);
  if (cached !== undefined) {
    return cached;
  }

  const value = await loader();
  setCache(key, value, ttlMs);
  return value;
}

export function invalidateCachePrefix(prefix) {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

export function clearCache() {
  store.clear();
}
