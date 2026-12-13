'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Database, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isActiveLink } from '@/lib/affiliate';

function normalizeToko(t) {
  const s = (t || '').toLowerCase();
  if (s.includes('shopee')) return 'Shopee';
  if (s.includes('tokopedia')) return 'Tokopedia';
  if (s.includes('tiktok')) return 'TikTok';
  return t || 'Shopee';
}

export default function MigrationPanel() {
  const supabase = useMemo(() => createClient(), []);
  const [legacy, setLegacy] = useState([]);
  const [existing, setExisting] = useState({ parts: 0, products: 0 });
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [siteRes, partCount, prodCount] = await Promise.all([
        supabase.from('site_data').select('data').eq('id', 1).maybeSingle(),
        supabase.from('recommendation_parts').select('*', { count: 'exact', head: true }),
        supabase.from('affiliate_products').select('*', { count: 'exact', head: true }),
      ]);
      if (siteRes.error) throw siteRes.error;
      if (partCount.error) throw partCount.error;
      setLegacy(siteRes.data?.data?.rekomendasi || []);
      setExisting({ parts: partCount.count || 0, products: prodCount.count || 0 });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => {
    const parts = legacy.length;
    let products = 0;
    let activeLinks = 0;
    legacy.forEach((r) => {
      (r.produk || []).forEach((p) => {
        products += 1;
        if (isActiveLink(p.link_affiliate)) activeLinks += 1;
      });
    });
    return { parts, products, activeLinks };
  }, [legacy]);

  async function run() {
    if (!legacy.length) return;
    if (!confirm(`Migrasikan ${stats.parts} kategori part dan ${stats.products} produk dari JSON lama ke tabel baru?`)) return;
    setRunning(true);
    setLog(null);
    const result = { parts: 0, products: 0, skipped: 0, errors: [] };
    try {
      for (let i = 0; i < legacy.length; i++) {
        const r = legacy[i];
        const partId = r.id || `part_${i + 1}`;
        const { error: partErr } = await supabase.from('recommendation_parts').upsert(
          {
            id: partId,
            nama_part: r.nama_part || partId,
            alasan: r.alasan || '',
            impact: r.impact || '',
            trigger_keluhan: r.trigger_keluhan || [],
            trigger_tujuan: r.trigger_tujuan || [],
            sort_order: i,
            active: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
        if (partErr) {
          result.errors.push(`Part ${partId}: ${partErr.message}`);
          continue;
        }
        result.parts += 1;

        const produk = r.produk || [];
        for (let j = 0; j < produk.length; j++) {
          const p = produk[j];
          const legacyId = p.id || `${partId}_${j}`;
          const link = isActiveLink(p.link_affiliate) ? p.link_affiliate : null;
          const payload = {
            legacy_id: legacyId,
            part_id: partId,
            nama: p.nama || 'Produk tanpa nama',
            toko: normalizeToko(p.toko),
            harga: Number(p.harga) || 0,
            link_url: link,
            is_affiliate: true,
            link_affiliate: link,
            foto_url: p.foto_url || null,
            sort_order: j,
            active: true,
            updated_at: new Date().toISOString(),
          };
          const { error: prodErr } = await supabase
            .from('affiliate_products')
            .upsert(payload, { onConflict: 'legacy_id' });
          if (prodErr) {
            result.errors.push(`Produk ${p.nama}: ${prodErr.message}`);
            result.skipped += 1;
          } else {
            result.products += 1;
          }
        }
      }
    } catch (e) {
      result.errors.push(e.message);
    }
    setRunning(false);
    setLog(result);
    load();
  }

  return (
    <div>
      <div className="adm-h1">Migrasi Data</div>
      <div className="adm-sub">Pindahkan rekomendasi & produk dari JSON lama (site_data) ke tabel katalog baru.</div>

      {error && <div className="alert alert-err">{error}</div>}

      <div className="help-box">
        <b>Sebelum migrasi:</b> pastikan temanmu sudah menjalankan <code>supabase/migration-affiliate-admin.sql</code> di
        Supabase SQL Editor. Migrasi aman dijalankan berulang (upsert), tidak akan menduplikasi data.
      </div>

      <div className="stat-row">
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.parts}</div><div className="stat-l">Part di JSON lama</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.products}</div><div className="stat-l">Produk di JSON lama</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.activeLinks}</div><div className="stat-l">Link aktif</div></div>
      </div>

      <div className="card">
        <div className="card-hdr">
          <div className="card-title"><Database size={15} /> Status tabel baru</div>
          <button className="btn btn-light btn-sm" onClick={load} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'spin' : ''} /> Refresh
          </button>
        </div>
        <div className="card-body">
          <p style={{ marginBottom: 12 }}>
            Sekarang: <b>{existing.parts}</b> part · <b>{existing.products}</b> produk di database.
          </p>
          <button className="btn btn-green" onClick={run} disabled={running || loading || !legacy.length}>
            {running ? <Loader2 className="spin" size={14} /> : <Sparkles size={14} />}
            {running ? 'Memigrasikan...' : 'Migrasikan sekarang'}
          </button>
          {!legacy.length && !loading && <span className="muted" style={{ marginLeft: 10 }}>Tidak ada data rekomendasi di JSON lama.</span>}
        </div>
      </div>

      {log && (
        <div className="card">
          <div className="card-hdr"><div className="card-title">Hasil migrasi</div></div>
          <div className="card-body">
            <p><b>{log.parts}</b> part dan <b>{log.products}</b> produk berhasil diproses.</p>
            {log.skipped > 0 && <p className="muted">{log.skipped} produk gagal.</p>}
            {log.errors.length > 0 && (
              <div className="alert alert-err" style={{ alignItems: 'flex-start', display: 'block' }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                  <AlertTriangle size={14} /> <b>Catatan error</b>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {log.errors.slice(0, 10).map((e, i) => <li key={i}>{e}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
