const buckets = new Map();
const MAX_BUCKETS = 10000;

export function getClientIp(req) {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

export function rateLimit(name, id, { limit, windowMs }) {
  const now = Date.now();
  const key = `${name}:${id}`;
  let bucket = buckets.get(key);
  if (!bucket || bucket.reset <= now) {
    bucket = { count: 0, reset: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;

  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) {
      if (b.reset <= now) buckets.delete(k);
      if (buckets.size <= MAX_BUCKETS) break;
    }
  }

  if (bucket.count > limit) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.reset - now) / 1000)) };
  }
  return { allowed: true, remaining: limit - bucket.count };
}
