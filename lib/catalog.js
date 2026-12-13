export function hasActiveLink(link) {
  return !!link && link.length > 10 && !link.includes('YOUR-LINK');
}

function productLink(p) {
  if (hasActiveLink(p.link_url)) return p.link_url;
  if (hasActiveLink(p.link_affiliate)) return p.link_affiliate;
  return '';
}

function productRank(p) {
  const link = productLink(p);
  if (!link) return 2;
  return p.is_affiliate !== false ? 0 : 1;
}

export function shapeCatalog(parts, products, siteData = {}) {
  const byPart = new Map();
  (products || []).forEach((p) => {
    if (!byPart.has(p.part_id)) byPart.set(p.part_id, []);
    byPart.get(p.part_id).push(p);
  });

  const rekomendasi = (parts || []).map((r) => {
    const list = (byPart.get(r.id) || [])
      .filter((p) => p.active !== false)
      .slice()
      .sort((a, b) => {
        return productRank(a) - productRank(b) || (a.sort_order || 0) - (b.sort_order || 0);
      })
      .map((p) => {
        const link = productLink(p);
        const isAffiliate = p.is_affiliate !== false;
        return {
          id: p.legacy_id || p.id,
          product_id: p.id,
          nama: p.nama,
          toko: p.toko,
          harga: Number(p.harga) || 0,
          foto_url: p.foto_url || '',
          link_url: link,
          link_affiliate: isAffiliate ? link : '',
          is_affiliate: isAffiliate,
        };
      });
    return {
      id: r.id,
      nama_part: r.nama_part,
      alasan: r.alasan || '',
      impact: r.impact || '',
      trigger_keluhan: r.trigger_keluhan || [],
      trigger_tujuan: r.trigger_tujuan || [],
      produk: list,
    };
  });

  return { ...siteData, rekomendasi };
}
