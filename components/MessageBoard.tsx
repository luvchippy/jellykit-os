'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { resolverBase } from '@/lib/resolver-client';
import { Icon } from './icons';

const ISSUES_URL = 'https://github.com/luvchippy/jellykit-os/issues';
const MAX = 2000;

interface BoardCopy {
  board: string;
  hint: string;
  modalTitle: string;
  placeholder: string;
  send: string;
  sending: string;
  sent: string;
  empty: string;
  tooLong: string;
  failed: string;
  notConfigured: string;
  helper: string;
  close: string;
  fallbackLink: string;
}

const COPY: Record<string, BoardCopy> = {
  zh: {
    board: '留言板', hint: '路过就留句话吧', modalTitle: '留言板', placeholder: '写下你对 Jellykit 的意见、建议或想说的话（最多 2000 字）…',
    send: '发送留言', sending: '发送中…', sent: '留言已发送，谢谢你的反馈！', empty: '先写下你的留言再发送。', tooLong: '留言不能超过 2000 字。',
    failed: '发送失败，请稍后重试，或直接在 GitHub Issues 留言。', notConfigured: '留言服务尚未配置，请稍后再试。',
    helper: '留言会通过作者的 Telegram 机器人转发，最多 2000 字。', close: '关闭', fallbackLink: '也可以直接在 github.com/luvchippy/jellykit-os/issues 发表自己的想法',
  },
  en: {
    board: 'Message board', hint: 'Leave a note on your way through', modalTitle: 'Message board', placeholder: 'Tell us what you think about Jellykit — ideas, bugs, anything (up to 2000 characters)…',
    send: 'Send message', sending: 'Sending…', sent: 'Your message has been sent. Thank you!', empty: 'Write a message first.', tooLong: 'Messages can be at most 2000 characters.',
    failed: 'Sending failed. Please try again later, or leave a note on GitHub Issues.', notConfigured: 'The message service is not configured yet. Please try again later.',
    helper: 'Messages are forwarded to the author through a Telegram bot, up to 2000 characters.', close: 'Close', fallbackLink: 'Or share your ideas at github.com/luvchippy/jellykit-os/issues',
  },
  ja: {
    board: '伝言板', hint: '通りがかりにひとことどうぞ', modalTitle: '伝言板', placeholder: 'Jellykit へのご意見・ご要望・気づいたことをどうぞ（2000 文字まで）…',
    send: '送信する', sending: '送信中…', sent: '送信しました。ありがとうございます！', empty: '先にメッセージを入力してください。', tooLong: 'メッセージは 2000 文字以内でお願いします。',
    failed: '送信に失敗しました。しばらくしてから再試行するか、GitHub Issues に書き込んでください。', notConfigured: 'メッセージ送信サービスはまだ設定されていません。しばらくしてからお試しください。',
    helper: 'メッセージは作者の Telegram ボット経由で転送されます（2000 文字まで）。', close: '閉じる', fallbackLink: 'github.com/luvchippy/jellykit-os/issues で直接アイデアを共有することもできます',
  },
  ko: {
    board: '게시판', hint: '지나가다 한마디 남겨 주세요', modalTitle: '게시판', placeholder: 'Jellykit에 대한 의견, 제안, 느낀 점을 적어 주세요 (최대 2000자)…',
    send: '보내기', sending: '보내는 중…', sent: '메시지를 보냈습니다. 감사합니다!', empty: '먼저 메시지를 입력해 주세요.', tooLong: '메시지는 2000자를 넘을 수 없습니다.',
    failed: '전송에 실패했습니다. 잠시 후 다시 시도하거나 GitHub Issues에 남겨 주세요.', notConfigured: '메시지 서비스가 아직 설정되지 않았습니다. 잠시 후 다시 시도해 주세요.',
    helper: '메시지는 작성자의 Telegram 봇을 통해 전달되며 최대 2000자입니다.', close: '닫기', fallbackLink: 'github.com/luvchippy/jellykit-os/issues 에서 직접 의견을 남길 수도 있습니다',
  },
  ru: {
    board: 'Доска сообщений', hint: 'Оставьте пару слов на память', modalTitle: 'Доска сообщений', placeholder: 'Расскажите, что вы думаете о Jellykit — идеи, ошибки, пожелания (до 2000 символов)…',
    send: 'Отправить', sending: 'Отправляем…', sent: 'Сообщение отправлено. Спасибо!', empty: 'Сначала напишите сообщение.', tooLong: 'Сообщение не должно превышать 2000 символов.',
    failed: 'Не удалось отправить. Попробуйте позже или напишите в GitHub Issues.', notConfigured: 'Сервис сообщений ещё не настроен. Попробуйте позже.',
    helper: 'Сообщения пересылаются автору через Telegram-бота, до 2000 символов.', close: 'Закрыть', fallbackLink: 'Также можно поделиться идеями на github.com/luvchippy/jellykit-os/issues',
  },
};

/** Accepts an absolute http(s) URL or a site-relative path; returns '' when invalid. */
function normalizeEndpoint(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const value = raw.trim();
  if (!value) return '';
  if (value.startsWith('/')) return value;
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    /* invalid URL → ignored */
  }
  return '';
}

