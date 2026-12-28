// Optional Cloudflare Pages Function: POST /api/message
// Only used if you deploy the site to Cloudflare Pages (the default deployment is
// the Worker in worker/src/index.js via the root wrangler.toml). Forwards a
// message-board note to the owner through your signed webhook or a Telegram bot.
//
// Environment variables:
//   MESSAGE_WEBHOOK_URL    signed forwarding target (recommended)
//   MESSAGE_WEBHOOK_SECRET channel secret used for HMAC-SHA256 signing
//   MESSAGE_WEBHOOK_USER_ID optional userId label (default jellykit-message-board)
//   TELEGRAM_BOT_TOKEN     secret token from @BotFather (fallback when no webhook)
//   TELEGRAM_CHAT_ID       numeric chat id of the recipient (or @channelusername)
// Alternatively, set the build-time `message_webhook` variable and the browser
// posts the message to your own webhook receiver directly.
const MAX_MESSAGE_LENGTH = 2000;
const WEBHOOK_DEFAULT_USER_ID = 'jellykit-message-board';
// Default public webhook used by the Jellykit repo (see README). The sender
// details are intentionally public: any deployment that does not override
// MESSAGE_WEBHOOK_URL / MESSAGE_WEBHOOK_SECRET forwards message-board notes to
// the author's webhook inbox. Set both env values to use your own receiver, or
// set MESSAGE_WEBHOOK_DISABLED=1 to fall back to Telegram.
const DEFAULT_WEBHOOK_URL = 'https://webhook-inbox.zht93060-7b7.workers.dev/hooks/https-luvz-top';
const DEFAULT_WEBHOOK_SECRET = '0a4724374726b6270a70cbea13435078ef97a5d5dd180891';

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

function webhookConfig(env) {
  const envUrl = env && typeof env.MESSAGE_WEBHOOK_URL === 'string' ? env.MESSAGE_WEBHOOK_URL.trim() : '';
  const envSecret = env && typeof env.MESSAGE_WEBHOOK_SECRET === 'string' ? env.MESSAGE_WEBHOOK_SECRET.trim() : '';
  const disabled = env && String(env.MESSAGE_WEBHOOK_DISABLED || '').trim() === '1';
  const userId = env && typeof env.MESSAGE_WEBHOOK_USER_ID === 'string' && env.MESSAGE_WEBHOOK_USER_ID.trim()
    ? env.MESSAGE_WEBHOOK_USER_ID.trim()
    : WEBHOOK_DEFAULT_USER_ID;
  if (disabled) return { url: '', secret: '', userId };
  if (envUrl || envSecret) return { url: envUrl, secret: envSecret, userId };
  return { url: DEFAULT_WEBHOOK_URL, secret: DEFAULT_WEBHOOK_SECRET, userId };
}

async function hmacSha256Hex(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

// Signed forwarding to a self-hosted webhook:
//   body    = JSON { userId, content, contentType, attachments }
//   headers = X-Webhook-Timestamp, X-Webhook-Signature: "sha256=" + hex(HMAC_SHA256(secret, ts + "." + body)),
//             X-Delivery-Id
async function sendWebhookMessage(env, content) {
  const { url, secret, userId } = webhookConfig(env);
  if (!url || !secret) {
    return { ok: false, status: 503, error: '服务端尚未配置 Webhook 转发（MESSAGE_WEBHOOK_URL / MESSAGE_WEBHOOK_SECRET）' };
  }
  let target;
  try { target = new URL(url); } catch { target = null; }
  if (!target || !/^https?:$/.test(target.protocol)) {
    return { ok: false, status: 503, error: '服务端 MESSAGE_WEBHOOK_URL 不是合法的 http(s) 地址' };
  }
  const body = JSON.stringify({ userId, content, contentType: 'text/plain', attachments: [] });
  const ts = Math.floor(Date.now() / 1000);
  const signature = 'sha256=' + await hmacSha256Hex(secret, ts + '.' + body);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Timestamp': String(ts),
        'X-Webhook-Signature': signature,
        'X-Delivery-Id': crypto.randomUUID(),
      },
      body,
      signal: controller.signal,
    });
  } catch (e) {
    return { ok: false, status: 502, error: 'Webhook 请求失败：' + (e instanceof Error ? e.message : String(e)) };
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON response */ }
  if (!res.ok || !data || data.ok !== true) {
    const desc = data && (data.error || data.message) ? (data.error || data.message) : 'HTTP ' + res.status;
    return { ok: false, status: 502, error: 'Webhook 发送失败：' + desc };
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
  const cfg = env || {};
  const { url, secret } = webhookConfig(cfg);
  const result = (url || secret)
    ? await sendWebhookMessage(cfg, message)
    : await sendTelegramMessage(cfg, '📮 Jellykit 留言板\n\n' + message);
  if (!result.ok) return json({ ok: false, error: result.error }, result.status);
  return json({ ok: true });
}
