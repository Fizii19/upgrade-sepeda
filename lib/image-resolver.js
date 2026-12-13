const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

function findMetaImage(html) {
  const patterns = [
    /<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::url)?["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1]) return m[1];
  }
  return '';
}

export async function scrapeImage(url) {
  if (!/^https?:\/\//i.test(url || '')) return '';
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 9000);
  try {
    const r = await fetch(url, {
      redirect: 'follow',
      signal: ac.signal,
      headers: {
        'user-agent': UA,
        accept: 'text/html,image/*;q=0.9,*/*;q=0.8',
        'accept-language': 'id-ID,id;q=0.9,en;q=0.8',
      },
      cache: 'no-store',
    });
    if (!r.ok) return '';
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    if (ct.startsWith('image/')) return r.url;
    const html = await r.text();
    const found = findMetaImage(html);
    if (!found) return '';
    try {
      return new URL(found, r.url).href;
    } catch {
      return '';
    }
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function tokensOf(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
}

async function ddgJson(query) {
  const landing = await fetch(
    `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`,
    { headers: { 'user-agent': UA }, cache: 'no-store' }
  );
  if (!landing.ok) return null;
  const html = await landing.text();
  const vqd =
    html.match(/vqd=["']?([\d-]+)/)?.[1] ||
    html.match(/vqd=([\d-]+)&/)?.[1];
  if (!vqd) return null;

  const res = await fetch(
    `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${encodeURIComponent(vqd)}&f=,,,,,&p=1`,
    {
      headers: { 'user-agent': UA, referer: 'https://duckduckgo.com/' },
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;
  return res.json();
}

function pickBest(results, query) {
  const qTokens = tokensOf(query);
  let best = '';
  let bestScore = -1;
  for (const item of results || []) {
    const img = item.image || item.thumbnail || '';
    if (!/^https?:\/\//i.test(img)) continue;
    const titleTokens = tokensOf(item.title);
    const score = qTokens.filter((t) => titleTokens.includes(t)).length;
    if (score > bestScore) {
      bestScore = score;
      best = img;
    }
  }
  return best;
}

async function searchBrave(query) {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return '';
  try {
    const r = await fetch(
      `https://api.search.brave.com/res/v1/images/search?q=${encodeURIComponent(query)}&count=8&safesearch=strict`,
      {
        headers: { Accept: 'application/json', 'X-Subscription-Token': key },
        cache: 'no-store',
      }
    );
    if (!r.ok) return '';
    const j = await r.json();
    const results = (j.results || []).map((x) => ({
      title: x.title,
      image: x.properties?.url || x.thumbnail?.src || '',
    }));
    return pickBest(results, query);
  } catch {
    return '';
  }
}

async function searchGoogle(query) {
  const key = process.env.GOOGLE_API_KEY;
  const cx = process.env.GOOGLE_CSE_ID;
  if (!key || !cx) return '';
  try {
    const r = await fetch(
      `https://www.googleapis.com/customsearch/v1?key=${key}&cx=${cx}&q=${encodeURIComponent(query)}&searchType=image&num=8&safe=active`,
      { cache: 'no-store' }
    );
    if (!r.ok) return '';
    const j = await r.json();
    const results = (j.items || []).map((x) => ({
      title: x.title,
      image: x.link || x.image?.thumbnailLink || '',
    }));
    return pickBest(results, query);
  } catch {
    return '';
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function searchImage(query) {
  const q = String(query || '').trim();
  if (!q) return '';

  const brave = await searchBrave(q);
  if (brave) return brave;

  const google = await searchGoogle(q);
  if (google) return google;

  if (process.env.DISABLE_DDG_SEARCH === '1') return '';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const j = await ddgJson(q);
      if (j) {
        const best = pickBest(j.results, q);
        if (best) return best;
      }
    } catch {
      // coba lagi
    }
    if (attempt === 0) await sleep(700);
  }
  return '';
}

export async function resolveImage(url, query) {
  let imageUrl = await scrapeImage(url);
  let source = url || '';
  if (!imageUrl && query) {
    imageUrl = await searchImage(query);
    if (imageUrl) source = `search:${query}`;
  }
  return { imageUrl, source };
}
