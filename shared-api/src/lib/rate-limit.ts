import { clientKey } from "./auth-attempts";

const buckets = new Map<string, number[]>();

export function checkRateLimit(
  request: Request,
  bucketName: string,
  maxRequests: number,
  windowMs: number,
): { limited: boolean; retryAfterSeconds: number } {
  const ip = clientKey(request);
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (buckets.get(key) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, timestamps);
    return { limited: true, retryAfterSeconds };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);

  if (buckets.size > 2000) {
    for (const [k, times] of buckets.entries()) {
      const fresh = times.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else buckets.set(k, fresh);
    }
  }

  return { limited: false, retryAfterSeconds: 0 };
}
