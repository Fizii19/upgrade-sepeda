'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bike as BikeIcon, Loader2, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const FIELDS = [
  { key: 'brand', label: 'Merek', required: true },
  { key: 'model', label: 'Model', required: true },
  { key: 'bike_type', label: 'Tipe' },
  { key: 'wheel_size', label: 'Ukuran Roda' },
  { key: 'speeds', label: 'Speed', type: 'number' },
  { key: 'groupset', label: 'Groupset' },
  { key: 'frame_material', label: 'Frame Material' },
  { key: 'tire_size', label: 'Ukuran Ban' },
  { key: 'fork', label: 'Fork' },
  { key: 'crankset', label: 'Crankset' },
  { key: 'cassette', label: 'Cassette' },
  { key: 'rear_derailleur', label: 'Rear Derailleur' },
  { key: 'shifter', label: 'Shifter' },
  { key: 'chain', label: 'Chain' },
  { key: 'brake_type', label: 'Tipe Rem' },
  { key: 'brake_brand', label: 'Merek Rem' },
  { key: 'rotor_size', label: 'Rotor' },
  { key: 'handlebar', label: 'Handlebar' },
  { key: 'stem', label: 'Stem' },
  { key: 'seatpost', label: 'Seatpost' },
  { key: 'saddle', label: 'Saddle' },
  { key: 'pedal', label: 'Pedal' },
  { key: 'hub_axle', label: 'Hub / Axle' },
  { key: 'bottom_bracket', label: 'Bottom Bracket' },
];

const EMPTY = {
  brand: '', model: '', bike_type: '', wheel_size: '', speeds: '', groupset: '',
  frame_material: '', tire_size: '', fork: '', crankset: '', cassette: '',
  rear_derailleur: '', shifter: '', chain: '', brake_type: '', brake_brand: '',
  rotor_size: '', handlebar: '', stem: '', seatpost: '', saddle: '', pedal: '',
  hub_axle: '', bottom_bracket: '', source_url: '', image_url: '',
  is_active: true, verified: false,
};

const PAGE_SIZE = 15;

