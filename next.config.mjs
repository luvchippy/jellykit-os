/** @type {import('next').NextConfig} */
const nextConfig = {
  // The reference site is a pure static export served from a CDN.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
