import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The reference site is a pure static export served from a CDN.
  output: 'export',
  trailingSlash: true,
  // Build-time configuration (set as Cloudflare Worker build variables or CI env):
  //   imagebed      URL the homepage image-host button links to; defaults to
  //                   https://img.luvz.top when unset or invalid.
  //   message_webhook optional URL that receives message-board posts directly
  //                   ({ "message": "..." } as JSON) so no Worker/Telegram bot is
  //                   needed; unset means POST to the same-origin /api/message.
  //   resolver_base optional base URL of the Cloudflare Worker; an alternative
  //                   to editing public/resolver-config.js.
  env: {
    JK_IMAGEBED: process.env.imagebed ?? '',
    JK_MESSAGE_WEBHOOK: process.env.message_webhook ?? process.env.JK_MESSAGE_WEBHOOK ?? '',
    JK_RESOLVER_BASE: process.env.resolver_base ?? process.env.JK_RESOLVER_BASE ?? '',
  },
  images: { unoptimized: true },
  reactStrictMode: true,
  webpack(config) {
    config.resolve.alias['blake3-wasm/browser.js'] = path.resolve(process.cwd(), 'toolbox/utils/blake3-shim.ts');
    // 7z-wasm contains Node-only branches (fs / path / module / crypto / url);
    // the browser path never touches them, so stub them out for the client bundle.
    config.resolve.fallback = {
      ...(config.resolve.fallback ?? {}),
      module: false,
      fs: false,
      path: false,
      url: false,
      crypto: false,
    };
    return config;
  },
};

export default nextConfig;
