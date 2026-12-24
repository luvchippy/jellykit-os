import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The reference site is a pure static export served from a CDN.
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  webpack(config) {
    config.resolve.alias['blake3-wasm/browser.js'] = path.resolve(process.cwd(), 'toolbox/utils/blake3-shim.ts');
    return config;
  },
};

export default nextConfig;
