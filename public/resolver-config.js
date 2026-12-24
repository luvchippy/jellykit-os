// Base URL of the Cloudflare Worker that serves /api/resolve, /api/download and /api/message.
// Leave empty to run the static site without the optional server resolver (the homepage
// image-host button then uses the build-time `imagebed` value, or https://example.com).
// To self-host, either set `resolver_base` when building (see next.config.mjs) or put
// your own Worker URL here, e.g.:
// window.__JK_RESOLVER_BASE__ = 'https://jellykit-resolver.your-subdomain.workers.dev';
window.__JK_RESOLVER_BASE__ = '';
