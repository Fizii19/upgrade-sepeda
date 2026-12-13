export const quizStyles = `
:root {
  --green: #16a34a;
  --green-light: #f0fdf4;
  --green-mid: #dcfce7;
  --green-dark: #14532d;
  --red: #e53935;
  --text: #111;
  --text2: #555;
  --text3: #999;
  --border: #e8e8e8;
  --bg: #f7f8fa;
  --white: #fff;
  --radius: 12px;
  --shadow: 0 2px 12px rgba(0,0,0,0.07);
}
body{background:var(--bg);color:var(--text)}
.hdr{background:var(--white);border-bottom:1px solid var(--border);padding:12px 20px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100;box-shadow:var(--shadow)}
.logo{font-size:17px;font-weight:800;color:var(--text);text-decoration:none}
.logo span{color:var(--green)}
.hdr-sub{font-size:11px;color:var(--text3);margin-top:1px}
.hero{background:linear-gradient(135deg,#f0fdf4 0%,#e0f2fe 100%);padding:36px 20px 32px;text-align:center;border-bottom:1px solid var(--border)}
.hero h1{font-size:26px;font-weight:800;line-height:1.25;color:var(--text);margin-bottom:10px}
.hero h1 span{color:var(--green)}
.hero p{font-size:14px;color:var(--text2);max-width:560px;margin:0 auto 20px;line-height:1.6}
.hero-badges{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.badge{background:var(--white);border:1px solid var(--border);border-radius:20px;padding:5px 12px;font-size:11px;color:var(--text2);display:flex;align-items:center;gap:5px}
.badge b{color:var(--green)}
.steps-wrap{max-width:860px;margin:0 auto;padding:0 20px}
.step-dots{display:flex;gap:6px;padding:20px 0 4px;justify-content:center}
.sdot{height:4px;border-radius:2px;background:var(--border);transition:all .3s;width:24px}
.sdot.on{background:var(--green);width:36px}
.sdot.done{background:var(--green-mid)}
.screen{display:none;flex-direction:column;gap:14px;padding:16px 0 100px}
.screen.active{display:flex}
.q-step{font-size:11px;color:var(--green);font-weight:700;letter-spacing:.5px}
.q-title{font-size:20px;font-weight:800;line-height:1.3;margin-top:3px}
.q-sub{font-size:13px;color:var(--text2);margin-top:5px;line-height:1.5}
.opts{display:flex;flex-direction:column;gap:8px}
.opt{background:var(--white);border:1.5px solid var(--border);border-radius:var(--radius);padding:13px 14px;cursor:pointer;display:flex;align-items:center;gap:12px;transition:all .15s;-webkit-tap-highlight-color:transparent;user-select:none}
.opt:hover{border-color:var(--green);background:var(--green-light)}
.opt.sel{border-color:var(--green);background:var(--green-light)}
.opt-icon{font-size:22px;width:36px;text-align:center;flex-shrink:0}
.opt-txt{flex:1}
.opt-name{font-weight:600;font-size:13px}
.opt-desc{font-size:11px;color:var(--text3);margin-top:2px}
.opt-chk{width:20px;height:20px;border-radius:50%;border:1.5px solid var(--border);flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;transition:all .15s;color:#fff}
.opt.sel .opt-chk{background:var(--green);border-color:var(--green)}
.opts-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.opt-grid{background:var(--white);border:1.5px solid var(--border);border-radius:var(--radius);padding:12px 10px;cursor:pointer;text-align:center;transition:all .15s}
.opt-grid:hover,.opt-grid.sel{border-color:var(--green);background:var(--green-light)}
.opt-grid .og-icon{display:flex;align-items:center;justify-content:center;color:var(--green);margin-bottom:6px}
.opt-grid .og-name{font-size:12px;font-weight:600}
.opt-grid .og-desc{font-size:10px;color:var(--text3);margin-top:1px}
.inp-wrap{background:var(--white);border:1.5px solid var(--border);border-radius:var(--radius);overflow:hidden;transition:border-color .15s}
.inp-wrap:focus-within{border-color:var(--green)}
.inp-wrap input{width:100%;padding:14px;border:none;outline:none;font-size:14px;font-family:inherit;color:var(--text);background:transparent}
.inp-wrap input::placeholder{color:#bbb}
.analyzing{display:flex;flex-direction:column;align-items:center;text-align:center;gap:16px;padding:48px 20px}
.spin{width:52px;height:52px;border-radius:50%;border:3px solid var(--border);border-top-color:var(--green);animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.an-title{font-size:17px;font-weight:700}
.an-sub{font-size:13px;color:var(--text2);line-height:1.6}
.an-steps{text-align:left;width:100%;max-width:360px;margin-top:4px}
.astep{display:flex;align-items:center;gap:10px;padding:5px 0;font-size:12px;color:var(--text3)}
.astep.done{color:var(--green)}
.astep.active{color:var(--text);font-weight:500}
.asdot{width:8px;height:8px;border-radius:50%;background:var(--border);flex-shrink:0;transition:all .3s}
.astep.done .asdot{background:var(--green)}
.astep.active .asdot{background:var(--green);animation:pulse .8s infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
.result-hero{background:linear-gradient(135deg,var(--green-light),var(--green-mid));border:1px solid #bbf7d0;border-radius:var(--radius);padding:16px}
.res-bike{font-size:11px;font-weight:700;color:var(--green);letter-spacing:.5px;margin-bottom:4px}
.res-title{font-size:17px;font-weight:800;line-height:1.3;margin-bottom:8px}
.res-diag{font-size:13px;color:var(--text2);line-height:1.65}
.sec-label{font-size:13px;font-weight:700;color:var(--text);margin-top:4px}
.upgrade-list{display:flex;flex-direction:column;gap:10px}
.upg-card{background:var(--white);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow)}
.upg-hdr{padding:11px 13px;display:flex;align-items:flex-start;gap:10px;border-bottom:1px solid #f5f5f5}
.upg-num{width:22px;height:22px;border-radius:50%;background:var(--green);color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px}
.upg-txt{flex:1}
.upg-part{font-weight:700;font-size:13px}
.upg-why{font-size:11px;color:var(--text2);margin-top:2px;line-height:1.5}
.upg-impact{font-size:10px;font-weight:700;padding:3px 8px;border-radius:20px;background:var(--green-light);color:var(--green);white-space:nowrap;margin-top:2px}
.upg-prods{display:flex;gap:8px;padding:12px;overflow-x:auto}
.upg-prods::-webkit-scrollbar{display:none}
.prod-mini{flex-shrink:0;width:120px;cursor:pointer;text-decoration:none;display:block}
.pm-img{width:120px;height:88px;border-radius:8px;background:#f5f5f5;overflow:hidden;margin-bottom:6px;position:relative;border:1px solid var(--border)}
.pm-img img{width:100%;height:100%;object-fit:cover}
.pm-img .no-img{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:28px;color:#ccc}
.pm-toko{font-size:9px;font-weight:700;padding:2px 5px;border-radius:4px;position:absolute;top:4px;left:4px}
.pm-toko.shopee{background:#ee4d2d;color:#fff}
.pm-toko.tokopedia{background:#03ac0e;color:#fff}
.pm-toko.tiktok{background:#010101;color:#fff}
.pm-aff{position:absolute;top:4px;right:4px;font-size:8px;font-weight:800;letter-spacing:.2px;padding:2px 5px;border-radius:4px;text-transform:uppercase}
.pm-aff.aff{background:#16a34a;color:#fff}
.pm-aff.non{background:#e5e7eb;color:#555}
.pm-btn.direct{background:#374151}
.pm-btn.direct:hover{background:#1f2937}
.pm-nama{font-size:11px;color:var(--text);font-weight:500;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin-bottom:3px}
.pm-harga{font-size:13px;font-weight:800;color:var(--red)}
.pm-btn{width:100%;padding:5px;background:var(--green);color:#fff;border:none;border-radius:6px;font-size:10px;font-weight:700;cursor:pointer;margin-top:5px;display:flex;align-items:center;justify-content:center;gap:3px}
.pm-btn:hover{background:var(--green-dark)}
.pm-btn.soon{background:#e5e7eb;color:#777}
.pm-btn.soon:hover{background:#e5e7eb}
.prod-mini.soon{opacity:.8;cursor:default}
.upg-soon{padding:14px;border:1px dashed #d1d5db;border-radius:8px;font-size:11px;color:#888;text-align:center}
.upg-sub-label{display:flex;align-items:center;gap:4px;font-size:9px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#6b7280;padding:10px 12px 0}
.upg-gemini{border-top:1px dashed var(--border);margin:10px 12px 0;padding-top:2px}
.upg-gemini .upg-sub-label{padding:8px 0;color:#7c3aed}
.upg-gemini .upg-prods{padding:0 0 12px}
.total-bar{background:#111;border-radius:var(--radius);padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.tb-label{color:#888;font-size:12px}
.tb-price{color:#4ade80;font-size:17px;font-weight:800}
.tb-btn{background:var(--green);color:#fff;border:none;border-radius:8px;padding:10px 16px;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap}
.tb-btn:hover{background:var(--green-dark)}
.restart-link{text-align:center;margin-top:8px}
.restart-link button{font-size:12px;color:var(--text3);cursor:pointer;text-decoration:none;background:none;border:none;display:inline-flex;align-items:center;gap:5px}
.restart-link button:hover{color:var(--green)}
.bottom-nav{position:fixed;bottom:0;left:0;right:0;background:var(--white);border-top:1px solid var(--border);padding:12px 20px;display:flex;gap:8px;max-width:860px;margin:0 auto;z-index:50}
.btn-back{padding:12px 18px;border-radius:10px;border:1.5px solid var(--border);background:var(--white);color:var(--text2);font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:6px}
.btn-back:hover{border-color:var(--text2)}
.btn-next{flex:1;padding:12px;border-radius:10px;border:none;background:var(--green);color:#fff;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit;transition:all .15s;display:flex;align-items:center;justify-content:center;gap:6px}
.btn-next:hover{background:var(--green-dark)}
.btn-next:disabled{opacity:.35;cursor:not-allowed}
.footer{text-align:center;padding:20px;font-size:11px;color:var(--text3)}
.footer a{color:var(--green);text-decoration:none}
.cb{position:relative}
.cb .inp-wrap input{padding-right:40px}
.cb-arrow{position:absolute;right:14px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--text3);font-size:11px}
.cb-list{position:absolute;left:0;right:0;top:calc(100% + 6px);background:var(--white);border:1.5px solid var(--border);border-radius:var(--radius);box-shadow:0 8px 24px rgba(0,0,0,.12);max-height:280px;overflow-y:auto;z-index:60;display:none}
.cb-list.open{display:block}
.cb-head{padding:8px 14px;font-size:11px;color:var(--text3);font-weight:600;letter-spacing:.3px}
.cb-item{padding:10px 14px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid #f3f3f3}
.cb-item:hover,.cb-item.act{background:var(--green-light)}
.cb-name{font-size:13px;font-weight:600}
.cb-meta{font-size:11px;color:var(--text3);white-space:nowrap}
.cb-msg{padding:12px 14px;font-size:12px;color:var(--text2)}
.cb-custom{color:var(--green);font-weight:600;font-size:13px}

.result-grid{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:18px;align-items:start}
.result-left{display:flex;flex-direction:column;gap:12px;position:sticky;top:80px}
.result-right{display:flex;flex-direction:column;gap:10px;min-width:0}
.result-screen .total-bar{margin-top:16px}
.result-left .result-bike{grid-template-columns:1fr}
.result-left .result-bike-img{height:180px}
.upgrade-list{display:flex;flex-direction:column;gap:10px}
@media (max-width:760px){
  .steps-wrap{padding:0 16px}
  .result-grid{grid-template-columns:1fr}
  .result-left{position:static}
  .result-left .result-bike{grid-template-columns:1fr 1fr}
}
.bike-card{background:var(--white);border:1.5px solid var(--green-mid);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow)}
.bike-img{width:100%;height:190px;background:#f3f4f6;overflow:hidden}
.bike-img img{width:100%;height:100%;object-fit:contain;background:#fff}
.bike-card-body{padding:14px}
.bike-card-name{font-size:15px;font-weight:800;margin-bottom:10px}
.bike-card-note{font-size:12px;color:var(--text2);line-height:1.6;background:var(--green-light);border-radius:8px;padding:10px 12px}
.spec-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.spec-item{background:#fafafa;border:1px solid #f0f0f0;border-radius:8px;padding:7px 9px}
.spec-label{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--text3)}
.spec-value{font-size:11px;font-weight:600;color:var(--text);margin-top:2px;line-height:1.35}
.custom-complaint{background:var(--white);border:1.5px dashed var(--border);border-radius:var(--radius);padding:12px}
.custom-complaint-label{font-size:12px;font-weight:700;color:var(--text2);margin-bottom:7px}
.complaint-input{width:100%;border:1.5px solid var(--border);border-radius:10px;padding:11px 12px;font-family:inherit;font-size:13px;color:var(--text);background:var(--white);outline:none;resize:vertical;min-height:76px}
.complaint-input:focus{border-color:var(--green)}
.result-bike{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;align-items:start}
.result-bike-img{width:100%;height:130px;border-radius:10px;overflow:hidden;background:#fff;border:1px solid #d7f0df}
.result-bike-img img{width:100%;height:100%;object-fit:contain}
@media (max-width:380px){.result-bike{grid-template-columns:1fr}.result-bike-img{height:160px}}
`;
