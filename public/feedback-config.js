// Feedback / message-board delivery.
//
// Priority order:
//   1. window.__JK_FEEDBACK__.endpoint below (runtime override)
//   2. build-time `message_webhook` environment variable (see next.config.mjs)
//   3. same-origin /api/message (Cloudflare Worker in worker/src/index.js, or
//      the Pages Function in functions/api/message.js)
//
// If you run your own webhook receiver, put its absolute http(s) URL here or
// set `message_webhook` when building. The site then POSTs JSON {"message":"..."}
// directly to it from the browser and needs no Cloudflare Worker. Any 2xx
// response counts as success ({"ok":false} counts as failure). Because the
// request is cross-origin, the receiver must allow the site origin with CORS
// (Access-Control-Allow-Origin) and handle OPTIONS preflight.
window.__JK_FEEDBACK__ = {
  endpoint: ''
};
