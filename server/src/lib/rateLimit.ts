import type { Request } from 'express';
import { ApiError } from './errors';

const buckets = new Map<string, number[]>();

function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]!.trim();
  }
  return req.ip ?? req.socket.remoteAddress ?? 'unknown';
}

/**
 * Small in-memory fixed-window limiter for the public write endpoints and the
 * admin sign-in form. It protects the API from naive brute force and spam.
 */
export function rateLimit(req: Request, name: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const key = `${name}:${clientIp(req)}`;
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const waitMinutes = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 60000));
    buckets.set(key, recent);
    throw new ApiError(
      429,
      'RATE_LIMITED',
      `Too many requests. Please wait about ${waitMinutes} minute${waitMinutes === 1 ? '' : 's'} and try again.`,
    );
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 2000) {
    for (const [bucketKey, hits] of buckets) {
      if (!hits.some((t) => now - t < windowMs)) buckets.delete(bucketKey);
    }
  }
}
