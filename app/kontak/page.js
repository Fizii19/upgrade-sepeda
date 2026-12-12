import InfoLayout from '@/components/InfoLayout';
import { SITE } from '@/lib/config';

export const metadata = { title: 'Kontak' };

export default function Page() {
  return (
    <InfoLayout title="Kontak">
      <p>Punya saran produk, menemukan link rusak, atau ingin bekerja sama? Hubungi kami:</p>
      <ul>
        <li>Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
        <li>WhatsApp: <a href={`https://wa.me/${SITE.wa}`} target="_blank" rel="noopener noreferrer">Chat WhatsApp</a></li>
      </ul>
    </InfoLayout>
  );
}
