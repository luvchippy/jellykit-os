// Feedback / message-board delivery.
// Leave `endpoint` empty (default) to open the visitor's mail app with the
// message pre-filled to the author's inbox. The address itself lives in
// components/MessageBoard.tsx (not exposed in page copy). If you later deploy
// an email relay that accepts { message } as JSON, put its URL here.
window.__JK_FEEDBACK__ = {
  endpoint: ''
};
