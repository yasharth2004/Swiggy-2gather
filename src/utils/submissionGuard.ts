/**
 * Generates an idempotency key for mutating requests (e.g., create plan, checkout).
 */
export function createIdempotencyKey(prefix = 'gth'): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}

/**
 * Prevents duplicate concurrent execution of an async mutation with the same key.
 */
export function createSubmissionGuard() {
  const activeKeys = new Set<string>();

  return {
    isPending(key: string): boolean {
      return activeKeys.has(key);
    },

    async run<T>(key: string, task: () => Promise<T>): Promise<T | undefined> {
      if (activeKeys.has(key)) {
        return undefined;
      }
      activeKeys.add(key);
      try {
        return await task();
      } finally {
        activeKeys.delete(key);
      }
    },
  };
}
