import { NextResponse } from 'next/server';
import { SB_URL, SB_KEY } from '@/lib/config';

export const dynamic = 'force-dynamic';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validLink(link) {
  if (!link || typeof link !== 'string' || link.includes('YOUR-LINK')) return null;
  try {
    const u = new URL(link);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

async function fetchProductLink(id) {
  const r = await fetch(
    `${SB_URL}/rest/v1/affiliate_products?id=eq.${encodeURIComponent(id)}&active=eq.true&is_affiliate=eq.true&select=link_url,link_affiliate`,
    { headers: { apikey: SB_KEY }, cache: 'no-store' }
  );
  if (!r.ok) return null;
  const rows = await r.json();
  const row = rows[0];
  return row?.link_url || row?.link_affiliate || null;
}

async function trackClick(id) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/track_click`, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_id: id }),
    cache: 'no-store',
  });
  if (!r.ok) return null;
  const value = await r.json();
  return typeof value === 'string' ? value : null;
}

export async function GET(req, { params }) {
  const home = new URL('/', req.url);
  const id = params?.id || '';
  if (!UUID_RE.test(id)) return NextResponse.redirect(home);

  let link = null;
  try {
    link = await trackClick(id);
  } catch {
    link = null;
  }
  if (!link) {
    try {
      link = await fetchProductLink(id);
    } catch {
      link = null;
    }
  }

  const target = validLink(link);
  if (!target) return NextResponse.redirect(home);
  return NextResponse.redirect(target, 302);
}
