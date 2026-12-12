import InfoLayout from '@/components/InfoLayout';
import { SITE } from '@/lib/config';

export const metadata = { title: 'Kebijakan Privasi' };

export default function Page() {
  return (
    <InfoLayout title="Kebijakan Privasi">
      <p>Terakhir diperbarui: 2026.</p>
      <p>UpgradeSepeda menghargai privasi pengunjung. Halaman ini menjelaskan data apa yang bisa diproses saat kamu menggunakan situs ini.</p>
      <h2>Data yang kamu isi</h2>
      <p>Diagnosis di halaman utama berjalan di browser kamu. Jawaban seperti jenis sepeda, keluhan, tujuan, dan budget dipakai untuk menampilkan rekomendasi di layar kamu.</p>
      <h2>Link ke pihak ketiga</h2>
      <p>Situs ini berisi link ke marketplace/toko pihak ketiga. Saat kamu mengklik link tersebut, kebijakan privasi pihak ketiga berlaku.</p>
      <h2>Kontak</h2>
      <p>Untuk pertanyaan privasi, hubungi <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </InfoLayout>
  );
}
