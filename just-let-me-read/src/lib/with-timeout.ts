/**
 * Runs a request with a signal that aborts after `ms`, so a slow request rejects instead of
 * hanging. The timer is cleared once the request settles.
 */
export async function withTimeout<T>(ms: number, request: (signal: AbortSignal) => Promise<T>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await request(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}