export default function BikesManager() {
  const supabase = useMemo(() => createClient(), []);
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState(null);

  async function load() {
    setLoading(true);
    const { data, error: err } = await supabase.from('bikes').select('*').order('id', { ascending: false });
    setLoading(false);
    if (err) {
      setError('Gagal memuat sepeda: ' + err.message);
      return;
    }
    setError('');
    setBikes(data || []);
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function notify(msg, isErr = false) {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 3000);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bikes;
    return bikes.filter((b) => `${b.brand} ${b.model} ${b.bike_type || ''}`.toLowerCase().includes(q));
  }, [bikes, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [query]);

  function openAdd() {
    setEditing({ id: null, data: { ...EMPTY } });
  }
  function openEdit(b) {
    const data = { ...EMPTY, ...b };
    setEditing({ id: b.id, data });
  }

  async function uploadImage(file) {
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `bikes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('bike-images').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('bike-images').getPublicUrl(path);
      setEditing((e) => ({ ...e, data: { ...e.data, image_url: data.publicUrl } }));
      notify('Gambar terupload. Klik Simpan untuk menerapkan.');
    } catch (e) {
      notify('Upload gagal: ' + e.message + ' (pastikan bucket bike-images sudah dibuat)', true);
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    const d = editing?.data;
    if (!d) return;
    if (!d.brand?.trim() || !d.model?.trim()) {
      notify('Merek dan model wajib diisi.', true);
      return;
    }
    setSaving(true);
    const payload = {};
    FIELDS.forEach((f) => {
      const v = d[f.key];
      payload[f.key] = f.type === 'number' ? (v === '' || v === null || v === undefined ? null : Number(v)) : (v || null);
    });
    payload.source_url = d.source_url?.trim() || null;
    payload.image_url = d.image_url?.trim() || null;
    payload.is_active = d.is_active !== false;
    payload.verified = !!d.verified;
    const res = editing.id
      ? await supabase.from('bikes').update(payload).eq('id', editing.id)
      : await supabase.from('bikes').insert(payload);
    setSaving(false);
    if (res.error) {
      notify('Gagal menyimpan: ' + res.error.message, true);
      return;
    }
    setEditing(null);
    notify('Sepeda tersimpan.');
    load();
  }

  async function remove(b) {
    if (!confirm(`Hapus sepeda "${b.brand} ${b.model}"?`)) return;
    const { error: err } = await supabase.from('bikes').delete().eq('id', b.id);
    if (err) {
      notify('Gagal menghapus: ' + err.message, true);
      return;
    }
    notify('Sepeda dihapus.');
    load();
  }

  return (
    <div>
      <div className="adm-h1">Kelola Sepeda</div>
      <div className="adm-sub">{bikes.length} sepeda tersimpan di database.</div>

      {error && <div className="alert alert-err">{error}</div>}

      <div className="toolbar">
        <div className="grow" style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: 11, color: '#999' }} />
          <input
            style={{ paddingLeft: 34, width: '100%' }}
            placeholder="Cari merek / model / tipe..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button className="btn btn-green" onClick={openAdd}><Plus size={14} /> Tambah Sepeda</button>
      </div>

      <div className="table-wrap">
        <table className="adm-table">
          <thead>
            <tr><th>Sepeda</th><th>Tipe</th><th>Spek</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5}><div className="empty"><Loader2 className="spin" size={18} /></div></td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={5}><div className="empty">Tidak ada sepeda.</div></td></tr>
            ) : rows.map((b) => (
              <tr key={b.id}>
                <td>
                  <div className="product-cell">
                    <img className="thumb" src={b.image_url || '/placeholder-bike.svg'} alt={b.model} />
                    <div>
                      <div className="nama">{b.brand} {b.model}</div>
                      <div className="muted">#{b.id}</div>
                    </div>
                  </div>
                </td>
                <td>{b.bike_type || '-'}</td>
                <td className="muted">
                  {[b.wheel_size && `${b.wheel_size}`, b.speeds && `${b.speeds} speed`, b.groupset].filter(Boolean).join(' · ') || '-'}
                </td>
                <td><span className={`pill ${b.is_active === false ? 'off' : ''}`}>{b.is_active === false ? 'Nonaktif' : 'Aktif'}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button className="btn btn-light btn-sm" onClick={() => openEdit(b)}><Pencil size={12} /> Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(b)}><Trash2 size={12} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="toolbar" style={{ justifyContent: 'space-between', marginTop: 12 }}>
        <span className="muted">Halaman {currentPage} / {totalPages}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-light btn-sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Sebelumnya</button>
          <button className="btn btn-light btn-sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>Berikutnya</button>
        </div>
      </div>

      {editing && (
        <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
          <div className="modal">
            <div className="modal-title">
              <span><BikeIcon size={18} /> {editing.id ? 'Edit Sepeda' : 'Tambah Sepeda'}</span>
              <button className="btn btn-light btn-sm" onClick={() => setEditing(null)}><X size={14} /></button>
            </div>

            <div className="preview-box">
              <img className="thumb-lg" src={editing.data.image_url || '/placeholder-bike.svg'} alt="preview" />
              <div style={{ flex: 1 }}>
                <div className="fg">
                  <label>Gambar sepeda</label>
                  <input
                    style={{ padding: 7 }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => uploadImage(e.target.files?.[0])}
                    disabled={uploading}
                  />
                </div>
                <div className="fg">
                  <label>URL Gambar (opsional)</label>
                  <input
                    value={editing.data.image_url || ''}
                    onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, image_url: e.target.value } }))}
                    placeholder="https://..."
                  />
                </div>
                {uploading && <div className="muted"><Loader2 className="spin" size={13} /> Mengupload...</div>}
              </div>
            </div>

            <div className="form-grid">
              {FIELDS.map((f) => (
                <div className="fg" key={f.key}>
                  <label>{f.label}{f.required ? ' *' : ''}</label>
                  <input
                    type={f.type === 'number' ? 'number' : 'text'}
                    value={editing.data[f.key] ?? ''}
                    onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, [f.key]: e.target.value } }))}
                  />
                </div>
              ))}
            </div>

            <div className="fg">
              <label>Source URL</label>
              <input
                value={editing.data.source_url || ''}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, source_url: e.target.value } }))}
                placeholder="https://..."
              />
            </div>

            <div className="checkbox">
              <input
                id="bike-active"
                type="checkbox"
                checked={editing.data.is_active !== false}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, is_active: e.target.checked } }))}
              />
              <label htmlFor="bike-active" style={{ margin: 0 }}>Aktif / tampil di website</label>
            </div>
            <div className="checkbox">
              <input
                id="bike-verified"
                type="checkbox"
                checked={!!editing.data.verified}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, verified: e.target.checked } }))}
              />
              <label htmlFor="bike-verified" style={{ margin: 0 }}>Spek sudah diverifikasi</label>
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
