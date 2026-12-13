import { NextResponse } from 'next/server';
import { imageCacheKey, getCachedImage, setCachedImage } from '@/lib/image-cache';
import { resolveImage } from '@/lib/image-resolver';
import { rateLimit, getClientIp } from '@/lib/rate-limit';

const inflight = new Map();
const cooldown = new Map();
const COOLDOWN_MS = 5 * 60 * 1000;
const REDIRECT_CACHE = 'public, max-age=86400, stale-while-revalidate=604800';

function redirectTo(url) {
  try {
    return NextResponse.redirect(new URL(url).href, {
      status: 302,
      headers: { 'Cache-Control': REDIRECT_CACHE },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const target = (searchParams.get('url') || '').trim();
  const query = (searchParams.get('q') || '').trim();
  const validUrl = /^https?:\/\//i.test(target);
  if (!validUrl && !query) {
    return new NextResponse('Bad request', { status: 400 });
  }

  const key = imageCacheKey(validUrl ? target : '', query);
  const cached = await getCachedImage(key);
  if (cached) return redirectTo(cached);

  // Rate limit hanya untuk pencarian ke provider eksternal (cache tetap gratis).
  const rl = rateLimit('image', getClientIp(req), { limit: 120, windowMs: 60000 });
  if (!rl.allowed) {
    return new NextResponse('Terlalu banyak permintaan', {
      status: 429,
      headers: { 'Retry-After': String(rl.retryAfter) },
    });
  }

  const until = cooldown.get(key) || 0;
  if (Date.now() < until) {
    return new NextResponse('Not found', { status: 404 });
  }

  let job = inflight.get(key);
  if (!job) {
    job = resolveImage(validUrl ? target : '', query).finally(() => inflight.delete(key));
    inflight.set(key, job);
  }

  const { imageUrl, source } = await job;
  if (imageUrl) {
    cooldown.delete(key);
    await setCachedImage(key, imageUrl, source);
    return redirectTo(imageUrl);
  }

  cooldown.set(key, Date.now() + COOLDOWN_MS);
  return new NextResponse('Not found', { status: 404 });
}
