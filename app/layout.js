import './globals.css';
import { SITE } from '@/lib/config';

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'UpgradeSepeda - Rekomendasi Upgrade Sepeda Sesuai Keluhanmu',
    template: '%s - UpgradeSepeda',
  },
  description: 'Sepeda terasa berat atau kurang nyaman? Jawab 4 pertanyaan, dapatkan rekomendasi upgrade komponen yang tepat beserta link belinya.',
  openGraph: {
    title: 'UpgradeSepeda - Rekomendasi Upgrade Sepeda',
    description: 'Diagnosis gratis: temukan upgrade sepeda yang tepat sesuai keluhan, tujuan, dan budget.',
    url: SITE.url,
    siteName: SITE.name,
    locale: 'id_ID',
    type: 'website',
  },
  icons: {
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2316a34a'/%3E%3Ctext x='32' y='44' font-size='34' text-anchor='middle'%3E%F0%9F%9A%B2%3C/text%3E%3C/svg%3E",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
