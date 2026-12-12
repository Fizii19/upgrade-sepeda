'use client';

import { useEffect } from 'react';
import { SB_URL, SB_KEY } from '@/lib/config';

export default function AdminPage() {
  useEffect(() => {
    let DB = { keluhan: [], tujuan: [], budget: [], rekomendasi: [] };
    let editingRekId = null;
    let TOKEN = null;
    try { TOKEN = sessionStorage.getItem('sb_token'); } catch (e) {}

    const $ = (id) => document.getElementById(id);
    const escHtml = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

    function showAlert(msg, ok = true) {
      const el = $('alertBox');
      el.textContent = (ok ? '✓ ' : '✕ ') + msg;
      el.className = 'alert show ' + (ok ? 'alert-ok' : 'alert-err');
      setTimeout(() => { el.className = 'alert'; }, 3000);
    }

    async function loadData() {
      try {
        const r = await fetch(SB_URL + '/rest/v1/site_data?id=eq.1&select=data', { headers: { apikey: SB_KEY } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        DB = (await r.json())[0].data;
      } catch (e) {
        DB = { keluhan: [], tujuan: [], budget: [], rekomendasi: [] };
        alert('Gagal memuat data dari Supabase: ' + e.message);
      }
      refreshAll();
    }

    function refreshAll() { renderDashboard(); renderRekomendasi(); renderKeluhan(); renderTujuan(); renderBudget(); updateRawJson(); }

    window.__adminShowTab = function(id, el) {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.sbar-item').forEach(s => s.classList.remove('active'));
      document.getElementById('tab-' + id).classList.add('active');
      if (el) el.classList.add('active');
    };

    function renderDashboard() {
      const r = DB.rekomendasi || [];
      const totalProd = r.reduce((a, x) => a + (x.produk || []).length, 0);
      const activeLinks = r.reduce((a, x) => a + (x.produk || []).filter(p => p.link_affiliate && !p.link_affiliate.includes('YOUR-LINK')).length, 0);
      $('st-rekom').textContent = r.length;
      $('st-prod').textContent = totalProd;
      $('st-link').textContent = activeLinks;
      let html = '';
      r.forEach(rk => {
        (rk.produk || []).forEach(p => {
          const active = p.link_affiliate && !p.link_affiliate.includes('YOUR-LINK') && p.link_affiliate.length > 10;
          html += '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #f5f5f5">' +
            '<span style="font-size:14px">' + (active ? '✅' : '⚠️') + '</span>' +
            '<div style="flex:1">' +
              '<div style="font-size:12px;font-weight:600">' + escHtml(rk.nama_part) + ' → ' + escHtml(p.nama) + '</div>' +
              '<div style="font-size:11px;color:var(--text3)">' + (active ? escHtml(p.link_affiliate.substring(0, 50)) + '...' : 'Link belum diisi') + '</div>' +
            '</div>' +
            '<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:' + (active ? '#dcfce7' : '#fee2e2') + ';color:' + (active ? '#16a34a' : '#dc2626') + ';font-weight:700">' + escHtml(p.toko || '') + '</span>' +
          '</div>';
        });
      });
      $('linkStatusList').innerHTML = html || '<div class="empty"><div class="empty-icon">🔗</div>Belum ada produk</div>';
    }

    function renderRekomendasi() {
      const r = DB.rekomendasi || [];
      if (!r.length) { $('rekomendasiList').innerHTML = '<div class="empty"><div class="empty-icon">📦</div>Belum ada rekomendasi. Klik "+ Tambah Rekomendasi"</div>'; return; }
      $('rekomendasiList').innerHTML = r.map((rk, ri) => {
        const prods = (rk.produk || []).map((p, pi) => {
          const tokoBtns = ['Shopee','TikTok Shop','Tokopedia'].map(t => {
            const cls = t.toLowerCase().replace(' ','');
            const on = p.toko === t ? 'on' : '';
            return '<span class="toko-opt ' + cls + ' ' + on + '" onclick="window.__adminSetToko(' + ri + ',' + pi + ',\'' + t + '\',this)">' + t + '</span>';
          }).join('');
          return '<div style="background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:10px 12px;margin-bottom:8px">' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
              '<div class="fg"><label>Nama Produk</label><input value="' + escHtml(p.nama) + '" onchange="window.__adminSetProd(' + ri + ',' + pi + ',\'nama\',this.value)"/></div>' +
              '<div class="fg"><label>Harga (angka)</label><input type="number" value="' + (Number(p.harga)||0) + '" onchange="window.__adminSetProd(' + ri + ',' + pi + ',\'harga\',+this.value)"/></div>' +
              '<div class="fg" style="grid-column:1/-1"><label>🔗 Link Affiliate (Shopee / TikTok Shop / Tokopedia)</label><input value="' + escHtml(p.link_affiliate || '') + '" placeholder="https://shopee.co.id/..." onchange="window.__adminSetProd(' + ri + ',' + pi + ',\'link_affiliate\',this.value)" style="font-size:12px"/></div>' +
              '<div class="fg"><label>Foto URL (opsional)</label><input value="' + escHtml(p.foto_url || '') + '" placeholder="https://..." onchange="window.__adminSetProd(' + ri + ',' + pi + ',\'foto_url\',this.value)"/></div>' +
              '<div class="fg"><label>Toko</label><div class="toko-opts">' + tokoBtns + '</div></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:flex-end;margin-top:6px">' +
              '<button class="btn btn-sm" style="background:#fee2e2;color:#dc2626;border:none" onclick="window.__adminDeleteProd(' + ri + ',' + pi + ')">🗑 Hapus produk</button>' +
            '</div>' +
          '</div>';
        }).join('');

        return '<div class="rk-card">' +
          '<div class="rk-hdr" onclick="window.__adminToggleRk(' + ri + ')">' +
            '<span class="rk-id">' + escHtml(rk.id) + '</span>' +
            '<span class="rk-name">' + escHtml(rk.nama_part) + '</span>' +
            '<span class="rk-prodcount">' + (rk.produk || []).length + ' produk</span>' +
            '<div class="rk-actions" onclick="event.stopPropagation()">' +
              '<button class="btn btn-outline btn-sm" onclick="window.__adminEditRekom(' + ri + ')">✏️ Edit</button>' +
              '<button class="btn btn-sm" style="background:#fee2e2;color:#dc2626;border:none" onclick="window.__adminDeleteRekom(' + ri + ')">🗑</button>' +
            '</div>' +
          '</div>' +
          '<div class="rk-body" id="rk-body-' + ri + '">' +
            '<div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.6">' + escHtml(rk.alasan || '') + '</div>' +
            '<div style="display:flex;gap:12px;margin-bottom:12px;font-size:11px;flex-wrap:wrap">' +
              '<div><b>Impact:</b> <span style="color:var(--green)">' + escHtml(rk.impact || '') + '</span></div>' +
              '<div><b>Keluhan:</b> ' + (rk.trigger_keluhan || []).map(escHtml).join(', ') + '</div>' +
              '<div><b>Tujuan:</b> ' + (rk.trigger_tujuan || []).map(escHtml).join(', ') + '</div>' +
            '</div>' +
            '<div style="font-size:12px;font-weight:700;margin-bottom:8px">Produk (' + (rk.produk || []).length + '):</div>' +
            prods +
            '<button class="btn-addprod" onclick="window.__adminAddProd(' + ri + ')">+ Tambah Produk</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    window.__adminToggleRk = (i) => { const el = document.getElementById('rk-body-' + i); if (el) el.classList.toggle('open'); };
    window.__adminSetProd = (ri, pi, field, val) => { DB.rekomendasi[ri].produk[pi][field] = val; };
    window.__adminSetToko = (ri, pi, toko, el) => {
      DB.rekomendasi[ri].produk[pi].toko = toko;
      el.closest('.toko-opts').querySelectorAll('.toko-opt').forEach(e => e.classList.remove('on'));
      el.classList.add('on');
    };
    window.__adminAddProd = (ri) => {
      if (!DB.rekomendasi[ri].produk) DB.rekomendasi[ri].produk = [];
      DB.rekomendasi[ri].produk.push({ id: 'p' + Date.now(), nama: 'Nama Produk Baru', harga: 0, toko: 'Shopee', link_affiliate: '', foto_url: '' });
      renderRekomendasi();
      const body = document.getElementById('rk-body-' + ri); if (body) body.classList.add('open');
    };
    window.__adminDeleteProd = (ri, pi) => { if (!confirm('Hapus produk ini?')) return; DB.rekomendasi[ri].produk.splice(pi, 1); renderRekomendasi(); const body = document.getElementById('rk-body-' + ri); if (body) body.classList.add('open'); };
    window.__adminDeleteRekom = (ri) => { if (!confirm('Hapus rekomendasi "' + DB.rekomendasi[ri].nama_part + '"?')) return; DB.rekomendasi.splice(ri, 1); renderRekomendasi(); renderDashboard(); };

    function renderModalTags(selK = [], selT = []) {
      $('rm-keluhan-tags').innerHTML = (DB.keluhan || []).map(k => '<span class="tag ' + (selK.includes(k.id) ? 'on' : '') + '" onclick="this.classList.toggle(\'on\')" data-id="' + escHtml(k.id) + '">' + escHtml(k.label) + '</span>').join('');
      $('rm-tujuan-tags').innerHTML = (DB.tujuan || []).map(t => '<span class="tag ' + (selT.includes(t.id) ? 'on' : '') + '" onclick="this.classList.toggle(\'on\')" data-id="' + escHtml(t.id) + '">' + escHtml(t.label) + '</span>').join('');
    }

    window.__adminShowAddRekom = () => {
      editingRekId = null;
      $('rekModalTitle').textContent = 'Tambah Rekomendasi';
      $('rm-id').value = ''; $('rm-id').disabled = false;
      $('rm-nama').value = ''; $('rm-alasan').value = ''; $('rm-impact').value = '';
      renderModalTags(); $('rekModal').classList.add('show');
    };
    window.__adminEditRekom = (ri) => {
      const rk = DB.rekomendasi[ri]; editingRekId = ri;
      $('rekModalTitle').textContent = 'Edit Rekomendasi';
      $('rm-id').value = rk.id; $('rm-id').disabled = true;
      $('rm-nama').value = rk.nama_part; $('rm-alasan').value = rk.alasan || ''; $('rm-impact').value = rk.impact || '';
      renderModalTags(rk.trigger_keluhan || [], rk.trigger_tujuan || []); $('rekModal').classList.add('show');
    };
    window.__adminSaveRekom = () => {
      const id = $('rm-id').value.trim().replace(/\s+/g, '_').toLowerCase();
      const nama = $('rm-nama').value.trim();
      const alasan = $('rm-alasan').value.trim();
      const impact = $('rm-impact').value.trim();
      const trigK = [...document.querySelectorAll('#rm-keluhan-tags .tag.on')].map(t => t.dataset.id);
      const trigT = [...document.querySelectorAll('#rm-tujuan-tags .tag.on')].map(t => t.dataset.id);
      if (!id || !nama) { showAlert('ID dan Nama wajib diisi', false); return; }
      if (editingRekId !== null) {
        DB.rekomendasi[editingRekId] = { ...DB.rekomendasi[editingRekId], nama_part: nama, alasan, impact, trigger_keluhan: trigK, trigger_tujuan: trigT };
      } else {
        if (DB.rekomendasi.some(r => r.id === id)) { showAlert('ID sudah ada, gunakan ID lain', false); return; }
        DB.rekomendasi.push({ id, nama_part: nama, alasan, impact, trigger_keluhan: trigK, trigger_tujuan: trigT, produk: [] });
      }
      window.__adminCloseModal('rekModal'); renderRekomendasi(); renderDashboard();
    };

    function renderSimpleList(containerId, arr, type) {
      const container = $(containerId);
      if (!arr || !arr.length) { container.innerHTML = '<div class="empty"><div class="empty-icon">📄</div>Kosong</div>'; return; }
      container.innerHTML = arr.map((item, i) => {
        const descField = item.desc !== undefined
          ? '<div class="fg"><label>Deskripsi</label><input value="' + escHtml(item.desc || '') + '" onchange="window.__adminSetItem(\'' + type + '\',' + i + ',\'desc\',this.value)"/></div>'
          : '<div class="fg"><label>ID</label><input value="' + escHtml(item.id || '') + '" disabled style="background:#f5f5f5;color:var(--text3)"/></div>';
        return '<div class="scard" style="margin-bottom:10px"><div class="scard-body">' +
          '<div style="display:grid;grid-template-columns:60px 1fr 1fr 36px;gap:8px;align-items:end">' +
            '<div class="fg"><label>Icon</label><input value="' + escHtml(item.icon || '') + '" onchange="window.__adminSetItem(\'' + type + '\',' + i + ',\'icon\',this.value)" style="font-size:18px"/></div>' +
            '<div class="fg"><label>Label</label><input value="' + escHtml(item.label || '') + '" onchange="window.__adminSetItem(\'' + type + '\',' + i + ',\'label\',this.value)"/></div>' +
            descField +
            '<button onclick="window.__adminDeleteItem(\'' + type + '\',' + i + ')" style="background:#fee2e2;color:#dc2626;border:none;border-radius:6px;padding:8px;cursor:pointer;font-size:14px;height:38px">🗑</button>' +
          '</div></div></div>';
      }).join('');
    }
    window.__adminSetItem = (type, i, field, val) => { DB[type][i][field] = val; };
    window.__adminDeleteItem = (type, i) => { if (!confirm('Hapus item ini?')) return; DB[type].splice(i, 1); if (type==='keluhan') renderKeluhan(); else if (type==='tujuan') renderTujuan(); else renderBudget(); };
    function renderKeluhan() { renderSimpleList('keluhanList', DB.keluhan, 'keluhan'); }
    function renderTujuan() { renderSimpleList('tujuanList', DB.tujuan, 'tujuan'); }
    function renderBudget() { renderSimpleList('budgetList', DB.budget, 'budget'); }

    function updateRawJson() { $('rawJsonTa').value = JSON.stringify(DB, null, 2); }
    window.__adminApplyRawJson = () => { try { DB = JSON.parse($('rawJsonTa').value); refreshAll(); showAlert('JSON berhasil di-apply!'); } catch (e) { showAlert('JSON tidak valid: ' + e.message, false); } };
    window.__adminCopyJson = () => { navigator.clipboard.writeText($('rawJsonTa').value); showAlert('JSON disalin ke clipboard!'); };

    function showLogin(msg) { $('loginErr').textContent = msg || ''; $('loginModal').classList.add('show'); }
    window.__adminDoLogin = async () => {
      const email = $('lg-email').value.trim();
      const password = $('lg-pass').value;
      const r = await fetch(SB_URL + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const j = await r.json();
      if (!r.ok) { $('loginErr').textContent = 'Login gagal: email/password salah'; return; }
      TOKEN = j.access_token; try { sessionStorage.setItem('sb_token', TOKEN); } catch (e) {} $('loginModal').classList.remove('show'); window.__adminSaveData();
    };

    window.__adminSaveData = async () => {
      updateRawJson();
      if (!TOKEN) { showLogin(); return; }
      const r = await fetch(SB_URL + '/rest/v1/site_data?id=eq.1', {
        method: 'PATCH',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ data: DB, updated_at: new Date().toISOString() })
      });
      if (r.status === 401) { TOKEN = null; try { sessionStorage.removeItem('sb_token'); } catch (e) {} showLogin('Sesi habis, login lagi'); return; }
      const rows = r.ok ? await r.json() : [];
      if (!r.ok || !rows.length) { showAlert('Gagal menyimpan (cek email admin di policy SQL)', false); return; }
      showAlert('Tersimpan! Website langsung terupdate.');
    };

    window.__adminCloseModal = (id) => $(id).classList.remove('show');
    document.querySelectorAll('.modal-bg').forEach(mb => { mb.addEventListener('click', e => { if (e.target === mb) mb.classList.remove('show'); }); });

    loadData();
    return () => { Object.keys(window).filter(k => k.startsWith('__admin')).forEach(k => { try { delete window[k]; } catch(e) { window[k] = undefined; } }); };
  }, []);

  return (
    <>
      <style>{adminCss}</style>
      <div className="hdr">
        <div className="logo">Upgrade<span>Sepeda</span> <span style={{fontSize:11,color:'#666',fontWeight:400}}>— Admin Panel</span></div>
        <div className="hdr-actions">
          <button className="btn btn-outline" onClick={() => window.open('/', '_blank')}>↗ Lihat Website</button>
          <button className="btn btn-green" onClick={() => window.__adminSaveData && window.__adminSaveData()}>💾 Simpan Semua</button>
        </div>
      </div>
      <div className="layout">
        <div className="sidebar">
          <div className="sbar-title">MENU</div>
          <div className="sbar-item active" onClick={(e) => window.__adminShowTab && window.__adminShowTab('dashboard', e.currentTarget)}><span className="ico">📊</span>Dashboard</div>
          <div className="sbar-item" onClick={(e) => window.__adminShowTab && window.__adminShowTab('rekomendasi', e.currentTarget)}><span className="ico">🔧</span>Rekomendasi</div>
          <div className="sbar-item" onClick={(e) => window.__adminShowTab && window.__adminShowTab('keluhan', e.currentTarget)}><span className="ico">😣</span>Keluhan</div>
          <div className="sbar-item" onClick={(e) => window.__adminShowTab && window.__adminShowTab('tujuan', e.currentTarget)}><span className="ico">🎯</span>Tujuan</div>
          <div className="sbar-item" onClick={(e) => window.__adminShowTab && window.__adminShowTab('budget', e.currentTarget)}><span className="ico">💰</span>Budget</div>
          <div className="sbar-item" onClick={(e) => window.__adminShowTab && window.__adminShowTab('json', e.currentTarget)}><span className="ico">{'{ }'}</span>Raw JSON</div>
        </div>
        <div className="content">
          <div id="alertBox" className="alert"></div>
          <div className="tab active" id="tab-dashboard">
            <h2 style={{marginBottom:16,fontSize:18}}>Dashboard</h2>
            <div className="stat-row">
              <div className="stat"><div className="stat-n" id="st-rekom">0</div><div className="stat-l">Rekomendasi</div></div>
              <div className="stat"><div className="stat-n" id="st-prod">0</div><div className="stat-l">Total Produk</div></div>
              <div className="stat"><div className="stat-n" id="st-link">0</div><div className="stat-l">Link Aktif</div></div>
            </div>
            <div className="help-box"><b>💡 Cara pasang affiliate link:</b><br/>1. Cari produk di Shopee / TikTok Shop / Tokopedia<br/>2. Copy link affiliate kamu (dari program affiliate atau link biasa)<br/>3. Pergi ke menu <b>Rekomendasi</b> → pilih kategori → edit produk<br/>4. Paste link di kolom <b>Link Affiliate</b> → klik <b>Simpan Semua</b></div>
            <div className="scard"><div className="scard-hdr"><div className="scard-title">Status Link Affiliate</div></div><div className="scard-body" id="linkStatusList"></div></div>
          </div>
          <div className="tab" id="tab-rekomendasi">
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:16}}>
              <h2 style={{fontSize:18}}>Rekomendasi Upgrade</h2>
              <button className="btn btn-green" onClick={() => window.__adminShowAddRekom && window.__adminShowAddRekom()}>+ Tambah Rekomendasi</button>
            </div>
            <div id="rekomendasiList"></div>
          </div>
          <div className="tab" id="tab-keluhan"><h2 style={{marginBottom:16,fontSize:18}}>Daftar Keluhan</h2><div className="help-box">Keluhan adalah pilihan yang ditampilkan di langkah 2 quiz. Ubah label & deskripsinya sesuai kebutuhan.</div><div id="keluhanList"></div></div>
          <div className="tab" id="tab-tujuan"><h2 style={{marginBottom:16,fontSize:18}}>Daftar Tujuan Riding</h2><div id="tujuanList"></div></div>
          <div className="tab" id="tab-budget"><h2 style={{marginBottom:16,fontSize:18}}>Range Budget</h2><div id="budgetList"></div></div>
          <div className="tab" id="tab-json">
            <h2 style={{marginBottom:16,fontSize:18}}>Raw JSON Data</h2>
            <div className="help-box">View & edit langsung data JSON. <b>Hati-hati</b> — format JSON harus valid sebelum simpan.</div>
            <div className="scard">
              <div className="scard-hdr"><div className="scard-title">data.json</div><div style={{display:'flex',gap:8}}><button className="btn btn-outline btn-sm" onClick={() => window.__adminCopyJson && window.__adminCopyJson()}>📋 Copy</button><button className="btn btn-green btn-sm" onClick={() => window.__adminApplyRawJson && window.__adminApplyRawJson()}>✓ Apply</button></div></div>
              <div className="scard-body"><textarea id="rawJsonTa" style={{width:'100%',height:400,fontFamily:'monospace',fontSize:11,padding:10,border:'1.5px solid var(--border)',borderRadius:8,background:'#1a1a1a',color:'#a8ff78',outline:'none',resize:'vertical'}}></textarea></div>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-bg" id="loginModal">
        <div className="modal">
          <div className="modal-title">Login Admin</div>
          <div className="form-row one"><div className="fg"><label>Email</label><input id="lg-email" type="email"/></div></div>
          <div className="form-row one"><div className="fg"><label>Password</label><input id="lg-pass" type="password" onKeyDown={(e)=>{ if(e.key==='Enter') window.__adminDoLogin && window.__adminDoLogin(); }}/></div></div>
          <div id="loginErr" style={{color:'#dc2626',fontSize:12,marginBottom:10}}></div>
          <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
            <button className="btn btn-outline" style={{color:'#555',borderColor:'#ccc'}} onClick={()=>window.__adminCloseModal && window.__adminCloseModal('loginModal')}>Batal</button>
            <button className="btn btn-green" onClick={()=>window.__adminDoLogin && window.__adminDoLogin()}>Login & Simpan</button>
          </div>
        </div>
      </div>
      <div className="modal-bg" id="rekModal">
        <div className="modal">
          <div className="modal-title" id="rekModalTitle">Tambah Rekomendasi</div>
          <div className="form-row one"><div className="fg"><label>ID (unik, huruf kecil & underscore)</label><input id="rm-id" placeholder="cth: ban_slick, sadel_ergonomis"/><span className="hint">Tidak bisa diubah setelah dibuat</span></div></div>
          <div className="form-row one"><div className="fg"><label>Nama Part / Upgrade</label><input id="rm-nama" placeholder="cth: Ban Slick / Semi-Slick"/></div></div>
          <div className="form-row one"><div className="fg"><label>Alasan rekomendasi</label><textarea id="rm-alasan" placeholder="Jelaskan kenapa upgrade ini perlu..."></textarea></div></div>
          <div className="form-row one"><div className="fg"><label>Impact / manfaat</label><input id="rm-impact" placeholder="cth: +30% kecepatan, -40% getaran"/></div></div>
          <div className="fg" style={{marginBottom:12}}><label>Trigger Keluhan (bisa pilih lebih dari 1)</label><div className="tags-wrap" id="rm-keluhan-tags"></div></div>
          <div className="fg" style={{marginBottom:16}}><label>Trigger Tujuan (bisa pilih lebih dari 1)</label><div className="tags-wrap" id="rm-tujuan-tags"></div></div>
          <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
            <button className="btn btn-outline" onClick={()=>window.__adminCloseModal && window.__adminCloseModal('rekModal')}>Batal</button>
            <button className="btn btn-green" onClick={()=>window.__adminSaveRekom && window.__adminSaveRekom()}>Simpan</button>
          </div>
        </div>
      </div>
    </>
  );
}

const adminCss = `
:root{--green:#16a34a;--green-light:#f0fdf4;--green-mid:#dcfce7;--red:#dc2626;--red-light:#fef2f2;--text:#111;--text2:#555;--text3:#999;--border:#e5e7eb;--bg:#f9fafb;--white:#fff;--radius:10px;--shadow:0 1px 8px rgba(0,0,0,0.07)}
body{background:var(--bg);color:var(--text);font-size:14px}
.hdr{background:#111;padding:14px 20px;display:flex;align-items:center;justify-content:space-between}
.logo{color:#fff;font-size:16px;font-weight:800}.logo span{color:#4ade80}
.hdr-actions{display:flex;gap:8px;align-items:center}
.btn{padding:7px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;border:none;font-family:inherit;transition:all .15s}
.btn-green{background:var(--green);color:#fff}.btn-green:hover{background:#15803d}
.btn-outline{background:transparent;color:#ccc;border:1px solid #444}.btn-outline:hover{color:#fff;border-color:#888}
.btn-sm{padding:5px 10px;font-size:11px}
.layout{display:flex;min-height:calc(100vh - 52px)}
.sidebar{width:220px;background:var(--white);border-right:1px solid var(--border);padding:16px 0;flex-shrink:0}
.sbar-title{font-size:10px;font-weight:700;color:var(--text3);letter-spacing:.8px;padding:0 16px 8px}
.sbar-item{display:flex;align-items:center;gap:8px;padding:9px 16px;cursor:pointer;font-size:13px;color:var(--text2);border-left:3px solid transparent;transition:all .15s}
.sbar-item:hover{background:var(--bg);color:var(--text)}
.sbar-item.active{background:var(--green-light);color:var(--green);border-left-color:var(--green);font-weight:600}
.sbar-item .ico{font-size:16px;width:20px;text-align:center}
.content{flex:1;padding:24px;overflow-y:auto;max-width:900px}
.tab{display:none}.tab.active{display:block}
.scard{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);margin-bottom:16px;overflow:hidden;box-shadow:var(--shadow)}
.scard-hdr{padding:12px 16px;background:#fafafa;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between}
.scard-title{font-size:14px;font-weight:700}
.scard-body{padding:16px}
.form-row{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}
.form-row.one{grid-template-columns:1fr}
.fg{display:flex;flex-direction:column;gap:4px}
.fg label{font-size:11px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.4px}
.fg input,.fg select,.fg textarea{padding:9px 11px;border:1.5px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;color:var(--text);background:var(--white);outline:none;transition:border-color .15s;width:100%}
.fg input:focus,.fg select:focus,.fg textarea:focus{border-color:var(--green)}
.fg textarea{resize:vertical;min-height:70px}
.fg .hint{font-size:10px;color:var(--text3);margin-top:1px}
.tags-wrap{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.tag{padding:3px 10px;border-radius:20px;font-size:11px;font-weight:600;cursor:pointer;border:1.5px solid var(--border);color:var(--text2);background:var(--white);transition:all .15s;user-select:none}
.tag:hover{border-color:var(--green)}.tag.on{border-color:var(--green);background:var(--green-light);color:var(--green)}
.btn-addprod{background:var(--green-light);color:var(--green);border:1.5px dashed #86efac;border-radius:8px;padding:8px;width:100%;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;margin-top:6px;transition:all .15s}
.btn-addprod:hover{background:var(--green-mid)}
.toko-opts{display:flex;gap:6px;flex-wrap:wrap}
.toko-opt{padding:4px 12px;border-radius:20px;border:1.5px solid var(--border);font-size:11px;font-weight:700;cursor:pointer;transition:all .15s;user-select:none;background:var(--white);color:var(--text2)}
.toko-opt:hover,.toko-opt.on{border-color:transparent;color:#fff}
.toko-opt.shopee.on,.toko-opt.shopee:hover{background:#ee4d2d}
.toko-opt.tokopedia.on,.toko-opt.tokopedia:hover{background:#03ac0e}
.toko-opt.tiktok.on,.toko-opt.tiktok:hover{background:#010101}
.rk-card{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);margin-bottom:12px;box-shadow:var(--shadow);overflow:hidden}
.rk-hdr{display:flex;align-items:center;gap:10px;padding:11px 14px;background:#fafafa;border-bottom:1px solid #f0f0f0;cursor:pointer}
.rk-hdr:hover{background:#f5f5f5}
.rk-id{font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;background:#e5e7eb;color:#555;font-family:monospace}
.rk-name{font-weight:700;font-size:13px;flex:1}
.rk-prodcount{font-size:11px;color:var(--text3)}
.rk-actions{display:flex;gap:6px;margin-left:auto}
.rk-body{display:none;padding:14px;border-top:1px solid #f5f5f5}
.rk-body.open{display:block}
.alert{padding:11px 14px;border-radius:8px;font-size:13px;margin-bottom:14px;display:none;align-items:center;gap:8px}
.alert.show{display:flex}
.alert-ok{background:var(--green-mid);color:var(--green);border:1px solid #86efac}
.alert-err{background:var(--red-light);color:var(--red);border:1px solid #fca5a5}
.modal-bg{display:none;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:200;align-items:center;justify-content:center}
.modal-bg.show{display:flex}
.modal{background:var(--white);border-radius:14px;padding:22px;width:90%;max-width:420px;max-height:85vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.25)}
.modal-title{font-size:16px;font-weight:800;margin-bottom:16px}
.stat-row{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px}
.stat{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);padding:14px;text-align:center;box-shadow:var(--shadow)}
.stat-n{font-size:28px;font-weight:800;color:var(--green)}
.stat-l{font-size:11px;color:var(--text2);margin-top:3px}
.empty{text-align:center;padding:36px;color:var(--text3)}
.empty-icon{font-size:36px;margin-bottom:8px}
.help-box{background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 14px;font-size:12px;color:#92400e;line-height:1.6;margin-bottom:16px}
.help-box b{color:#78350f}
@media (max-width: 800px){.layout{flex-direction:column}.sidebar{width:100%;display:flex;overflow-x:auto;padding:8px}.sbar-title{display:none}.sbar-item{border-left:none;border-bottom:3px solid transparent;white-space:nowrap}.sbar-item.active{border-left:none;border-bottom-color:var(--green)}.content{padding:14px}.stat-row{grid-template-columns:1fr}}
`;