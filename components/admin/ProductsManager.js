'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Pencil, Plus, Save, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SB_URL, SB_KEY } from '@/lib/config';

const EMPTY = {
  part_id: '', nama: '', toko: 'Shopee', harga: '', link_url: '', is_affiliate: true,
  foto_url: '', sort_order: 0, active: true,
};

const TOKO = ['Shopee', 'Tokopedia', 'TikTok'];

export default function ProductsManager() {
  const supabase = useMemo(() => createClient(), []);
  const [products, setProducts] = useState([]);
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [partFilter, setPartFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);

  async function load() {
    setLoading(true);
    const [prodRes, partRes] = await Promise.all([
      supabase.from('affiliate_products').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: false }),
      supabase.from('recommendation_parts').select('id,nama_part').order('sort_order', { ascending: true }).order('id'),
    ]);
    setLoading(false);
    if (prodRes.error) {
      setError('Gagal memuat produk: ' + prodRes.error.message);
      return;
    }
    setError('');
    setProducts(prodRes.data || []);
    setParts(partRes.data || []);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function notify(msg, isErr = false) {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 3000);
  }

  const partName = useMemo(() => {
    const map = {};
    parts.forEach((p) => { map[p.id] = p.nama_part; });
    return map;
  }, [parts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (partFilter && p.part_id !== partFilter) return false;
      if (!q) return true;
      return `${p.nama} ${p.toko} ${partName[p.part_id] || ''}`.toLowerCase().includes(q);
    });
  }, [products, partFilter, query, partName]);

  function openAdd(partId = '') {
    setEditing({ isNew: true, data: { ...EMPTY, part_id: partId || parts[0]?.id || '' } });
  }
  function openEdit(p) {
    setEditing({
      isNew: false,
      data: {
        ...EMPTY,
        ...p,
        harga: p.harga ?? '',
        link_url: p.link_url || p.link_affiliate || '',
        is_affiliate: p.is_affiliate !== false,
      },
    });
  }

  async function uploadImage(file) {
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('bike-images').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('bike-images').getPublicUrl(path);
      setEditing((s) => ({ ...s, data: { ...s.data, foto_url: data.publicUrl } }));
      notify('Gambar terupload. Klik Simpan untuk menerapkan.');
    } catch (e) {
      notify('Upload gagal: ' + e.message, true);
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    const d = editing?.data;
    if (!d) return;
    if (!d.part_id || !d.nama?.trim()) {
      notify('Kategori part dan nama produk wajib diisi.', true);
      return;
    }
    const link = d.link_url?.trim() || null;
    const isAffiliate = d.is_affiliate !== false;
    const payload = {
      part_id: d.part_id,
      nama: d.nama.trim(),
      toko: d.toko || 'Shopee',
      harga: Number(d.harga) || 0,
      link_url: link,
      is_affiliate: isAffiliate,
      link_affiliate: isAffiliate ? link : null,
      foto_url: d.foto_url?.trim() || null,
      sort_order: Number(d.sort_order) || 0,
      active: d.active !== false,
      updated_at: new Date().toISOString(),
    };
    setSaving(true);
    const res = editing.isNew
      ? await supabase.from('affiliate_products').insert(payload)
      : await supabase.from('affiliate_products').update(payload).eq('id', editing.data.id);
    setSaving(false);
    if (res.error) {
      notify('Gagal menyimpan: ' + res.error.message, true);
      return;
    }
    setEditing(null);
    notify('Produk tersimpan.');
    load();
  }


  async function deleteProduct(id) {
    const { data: sessionData } = await supabase.auth.getSession();
    let session = sessionData?.session;
    if (!session?.access_token) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      session = refreshed?.session;
    }
    if (!session?.access_token) {
      throw new Error('Sesi login tidak ditemukan. Logout lalu login ulang.');
    }

    async function doDelete(token) {
      return fetch(`${SB_URL}/rest/v1/affiliate_products?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          apikey: SB_KEY,
          Authorization: `Bearer ${token}`,
          Prefer: 'return=minimal',
        },
      });
    }

    let res = await doDelete(session.access_token);
    if (res.status === 401) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session?.access_token) {
        session = refreshed.session;
        res = await doDelete(session.access_token);
      }
    }
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        msg = body.message || body.hint || msg;
      } catch {
        // biarkan pesan default
      }
      console.error('Delete product failed', res.status, msg, 'session:', Boolean(session?.access_token));
      throw new Error(msg);
    }
  }

  async function remove(p) {
    let Swal = null;
    try {
      const mod = await import('sweetalert2');
      Swal = mod.default || mod;
    } catch (e) {
      console.error('SweetAlert gagal dimuat:', e);
    }

    if (Swal) {
      try {
        const answer = await Swal.fire({
          title: 'Hapus produk?',
          text: `"${p.nama}" akan dihapus permanen, termasuk data kliknya.`,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Ya, hapus',
          cancelButtonText: 'Batal',
          confirmButtonColor: '#dc2626',
          cancelButtonColor: '#6b7280',
          reverseButtons: true,
          focusCancel: true,
        });
        if (!answer.isConfirmed) return;
        Swal.fire({
          title: 'Menghapus...',
          allowOutsideClick: false,
          allowEscapeKey: false,
          didOpen: () => Swal.showLoading(),
        });
      } catch (e) {
        console.error('SweetAlert error:', e);
        Swal = null;
      }
    }

    if (!Swal && !confirm(`Hapus produk "${p.nama}"?`)) return;

    try {
      await deleteProduct(p.id);
    } catch (err) {
      if (Swal) Swal.fire({ icon: 'error', title: 'Gagal menghapus', text: err.message });
      else notify('Gagal menghapus: ' + err.message, true);
      return;
    }
    if (Swal) Swal.fire({ icon: 'success', title: 'Produk dihapus', timer: 1400, showConfirmButton: false });
    else notify('Produk dihapus.');
    load();
  }

  return (
    <div>
      <div className="adm-h1">Produk &amp; Link</div>
      <div className="adm-sub">{products.length} produk · affiliate tampil lebih dulu, lalu produk toko biasa, lalu yang belum ada link.</div>

      {error && <div className="alert alert-err">{error}</div>}
      {parts.length === 0 && !loading && (
        <div className="help-box">Buat <b>Kategori Part</b> dulu sebelum menambah produk.</div>
      )}

      <div className="toolbar">
        <div className="grow" style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: '#999' }} />
          <input
            style={{ paddingLeft: 34, width: '100%' }}
            placeholder="Cari produk..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select value={partFilter} onChange={(e) => setPartFilter(e.target.value)}>
          <option value="">Semua part</option>
          {parts.map((p) => <option key={p.id} value={p.id}>{p.nama_part}</option>)}
        </select>
        <button className="btn btn-green" onClick={() => openAdd()} disabled={parts.length === 0}>
          <Plus size={14} /> Tambah Produk
        </button>
      </div>

      <div className="table-wrap">
        <table className="adm-table">
          <thead><tr><th>Produk</th><th>Part</th><th>Harga</th><th>Link</th><th>Status</th><th /></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}><div className="empty"><Loader2 className="spin" size={18} /></div></td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6}><div className="empty">Belum ada produk.</div></td></tr>
            ) : filtered.map((p) => {
              const link = p.link_url || p.link_affiliate;
              const isAff = p.is_affiliate !== false;
              return (
                <tr key={p.id}>
                  <td>
                    <div className="product-cell">
                      <img className="thumb" src={p.foto_url || '/placeholder-product.svg'} alt={p.nama} />
                      <div>
                        <div className="nama">{p.nama}</div>
                        <div className="muted">
                          {p.toko}{isAff ? ` · klik: ${p.click_count || 0}` : ' · link biasa'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td><span className="pill">{partName[p.part_id] || p.part_id}</span></td>
                  <td>Rp {Number(p.harga || 0).toLocaleString('id-ID')}</td>
                  <td>
                    {link
                      ? <a className="link-preview" href={link} target="_blank" rel={isAff ? 'nofollow sponsored noopener' : 'nofollow noopener'}>Buka ↗</a>
                      : <span className="pill red">Belum ada</span>}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      <span className={`pill ${isAff ? '' : 'off'}`}>{isAff ? 'Affiliate' : 'Non-aff'}</span>
                      <span className={`pill ${p.active === false ? 'off' : ''}`}>{p.active === false ? 'Nonaktif' : 'Aktif'}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button className="btn btn-light btn-sm" onClick={() => openEdit(p)}><Pencil size={12} /> Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => remove(p)}><Trash2 size={12} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
          <div className="modal">
            <div className="modal-title">
              <span><ShoppingBag size={18} /> {editing.isNew ? 'Tambah Produk' : 'Edit Produk'}</span>
              <button className="btn btn-light btn-sm" onClick={() => setEditing(null)}><X size={14} /></button>
            </div>

            <div className="preview-box">
              <img className="thumb-lg" src={editing.data.foto_url || '/placeholder-product.svg'} alt="preview" />
              <div style={{ flex: 1 }}>
                <div className="fg">
                  <label>Foto produk</label>
                  <input type="file" accept="image/*" style={{ padding: 7 }} onChange={(e) => uploadImage(e.target.files?.[0])} disabled={uploading} />
                </div>
                <div className="fg">
                  <label>URL Foto (opsional)</label>
                  <input
                    value={editing.data.foto_url || ''}
                    onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, foto_url: e.target.value } }))}
                    placeholder="https://..."
                  />
                </div>
                {uploading && <div className="muted"><Loader2 className="spin" size={13} /> Mengupload...</div>}
              </div>
            </div>

            <div className="form-grid">
              <div className="fg">
                <label>Kategori Part *</label>
                <select
                  value={editing.data.part_id}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, part_id: e.target.value } }))}
                >
                  <option value="">— pilih —</option>
                  {parts.map((p) => <option key={p.id} value={p.id}>{p.nama_part}</option>)}
                </select>
              </div>
              <div className="fg">
                <label>Nama Produk *</label>
                <input
                  value={editing.data.nama}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, nama: e.target.value } }))}
                  placeholder="cth: Ban CST C1772 26x1.95"
                />
              </div>
              <div className="fg">
                <label>Harga (Rp)</label>
                <input
                  type="number"
                  value={editing.data.harga}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, harga: e.target.value } }))}
                />
              </div>
              <div className="fg">
                <label>Urutan</label>
                <input
                  type="number"
                  value={editing.data.sort_order}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, sort_order: e.target.value } }))}
                />
              </div>
            </div>

            <div className="fg">
              <label>Toko</label>
              <div className="toko-opts">
                {TOKO.map((t) => (
                  <span
                    key={t}
                    className={`toko-opt ${t.toLowerCase()} ${editing.data.toko === t ? 'on' : ''}`}
                    onClick={() => setEditing((s) => ({ ...s, data: { ...s.data, toko: t } }))}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="fg">
              <label>Jenis Link</label>
              <div className="tags-wrap">
                <span
                  className={`tag ${editing.data.is_affiliate !== false ? 'on' : ''}`}
                  onClick={() => setEditing((s) => ({ ...s, data: { ...s.data, is_affiliate: true } }))}
                >
                  Affiliate (klik dicatat)
                </span>
                <span
                  className={`tag ${editing.data.is_affiliate === false ? 'on' : ''}`}
                  onClick={() => setEditing((s) => ({ ...s, data: { ...s.data, is_affiliate: false } }))}
                >
                  Non-affiliate (link biasa)
                </span>
              </div>
            </div>

            <div className="fg">
              <label>Link Produk</label>
              <input
                value={editing.data.link_url || ''}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, link_url: e.target.value } }))}
                placeholder="https://shopee.co.id/... atau https://vt.tiktok.com/..."
              />
              <span className="muted">
                {editing.data.is_affiliate !== false
                  ? 'Link affiliate akan dibuka lewat /go agar klik tercatat.'
                  : 'Link biasa akan dibuka langsung ke toko, tanpa pencatatan klik.'}
                {' '}Kosongkan jika belum ada link — produk tampil “segera hadir”.
              </span>
            </div>

            <div className="checkbox">
              <input
                id="prod-active"
                type="checkbox"
                checked={editing.data.active !== false}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, active: e.target.checked } }))}
              />
              <label htmlFor="prod-active" style={{ margin: 0 }}>Aktif / tampil di website</label>
            </div>

            <div className="modal-actions">
              <button className="btn btn-light" onClick={() => setEditing(null)}>Batal</button>
              <button className="btn btn-green" onClick={save} disabled={saving || uploading}>
                {saving ? <Loader2 className="spin" size={14} /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.isErr ? 'err' : ''}`}>{toast.msg}</div>}
    </div>
  );
}
