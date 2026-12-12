'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { SB_URL, SB_KEY } from '@/lib/config';
import { quizStyles } from '@/lib/quizStyles';

const STEPS = [
  'Membaca spesifikasi sepedamu',
  'Menganalisa penyebab keluhan',
  'Mencocokkan dengan tujuan riding',
  'Mencari produk upgrade terbaik',
];

function fmt(n) { return 'Rp ' + Number(n || 0).toLocaleString('id-ID'); }
function escH(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function getTokoClass(toko) {
  const t = (toko || '').toLowerCase();
  if (t.includes('shopee')) return 'shopee';
  if (t.includes('tokopedia')) return 'tokopedia';
  if (t.includes('tiktok')) return 'tiktok';
  return 'shopee';
}

export default function Home() {
  const [db, setDb] = useState({ keluhan: [], tujuan: [], budget: [], rekomendasi: [] });
  const [cur, setCur] = useState(1);
  const [ans, setAns] = useState({ bike: '', bikeId: null, keluhan: [], tujuan: '', budget: '' });
  const [analyzing, setAnalyzing] = useState(false);
  const [anStep, setAnStep] = useState(-1);
  const [showResult, setShowResult] = useState(false);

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
        setDb(rows[0].data);
      } catch (e) {
        console.error('Gagal load data:', e);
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
    let url = `${SB_URL}/rest/v1/bikes?select=id,brand,model,bike_type,wheel_size&order=brand.asc,model.asc&limit=${tokens.length ? 10 : 6}`;
    if (tokens.length) {
      const conds = tokens.map(t => `or(brand.ilike.*${t}*,model.ilike.*${t}*)`).join(',');
      url += '&and=' + encodeURIComponent('(' + conds + ')');
    }
    const r = await fetch(url, { headers: { apikey: SB_KEY } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rows = await r.json();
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
    setBikeQuery(name);
    setBikeOpen(false);
    setBikeActive(-1);
  }
  function pickCustom(text) {
    const name = text.trim();
    setAns(a => ({ ...a, bike: name, bikeId: null }));
    setBikeQuery(name);
    setBikeOpen(false);
    setBikeActive(-1);
  }

  function onBikeInput(v) {
    setBikeQuery(v);
    setAns(a => ({ ...a, bike: '', bikeId: null }));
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
    if (cur === 2) return ans.keluhan.length > 0;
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

  function runAnalysis() {
    setAnalyzing(true);
    setAnStep(0);
    let i = 0;
    const iv = setInterval(() => {
      i++;
      if (i < STEPS.length) setAnStep(i);
      else { clearInterval(iv); setTimeout(() => { setAnalyzing(false); setShowResult(true); }, 500); }
    }, 700);
  }

  const tampil = useMemo(() => {
    const rekom = (db.rekomendasi || []).filter(r =>
      (r.trigger_keluhan || []).some(k => ans.keluhan.includes(k)) &&
      (r.trigger_tujuan || []).some(t => t === ans.tujuan)
    );
    return rekom.length > 0 ? rekom : (db.rekomendasi || []).slice(0, 2);
  }, [db, ans]);

  const matchedCount = useMemo(() => (db.rekomendasi || []).filter(r =>
    (r.trigger_keluhan || []).some(k => ans.keluhan.includes(k)) &&
    (r.trigger_tujuan || []).some(t => t === ans.tujuan)
  ).length, [db, ans]);

  const totalMin = useMemo(() => {
    let t = 0;
    tampil.forEach(r => { if (r.produk && r.produk.length) t += Math.min(...r.produk.map(p => p.harga || 0)); });
    return t;
  }, [tampil]);

  function beliSemua() {
    const links = [];
    tampil.forEach(r => { if (r.produk && r.produk[0]) links.push(r.produk[0].link_affiliate); });
    links.forEach((url, i) => setTimeout(() => window.open(url, '_blank'), i * 300));
  }

  function restart() {
    setCur(1);
    setAns({ bike: '', bikeId: null, keluhan: [], tujuan: '', budget: '' });
    setBikeQuery('');
    setBikeItems([]);
    setBikeOpen(false);
    setAnalyzing(false);
    setAnStep(-1);
    setShowResult(false);
  }

  const showScreen = (n) => !analyzing && !showResult && cur === n;
  const navVisible = !analyzing && !showResult;

  return (
    <>
      <style>{quizStyles}</style>
      <div className="hdr">
        <div>
          <a className="logo" href="/">Upgrade<span>Sepeda</span></a>
          <div className="hdr-sub">Diagnosis & Rekomendasi Upgrade Sepeda</div>
        </div>
      </div>

      <div className="hero">
        <h1>Sepedamu bisa <span>lebih kencang</span><br />& lebih nyaman</h1>
        <p>Ceritakan keluhanmu ? kami analisa dan rekomendasikan upgrade yang tepat, sesuai budget.</p>
        <div className="hero-badges">
          <div className="badge">? <span>Diagnosis <b>gratis</b></span></div>
          <div className="badge">?? <span>Link <b>Shopee & TikTok Shop</b></span></div>
          <div className="badge">? <span>Hasil <b>instan</b></span></div>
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
            <span className="cb-arrow">?</span>
            <div className={`cb-list ${bikeOpen ? 'open' : ''}`} id="bikeList" role="listbox">
              {bikeState === 'loading' && <div className="cb-msg">Mencari...</div>}
              {bikeState === 'error' && <div className="cb-msg">Gagal memuat daftar. Coba lagi, atau pakai teks yang kamu ketik.</div>}
              {bikeState !== 'loading' && bikeState !== 'error' && bikeQuery.trim().length < 2 && <div className="cb-head">CONTOH SEPEDA ? ketik untuk mencari</div>}
              {bikeState !== 'loading' && bikeState !== 'error' && bikeItems.map((b, i) => (
                <div key={b.id} className={`cb-item ${i===bikeActive?'act':''}`} role="option" onMouseDown={(e)=>{e.preventDefault(); pickBike(b);}}>
                  <span className="cb-name">{b.brand} {b.model}</span>
                  <span className="cb-meta">{b.bike_type || ''}{b.wheel_size ? ` ? ${b.wheel_size}` : ''}</span>
                </div>
              ))}
              {bikeState === 'ok' && bikeItems.length === 0 && bikeQuery.trim().length >= 2 && <div className="cb-msg">Tidak ada sepeda yang cocok di daftar.</div>}
              {bikeQuery.trim() && bikeState !== 'loading' && (
                <div className={`cb-item ${bikeActive === bikeItems.length ? 'act' : ''}`} onMouseDown={(e)=>{e.preventDefault(); pickCustom(bikeQuery);}}>
                  <span className="cb-custom">Pakai teks: ?{bikeQuery.trim()}?</span>
                  <span className="cb-meta">tidak ada di daftar</span>
                </div>
              )}
            </div>
          </div>
          <div className="opts-grid">
            {[
              {name:'Miami MTB 4', icon:'??', label:'Miami MTB', desc:'MTB entry level'},
              {name:'Polygon Premier 3', icon:'??', label:'Polygon Premier', desc:'Road bike lokal'},
              {name:'Wimcycle Apache', icon:'???', label:'Wimcycle Apache', desc:'MTB lokal'},
              {name:'Pacific Dash 3.0', icon:'??', label:'Pacific Dash', desc:'City bike'},
            ].map(p => (
              <div key={p.name} className={`opt-grid ${ans.bike === p.name ? 'sel' : ''}`} onClick={()=>pickCustom(p.name)}>
                <div className="og-icon">{p.icon}</div><div className="og-name">{p.label}</div><div className="og-desc">{p.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className={`screen ${showScreen(2) ? 'active' : ''}`}>
          <div>
            <div className="q-step">LANGKAH 2 DARI 4</div>
            <div className="q-title">Apa keluhan kamu?</div>
            <div className="q-sub">Boleh pilih lebih dari satu</div>
          </div>
          <div className="opts">
            {(db.keluhan||[]).map(k => {
              const sel = ans.keluhan.includes(k.id);
              return (
                <div key={k.id} className={`opt ${sel ? 'sel' : ''}`} onClick={()=>toggleKeluhan(k.id)}>
                  <div className="opt-icon">{k.icon}</div>
                  <div className="opt-txt"><div className="opt-name">{k.label}</div><div className="opt-desc">{k.desc}</div></div>
                  <div className="opt-chk">{sel ? '?' : ''}</div>
                </div>
              );
            })}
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
                  <div className="opt-chk">{sel ? '?' : ''}</div>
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
                  <div className="opt-chk">{sel ? '?' : ''}</div>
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

        <div className={`screen ${showResult ? 'active' : ''}`}>
          <div className="result-hero">
            <div className="res-bike">{ans.bike.toUpperCase()}</div>
            <div className="res-title">{matchedCount > 0 ? `Kami temukan ${tampil.length} rekomendasi upgrade untukmu` : 'Rekomendasi umum untuk sepedamu'}</div>
            <div className="res-diag">Berdasarkan keluhanmu dan tujuan riding, berikut upgrade yang paling <b>worth it</b> untuk <b>{ans.bike}</b>. Setiap link langsung menuju toko resmi.</div>
          </div>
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
                <div className="upg-prods">
                  {(r.produk||[]).map((p, pi) => (
                    <a className="prod-mini" href={p.link_affiliate} target="_blank" rel="noopener noreferrer" key={pi}>
                      <div className="pm-img">
                        {p.foto_url ? <img src={p.foto_url} alt={p.nama} loading="lazy" /> : <div className="no-img">??</div>}
                        <span className={`pm-toko ${getTokoClass(p.toko)}`}>{p.toko}</span>
                      </div>
                      <div className="pm-nama">{p.nama}</div>
                      <div className="pm-harga">{fmt(p.harga)}</div>
                      <span className="pm-btn">Lihat & Beli ?</span>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="total-bar">
            <div>
              <div className="tb-label">Estimasi total upgrade</div>
              <div className="tb-price">{fmt(totalMin)}+</div>
            </div>
            <button className="tb-btn" onClick={beliSemua}>Beli Semua ?</button>
          </div>
          <div className="restart-link"><button onClick={restart}>? Mulai ulang diagnosis</button></div>
        </div>

        <div className="footer">
          <a href="/tentang">Tentang</a> Â· <a href="/pernyataan-affiliate">Pernyataan Affiliate</a> Â· <a href="/kebijakan-privasi">Kebijakan Privasi</a> Â· <a href="/kontak">Kontak</a>
          <div style={{marginTop:6}}>Link produk adalah link affiliate; kami bisa mendapat komisi tanpa biaya tambahan untukmu.</div>
          <div style={{marginTop:4}}>&copy; 2026 UpgradeSepeda.my.id</div>
        </div>
      </div>

      {navVisible && (
        <div className="bottom-nav">
          {cur > 1 && <button className="btn-back" onClick={goBack}>â† Kembali</button>}
          <button className="btn-next" onClick={goNext} disabled={!canNext}>Lanjut â†’</button>
        </div>
      )}
    </>
  );
}
