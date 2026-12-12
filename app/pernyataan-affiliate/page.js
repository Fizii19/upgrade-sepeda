import InfoLayout from '@/components/InfoLayout';
import { SITE } from '@/lib/config';

export const metadata = { title: 'Pernyataan Affiliate' };

export default function Page() {
  return (
    <InfoLayout title="Pernyataan Affiliate">
      <div className="box"><b>Ringkasnya:</b> beberapa link di UpgradeSepeda adalah link affiliate. Jika kamu membeli lewat link itu, kami bisa mendapat komisi kecil tanpa biaya tambahan untukmu.</div>
      <p>UpgradeSepeda ikut serta dalam program affiliate/mitra dari marketplace dan toko online (misalnya Shopee, Tokopedia, TikTok Shop, atau program sejenis). Saat kamu mengklik link produk lalu melakukan pembelian, kami bisa menerima komisi dari penjual atau platform.</p>
      <h2>Apa artinya untuk kamu</h2>
      <ul>
        <li>Harga yang kamu bayar tetap sama; komisi tidak menambah biaya kamu.</li>
        <li>Rekomendasi kami didasarkan pada kecocokan keluhan, tujuan riding, dan budget yang kamu pilih.</li>
        <li>Kami tidak mengklaim bahwa produk tertentu adalah satu-satunya pilihan terbaik untuk semua orang.</li>
      </ul>
      <p>Kalau ada pertanyaan, hubungi kami di <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </InfoLayout>
  );
}
