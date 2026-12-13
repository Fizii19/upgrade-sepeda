import { createHash } from 'crypto';
import { SB_URL, SB_KEY } from './config.js';

const MEM_MAX = 500;
const mem = new Map();

export function imageCacheKey(url, query) {
  return createHash('sha256').update(`${url || ''}|${query || ''}`).digest('hex');
}

function memGet(key) {
  if (!mem.has(key)) return undefined;
  const value = mem.get(key);
  mem.delete(key);
  mem.set(key, value);
  return value;
}

function memSet(key, value) {
  if (mem.has(key)) mem.delete(key);
  mem.set(key, value);
  while (mem.size > MEM_MAX) mem.delete(mem.keys().next().value);
}

export async function getCachedImage(key) {
  const local = memGet(key);
  if (local !== undefined) return local;
  try {
    const r = await fetch(
      `${SB_URL}/rest/v1/image_cache?query_key=eq.${encodeURIComponent(key)}&select=image_url`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    );
    if (!r.ok) return null;
    const rows = await r.json();
    if (!rows.length) return null;
    const value = rows[0].image_url || '';
    if (value) memSet(key, value);
    return value;
  } catch {
    return null;
  }
}

export async function setCachedImage(key, imageUrl, source) {
  if (!imageUrl) return;
  memSet(key, imageUrl);
  try {
    await fetch(`${SB_URL}/rest/v1/image_cache?on_conflict=query_key`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        query_key: key,
        image_url: imageUrl,
        source,
        updated_at: new Date().toISOString(),
      }),
      cache: 'no-store',
    });
  } catch {
    // best-effort
  }
}
