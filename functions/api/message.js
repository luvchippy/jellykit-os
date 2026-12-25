// Optional Cloudflare Pages Function: POST /api/message
// Only used if you deploy the site to Cloudflare Pages (the default deployment is
// the Worker in worker/src/index.js via the root wrangler.toml). Forwards a
// message-board note to the owner through a Telegram bot.
// Environment variables (Cloudflare Pages → Settings → Environment variables):
//   TELEGRAM_BOT_TOKEN  secret token from @BotFather
//   TELEGRAM_CHAT_ID    numeric chat id of the recipient (or @channelusername)
// Alternatively, set the build-time `message_webhook` variable and the browser
// posts the message to your own webhook receiver directly — no Worker needed.
const MAX_MESSAGE_LENGTH = 2000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function telegramConfig(env) {
  const token = env && typeof env.TELEGRAM_BOT_TOKEN === 'string' ? env.TELEGRAM_BOT_TOKEN.trim() : '';
  const chatId = env && env.TELEGRAM_CHAT_ID !== undefined && env.TELEGRAM_CHAT_ID !== null ? String(env.TELEGRAM_CHAT_ID).trim() : '';
  return { token, chatId };
}

async function sendTelegramMessage(env, text) {
  const { token, chatId } = telegramConfig(env);
  if (!token || !chatId) {
    return { ok: false, status: 503, error: '服务端尚未配置 Telegram 机器人（TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID）' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: controller.signal,
    });
  } catch (e) {
    return { ok: false, status: 502, error: 'Telegram 请求失败：' + (e instanceof Error ? e.message : String(e)) };
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !data || data.ok !== true) {
    const desc = data && data.description ? data.description : 'HTTP ' + res.status;
    return { ok: false, status: 502, error: 'Telegram 发送失败：' + desc };
  }
  return { ok: true };
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Use POST /api/message' }, 405);
  let body;
  try { body = await request.json(); } catch {
    return json({ ok: false, error: '请求体必须是 JSON，例如 {"message":"..."}' }, 400);
  }
  const raw = body && typeof body.message === 'string' ? body.message : '';
  const message = raw.trim();
  if (!message) return json({ ok: false, error: '留言内容不能为空' }, 400);
  if (Array.from(message).length > MAX_MESSAGE_LENGTH) return json({ ok: false, error: '留言不能超过 2000 字' }, 400);
  const result = await sendTelegramMessage(env || {}, '📮 Jellykit 留言板\n\n' + message);
  if (!result.ok) return json({ ok: false, error: result.error }, result.status);
  return json({ ok: true });
}
