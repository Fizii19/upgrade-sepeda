export function getTokoClass(toko) {
  const t = (toko || '').toLowerCase();
  if (t.includes('shopee')) return 'shopee';
  if (t.includes('tokopedia')) return 'tokopedia';
  if (t.includes('tiktok')) return 'tiktok';
  return 'shopee';
}

export function isActiveLink(link) {
  return !!link && link.length > 10 && !link.includes('YOUR-LINK');
}

export function collectAffiliateLinks(items, max = 10) {
  const links = [];
  (items || []).forEach((r) => {
    (r.produk || []).forEach((p) => {
      if (isActiveLink(p.link_affiliate) && !links.includes(p.link_affiliate)) {
        links.push(p.link_affiliate);
      }
    });
  });
  return links.slice(0, max);
}

export function lowestPrice(rekomendasi) {
  const prices = (rekomendasi.produk || [])
    .map((p) => Number(p.harga) || 0)
    .filter((n) => n > 0);
  return prices.length ? Math.min(...prices) : 0;
}
