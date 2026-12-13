import { SB_URL, SB_KEY } from '../lib/config.js';
import { imageCacheKey, getCachedImage, setCachedImage } from '../lib/image-cache.js';
import { resolveImage } from '../lib/image-resolver.js';

const args = process.argv.slice(2);
const FORCE = args.includes('--force');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').split('=')[1] || 'all';
const LIMIT = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || 0);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sb(path) {
  const r = await fetch(`${SB_URL}${path}`, { headers: { apikey: SB_KEY } });
  if (!r.ok) throw new Error(`Supabase ${r.status} ${path}`);
  return r.json();
}

async function loadTargets() {
  const targets = [];

  if (ONLY === 'all' || ONLY === 'bikes') {
    const bikes = await sb('/rest/v1/bikes?select=id,brand,model,source_url,image_url&order=id.asc');
    for (const b of bikes) {
      if (b.image_url) continue;
      const q = `${b.brand || ''} ${b.model || ''}`.trim();
      if (!q) continue;
      targets.push({ type: 'bike', label: q, url: b.source_url || '', q });
    }
  }

  if (ONLY === 'all' || ONLY === 'products') {
    let rows = null;
    try {
      rows = await sb('/rest/v1/affiliate_products?select=nama,foto_url,link_url,link_affiliate&active=eq.true&order=sort_order.asc');
    } catch {
      rows = null;
    }
    if (Array.isArray(rows)) {
      for (const p of rows) {
        if (!p.nama || p.foto_url) continue;
        const link = p.link_url || p.link_affiliate || '';
        targets.push({
          type: 'product',
          label: p.nama,
          url: /^https?:\/\//i.test(link) ? link : '',
          q: p.nama,
        });
      }
    } else {
      const site = await sb('/rest/v1/site_data?id=eq.1&select=data');
      const db = site[0]?.data || {};
      for (const rk of db.rekomendasi || []) {
        for (const p of rk.produk || []) {
          if (!p.nama || p.foto_url) continue;
          targets.push({
            type: 'product',
            label: p.nama,
            url: /^https?:\/\//i.test(p.link_affiliate || '') ? p.link_affiliate : '',
            q: p.nama,
          });
        }
      }
    }
  }

  const seen = new Set();
  const unique = [];
  for (const t of targets) {
    const k = imageCacheKey(t.url, t.q);
    if (seen.has(k)) continue;
    seen.add(k);
    unique.push(t);
  }
  return LIMIT > 0 ? unique.slice(0, LIMIT) : unique;
}

async function main() {
  const targets = await loadTargets();
  console.log(`Target gambar: ${targets.length} (force=${FORCE})`);

  let cached = 0;
  let saved = 0;
  let failed = 0;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const key = imageCacheKey(t.url, t.q);
    const tag = `[${i + 1}/${targets.length}] ${t.type}`;

    if (!FORCE) {
      const existing = await getCachedImage(key);
      if (existing) {
        cached++;
        console.log(`${tag} SKIP (cached): ${t.label}`);
        continue;
      }
    }

    const { imageUrl, source } = await resolveImage(t.url, t.q);
    if (imageUrl) {
      await setCachedImage(key, imageUrl, source);
      saved++;
      console.log(`${tag} OK: ${t.label} -> ${imageUrl.slice(0, 70)}`);
    } else {
      failed++;
      console.log(`${tag} GAGAL: ${t.label}`);
    }

    if (i < targets.length - 1) {
      await sleep(1500 + Math.floor(Math.random() * 800));
    }
  }

  console.log(`\nSelesai. cached=${cached} saved=${saved} failed=${failed}`);
  if (failed > 0) {
    console.log('Yang gagal biasanya karena rate-limit sementara. Jalankan lagi nanti tanpa --force.');
  }
}

main().catch((e) => {
  console.error('Seed gagal:', e);
  process.exit(1);
});
