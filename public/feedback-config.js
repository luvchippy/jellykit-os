// Feedback / message-board delivery.
//
// Priority order:
//   1. window.__JK_FEEDBACK__.endpoint below (runtime override)
//   2. build-time `message_webhook` environment variable (see next.config.mjs)
//   3. same-origin /api/message (Cloudflare Worker in worker/src/index.js, or
//      the Pages Function in functions/api/message.js)
//
// Message-board delivery is opt-in: to route notes through the Worker, set
// BOTH Worker secrets `MESSAGE_WEBHOOK_URL` and `MESSAGE_WEBHOOK_SECRET`; the
// Worker's /api/message then HMAC-signs the request server-side and forwards
// {"userId","content","contentType","attachments"} to your receiver. With
// nothing configured, /api/message answers 503 (no webhook or other message
// delivery configured). Do NOT put a secret-bearing receiver's URL/secret here
// (this file is public).
//
// If you want the browser to POST directly (only for a public endpoint that
// allows CORS and does not rely on a secret), put its absolute http(s) URL here
// or set `message_webhook` when building. The site POSTs JSON
// {"message":"..."} directly to it. Any 2xx response counts as success
// ({"ok":false} counts as failure). The receiver must allow the site origin
// with CORS (Access-Control-Allow-Origin) and handle OPTIONS preflight.
window.__JK_FEEDBACK__ = {
  endpoint: ''
};
