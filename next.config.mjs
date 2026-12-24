import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The reference site is a pure static export served from a CDN.
  output: 'export',
  trailingSlash: true,
  // Build-time configuration:
  //   imagebed      optional fallback for the homepage image-host button; the
  //                   primary value comes from the Worker's plain `imagebed`
  //                   variable via GET /api/config.
  //   resolver_base optional base URL of the Cloudflare Worker; an alternative
  //                   to editing public/resolver-config.js.
  env: {
    JK_IMAGEBED: process.env.imagebed ?? '',
    JK_RESOLVER_BASE: process.env.resolver_base ?? process.env.JK_RESOLVER_BASE ?? '',
  },
  images: { unoptimized: true },
  reactStrictMode: true,
  webpack(config) {
    config.resolve.alias['blake3-wasm/browser.js'] = path.resolve(process.cwd(), 'toolbox/utils/blake3-shim.ts');
    return config;
  },
};

export default nextConfig;
