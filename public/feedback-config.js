// Feedback / message-board delivery.
// By default the message board posts to /api/message — the Cloudflare Pages
// Function in functions/api/message.js, or the resolver Worker's /api/message
// when public/resolver-config.js points to a Worker. Put an absolute URL here
// only if you want to override that with your own relay that accepts
// { message } as JSON.
window.__JK_FEEDBACK__ = {
  endpoint: ''
};
