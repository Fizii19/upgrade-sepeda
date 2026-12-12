/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: '/tentang.html', destination: '/tentang', permanent: true },
      { source: '/kontak.html', destination: '/kontak', permanent: true },
      { source: '/pernyataan-affiliate.html', destination: '/pernyataan-affiliate', permanent: true },
      { source: '/kebijakan-privasi.html', destination: '/kebijakan-privasi', permanent: true },
      { source: '/admin.html', destination: '/admin', permanent: true },
      { source: '/index.html', destination: '/', permanent: true },
    ];
  },
};

export default nextConfig;
