'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bike,
  Check,
  ChevronDown,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Wrench,
  Zap,
} from 'lucide-react';
import { SB_URL, SB_KEY } from '@/lib/config';
import { quizStyles } from '@/lib/quizStyles';
import { getTokoClass } from '@/lib/affiliate';
import { shapeCatalog } from '@/lib/catalog';

const STEPS = [
  'Membaca spesifikasi sepedamu',
  'Menganalisa penyebab keluhan',
  'Mencocokkan dengan tujuan riding',
  'Mencari produk upgrade terbaik',
];

const BIKE_SELECT =
  'id,brand,model,bike_type,wheel_size,source_url,image_url,groupset,brake_type,tire_size,crankset,cassette,rear_derailleur,shifter,frame_material,fork,speeds,saddle,seatpost,handlebar,stem';

const SPEC_FIELDS = [
  { key: 'bike_type', label: 'Tipe' },
  { key: 'wheel_size', label: 'Roda' },
  { key: 'speeds', label: 'Speed' },
  { key: 'groupset', label: 'Groupset' },
  { key: 'brake_type', label: 'Rem' },
  { key: 'tire_size', label: 'Ban' },
  { key: 'crankset', label: 'Crankset' },
  { key: 'cassette', label: 'Cassette' },
  { key: 'rear_derailleur', label: 'Rear Der.' },
  { key: 'shifter', label: 'Shifter' },
  { key: 'frame_material', label: 'Frame' },
  { key: 'fork', label: 'Fork' },
];

const PLACEHOLDER_BIKE = '/placeholder-bike.svg';
const PLACEHOLDER_PRODUCT = '/placeholder-product.svg';

const PART_IMAGES = {
  ban_slick: '/parts/ban.svg',
  sadel_ergonomis: '/parts/sadel.svg',
  rem_hidrolik: '/parts/rem.svg',
  lockout_suspensi: '/parts/suspensi.svg',
  grip_bartape: '/parts/grip.svg',
};

function partImage(id) {
  return PART_IMAGES[id] || PLACEHOLDER_PRODUCT;
}

function fmt(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); }

function imgFallback(fallback) {
  return (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = fallback;
  };
}

function imageSrc({ url, q, fallback }) {
  const params = new URLSearchParams();
  if (url) params.set('url', url);
  if (q) params.set('q', q);
  if (!params.toString()) return fallback;
  return `/api/image?${params.toString()}`;
}

function productImg(p) {
  if (p.foto_url) return p.foto_url;
  const url = /^https?:\/\//i.test(p.link_url || '') ? p.link_url : '';
  if (!url) return partImage(p.part_id);
  return imageSrc({ url, fallback: partImage(p.part_id) });
}

