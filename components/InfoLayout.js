export default function InfoLayout({ title, children }) {
  return (
    <>
      <div className="info-hdr">
        <a href="/" className="info-logo">Upgrade<span>Sepeda</span></a>
      </div>
      <main className="info-main">
        <h1>{title}</h1>
        {children}
      </main>
      <footer className="info-footer">
        <a href="/tentang">Tentang</a> · <a href="/pernyataan-affiliate">Pernyataan Affiliate</a> · <a href="/kebijakan-privasi">Kebijakan Privasi</a> · <a href="/kontak">Kontak</a>
        <div style={{marginTop:6}}>&copy; 2026 UpgradeSepeda.my.id</div>
      </footer>
      <style dangerouslySetInnerHTML={{ __html: `
        .info-hdr{background:#fff;border-bottom:1px solid #e8e8e8;padding:12px 20px}
        .info-logo{text-decoration:none;font-size:17px;font-weight:800;color:#111}
        .info-logo span{color:#16a34a}
        .info-main{max-width:680px;margin:0 auto;padding:28px 18px 40px;font-size:15px;line-height:1.7}
        .info-main h1{font-size:24px;margin-bottom:14px;line-height:1.3;color:#111}
        .info-main h2{font-size:17px;margin:22px 0 6px;color:#111}
        .info-main p,.info-main li{color:#555}
        .info-main p{margin-bottom:10px}
        .info-main ul{margin:0 0 10px 20px}
        .info-main a{color:#16a34a}
        .info-main .box{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px 14px;margin:14px 0}
        .info-main .btn{display:inline-block;background:#16a34a;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:10px;margin-top:8px}
        .info-footer{text-align:center;padding:20px;font-size:12px;color:#999}
        .info-footer a{color:#16a34a;margin:0 6px;text-decoration:none}
      ` }} />
    </>
  );
}
