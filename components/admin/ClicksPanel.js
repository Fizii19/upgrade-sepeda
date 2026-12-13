'use client';

import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Loader2, MousePointerClick, RefreshCw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const RANGES = [
  { id: 'today', label: 'Hari ini' },
  { id: '7d', label: '7 hari' },
  { id: '30d', label: '30 hari' },
  { id: 'all', label: 'Semua' },
];

function sinceFor(range) {
  if (range === 'all') return null;
  const d = new Date();
  if (range === 'today') {
    d.setHours(0, 0, 0, 0);
  } else {
    d.setTime(d.getTime() - (range === '7d' ? 7 : 30) * 86400000);
  }
  return d.toISOString();
}

function fmtTime(x) {
  if (!x) return '-';
  return new Date(x).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function ClicksPanel() {
  const supabase = useMemo(() => createClient(), []);
  const [range, setRange] = useState('7d');
  const [products, setProducts] = useState([]);
  const [events, setEvents] = useState([]);
  const [totalRange, setTotalRange] = useState(0);
  const [totalToday, setTotalToday] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    const since = sinceFor(range);
    const todayStart = sinceFor('today');
    const eventLimit = 2000;

    try {
      let eventQuery = supabase
        .from('click_events')
        .select('id,created_at,product_id,affiliate_products(nama,toko,part_id)')
        .order('created_at', { ascending: false })
        .limit(eventLimit);
      if (since) eventQuery = eventQuery.gte('created_at', since);

      let rangeCountQuery = supabase
        .from('click_events')
        .select('*', { count: 'exact', head: true });
      if (since) rangeCountQuery = rangeCountQuery.gte('created_at', since);

      const [prodRes, evRes, rangeRes, todayRes] = await Promise.all([
        supabase
          .from('affiliate_products')
          .select('id,nama,toko,part_id,click_count')
          .order('click_count', { ascending: false }),
        eventQuery,
        rangeCountQuery,
        supabase.from('click_events').select('*', { count: 'exact', head: true }).gte('created_at', todayStart),
      ]);

      if (prodRes.error) throw prodRes.error;
      if (evRes.error) throw evRes.error;
      if (rangeRes.error) throw rangeRes.error;
      if (todayRes.error) throw todayRes.error;

      setProducts(prodRes.data || []);
      setEvents(evRes.data || []);
      setTotalRange(rangeRes.count || 0);
      setTotalToday(todayRes.count || 0);
      setTruncated((evRes.data || []).length >= eventLimit);
    } catch (e) {
      setError('Gagal memuat statistik klik: ' + e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [range]); // eslint-disable-line react-hooks/exhaustive-deps

  const productMap = useMemo(() => {
    const map = {};
    products.forEach((p) => { map[p.id] = p; });
    return map;
  }, [products]);

  const topProducts = useMemo(() => {
    const counts = new Map();
    events.forEach((e) => {
      const key = e.product_id || 'deleted';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    const rows = Array.from(counts.entries()).map(([id, count]) => {
      const p = productMap[id];
      return {
        id,
        count,
        nama: p?.nama || 'Produk terhapus',
        toko: p?.toko || '-',
        part_id: p?.part_id || '-',
        lifetime: p?.click_count || 0,
      };
    });
    rows.sort((a, b) => b.count - a.count || b.lifetime - a.lifetime);
    return rows;
  }, [events, productMap]);

  const maxCount = topProducts[0]?.count || 1;
  const clickedProducts = topProducts.filter((p) => p.id !== 'deleted').length;

  const recent = useMemo(() => events.slice(0, 15), [events]);

  return (
    <div>
      <div className="adm-h1">Statistik Klik</div>
      <div className="adm-sub">Pantau produk affiliate yang paling sering diklik pengunjung.</div>

      {error && <div className="alert alert-err">{error}</div>}

      <div className="toolbar">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {RANGES.map((r) => (
            <button
              key={r.id}
              className={`btn btn-sm ${range === r.id ? 'btn-green' : 'btn-light'}`}
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="grow" />
        <button className="btn btn-light btn-sm" onClick={load} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      <div className="stat-row">
        <div className="stat"><div className="stat-n">{loading ? '…' : totalRange}</div><div className="stat-l">Klik ({RANGES.find((r) => r.id === range)?.label.toLowerCase()})</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : totalToday}</div><div className="stat-l">Klik hari ini</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : clickedProducts}</div><div className="stat-l">Produk diklik</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : products.length}</div><div className="stat-l">Total produk</div></div>
      </div>

      {truncated && (
        <div className="help-box">
          Menampilkan maksimal 2.000 klik terbaru pada rentang ini. Angka total tetap akurat.
        </div>
      )}

      <div className="card">
        <div className="card-hdr">
          <div className="card-title"><BarChart3 size={15} /> Produk paling diklik</div>
          <span className="muted">Rentang: {RANGES.find((r) => r.id === range)?.label}</span>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="empty"><Loader2 className="spin" size={18} /></div>
          ) : topProducts.length === 0 ? (
            <div className="empty">Belum ada klik pada rentang ini.</div>
          ) : (
            <div className="table-wrap">
              <table className="adm-table">
                <thead><tr><th>#</th><th>Produk</th><th>Toko</th><th>Klik</th><th style={{ width: 140 }}>Proporsi</th><th>Total</th></tr></thead>
                <tbody>
                  {topProducts.map((p, i) => (
                    <tr key={p.id}>
                      <td className="muted">{i + 1}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{p.nama}</div>
                        <div className="muted">{p.part_id}</div>
                      </td>
                      <td><span className="pill">{p.toko}</span></td>
                      <td style={{ fontWeight: 800 }}>{p.count}</td>
                      <td>
                        <div style={{ background: '#f3f4f6', borderRadius: 6, height: 8, overflow: 'hidden' }}>
                          <div style={{ width: `${Math.max(6, Math.round((p.count / maxCount) * 100))}%`, height: '100%', background: 'var(--green)' }} />
                        </div>
                      </td>
                      <td className="muted">{p.lifetime}</td>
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
          <div className="card-title"><MousePointerClick size={15} /> Klik terbaru</div>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="empty"><Loader2 className="spin" size={18} /></div>
          ) : recent.length === 0 ? (
            <div className="empty">Belum ada event klik.</div>
          ) : (
            <div className="table-wrap">
              <table className="adm-table">
                <thead><tr><th>Waktu</th><th>Produk</th><th>Toko</th></tr></thead>
                <tbody>
                  {recent.map((e) => {
                    const p = productMap[e.product_id];
                    return (
                      <tr key={e.id}>
                        <td className="muted">{fmtTime(e.created_at)}</td>
                        <td>{p?.nama || 'Produk terhapus'}</td>
                        <td>{p?.toko || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