async function sbBikes(path) {
  const opts = { headers: { apikey: SB_KEY } };
  let r = await fetch(`${SB_URL}/rest/v1/${path}`, opts);
  if (!r.ok) {
    const legacy = path.replace('image_url,', '').replace('&is_active=eq.true', '');
    r = await fetch(`${SB_URL}/rest/v1/${legacy}`, opts);
  }
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

export default function Home() {
  const [db, setDb] = useState({ keluhan: [], tujuan: [], budget: [], rekomendasi: [] });
  const [bikeSamples, setBikeSamples] = useState([]);
  const [cur, setCur] = useState(1);
  const [ans, setAns] = useState({ bike: '', bikeId: null, keluhan: [], keluhanCustom: '', tujuan: '', budget: '' });
  const [bikeObj, setBikeObj] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [anStep, setAnStep] = useState(-1);
  const [showResult, setShowResult] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  // bike combobox
  const [bikeQuery, setBikeQuery] = useState('');
  const [bikeItems, setBikeItems] = useState([]);
  const [bikeOpen, setBikeOpen] = useState(false);
  const [bikeState, setBikeState] = useState('idle'); // idle|loading|ok|error
  const [bikeActive, setBikeActive] = useState(-1);
  const bikeSeq = useRef(0);
  const bikeCache = useRef({});
  const bikeTimer = useRef(null);
  const cbRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`${SB_URL}/rest/v1/site_data?id=eq.1&select=data`, { headers: { apikey: SB_KEY } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const rows = await r.json();
        const siteData = rows[0]?.data || {};
        let rekomendasi = siteData.rekomendasi || [];
        try {
          const [pRes, aRes] = await Promise.all([
            fetch(`${SB_URL}/rest/v1/recommendation_parts?select=*&active=eq.true&order=sort_order.asc,id.asc`, { headers: { apikey: SB_KEY } }),
            fetch(`${SB_URL}/rest/v1/affiliate_products?select=*&active=eq.true&order=sort_order.asc,created_at.asc`, { headers: { apikey: SB_KEY } }),
          ]);
          if (pRes.ok && aRes.ok) {
            const [parts, products] = await Promise.all([pRes.json(), aRes.json()]);
            if (Array.isArray(parts) && Array.isArray(products) && parts.length) {
              rekomendasi = shapeCatalog(parts, products, siteData).rekomendasi;
            }
          }
        } catch (e) {
          console.error('Katalog baru belum siap, pakai JSON lama:', e);
        }
        setDb({ ...siteData, rekomendasi });
      } catch (e) {
        console.error('Gagal load data:', e);
      }
    })();
    (async () => {
      try {
        setBikeSamples(await sbBikes(`bikes?select=${BIKE_SELECT}&order=id.asc&limit=4&is_active=eq.true`));
      } catch (e) {
        console.error('Gagal load contoh sepeda:', e);
      }
    })();
  }, []);

  useEffect(() => {
    function onDown(e) {
      if (cbRef.current && !cbRef.current.contains(e.target)) { setBikeOpen(false); setBikeActive(-1); }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  async function fetchBikes(term) {
    const tokens = term.toLowerCase().split(/\s+/).map(t => t.replace(/[^a-z0-9.]/g, '')).filter(Boolean).slice(0, 4);
    const key = tokens.join(' ');
    if (bikeCache.current[key]) return bikeCache.current[key];
    let path = `bikes?select=${BIKE_SELECT}&order=brand.asc,model.asc&limit=${tokens.length ? 10 : 6}&is_active=eq.true`;
    if (tokens.length) {
      const conds = tokens.map(t => `or(brand.ilike.*${t}*,model.ilike.*${t}*)`).join(',');
      path += '&and=' + encodeURIComponent('(' + conds + ')');
    }
    const rows = await sbBikes(path);
    bikeCache.current[key] = rows;
    return rows;
  }

  async function searchBikes(raw) {
    const term = raw.length >= 2 ? raw : '';
    const seq = ++bikeSeq.current;
    const tokensKey = term.toLowerCase().split(/\s+/).map(t => t.replace(/[^a-z0-9.]/g, '')).filter(Boolean).slice(0, 4).join(' ');
    if (!bikeCache.current[tokensKey]) { setBikeState('loading'); setBikeOpen(true); }
    try {
      const items = await fetchBikes(term);
      if (seq !== bikeSeq.current) return;
      setBikeItems(items);
      setBikeActive(-1);
      setBikeState('ok');
      setBikeOpen(true);
    } catch (e) {
      if (seq !== bikeSeq.current) return;
      console.error('Gagal cari sepeda:', e);
      setBikeItems([]);
      setBikeState('error');
      setBikeOpen(true);
    }
  }

  function pickBike(b) {
    const name = (b.brand + ' ' + b.model).trim();
    setAns(a => ({ ...a, bike: name, bikeId: b.id }));
    setBikeObj(b);
    setBikeQuery(name);
    setBikeOpen(false);
    setBikeActive(-1);
  }
  function pickCustom(text) {
    const name = text.trim();
    setAns(a => ({ ...a, bike: name, bikeId: null }));
    setBikeObj(null);
    setBikeQuery(name);
    setBikeOpen(false);
    setBikeActive(-1);
  }

  function onBikeInput(v) {
    setBikeQuery(v);
    setAns(a => ({ ...a, bike: '', bikeId: null }));
    setBikeObj(null);
    clearTimeout(bikeTimer.current);
    bikeTimer.current = setTimeout(() => searchBikes(v.trim()), 250);
  }

  function onBikeKeyDown(e) {
    const rowsCount = bikeItems.length + ((bikeQuery.trim() && bikeState !== 'loading') ? 1 : 0);
    if (!bikeOpen || rowsCount === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const down = e.key === 'ArrowDown';
      setBikeActive(prev => prev < 0 ? (down ? 0 : rowsCount - 1) : (prev + (down ? 1 : -1) + rowsCount) % rowsCount);
    } else if (e.key === 'Enter' && bikeActive >= 0) {
      e.preventDefault();
      if (bikeActive < bikeItems.length) pickBike(bikeItems[bikeActive]);
      else pickCustom(bikeQuery);
    } else if (e.key === 'Escape') {
      setBikeOpen(false); setBikeActive(-1);
    }
  }

  const canNext = useMemo(() => {
    if (cur === 1) return ans.bike.trim().length >= 2;
    if (cur === 2) return ans.keluhan.length > 0 || ans.keluhanCustom.trim().length >= 3;
    if (cur === 3) return !!ans.tujuan;
    if (cur === 4) return !!ans.budget;
    return false;
  }, [cur, ans]);

  function toggleKeluhan(id) {
    setAns(a => {
      const has = a.keluhan.includes(id);
      return { ...a, keluhan: has ? a.keluhan.filter(x => x !== id) : [...a.keluhan, id] };
    });
  }
  function selectSingle(field, val) {
    setAns(a => ({ ...a, [field]: val }));
  }

  function goNext() {
    if (cur === 4) { runAnalysis(); return; }
    setCur(c => c + 1);
  }
  function goBack() {
    if (cur <= 1) return;
    setCur(c => c - 1);
  }

  function localFallback() {
    const rekom = (db.rekomendasi || []).filter(r =>
      (r.trigger_keluhan || []).some(k => ans.keluhan.includes(k)) &&
      (r.trigger_tujuan || []).some(t => t === ans.tujuan)
    );
    const list = rekom.length > 0 ? rekom : (db.rekomendasi || []).slice(0, 2);
    return {
      ringkasan: '',
      items: list.map(r => ({ id: r.id, alasan: r.alasan })),
    };
  }

  function runAnalysis() {
    setAnalyzing(true);
    setAnStep(0);
    setAnalysis(null);
    let i = 0;
    const iv = setInterval(() => {
      i++;
      setAnStep(Math.min(i, STEPS.length - 1));
    }, 700);

    (async () => {
      try {
        const r = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bike: bikeObj || { brand: '', model: ans.bike },
            keluhan: ans.keluhan,
            keluhanCustom: ans.keluhanCustom,
            tujuan: ans.tujuan,
            budget: ans.budget,
          }),
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const data = await r.json();
        if (!data?.items?.length) throw new Error('Hasil analisa kosong');
        setAnalysis(data);
      } catch (e) {
        console.error('Analisa gagal, pakai fallback lokal:', e);
        setAnalysis(localFallback());
      } finally {
        clearInterval(iv);
        setAnStep(STEPS.length - 1);
        setTimeout(() => { setAnalyzing(false); setShowResult(true); }, 500);
      }
    })();
  }

  const tampil = useMemo(() => {
    if (analysis?.items?.length) {
      return analysis.items
        .map(it => {
          const r = (db.rekomendasi || []).find(x => x.id === it.id);
          return r ? { ...r, alasan: it.alasan || r.alasan, saran_produk: it.saran_produk || [] } : null;
        })
        .filter(Boolean);
    }
    const rekom = (db.rekomendasi || []).filter(r =>
      (r.trigger_keluhan || []).some(k => ans.keluhan.includes(k)) &&
      (r.trigger_tujuan || []).some(t => t === ans.tujuan)
    );
    return rekom.length > 0 ? rekom : (db.rekomendasi || []).slice(0, 2);
  }, [analysis, db, ans]);

  function productHref(p) {
    if (!p.link_url) return null;
    if (p.is_affiliate !== false && p.product_id) return `/go/${p.product_id}`;
    return p.link_url;
  }

  function saranHref(s) {
    const q = encodeURIComponent(s.keyword || s.nama || '');
    if (!q) return null;
    const toko = (s.toko || '').toLowerCase();
    if (toko.includes('tokopedia')) return `https://www.tokopedia.com/search?q=${q}`;
    if (toko.includes('tiktok')) return `https://www.tiktok.com/search?q=${q}`;
    return `https://shopee.co.id/search?keyword=${q}`;
  }

  function saranImg(partId) {
    return partImage(partId);
  }

  const totalMin = useMemo(() => {
    let t = 0;
    tampil.forEach(r => {
      const prices = (r.produk || [])
        .filter(p => p.link_url)
        .map(p => Number(p.harga) || 0)
        .filter(n => n > 0);
      if (prices.length) t += Math.min(...prices);
    });
    return t;
  }, [tampil]);

  function beliSemua() {
    const affiliate = [];
    const other = [];
    tampil.forEach(r => (r.produk || []).forEach(p => {
      const href = productHref(p);
      if (!href) return;
      (p.is_affiliate !== false ? affiliate : other).push(href);
    }));
    const links = [...new Set([...affiliate, ...other])];
    links.forEach((url, i) => setTimeout(() => window.open(url, '_blank'), i * 300));
  }

  function restart() {
    setCur(1);
    setAns({ bike: '', bikeId: null, keluhan: [], keluhanCustom: '', tujuan: '', budget: '' });
    setBikeObj(null);
    setBikeQuery('');
    setBikeItems([]);
    setBikeOpen(false);
    setAnalyzing(false);
    setAnStep(-1);
    setShowResult(false);
    setAnalysis(null);
  }

  const showScreen = (n) => !analyzing && !showResult && cur === n;
  const navVisible = !analyzing && !showResult;

  const bikeImgSrc = imageSrc({
    url: bikeObj?.image_url || bikeObj?.source_url || '',
    q: ans.bike,
    fallback: PLACEHOLDER_BIKE,
  });
  const specRows = bikeObj
    ? SPEC_FIELDS.map(f => ({ ...f, value: bikeObj[f.key] })).filter(f => f.value !== null && f.value !== undefined && f.value !== '')
    : [];

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: quizStyles }} />
      <div className="hdr">
        <div>
          <a className="logo" href="/">Upgrade<span>Sepeda</span></a>
          <div className="hdr-sub">Diagnosis & Rekomendasi Upgrade Sepeda</div>
        </div>
      </div>

      <div className="hero">
        <h1>Sepedamu bisa <span>lebih kencang</span><br />& lebih nyaman</h1>
        <p>Ceritakan keluhanmu — kami analisa dan rekomendasikan upgrade yang tepat, sesuai budget.</p>
        <div className="hero-badges">
          <div className="badge"><Wrench size={13} /> <span>Diagnosis <b>gratis</b></span></div>
          <div className="badge"><ShoppingBag size={13} /> <span>Link <b>Shopee & TikTok Shop</b></span></div>
          <div className="badge"><Zap size={13} /> <span>Hasil <b>instan</b></span></div>
        </div>
      </div>

      <div className="steps-wrap">
        <div className="step-dots">
          {[1,2,3,4].map(i => <div key={i} className={`sdot ${i===cur && !showResult && !analyzing ? 'on' : i < cur || showResult ? 'done' : ''}`}></div>)}
        </div>

        <div className={`screen ${showScreen(1) ? 'active' : ''}`}>
          <div>
            <div className="q-step">LANGKAH 1 DARI 4</div>
            <div className="q-title">Sepeda kamu sekarang apa?</div>
            <div className="q-sub">Ketik merk & tipe, atau pilih dari contoh di bawah</div>
          </div>
          <div className="cb" ref={cbRef}>
            <div className="inp-wrap">
              <input value={bikeQuery} onChange={e => onBikeInput(e.target.value)} onFocus={() => searchBikes(bikeQuery.trim())} onKeyDown={onBikeKeyDown}
                role="combobox" aria-expanded={bikeOpen} aria-controls="bikeList" aria-autocomplete="list" autoComplete="off"
                placeholder="Ketik merek atau model, lalu pilih dari daftar..." />
            </div>
            <span className="cb-arrow"><ChevronDown size={16} /></span>
            <div className={`cb-list ${bikeOpen ? 'open' : ''}`} id="bikeList" role="listbox">
              {bikeState === 'loading' && <div className="cb-msg">Mencari...</div>}
              {bikeState === 'error' && <div className="cb-msg">Gagal memuat daftar. Coba lagi, atau pakai teks yang kamu ketik.</div>}
              {bikeState !== 'loading' && bikeState !== 'error' && bikeQuery.trim().length < 2 && <div className="cb-head">CONTOH SEPEDA — ketik untuk mencari</div>}
              {bikeState !== 'loading' && bikeState !== 'error' && bikeItems.map((b, i) => (
                <div key={b.id} className={`cb-item ${i===bikeActive?'act':''}`} role="option" onMouseDown={(e)=>{e.preventDefault(); pickBike(b);}}>
                  <span className="cb-name">{b.brand} {b.model}</span>
                  <span className="cb-meta">{b.bike_type || ''}{b.wheel_size ? ` · ${b.wheel_size}` : ''}</span>
                </div>
              ))}
              {bikeState === 'ok' && bikeItems.length === 0 && bikeQuery.trim().length >= 2 && <div className="cb-msg">Tidak ada sepeda yang cocok di daftar.</div>}
              {bikeQuery.trim() && bikeState !== 'loading' && (
                <div className={`cb-item ${bikeActive === bikeItems.length ? 'act' : ''}`} onMouseDown={(e)=>{e.preventDefault(); pickCustom(bikeQuery);}}>
                  <span className="cb-custom">Pakai teks: &quot;{bikeQuery.trim()}&quot;</span>
                  <span className="cb-meta">tidak ada di daftar</span>
                </div>
              )}
            </div>
          </div>

          {ans.bike.trim().length >= 2 && (
            <div className="bike-card">
              <div className="bike-img">
                <img src={bikeImgSrc} alt={ans.bike} onError={imgFallback(PLACEHOLDER_BIKE)} />
              </div>
              <div className="bike-card-body">
                <div className="bike-card-name">{ans.bike}</div>
                {specRows.length > 0 ? (
                  <div className="spec-grid">
                    {specRows.map(f => (
                      <div className="spec-item" key={f.key}>
                        <div className="spec-label">{f.label}</div>
                        <div className="spec-value">{f.value}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bike-card-note">
                    Spek detail belum tersedia untuk sepeda ini. Analisa tetap memakai keluhan & tujuanmu.
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="opts-grid">
            {bikeSamples.map((b) => {
              const name = `${b.brand} ${b.model}`.trim();
              return (
                <div key={b.id} className={`opt-grid ${ans.bikeId === b.id ? 'sel' : ''}`} onClick={() => pickBike(b)}>
                  <div className="og-icon"><Bike size={26} /></div>
                  <div className="og-name">{b.brand} {b.model}</div>
                  <div className="og-desc">{b.bike_type || 'Sepeda'}{b.wheel_size ? ` · ${b.wheel_size}` : ''}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`screen ${showScreen(2) ? 'active' : ''}`}>
          <div>
            <div className="q-step">LANGKAH 2 DARI 4</div>
            <div className="q-title">Apa keluhan kamu?</div>
            <div className="q-sub">Pilih yang sesuai. Kalau tidak ada, tulis sendiri di bawah.</div>
          </div>
          <div className="opts">
            {(db.keluhan||[]).map(k => {
              const sel = ans.keluhan.includes(k.id);
              return (
                <div key={k.id} className={`opt ${sel ? 'sel' : ''}`} onClick={()=>toggleKeluhan(k.id)}>
                  <div className="opt-icon">{k.icon}</div>
                  <div className="opt-txt"><div className="opt-name">{k.label}</div><div className="opt-desc">{k.desc}</div></div>
                  <div className="opt-chk">{sel ? <Check size={12} strokeWidth={3} /> : null}</div>
                </div>
              );
            })}
          </div>
          <div className="custom-complaint">
            <div className="custom-complaint-label">Tidak ada di daftar? Tulis keluhanmu</div>
            <textarea
              className="complaint-input"
              placeholder="Contoh: bunyi kasar di rantai saat gigi tinggi, rem belakang kurang pakem saat turunan..."
              value={ans.keluhanCustom}
              onChange={e => setAns(a => ({ ...a, keluhanCustom: e.target.value }))}
              rows={3}
            />
          </div>
        </div>

        <div className={`screen ${showScreen(3) ? 'active' : ''}`}>
          <div>
            <div className="q-step">LANGKAH 3 DARI 4</div>
            <div className="q-title">Kamu pakai sepeda untuk apa?</div>
            <div className="q-sub">Pilih tujuan utama riding kamu</div>
          </div>
          <div className="opts">
            {(db.tujuan||[]).map(t => {
              const sel = ans.tujuan === t.id;
              return (
                <div key={t.id} className={`opt ${sel ? 'sel' : ''}`} onClick={()=>selectSingle('tujuan', t.id)}>
                  <div className="opt-icon">{t.icon}</div>
                  <div className="opt-txt"><div className="opt-name">{t.label}</div></div>
                  <div className="opt-chk">{sel ? <Check size={12} strokeWidth={3} /> : null}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`screen ${showScreen(4) ? 'active' : ''}`}>
          <div>
            <div className="q-step">LANGKAH 4 DARI 4</div>
            <div className="q-title">Budget upgrade kamu?</div>
            <div className="q-sub">Kami pilihkan yang paling worth it</div>
          </div>
          <div className="opts">
            {(db.budget||[]).map(b => {
              const sel = ans.budget === b.id;
              return (
                <div key={b.id} className={`opt ${sel ? 'sel' : ''}`} onClick={()=>selectSingle('budget', b.id)}>
                  <div className="opt-icon">{b.icon}</div>
                  <div className="opt-txt"><div className="opt-name">{b.label}</div></div>
                  <div className="opt-chk">{sel ? <Check size={12} strokeWidth={3} /> : null}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`screen ${analyzing ? 'active' : ''}`}>
          <div className="analyzing">
            <div className="spin"></div>
            <div className="an-title">Menganalisa sepedamu...</div>
            <div className="an-sub">Kami mendiagnosa masalah<br />dan mencari solusi terbaik</div>
            <div className="an-steps">
              {STEPS.map((s, i) => (
                <div key={i} className={`astep ${i < anStep ? 'done' : i === anStep ? 'active' : ''}`}>
                  <div className="asdot"></div>{s}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={`screen result-screen ${showResult ? 'active' : ''}`}>
          <div className="result-grid">
            <div className="result-left">
              <div className="result-hero">
                <div className="res-bike">{ans.bike.toUpperCase()}</div>
                <div className="res-title">Kami temukan {tampil.length} rekomendasi upgrade untukmu</div>
                <div className="res-diag">
                  {analysis?.ringkasan || <>Berdasarkan keluhanmu dan tujuan riding, berikut upgrade yang paling <b>worth it</b> untuk <b>{ans.bike}</b>. Setiap link langsung menuju toko resmi.</>}
                </div>
                <div className="result-bike">
                  <div className="result-bike-img">
                    <img src={bikeImgSrc} alt={ans.bike} onError={imgFallback(PLACEHOLDER_BIKE)} />
                  </div>
                  {specRows.length > 0 && (
                    <div className="spec-grid">
                      {specRows.map(f => (
                        <div className="spec-item" key={f.key}>
                          <div className="spec-label">{f.label}</div>
                          <div className="spec-value">{f.value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="result-right">
              <div className="sec-label">Rekomendasi upgrade:</div>
              <div className="upgrade-list">
                {tampil.map((r, i) => (
                  <div className="upg-card" key={r.id || i}>
                    <div className="upg-hdr">
                      <div className="upg-num">{i+1}</div>
                      <div className="upg-txt">
                        <div className="upg-part">{r.nama_part}</div>
                        <div className="upg-why">{r.alasan}</div>
                        <div className="upg-impact">{r.impact}</div>
                      </div>
                    </div>
                    {(r.produk||[]).length > 0 && (
                      <>
                        {(r.saran_produk||[]).length > 0 && (
                          <div className="upg-sub-label">Opsi 1 · Produk pilihan kami</div>
                        )}
                        <div className="upg-prods">
                          {(r.produk||[]).map((p, pi) => {
                            const href = productHref(p);
                            const isAff = p.is_affiliate !== false;
                            const body = (
                              <>
                                <div className="pm-img">
                                  <img src={productImg(p)} alt={p.nama} loading="lazy" onError={imgFallback(PLACEHOLDER_PRODUCT)} />
                                  <span className={`pm-toko ${getTokoClass(p.toko)}`}>{p.toko}</span>
                                  <span className={`pm-aff ${isAff ? 'aff' : 'non'}`}>{isAff ? 'Affiliate' : 'Toko'}</span>
                                </div>
                                <div className="pm-nama">{p.nama}</div>
                                <div className="pm-harga">{p.harga ? fmt(p.harga) : 'Cek harga'}</div>
                                <span className={`pm-btn ${href ? (isAff ? '' : 'direct') : 'soon'}`}>
                                  {href
                                    ? (isAff ? <>Beli <ArrowUpRight size={11} /></> : <>Lihat Produk <ArrowUpRight size={11} /></>)
                                    : 'Segera hadir'}
                                </span>
                              </>
                            );
                            return href ? (
                              <a className="prod-mini" href={href} target="_blank" rel={isAff ? 'noopener noreferrer sponsored' : 'noopener noreferrer'} key={pi}>{body}</a>
                            ) : (
                              <div className="prod-mini soon" key={pi}>{body}</div>
                            );
                          })}
                        </div>
                      </>
                    )}

                    {(r.saran_produk||[]).length > 0 && (
                      <div className="upg-gemini">
                        <div className="upg-sub-label">
                          {(r.produk||[]).length > 0 ? 'Opsi 2 · ' : ''}Rekomendasi kami
                        </div>
                        <div className="upg-prods">
                          {(r.saran_produk||[]).map((sp, si) => {
                            const href = saranHref(sp);
                            const body = (
                              <>
                                <div className="pm-img">
                                  <img src={saranImg(r.id)} alt={sp.nama} loading="lazy" onError={imgFallback(PLACEHOLDER_PRODUCT)} />
                                  <span className={`pm-toko ${getTokoClass(sp.toko)}`}>{sp.toko}</span>
                                </div>
                                <div className="pm-nama">{sp.nama}</div>
                                <div className="pm-harga">{sp.harga || 'Cek harga'}</div>
                                <span className="pm-btn direct">Cari di {sp.toko} <ArrowUpRight size={11} /></span>
                              </>
                            );
                            return href ? (
                              <a className="prod-mini" href={href} target="_blank" rel="noopener noreferrer" key={si}>{body}</a>
                            ) : (
                              <div className="prod-mini soon" key={si}>{body}</div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {(!r.produk || r.produk.length === 0) && (!r.saran_produk || r.saran_produk.length === 0) && (
                      <div className="upg-prods">
                        <div className="upg-soon">Produk untuk upgrade ini belum tersedia. Segera hadir!</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="total-bar">
            <div>
              <div className="tb-label">Estimasi total upgrade</div>
              <div className="tb-price">{fmt(totalMin)}+</div>
            </div>
            <button className="tb-btn" onClick={beliSemua}><ShoppingCart size={15} /> Beli Semua</button>
          </div>
          <div className="restart-link"><button onClick={restart}><RotateCcw size={13} /> Mulai ulang diagnosis</button></div>
        </div>

        <div className="footer">
          <a href="/tentang">Tentang</a> · <a href="/pernyataan-affiliate">Pernyataan Affiliate</a> · <a href="/kebijakan-privasi">Kebijakan Privasi</a> · <a href="/kontak">Kontak</a>
          <div style={{marginTop:6}}>Sebagian link produk adalah link affiliate; kami bisa mendapat komisi tanpa biaya tambahan untukmu.</div>
          <div style={{marginTop:4}}>&copy; 2026 UpgradeSepeda.my.id</div>
        </div>
      </div>

      {navVisible && (
        <div className="bottom-nav">
          {cur > 1 && <button className="btn-back" onClick={goBack}><ArrowLeft size={15} /> Kembali</button>}
          <button className="btn-next" onClick={goNext} disabled={!canNext}>Lanjut <ArrowRight size={15} /></button>
        </div>
      )}
    </>
  );
}
