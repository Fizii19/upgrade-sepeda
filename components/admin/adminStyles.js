export const adminStyles = `
:root{--green:#16a34a;--green-light:#f0fdf4;--green-mid:#dcfce7;--red:#dc2626;--red-light:#fef2f2;--text:#111;--text2:#555;--text3:#999;--border:#e5e7eb;--bg:#f7f8fa;--white:#fff;--radius:10px;--shadow:0 1px 8px rgba(0,0,0,.06)}
body{background:var(--bg);color:var(--text);font-size:14px}
.adm-top{background:#111;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;position:sticky;top:0;z-index:80}
.adm-logo{color:#fff;font-size:16px;font-weight:800;display:flex;align-items:center;gap:8px;text-decoration:none}
.adm-logo span{color:#4ade80}
.adm-top-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.adm-user{font-size:12px;color:#aaa;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-layout{display:flex;min-height:calc(100vh - 52px)}
.adm-side{width:220px;background:var(--white);border-right:1px solid var(--border);padding:14px 0;flex-shrink:0}
.adm-tab{display:flex;align-items:center;gap:9px;padding:10px 16px;cursor:pointer;font-size:13px;color:var(--text2);border-left:3px solid transparent;transition:all .15s;background:none;border-top:none;border-right:none;border-bottom:none;width:100%;text-align:left;font-family:inherit}
.adm-tab:hover{background:var(--bg);color:var(--text)}
.adm-tab.active{background:var(--green-light);color:var(--green);border-left-color:var(--green);font-weight:600}
.adm-main{flex:1;padding:22px;min-width:0;max-width:1080px}
.adm-h1{font-size:20px;font-weight:800;margin-bottom:4px}
.adm-sub{font-size:12px;color:var(--text3);margin-bottom:18px}
.btn{padding:8px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;border:none;font-family:inherit;transition:all .15s;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.btn-green{background:var(--green);color:#fff}.btn-green:hover{background:#15803d}
.btn-outline{background:transparent;color:#bbb;border:1px solid #444}.btn-outline:hover{color:#fff;border-color:#888}
.btn-light{background:#fff;color:var(--text2);border:1.5px solid var(--border)}.btn-light:hover{border-color:#bbb;color:var(--text)}
.btn-danger{background:var(--red-light);color:var(--red);border:none}.btn-danger:hover{background:#fee2e2}
.btn-sm{padding:5px 10px;font-size:11px}
.btn:disabled{opacity:.5;cursor:not-allowed}
.card{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);margin-bottom:16px;overflow:hidden;box-shadow:var(--shadow)}
.card-hdr{padding:12px 16px;background:#fafafa;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.card-title{font-size:14px;font-weight:700;display:flex;align-items:center;gap:7px}
.card-body{padding:16px}
.stat-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-bottom:18px}
.stat{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);padding:14px;text-align:center;box-shadow:var(--shadow)}
.stat-n{font-size:26px;font-weight:800;color:var(--green)}
.stat-l{font-size:11px;color:var(--text2);margin-top:3px}
.help-box{background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:12px 14px;font-size:12px;color:#92400e;line-height:1.6;margin-bottom:16px}
.help-box b{color:#78350f}
.toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
.toolbar input,.toolbar select{padding:8px 11px;border:1.5px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;outline:none;background:#fff;color:var(--text)}
.toolbar input:focus,.toolbar select:focus{border-color:var(--green)}
.grow{flex:1;min-width:160px}
.table-wrap{overflow-x:auto;border:1px solid var(--border);border-radius:var(--radius);background:#fff}
.adm-table{width:100%;border-collapse:collapse;font-size:12px;min-width:560px}
.adm-table th{text-align:left;padding:10px 12px;background:#fafafa;border-bottom:1px solid var(--border);font-size:10px;text-transform:uppercase;letter-spacing:.4px;color:var(--text3);white-space:nowrap}
.adm-table td{padding:10px 12px;border-bottom:1px solid #f3f3f3;vertical-align:middle}
.adm-table tr:last-child td{border-bottom:none}
.adm-table tr:hover td{background:#fafafa}
.thumb{width:52px;height:40px;border-radius:6px;object-fit:cover;background:#f3f4f6;border:1px solid var(--border)}
.thumb-lg{width:100%;height:160px;border-radius:8px;object-fit:contain;background:#f9fafb;border:1px solid var(--border)}
.pill{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;padding:3px 8px;border-radius:20px;background:var(--green-mid);color:var(--green)}
.pill.off{background:#f3f4f6;color:#999}
.pill.red{background:var(--red-light);color:var(--red)}
.muted{color:var(--text3);font-size:11px}
.empty{text-align:center;padding:32px;color:var(--text3);font-size:13px}
.alert{padding:10px 14px;border-radius:8px;font-size:13px;margin-bottom:14px;display:flex;align-items:center;gap:8px}
.alert-ok{background:var(--green-mid);color:var(--green);border:1px solid #86efac}
.alert-err{background:var(--red-light);color:var(--red);border:1px solid #fca5a5}
.form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px}
.form-grid.one{grid-template-columns:1fr}
.fg{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
.fg label{font-size:10px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:.4px}
.fg input,.fg select,.fg textarea{padding:9px 11px;border:1.5px solid var(--border);border-radius:8px;font-size:13px;font-family:inherit;color:var(--text);background:#fff;outline:none;transition:border-color .15s;width:100%}
.fg input:focus,.fg select:focus,.fg textarea:focus{border-color:var(--green)}
.fg textarea{resize:vertical;min-height:70px}
.fg input:disabled{background:#f5f5f5;color:var(--text3)}
.checkbox{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text2);margin:6px 0}
.checkbox input{width:16px;height:16px;accent-color:var(--green)}
.tags-wrap{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.tag{padding:4px 11px;border-radius:20px;font-size:11px;font-weight:600;cursor:pointer;border:1.5px solid var(--border);color:var(--text2);background:#fff;transition:all .15s;user-select:none}
.tag:hover{border-color:var(--green)}
.tag.on{border-color:var(--green);background:var(--green-light);color:var(--green)}
.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:200;display:flex;align-items:center;justify-content:center;padding:16px}
.modal{background:#fff;border-radius:14px;padding:20px;width:100%;max-width:640px;max-height:88vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.25)}
.modal.narrow{max-width:460px}
.modal-title{font-size:17px;font-weight:800;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.modal-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:8px;flex-wrap:wrap}
.product-cell{display:flex;align-items:center;gap:10px;min-width:180px}
.product-cell .nama{font-weight:600;font-size:12px;line-height:1.35}
.preview-box{display:flex;gap:10px;align-items:flex-start;margin-top:6px}
.preview-box .thumb-lg{width:120px;height:90px;flex-shrink:0}
.link-preview{font-size:11px;color:var(--green);word-break:break-all}
.toast{position:fixed;right:18px;bottom:18px;z-index:300;background:#111;color:#fff;padding:11px 16px;border-radius:10px;font-size:13px;box-shadow:0 10px 30px rgba(0,0,0,.25);display:flex;align-items:center;gap:8px}
.toast.err{background:#7f1d1d}
.toko-opt{padding:4px 12px;border-radius:20px;border:1.5px solid var(--border);font-size:11px;font-weight:700;cursor:pointer;transition:all .15s;user-select:none;background:#fff;color:var(--text2)}
.toko-opt.on.shopee,.toko-opt:hover.shopee{background:#ee4d2d;border-color:transparent;color:#fff}
.toko-opt.on.tokopedia,.toko-opt:hover.tokopedia{background:#03ac0e;border-color:transparent;color:#fff}
.toko-opt.on.tiktok,.toko-opt:hover.tiktok{background:#010101;border-color:transparent;color:#fff}
.toko-opts{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.spin{animation:admspin 1s linear infinite}
@keyframes admspin{to{transform:rotate(360deg)}}
@media (max-width:820px){
  .adm-layout{flex-direction:column}
  .adm-side{width:100%;display:flex;overflow-x:auto;padding:6px;border-right:none;border-bottom:1px solid var(--border)}
  .adm-tab{border-left:none;border-bottom:3px solid transparent;white-space:nowrap;width:auto;padding:9px 12px}
  .adm-tab.active{border-left:none;border-bottom-color:var(--green)}
  .adm-main{padding:14px}
  .form-grid{grid-template-columns:1fr}
}
`;
