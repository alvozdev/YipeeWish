/** Share active loads, keep successful values, and let the next attempt retry failed loads. */
export function retryCache<K, V>(load: (key: K) => Promise<V | null>) {
  const pending = new Map<K, Promise<V | null>>();
  return (key: K): Promise<V | null> => {
    const existing = pending.get(key);
    if (existing) return existing;
    const job = Promise.resolve().then(() => load(key)).catch(() => null).then((value) => {
      if (value === null && pending.get(key) === job) pending.delete(key);
      return value;
    });
    pending.set(key, job);
    return job;
  };
}