/**
 * Where message-board posts go, in priority order:
 *   1. public/feedback-config.js → window.__JK_FEEDBACK__.endpoint (runtime override)
 *   2. build-time `message_webhook` env var (JK_MESSAGE_WEBHOOK in next.config.mjs)
 *   3. same-origin /api/message (Worker Static Assets route or Pages Function)
 *   4. <resolver_base>/api/message, only when /api/message returns 404
 * A configured webhook is posted to directly, so no Cloudflare Worker is needed.
 */
function messageEndpoints(): { endpoint: string; custom: boolean }[] {
  const conf = (window as unknown as { __JK_FEEDBACK__?: { endpoint?: unknown } }).__JK_FEEDBACK__;
  const runtime = normalizeEndpoint(conf?.endpoint);
  if (runtime) return [{ endpoint: runtime, custom: true }];
  const buildTime = normalizeEndpoint(process.env.JK_MESSAGE_WEBHOOK);
  if (buildTime) return [{ endpoint: buildTime, custom: true }];
  const list: { endpoint: string; custom: boolean }[] = [{ endpoint: '/api/message', custom: false }];
  const base = resolverBase();
  if (base) list.push({ endpoint: base + '/api/message', custom: false });
  return list;
}

/** A tilted calendar-style board hanging from a nail, opening a 2000-character message modal. */
export function MessageBoard({ locale, forceOpen = false, overlayOnly = false, onClose }: { locale: Locale; forceOpen?: boolean; overlayOnly?: boolean; onClose?: () => void }) {
  const t = COPY[locale] ?? COPY.zh;
  const [open, setOpen] = useState(forceOpen);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const count = Array.from(message).length;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) { setOpen(false); setSent(false); } };
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => areaRef.current?.focus(), 60);
    return () => { document.removeEventListener('keydown', onKey); window.clearTimeout(timer); };
  }, [open, busy]);

  const close = () => { if (!busy) { setOpen(false); setSent(false); onClose?.(); } };
  const change = (value: string) => {
    setError('');
    if (sent) setSent(false);
    setMessage(Array.from(value).slice(0, MAX).join(''));
  };

  const send = async () => {
    const value = message.trim();
    if (!value) { setError(t.empty); return; }
    if (Array.from(value).length > MAX) { setError(t.tooLong); return; }
    setBusy(true);
    setError('');
    let lastStatus = 0;
    try {
      for (const { endpoint, custom } of messageEndpoints()) {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 8000);
        let response: Response;
        try {
          response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ message: value }),
            signal: controller.signal,
          });
        } catch {
          window.clearTimeout(timer);
          continue;
        } finally {
          window.clearTimeout(timer);
        }
        let data: { ok?: unknown } | null = null;
        try { data = await response.json(); } catch { /* non-JSON response */ }
        // A custom webhook only needs to answer 2xx (and not explicitly {"ok":false});
        // the built-in /api/message contract requires {"ok":true}.
        const accepted = response.ok && (custom ? !(data && data.ok === false) : data !== null && data.ok === true);
        if (accepted) {
          setSent(true);
          setMessage('');
          return;
        }
        lastStatus = response.status;
        if (response.status !== 404) break;
      }
      setError(lastStatus === 503 ? t.notConfigured : t.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!overlayOnly && (
        <div className="board-hang-wrap">
          <div className="board-wall-nail" aria-hidden><i /></div>
          <svg className="board-ropes" viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden>
            <path d="M150 12 L74 98" />
            <path d="M150 12 L226 98" />
            <circle cx="150" cy="12" r="4.2" />
          </svg>
          <button className="board-hang" type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">
            <span className="board-paper">
              <span className="board-rings" aria-hidden><i /><i /><i /></span>
              <span className="board-kicker">JELLYKIT</span>
              <strong>{t.board}</strong>
              <small>{t.hint}</small>
              <span className="board-icon" aria-hidden><Icon name="book" size={16} /></span>
            </span>
          </button>
        </div>
      )}

      {(open || forceOpen) && (
        <div className="board-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <div className="board-modal" role="dialog" aria-modal="true" aria-labelledby="board-modal-title">
            <header className="board-modal-head">
              <div>
                <span className="label">JELLYKIT</span>
                <h2 id="board-modal-title">{t.modalTitle}</h2>
              </div>
              <button className="icon-btn" type="button" aria-label={t.close} onClick={close} disabled={busy}><Icon name="close" size={18} /></button>
            </header>
            {sent ? (
              <div className="board-sent">
                <span className="board-sent-icon"><Icon name="check" size={22} /></span>
                <p>{t.sent}</p>
                <button className="btn" type="button" onClick={close}>{t.close}</button>
              </div>
            ) : (
              <>
                <textarea
                  ref={areaRef}
                  className="board-textarea"
                  value={message}
                  onChange={(event) => change(event.target.value)}
                  placeholder={t.placeholder}
                  aria-label={t.modalTitle}
                  rows={8}
                  spellCheck={false}
                />
                <div className="board-modal-meta">
                  <span className="board-count" data-over={count >= MAX}>{count} / {MAX}</span>
                  {error ? <span className="board-error" role="alert">{error}</span> : <span className="board-helper">{t.helper}</span>}
                </div>
                <div className="board-modal-actions">
                  <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void send()}>
                    {busy ? t.sending : t.send}
                  </button>
                  <a className="board-direct" href={ISSUES_URL} target="_blank" rel="noreferrer">{t.fallbackLink}</a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
