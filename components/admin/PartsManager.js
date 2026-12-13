'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2, Pencil, Plus, Save, Trash2, Wrench, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { SB_URL, SB_KEY } from '@/lib/config';

const EMPTY = {
  id: '', nama_part: '', alasan: '', impact: '', sort_order: 0, active: true,
  trigger_keluhan: [], trigger_tujuan: [],
};

function slugify(s) {
  return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

export default function PartsManager() {
  const supabase = useMemo(() => createClient(), []);
  const [parts, setParts] = useState([]);
  const [options, setOptions] = useState({ keluhan: [], tujuan: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  async function load() {
    setLoading(true);
    const [partsRes, siteRes] = await Promise.all([
      supabase.from('recommendation_parts').select('*').order('sort_order', { ascending: true }).order('id'),
      fetch(`${SB_URL}/rest/v1/site_data?id=eq.1&select=data`, { headers: { apikey: SB_KEY } }),
    ]);
    setLoading(false);
    if (partsRes.error) {
      setError('Gagal memuat part: ' + partsRes.error.message);
      return;
    }
    setError('');
    setParts(partsRes.data || []);
    try {
      const rows = await siteRes.json();
      const data = rows[0]?.data || {};
      setOptions({ keluhan: data.keluhan || [], tujuan: data.tujuan || [] });
    } catch {
      setOptions({ keluhan: [], tujuan: [] });
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function notify(msg, isErr = false) {
    setToast({ msg, isErr });
    setTimeout(() => setToast(null), 3000);
  }

  function openAdd() {
    setEditing({ isNew: true, data: { ...EMPTY } });
  }
  function openEdit(p) {
    setEditing({
      isNew: false,
      data: { ...EMPTY, ...p, trigger_keluhan: p.trigger_keluhan || [], trigger_tujuan: p.trigger_tujuan || [] },
    });
  }

  function toggleTrigger(field, id) {
    setEditing((s) => {
      const list = s.data[field] || [];
      return {
        ...s,
        data: {
          ...s.data,
          [field]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
        },
      };
    });
  }

  async function save() {
    const d = editing?.data;
    if (!d) return;
    const id = editing.isNew ? (d.id?.trim() || slugify(d.nama_part)) : d.id;
    if (!id || !d.nama_part?.trim()) {
      notify('ID dan nama part wajib diisi.', true);
      return;
    }
    const payload = {
      id,
      nama_part: d.nama_part.trim(),
      alasan: d.alasan || '',
      impact: d.impact || '',
      sort_order: Number(d.sort_order) || 0,
      active: d.active !== false,
      trigger_keluhan: d.trigger_keluhan || [],
      trigger_tujuan: d.trigger_tujuan || [],
      updated_at: new Date().toISOString(),
    };
    setSaving(true);
    const res = editing.isNew
      ? await supabase.from('recommendation_parts').insert(payload)
      : await supabase.from('recommendation_parts').update(payload).eq('id', editing.data.id);
    setSaving(false);
    if (res.error) {
      notify('Gagal menyimpan: ' + res.error.message, true);
      return;
    }
    setEditing(null);
    notify('Part tersimpan.');
    load();
  }

  async function remove(p) {
    if (!confirm(`Hapus part "${p.nama_part}"? Semua produk affiliate di dalamnya juga terhapus.`)) return;
    const { error: err } = await supabase.from('recommendation_parts').delete().eq('id', p.id);
    if (err) {
      notify('Gagal menghapus: ' + err.message, true);
      return;
    }
    notify('Part dihapus.');
    load();
  }

  return (
    <div>
      <div className="adm-h1">Kategori Part</div>
      <div className="adm-sub">Part yang bisa direkomendasikan ke pengunjung beserta trigger keluhan/tujuan.</div>

      {error && <div className="alert alert-err">{error}</div>}

      <div className="toolbar">
        <div className="grow" />
        <button className="btn btn-green" onClick={openAdd}><Plus size={14} /> Tambah Part</button>
      </div>

      <div className="table-wrap">
        <table className="adm-table">
          <thead><tr><th>Part</th><th>Trigger</th><th>Urutan</th><th>Status</th><th /></tr></thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5}><div className="empty"><Loader2 className="spin" size={18} /></div></td></tr>
            ) : parts.length === 0 ? (
              <tr><td colSpan={5}><div className="empty">Belum ada kategori part.</div></td></tr>
            ) : parts.map((p) => (
              <tr key={p.id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{p.nama_part}</div>
                  <div className="muted">#{p.id}</div>
                  {p.impact && <span className="pill" style={{ marginTop: 4 }}>{p.impact}</span>}
                </td>
                <td className="muted">
                  {(p.trigger_keluhan || []).join(', ') || '-'}
                  <br />
                  {(p.trigger_tujuan || []).join(', ') || '-'}
                </td>
                <td>{p.sort_order ?? 0}</td>
                <td><span className={`pill ${p.active === false ? 'off' : ''}`}>{p.active === false ? 'Nonaktif' : 'Aktif'}</span></td>
                <td>
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button className="btn btn-light btn-sm" onClick={() => openEdit(p)}><Pencil size={12} /> Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(p)}><Trash2 size={12} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditing(null); }}>
          <div className="modal">
            <div className="modal-title">
              <span><Wrench size={18} /> {editing.isNew ? 'Tambah Part' : 'Edit Part'}</span>
              <button className="btn btn-light btn-sm" onClick={() => setEditing(null)}><X size={14} /></button>
            </div>

            <div className="form-grid">
              <div className="fg">
                <label>ID (unik, huruf kecil & underscore)</label>
                <input
                  value={editing.data.id}
                  disabled={!editing.isNew}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, id: e.target.value } }))}
                  placeholder="cth: ban_slick"
                />
              </div>
              <div className="fg">
                <label>Nama Part *</label>
                <input
                  value={editing.data.nama_part}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, nama_part: e.target.value } }))}
                  placeholder="cth: Ban Slick / Semi-Slick"
                />
              </div>
            </div>

            <div className="fg">
              <label>Alasan rekomendasi</label>
              <textarea
                value={editing.data.alasan}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, alasan: e.target.value } }))}
                placeholder="Jelaskan kenapa upgrade ini perlu..."
              />
            </div>

            <div className="form-grid">
              <div className="fg">
                <label>Impact / manfaat</label>
                <input
                  value={editing.data.impact}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, impact: e.target.value } }))}
                  placeholder="cth: +30% kecepatan"
                />
              </div>
              <div className="fg">
                <label>Urutan tampil</label>
                <input
                  type="number"
                  value={editing.data.sort_order}
                  onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, sort_order: e.target.value } }))}
                />
              </div>
            </div>

            <div className="fg">
              <label>Trigger Keluhan</label>
              <div className="tags-wrap">
                {options.keluhan.map((k) => (
                  <span
                    key={k.id}
                    className={`tag ${editing.data.trigger_keluhan.includes(k.id) ? 'on' : ''}`}
                    onClick={() => toggleTrigger('trigger_keluhan', k.id)}
                  >
                    {k.label}
                  </span>
                ))}
                {options.keluhan.length === 0 && <span className="muted">Belum ada data keluhan.</span>}
              </div>
            </div>

            <div className="fg">
              <label>Trigger Tujuan</label>
              <div className="tags-wrap">
                {options.tujuan.map((t) => (
                  <span
                    key={t.id}
                    className={`tag ${editing.data.trigger_tujuan.includes(t.id) ? 'on' : ''}`}
                    onClick={() => toggleTrigger('trigger_tujuan', t.id)}
                  >
                    {t.label}
                  </span>
                ))}
                {options.tujuan.length === 0 && <span className="muted">Belum ada data tujuan.</span>}
              </div>
            </div>

            <div className="checkbox">
              <input
                id="part-active"
                type="checkbox"
                checked={editing.data.active !== false}
                onChange={(e) => setEditing((s) => ({ ...s, data: { ...s.data, active: e.target.checked } }))}
              />
              <label htmlFor="part-active" style={{ margin: 0 }}>Aktif / bisa direkomendasikan</label>
            </div>

            <div className="modal-actions">
              <button className="btn btn-light" onClick={() => setEditing(null)}>Batal</button>
              <button className="btn btn-green" onClick={save} disabled={saving}>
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
