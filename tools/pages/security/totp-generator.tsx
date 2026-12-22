'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { totp } from '@/lib/ops/ids';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface TotpConfig { secret: string; digits: number; period: number; issuer: string; account: string; valid: boolean; }

function parseConfig(raw: string): TotpConfig {
  const text = raw.trim();
  if (/^otpauth:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      const secret = (url.searchParams.get('secret') ?? '').replace(/\s+/g, '').toUpperCase();
      const digitsRaw = Number(url.searchParams.get('digits') ?? 6);
      const periodRaw = Number(url.searchParams.get('period') ?? 30);
      const digits = Number.isFinite(digitsRaw) ? Math.min(10, Math.max(4, Math.round(digitsRaw))) : 6;
      const period = Number.isFinite(periodRaw) ? Math.min(300, Math.max(1, Math.round(periodRaw))) : 30;
      const issuer = url.searchParams.get('issuer') ?? '';
      let account = '';
      try { account = decodeURIComponent(url.pathname.replace(/^\/+/, '')); } catch { account = url.pathname.replace(/^\/+/, ''); }
      const valid = /^[A-Z2-7]+=*$/.test(secret) && secret.length >= 8;
      return { secret, digits, period, issuer, account, valid };
    } catch {
      return { secret: '', digits: 6, period: 30, issuer: '', account: '', valid: false };
    }
  }
  const secret = text.replace(/[\s-]+/g, '').toUpperCase();
  const valid = /^[A-Z2-7]+=*$/.test(secret) && secret.length >= 8;
  return { secret, digits: 6, period: 30, issuer: '', account: '', valid };
}

function groupCode(code: string): string {
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`;
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`;
  const mid = Math.ceil(code.length / 2);
  return `${code.slice(0, mid)} ${code.slice(mid)}`;
}

/** 2FA Code Generator (TOTP): T5 live code card with otpauth:// parsing, countdown and copy. */
export default function TotpGeneratorPage({ locale }: PageProps) {
  const tool = useTool('totp-generator');
  const c = wsCopy(locale);
  const cfg = parseConfig(tool.text);
  const [code, setCode] = useState('');
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!cfg.valid) {
      setCode('');
      setError('');
      setRemaining(0);
      return;
    }
    let alive = true;
    const tick = async () => {
      try {
        const next = await totp(cfg.secret, cfg.period, cfg.digits);
        if (!alive) return;
        setCode(next);
        setError('');
        setRemaining(cfg.period - (Math.floor(Date.now() / 1000) % cfg.period));
      } catch (e) {
        if (alive) {
          setError(e instanceof Error ? e.message : String(e));
          setCode('');
        }
      }
    };
    void tick();
    const timer = window.setInterval(() => { void tick(); }, 500);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [cfg.secret, cfg.digits, cfg.period, cfg.valid, refresh]);

  if (!tool.spec) return <ToolLoading />;

  const display = code ? groupCode(code) : '';
  const progress = cfg.period > 0 ? Math.max(0, Math.min(100, (remaining / cfg.period) * 100)) : 0;
  const secretMasked = cfg.secret ? `${cfg.secret.slice(0, 4)}…${cfg.secret.slice(-4)}` : '';
  const copy = async () => {
    if (!code) return;
    if (await copyText(code)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    }
  };
  const invalidText = uiText(locale, '无效的 Base32 密钥或 otpauth 链接', 'Invalid Base32 secret or otpauth link');

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy()} disabled={!code}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act" type="button" onClick={() => setRefresh((value) => value + 1)} disabled={!cfg.valid}>
          <Icon name="zap" size={14} />{uiText(locale, '刷新', 'Refresh')}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : cfg.valid ? 'ok' : tool.text.trim() ? 'warn' : undefined}>
        {error
          ? error
          : !cfg.valid
            ? tool.text.trim()
              ? invalidText
              : c.inputPlaceholder
            : `${cfg.digits} ${specText(locale, 'Digits')} · ${cfg.period}s · ${uiText(locale, '剩余', 'Remaining')} ${remaining}s`}
      </ToolStatus>
      <Center>
        <Card
          title={specText(locale, 'Secret')}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div style={{ padding: 12 }}>
            <textarea
              className="ws-input ws-input-area"
              rows={3}
              aria-label={specText(locale, 'Secret')}
              placeholder={uiText(locale, '粘贴 Base32 密钥或 otpauth:// 链接…', 'Paste a Base32 secret or otpauth:// link…')}
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              spellCheck={false}
            />
            <p className="tk-note" style={{ marginTop: 8 }}>
              {uiText(locale, '支持原始密钥（如 JBSWY3DPEHPK3PXP）和 otpauth://totp/... 链接，链接里的 digits 与 period 会生效。', 'Accepts a raw secret (e.g. JBSWY3DPEHPK3PXP) or an otpauth://totp/... link; digits and period from the link are honoured.')}
            </p>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={cfg.valid ? `${cfg.digits} ${specText(locale, 'Digits')} · ${cfg.period}s` : undefined}
          tools={code ? <CopyIconButton onClick={() => void copy()} label={copied ? c.copied : c.copy} done={copied} /> : undefined}
        >
          {!cfg.valid ? (
            <div className="tk-empty-hint">
              {tool.text.trim() ? invalidText : uiText(locale, '输入密钥后这里会实时显示验证码。', 'Enter a secret and the live code appears here.')}
            </div>
          ) : error ? (
            <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
          ) : (
            <div className="ws-result-pad ws-result-stack">
              <div className="tk-time" style={{ letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums' }}>{display || '••• •••'}</div>
              <div style={{ height: 8, borderRadius: 8, background: 'var(--surface-2)', overflow: 'hidden' }}>
                <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', transition: 'width .45s linear' }} />
              </div>
              <div className="tk-actions-row" style={{ justifyContent: 'center' }}>
                <button className="btn btn-primary" type="button" onClick={() => void copy()} disabled={!code}>
                  <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
                </button>
                <button className="btn" type="button" onClick={() => setRefresh((value) => value + 1)}>
                  <Icon name="zap" size={14} />{uiText(locale, '刷新', 'Refresh')}
                </button>
              </div>
              <p className="tk-note" style={{ textAlign: 'center' }}>
                {uiText(locale, '剩余', 'Remaining')} {remaining}s · {cfg.digits} {specText(locale, 'Digits')} · {cfg.period}s
              </p>
            </div>
          )}
        </Card>
        {cfg.valid ? (
          <Card title={uiText(locale, '详情', 'Details')}>
            <ResultRow label={uiText(locale, '发行方', 'Issuer')} value={cfg.issuer || '—'} mono={false} />
            <ResultRow label={uiText(locale, '账号', 'Account')} value={cfg.account || '—'} mono={false} />
            <ResultRow label={specText(locale, 'Secret')} value={secretMasked} />
            <ResultRow label={specText(locale, 'Algorithm')} value="SHA-1 · TOTP" />
            <ResultRow label={specText(locale, 'Digits')} value={cfg.digits} />
            <ResultRow label={uiText(locale, '周期', 'Period')} value={`${cfg.period}s`} />
          </Card>
        ) : null}
      </Center>
    </>
  );
}
