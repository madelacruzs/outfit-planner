const hits = new Map<string, number[]>();

/**
 * Best-effort per-user limit kept in server memory. It resets when the server restarts
 * and is not shared between instances; a database-backed quota comes with paid plans.
 */
export function allowRequest(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  const allowed = recent.length < limit;
  if (allowed) recent.push(now);
  hits.set(key, recent);
  return allowed;
}
