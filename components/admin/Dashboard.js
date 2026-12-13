'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bike, Wrench, ShoppingBag, MousePointerClick, AlertTriangle, ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { isActiveLink } from '@/lib/affiliate';

export default function Dashboard({ onNavigate }) {
  const supabase = useMemo(() => createClient(), []);
  const [stats, setStats] = useState({ bikes: 0, parts: 0, products: 0, clicks: 0 });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [bikes, parts, products, clicks, prodRows] = await Promise.all([
          supabase.from('bikes').select('*', { count: 'exact', head: true }),
          supabase.from('recommendation_parts').select('*', { count: 'exact', head: true }),
          supabase.from('affiliate_products').select('*', { count: 'exact', head: true }),
          supabase.from('click_events').select('*', { count: 'exact', head: true }),
          supabase.from('affiliate_products').select('id,nama,link_url,link_affiliate,is_affiliate,active').order('created_at', { ascending: false }).limit(8),
        ]);
        if (!active) return;
        if (bikes.error || parts.error || products.error) {
          setError('Tabel katalog belum siap. Jalankan SQL migration dulu.');
        }
        setStats({
          bikes: bikes.count || 0,
          parts: parts.count || 0,
          products: products.count || 0,
          clicks: clicks.count || 0,
        });
        setProducts(prodRows.data || []);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [supabase]);

  const activeLinks = products.filter((p) => isActiveLink(p.link_url || p.link_affiliate)).length;

  return (
    <div>
      <div className="adm-h1">Dashboard</div>
      <div className="adm-sub">Ringkasan katalog produk UpgradeSepeda.</div>

      {error && <div className="alert alert-err"><AlertTriangle size={15} /> {error}</div>}

      <div className="stat-row">
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.bikes}</div><div className="stat-l">Sepeda</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.parts}</div><div className="stat-l">Kategori Part</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.products}</div><div className="stat-l">Produk</div></div>
        <div className="stat"><div className="stat-n">{loading ? '…' : stats.clicks}</div><div className="stat-l">Total Klik</div></div>
      </div>

      <div className="help-box">
        <b>Alur singkat:</b> buat <b>Kategori Part</b> (mis. Ban, Sadel) → tambahkan <b>Produk</b> untuk part itu →
        rekomendasi di website otomatis memakai produk aktifmu. Produk affiliate tampil lebih dulu, lalu link toko biasa.
        Produk tanpa link tetap tampil dengan tanda &quot;segera hadir&quot;.
      </div>

      <div className="card">
        <div className="card-hdr">
          <div className="card-title"><ShoppingBag size={15} /> Produk terbaru</div>
          <button className="btn btn-light btn-sm" onClick={() => onNavigate('products')}>
            Kelola produk <ArrowRight size={13} />
          </button>
        </div>
        <div className="card-body">
          {products.length === 0 ? (
            <div className="empty">Belum ada produk. Tambahkan di menu Produk.</div>
          ) : (
            <div className="table-wrap">
              <table className="adm-table">
                <thead>
                  <tr><th>Produk</th><th>Link</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.nama}</td>
                      <td>
                        {isActiveLink(p.link_url || p.link_affiliate)
                          ? <span className={`pill ${p.is_affiliate === false ? 'off' : ''}`}>{p.is_affiliate === false ? 'Non-affiliate' : 'Affiliate'}</span>
                          : <span className="pill red">Belum ada link</span>}
                      </td>
                      <td>
                        <span className={`pill ${p.active ? '' : 'off'}`}>{p.active ? 'Tampil' : 'Nonaktif'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="stat-row">
        <button className="stat" style={{ cursor: 'pointer' }} onClick={() => onNavigate('bikes')}>
          <Bike size={18} style={{ color: 'var(--green)' }} />
          <div className="stat-l">Kelola Sepeda</div>
        </button>
        <button className="stat" style={{ cursor: 'pointer' }} onClick={() => onNavigate('parts')}>
          <Wrench size={18} style={{ color: 'var(--green)' }} />
          <div className="stat-l">Kelola Part</div>
        </button>
        <button className="stat" style={{ cursor: 'pointer' }} onClick={() => onNavigate('products')}>
          <ShoppingBag size={18} style={{ color: 'var(--green)' }} />
          <div className="stat-l">Kelola Produk</div>
        </button>
        <button className="stat" style={{ cursor: 'pointer' }} onClick={() => onNavigate('clicks')}>
          <MousePointerClick size={18} style={{ color: 'var(--green)' }} />
          <div className="stat-l">Statistik Klik</div>
        </button>
        <button className="stat" style={{ cursor: 'pointer' }} onClick={() => onNavigate('migration')}>
          <AlertTriangle size={18} style={{ color: '#d97706' }} />
          <div className="stat-l">Migrasi Data</div>
        </button>
      </div>
    </div>
  );
}
