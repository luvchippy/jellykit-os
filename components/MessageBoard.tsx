'use client';

import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { Icon } from './icons';

const CONTACT_EMAIL = '';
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
  fallback: string;
  helper: string;
  close: string;
  openMail: string;
  fallbackLink: string;
}

const COPY: Record<string, BoardCopy> = {
  zh: {
    board: '留言板', hint: '路过就留句话吧', modalTitle: '留言板', placeholder: '写下你对 Jellykit 的意见、建议或想说的话（最多 2000 字）…',
    send: '发送留言', sending: '发送中…', sent: '留言已发送，谢谢你的反馈！', empty: '先写下你的留言再发送。', tooLong: '留言不能超过 2000 字。',
    fallback: '已为你打开邮件客户端，请在邮件中点击发送。', helper: '留言会发送到作者邮箱，最多 2000 字。', close: '关闭', openMail: '用邮件客户端发送', fallbackLink: '也可以直接在github.com/luvchippy/jellykit-os/issues 发表自己的想法',
  },
  en: {
    board: 'Message board', hint: 'Leave a note on your way through', modalTitle: 'Message board', placeholder: 'Tell us what you think about Jellykit — ideas, bugs, anything (up to 2000 characters)…',
    send: 'Send message', sending: 'Sending…', sent: 'Your message has been sent. Thank you!', empty: 'Write a message first.', tooLong: 'Messages can be at most 2000 characters.',
    fallback: 'Your mail app has been opened — press Send there to deliver your message.', helper: 'Messages go to the author\u2019s inbox, up to 2000 characters.', close: 'Close', openMail: 'Send with mail app', fallbackLink: 'Or share your ideas at github.com/luvchippy/jellykit-os/issues',
  },
  ja: {
    board: '伝言板', hint: '通りがかりにひとことどうぞ', modalTitle: '伝言板', placeholder: 'Jellykit へのご意見・ご要望・気づいたことをどうぞ（2000 文字まで）…',
    send: '送信する', sending: '送信中…', sent: '送信しました。ありがとうございます！', empty: '先にメッセージを入力してください。', tooLong: 'メッセージは 2000 文字以内でお願いします。',
    fallback: 'メールアプリを開きました。そちらで送信してください。', helper: '作者のメールボックスに送信されます（2000 文字まで）。', close: '閉じる', openMail: 'メールアプリで送信', fallbackLink: 'github.com/luvchippy/jellykit-os/issues で直接アイデアを共有することもできます',
  },
  ko: {
    board: '게시판', hint: '지나가다 한마디 남겨 주세요', modalTitle: '게시판', placeholder: 'Jellykit에 대한 의견, 제안, 느낀 점을 적어 주세요 (최대 2000자)…',
    send: '보내기', sending: '보내는 중…', sent: '메시지를 보냈습니다. 감사합니다!', empty: '먼저 메시지를 입력해 주세요.', tooLong: '메시지는 2000자를 넘을 수 없습니다.',
    fallback: '메일 앱을 열었습니다. 거기서 전송해 주세요.', helper: '메시지는 작성자 메일함으로 전송되며 최대 2000자입니다.', close: '닫기', openMail: '메일 앱으로 보내기', fallbackLink: 'github.com/luvchippy/jellykit-os/issues 에서 직접 의견을 남길 수도 있습니다',
  },
  ru: {
    board: 'Доска сообщений', hint: 'Оставьте пару слов на память', modalTitle: 'Доска сообщений', placeholder: 'Расскажите, что вы думаете о Jellykit — идеи, ошибки, пожелания (до 2000 символов)…',
    send: 'Отправить', sending: 'Отправляем…', sent: 'Сообщение отправлено. Спасибо!', empty: 'Сначала напишите сообщение.', tooLong: 'Сообщение не должно превышать 2000 символов.',
    fallback: 'Почтовое приложение открыто — отправьте письмо оттуда.', helper: 'Сообщения отправляются на почту автора, до 2000 символов.', close: 'Закрыть', openMail: 'Отправить через почту', fallbackLink: 'Также можно поделиться идеями на github.com/luvchippy/jellykit-os/issues',
  },
};

function feedbackEndpoint(): string {
  const conf = (window as unknown as { __JK_FEEDBACK__?: { endpoint?: string; email?: string } }).__JK_FEEDBACK__;
  return conf?.endpoint || '';
}

function mailtoUrl(message: string): string {
  if (!CONTACT_EMAIL) return ISSUES_URL;
  return 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Jellykit 留言板') + '&body=' + encodeURIComponent(message);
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
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setOpen(false); };
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => areaRef.current?.focus(), 60);
    return () => { document.removeEventListener('keydown', onKey); window.clearTimeout(timer); };
  }, [open, busy]);

  const close = () => { if (!busy) { setOpen(false); onClose?.(); } };
  const change = (value: string) => {
    setError('');
    if (sent) setSent(false);
    setMessage(Array.from(value).slice(0, MAX).join(''));
  };
  const openMail = () => { window.location.href = mailtoUrl(message.trim()); };

  const send = async () => {
    const value = message.trim();
    if (!value) { setError(t.empty); return; }
    if (Array.from(value).length > MAX) { setError(t.tooLong); return; }
    const endpoint = feedbackEndpoint();
    if (!endpoint) {
      setError(t.fallback);
      window.location.href = mailtoUrl(value);
      return;
    }
    setBusy(true);
    setError('');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ message: value, _subject: 'Jellykit 留言板', _template: 'table', _captcha: 'false' }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({} as { success?: unknown; message?: string }));
      if (!response.ok || data.success === false || data.success === 'false') throw new Error(data.message || 'send failed');
      setSent(true);
      setMessage('');
    } catch {
      setError(t.fallback);
      window.location.href = mailtoUrl(value);
    } finally {
      window.clearTimeout(timer);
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
                  <button className="btn" type="button" disabled={busy || !message.trim()} onClick={openMail}>
                    <Icon name="external" size={14} />{t.openMail}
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
