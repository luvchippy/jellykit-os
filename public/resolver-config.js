// Base URL of the Cloudflare Worker that serves /api/resolve, /api/download and /api/message.
// When the whole site is deployed as one Worker with Static Assets (the default:
// see the root wrangler.toml), leave this empty: the site calls its own origin
// (/api/...) directly. Set it only when the site is hosted elsewhere (for example
// Cloudflare Pages or a static host) and the API lives on a separate Worker, e.g.:
// window.__JK_RESOLVER_BASE__ = 'https://jellykit-resolver.your-subdomain.workers.dev';
// The homepage image-host button uses the build-time `imagebed` variable, and the
// message board can post straight to your own webhook with `message_webhook`.
window.__JK_RESOLVER_BASE__ = '';
