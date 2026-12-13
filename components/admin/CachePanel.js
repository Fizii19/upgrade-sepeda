'use client';

import { useEffect, useMemo, useState } from 'react';
import { Database, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function CachePanel() {
  const supabase = useMemo(() => createClient(), []);
  const [counts, setCounts] = useState({ images: 0, analysis: 0, hits: 0 });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  async function load() {
    setLoading(true);
    setError('');
    const [imgCount, anaCount, imgRows] = await Promise.all([
      supabase.from('image_cache').select('*', { count: 'exact', head: true }),
      supabase.from('analysis_cache').select('*', { count: 'exact', head: true }),
      supabase.from('image_cache').select('*').order('created_at', { ascending: false }).limit(20),
    ]);
    setLoading(false);
    if (imgCount.error) {
      setError('Tabel cache belum siap: ' + imgCount.error.message);
      return;
    }
    setCounts({
      images: imgCount.count || 0,
      analysis: anaCount.count || 0,
      hits: (imgRows.data || []).reduce((n, r) => n + (r.hits || 0), 0),
    });
    setRows(imgRows.data || []);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function notify(msg, isErr = false) {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 3000);
  }

  async function purge(table, label) {
    if (!confirm(`Hapus semua data ${label}? Cache akan diisi ulang otomatis saat dibutuhkan.`)) return;
    setBusy(table);
    const { error: err } = await supabase.from(table).delete().not('created_at', 'is', null);
    setBusy('');
    if (err) {
      notify('Gagal menghapus: ' + err.message, true);
      return;
    }
    notify(`${label} dibersihkan.`);
    load();
  }

  async function removeRow(row) {
    setBusy(row.query_key);
    const { error: err } = await supabase.from('image_cache').delete().eq('query_key', row.query_key);
    setBusy('');
    if (err) {
      notify('Gagal menghapus: ' + err.message, true);
      return;
    }
    notify('Entri cache dihapus.');
    load();
  }

  return (
    <div>
      <div className="adm-h1">Cache</div>
      <div className="adm-sub">Cache gambar & analisis agar website cepat dan menghemat kuota API.</div>

      {error && <div className="alert alert-err">{error}</div>}

      <div className="stat-row">
        <div className="stat"><div className="stat-n">{loading ? '…' : counts.images}</div><div className="stat-l">Cache Gambar</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : counts.analysis}</div><div className="stat-l">Cache Analisis</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : counts.hits}</div><div className="stat-l">Hit (20 terbaru)</div></div>
      </div>

      <div className="card">
        <div className="card-hdr">
          <div className="card-title"><Database size={15} /> Cache gambar</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button className="btn btn-light btn-sm" onClick={load} disabled={!!busy}>
              <RefreshCw size={13} className={loading ? 'spin' : ''} /> Refresh
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => purge('image_cache', 'cache gambar')} disabled={!!busy}>
              {busy === 'image_cache' ? <Loader2 className="spin" size={13} /> : <Trash2 size={13} />} Bersihkan
            </button>
          </div>
        </div>
        <div className="card-body">
          {rows.length === 0 ? (
            <div className="empty">Cache kosong.</div>
          ) : (
            <div className="table-wrap">
              <table className="adm-table">
                <thead><tr><th>Gambar</th><th>Source</th><th>Hit</th><th>Dibuat</th><th /></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.query_key}>
                      <td>
                        <img className="thumb" src={r.image_url || '/placeholder-bike.svg'} alt="" />
                        <div className="muted" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.query_key.slice(0, 18)}…
                        </div>
                      </td>
                      <td className="muted">{r.source || '-'}</td>
                      <td>{r.hits || 0}</td>
                      <td className="muted">{r.created_at ? new Date(r.created_at).toLocaleDateString('id-ID') : '-'}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => removeRow(r)} disabled={!!busy}>
                          {busy === r.query_key ? <Loader2 className="spin" size={12} /> : <Trash2 size={12} />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-hdr">
          <div className="card-title">Cache analisis</div>
          <button className="btn btn-danger btn-sm" onClick={() => purge('analysis_cache', 'cache analisis')} disabled={!!busy}>
            {busy === 'analysis_cache' ? <Loader2 className="spin" size={13} /> : <Trash2 size={13} />} Bersihkan
          </button>
        </div>
        <div className="card-body">
          <p className="muted" style={{ margin: 0 }}>
            {counts.analysis} hasil analisis tersimpan. Menghapus cache membuat analisis baru memanggil Gemini lagi.
          </p>
        </div>
      </div>

      {toast && <div className={`toast ${toast.isErr ? 'err' : ''}`}>{toast.msg}</div>}
    </div>
  );
}
