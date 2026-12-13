import InfoLayout from '@/components/InfoLayout';

export const metadata = { title: 'Tentang' };

export default function Page() {
  return (
    <InfoLayout title="Tentang UpgradeSepeda">
      <p>Banyak pemilik sepeda merasa sepedanya berat, kurang nyaman, atau tidak cocok untuk medan yang dipakai, tapi bingung <b>komponen mana yang sebaiknya diganti</b>. Salah beli berarti buang uang.</p>
      <p>UpgradeSepeda dibuat untuk itu. Kamu cukup menjawab empat pertanyaan singkat: sepeda apa yang kamu pakai, apa keluhanmu, untuk apa kamu bersepeda, dan berapa budgetmu. Kami lalu menampilkan rekomendasi upgrade beserta alasannya.</p>
      <h2>Bagaimana rekomendasi dibuat</h2>
      <p>Rekomendasi disusun berdasarkan aturan yang kami tulis sendiri: keluhan dan tujuan riding dicocokkan dengan jenis upgrade yang paling berpengaruh. Ini panduan umum, bukan pemeriksaan langsung terhadap sepedamu. Untuk pemasangan atau kecocokan ukuran komponen, tanyakan ke mekanik atau toko sepeda terpercaya.</p>
      <h2>Cara kami mendapat penghasilan</h2>
      <p>Sebagian link produk di situs ini adalah <a href="/pernyataan-affiliate">link affiliate</a>. Kami bisa mendapat komisi kecil bila kamu membeli lewatnya, tanpa biaya tambahan untukmu.</p>
      <a className="btn" href="/">Mulai diagnosis sepedaku</a>
    </InfoLayout>
  );
}
