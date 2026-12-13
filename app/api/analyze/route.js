import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { SB_URL, SB_KEY } from '@/lib/config';
import { rateLimit, getClientIp } from '@/lib/rate-limit';
import { shapeCatalog } from '@/lib/catalog';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const CUSTOM_KEYWORDS = {
  berat_lambat: ['berat', 'lambat', 'lelah', 'ngos', 'kayuh', 'susah', 'kencang', 'speed', 'cepét', 'cepet'],
  salah_medan: ['medan', 'aspal', 'jalan raya', 'offroad', 'off-road', 'trail', 'mtb', 'gunung', 'tanjakan'],
  kurang_nyaman: ['nyaman', 'sakit', 'pantat', 'pegal', 'punggung', 'tangan', 'getar', 'keras', 'sempit'],
  kurang_kontrol: ['rem', 'blong', 'kontrol', 'setir', 'pakem', 'licin', 'berhenti', 'belok'],
};

function sha256(s) {
  return createHash('sha256').update(s).digest('hex');
}

async function loadSiteData() {
  const r = await fetch(`${SB_URL}/rest/v1/site_data?id=eq.1&select=data`, {
    headers: { apikey: SB_KEY },
    cache: 'no-store',
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const rows = await r.json();
  return rows[0]?.data || {};
}

async function sbSelect(path) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    headers: { apikey: SB_KEY },
    cache: 'no-store',
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function loadCatalog() {
  const siteData = await loadSiteData();
  try {
    const [parts, products] = await Promise.all([
      sbSelect('recommendation_parts?select=*&active=eq.true&order=sort_order.asc,id.asc'),
      sbSelect('affiliate_products?select=*&active=eq.true&order=sort_order.asc,created_at.asc'),
    ]);
    if (!Array.isArray(parts) || !Array.isArray(products)) throw new Error('tabel katalog belum siap');
    if (!parts.length) throw new Error('katalog kosong');
    return shapeCatalog(parts, products, siteData);
  } catch {
    return siteData;
  }
}

async function readAnalysisCache(key) {
  try {
    const r = await fetch(
      `${SB_URL}/rest/v1/analysis_cache?input_hash=eq.${encodeURIComponent(key)}&select=result`,
      { headers: { apikey: SB_KEY }, cache: 'no-store' }
    );
    if (!r.ok) return null;
    const rows = await r.json();
    return rows.length ? rows[0].result : null;
  } catch {
    return null;
  }
}

async function writeAnalysisCache(key, result) {
  try {
    await fetch(`${SB_URL}/rest/v1/analysis_cache?on_conflict=input_hash`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({ input_hash: key, result }),
      cache: 'no-store',
    });
  } catch {
    // best-effort
  }
}

function labelsFor(ids, keluhanList) {
  return (ids || [])
    .map((id) => (keluhanList || []).find((k) => k.id === id)?.label || id)
    .join(', ');
}

function customMatchedIds(customText) {
  const t = String(customText || '').toLowerCase();
  if (!t.trim()) return [];
  const out = [];
  Object.entries(CUSTOM_KEYWORDS).forEach(([id, words]) => {
    if (words.some((w) => t.includes(w))) out.push(id);
  });
  return out;
}

function specNote(bike, rekomId) {
  const notes = [];
  if (bike?.brake_type) notes.push(`rem saat ini ${bike.brake_type}`);
  if (bike?.tire_size) notes.push(`ban ${bike.tire_size}`);
  if (bike?.groupset) notes.push(`groupset ${bike.groupset}`);
  if (bike?.speeds) notes.push(`${bike.speeds} speed`);
  const base = notes.length ? `Spek sepedamu: ${notes.join(', ')}.` : '';
  if (rekomId === 'rem_hidrolik' && /mekanik/i.test(bike?.brake_type || '')) {
    return `${base} Rem mekanik butuh tarikan lebih kuat — upgrade ke hidrolik bikin pengereman lebih pakem.`;
  }
  if (rekomId === 'ban_slick' && bike?.tire_size) {
    return `${base} Ban bawaan menambah rolling resistance di aspal.`;
  }
  return base;
}

const SARAN_TOKO = ['Shopee', 'Tokopedia', 'TikTok'];

function cleanText(v, max = 120) {
  return String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function normalizeSaran(list, fallbackName) {
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    if (!raw) continue;
    const nama = cleanText(raw.nama, 120);
    const keyword = cleanText(raw.keyword || raw.nama, 120);
    if (!nama || !keyword) continue;
    const tokoRaw = cleanText(raw.toko, 20).toLowerCase();
    const toko = SARAN_TOKO.find((t) => t.toLowerCase() === tokoRaw) || 'Shopee';
    out.push({ nama, toko, keyword, harga: cleanText(raw.harga, 40) });
    if (out.length >= 2) break;
  }
  if (!out.length && fallbackName) {
    const nama = cleanText(fallbackName, 120);
    out.push({ nama, toko: 'Shopee', keyword: nama, harga: '' });
  }
  return out;
}

function fallbackSaran(r, bike) {
  const base = cleanText(r?.nama_part || r?.id || 'Part sepeda', 80);
  const spec = [
    cleanText(bike?.bike_type, 30),
    bike?.wheel_size ? `roda ${cleanText(bike.wheel_size, 10)}` : '',
    r?.id === 'ban_slick' && bike?.tire_size ? cleanText(bike.tire_size, 20) : '',
  ]
    .filter(Boolean)
    .join(' ');
  const keyword = cleanText(`${base} ${spec}`, 120);
  return [{ nama: keyword, toko: 'Shopee', keyword, harga: '' }];
}

function fallbackAnalyze({ bike, keluhan, keluhanCustom, tujuan, db }) {
  const customIds = customMatchedIds(keluhanCustom);
  const matched = new Set([...(keluhan || []), ...customIds]);
  const rekom = db.rekomendasi || [];

  const scored = rekom.map((r) => {
    const trigger = r.trigger_keluhan || [];
    let score = trigger.filter((k) => matched.has(k)).length * 2;
    if ((r.trigger_tujuan || []).includes(tujuan)) score += 1;
    if ((r.produk || []).some((p) => p.link_url && p.is_affiliate !== false)) score += 0.5;
    const prices = (r.produk || []).map((p) => Number(p.harga) || 0).filter((n) => n > 0);
    const cheapest = prices.length ? Math.min(...prices) : 0;
    return { r, score, cheapest };
  });

  scored.sort((a, b) => b.score - a.score || a.cheapest - b.cheapest);
  const relevant = scored.filter((x) => x.score > 0);
  const picked = (relevant.length ? relevant : scored).slice(0, 5);

  const items = picked.map(({ r }) => {
    const note = specNote(bike, r.id);
    return {
      id: r.id,
      alasan: [r.alasan, note].filter(Boolean).join(' '),
      saran_produk: fallbackSaran(r, bike),
    };
  });

  const customPart = keluhanCustom?.trim()
    ? ` Keluhan tambahanmu: "${keluhanCustom.trim()}".`
    : '';
  const ringkasan = `Berdasarkan spek ${bike?.brand || ''} ${bike?.model || ''} dan keluhanmu, berikut komponen yang paling worth it untuk di-upgrade.${customPart}`;

  return { ringkasan, items, engine: 'fallback' };
}

async function geminiAnalyze({ bike, keluhan, keluhanCustom, tujuan, budget, db }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const kLabels = labelsFor(keluhan, db.keluhan);
  const tujuanLabel = (db.tujuan || []).find((t) => t.id === tujuan)?.label || tujuan;
  const budgetLabel = (db.budget || []).find((b) => b.id === budget)?.label || budget;
  const candidates = (db.rekomendasi || []).map((r) => ({
    id: r.id,
    nama_part: r.nama_part,
    dampak: r.impact,
    alasan_default: r.alasan,
    trigger_keluhan: r.trigger_keluhan,
    trigger_tujuan: r.trigger_tujuan,
    punya_produk_aktif: (r.produk || []).some((p) => p.link_url && p.is_affiliate !== false),
  }));

  const bikeSpec = {
    nama: `${bike?.brand || ''} ${bike?.model || ''}`.trim(),
    tipe: bike?.bike_type,
    ukuran_roda: bike?.wheel_size,
    speeds: bike?.speeds,
    groupset: bike?.groupset,
    rem: bike?.brake_type,
    ban: bike?.tire_size,
    crankset: bike?.crankset,
    cassette: bike?.cassette,
    rear_derailleur: bike?.rear_derailleur,
    shifter: bike?.shifter,
    frame: bike?.frame_material,
    fork: bike?.fork,
  };

  const prompt = `Kamu mekanik sepeda profesional. Analisa keluhan konsumen berdasarkan SPESIFIKASI SEPEDA dan pilih komponen yang harus di-upgrade.

DATA SEPEDA:
${JSON.stringify(bikeSpec)}

KELUHAN (pilihan): ${kLabels || '-'}
KELUHAN TULIS SENDIRI: ${keluhanCustom?.trim() || '-'}
TUJUAN RIDING: ${tujuanLabel || '-'}
BUDGET: ${budgetLabel || '-'}

KANDIDAT UPGRADE (hanya boleh pilih id dari daftar ini):
${JSON.stringify(candidates)}

Aturan:
- Pilih maksimal 5 kandidat paling relevan, urutkan dari paling penting.
- Analisa keluhan tulisan sendiri terhadap spek sepeda.
- Alasan harus spesifik menyebut kondisi spek sepeda yang relevan, bukan generik.
- Utamakan kandidat dengan "punya_produk_aktif": true bila relevansinya sama.
- Jangan mengarang komponen di luar daftar kandidat.
- Untuk setiap kandidat, beri maksimal 2 saran produk upgrade yang umum dijual di marketplace Indonesia.
- JANGAN membuat URL/link. Isi nama produk/tipe, toko (hanya "Shopee", "Tokopedia", atau "TikTok"), keyword pencarian, dan perkiraan harga (opsional).

Balas HANYA JSON valid dengan skema:
{"ringkasan":"1-2 kalimat","items":[{"id":"id_kandidat","alasan":"alasan singkat spesifik","saran_produk":[{"nama":"nama produk/tipe","toko":"Shopee","keyword":"kata kunci pencarian","harga":"Rp 150.000"}]}]}`;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 20000);
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ac.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
        cache: 'no-store',
      }
    );
    if (!r.ok) {
      console.error('Gemini HTTP error', r.status, (await r.text()).slice(0, 300));
      return null;
    }
    const j = await r.json();
    const text = j?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const parsed = JSON.parse(text);
    const validIds = new Map(candidates.map((c) => [c.id, c]));
    const items = (parsed.items || [])
      .filter((it) => it && validIds.has(it.id))
      .map((it) => {
        const c = validIds.get(it.id);
        return {
          id: it.id,
          alasan: cleanText(it.alasan, 300),
          saran_produk: normalizeSaran(it.saran_produk, c?.nama_part || it.id),
        };
      })
      .filter((it) => it.alasan);
    if (!items.length) return null;
    return {
      ringkasan: cleanText(parsed.ringkasan, 500),
      items,
      engine: 'gemini',
    };
  } catch (e) {
    console.error('Gemini analyze error:', e?.message || e);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body tidak valid' }, { status: 400 });
  }

  const rawBike = body?.bike || {};
  const bike = {
    brand: String(rawBike.brand || '').slice(0, 60),
    model: String(rawBike.model || '').slice(0, 80),
    bike_type: rawBike.bike_type || null,
    wheel_size: rawBike.wheel_size || null,
    speeds: rawBike.speeds || null,
    groupset: rawBike.groupset || null,
    brake_type: rawBike.brake_type || null,
    tire_size: rawBike.tire_size || null,
    crankset: rawBike.crankset || null,
    cassette: rawBike.cassette || null,
    rear_derailleur: rawBike.rear_derailleur || null,
    shifter: rawBike.shifter || null,
    frame_material: rawBike.frame_material || null,
    fork: rawBike.fork || null,
  };
  const keluhan = (Array.isArray(body?.keluhan) ? body.keluhan : [])
    .filter((x) => typeof x === 'string')
    .slice(0, 10);
  const keluhanCustom = String(body?.keluhanCustom || '').trim().slice(0, 300);
  const tujuan = String(body?.tujuan || '').slice(0, 40);
  const budget = String(body?.budget || '').slice(0, 20);

  const input = { bike, keluhan, keluhanCustom, tujuan, budget };
  const hash = sha256(JSON.stringify({ v: 2, ...input }));

  const cached = await readAnalysisCache(hash);
  if (cached) return NextResponse.json({ ...cached, cached: true });

  // Rate limit hanya untuk analisa baru; hasil cache tidak dihitung.
  const rl = rateLimit('analyze', getClientIp(req), { limit: 15, windowMs: 60000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan. Coba lagi sebentar.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
    );
  }

  let db;
  try {
    db = await loadCatalog();
  } catch (e) {
    return NextResponse.json({ error: 'Gagal memuat data: ' + e.message }, { status: 500 });
  }

  const payload = { bike, keluhan, keluhanCustom, tujuan, budget, db };
  let result = null;
  try {
    result = await geminiAnalyze(payload);
  } catch {
    result = null;
  }
  if (!result) result = fallbackAnalyze(payload);

  await writeAnalysisCache(hash, result);
  return NextResponse.json({ ...result, cached: false });
}
