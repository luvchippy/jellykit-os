'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { splitToken, decodeJsonPart } from '@/lib/jwt-crypto';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function formatEpoch(seconds: number): string {
  return new Date(seconds * 1000).toLocaleString();
}

function formatDuration(total: number): string {
  const s = Math.max(0, Math.floor(Math.abs(total)));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (!d && !h) parts.push(`${r}s`);
  return parts.join(' ');
}

/** Token Inspector: T5 segmented decode card (header / payload / signature) with live expiry status. */
export default function JwtInspectPage({ locale }: PageProps) {
  const tool = useTool('jwt-inspect');
  const c = wsCopy(locale);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (!tool.spec) return <ToolLoading />;

  const token = tool.text.trim();
  const parts = splitToken(token);
  const header = parts.header ? decodeJsonPart(parts.header) : null;
  const payload = parts.payload ? decodeJsonPart(parts.payload) : null;
  const headerObj = header && header.ok ? asRecord(header.value) : null;
  const payloadObj = payload && payload.ok ? asRecord(payload.value) : null;
  const alg = typeof headerObj?.alg === 'string' ? headerObj.alg : '';
  const exp = payloadObj && typeof payloadObj.exp === 'number' ? payloadObj.exp : null;
  const nbf = payloadObj && typeof payloadObj.nbf === 'number' ? payloadObj.nbf : null;
  const iat = payloadObj && typeof payloadObj.iat === 'number' ? payloadObj.iat : null;
  const expired = exp !== null && now >= exp;
  const notYet = nbf !== null && now < nbf;
  const decoded = Boolean(headerObj && payloadObj);

  const stateLabel = !decoded
    ? uiText(locale, '不是有效的 JWT', 'Not a valid JWT')
    : expired
      ? uiText(locale, '已过期', 'Expired')
      : notYet
        ? uiText(locale, '尚未生效', 'Not active yet')
        : exp !== null
          ? uiText(locale, '有效', 'Valid')
          : uiText(locale, '无过期时间', 'No expiry');

  const claims: [string, string][] = [];
  if (payloadObj) {
    if (typeof payloadObj.iss === 'string') claims.push(['iss', payloadObj.iss]);
    if (typeof payloadObj.sub === 'string') claims.push(['sub', payloadObj.sub]);
    if (typeof payloadObj.aud === 'string') claims.push(['aud', payloadObj.aud]);
    else if (Array.isArray(payloadObj.aud)) claims.push(['aud', payloadObj.aud.map(String).join(', ')]);
    if (typeof payloadObj.jti === 'string') claims.push(['jti', payloadObj.jti]);
    if (iat !== null) claims.push(['iat', `${formatEpoch(iat)} · ${formatDuration(now - iat)} ${uiText(locale, '前', 'ago')}`]);
    if (nbf !== null) claims.push(['nbf', `${formatEpoch(nbf)} · ${notYet ? uiText(locale, '尚未生效', 'Not active yet') : uiText(locale, '已生效', 'active')}`]);
    if (exp !== null) {
      claims.push([
        'exp',
        expired
          ? `${formatEpoch(exp)} · ${uiText(locale, '已过期', 'Expired')} ${formatDuration(now - exp)}`
          : `${formatEpoch(exp)} · ${uiText(locale, '剩余', 'Remaining')} ${formatDuration(exp - now)}`,
      ]);
    }
  }

  const tone = !token ? undefined : !decoded ? 'error' : expired ? 'error' : notYet ? 'warn' : 'ok';

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tone}>
        {!token ? c.emptyResultTitle : decoded ? `${alg || 'JWT'} · ${stateLabel}${exp !== null ? ' · ' + formatDuration(expired ? now - exp : exp - now) : ''}` : stateLabel}
      </ToolStatus>
      <Center>
        <Card
          title="JWT"
          meta={`${token.length} ${c.chars}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div style={{ padding: 12 }}>
            <textarea
              className="ws-input ws-input-area"
              rows={4}
              aria-label="JWT"
              placeholder={uiText(locale, '粘贴 JWT 令牌…', 'Paste a JWT token…')}
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              spellCheck={false}
            />
          </div>
        </Card>
        {token ? (
          <Card title={uiText(locale, '解码结果', 'Decoded')} meta={parts.signature ? uiText(locale, '3 段', '3 parts') : uiText(locale, '2 段', '2 parts')}>
            <div className="ws-result-pad ws-result-stack">
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '头部', 'Header')}{alg ? ` · ${alg}` : ''}</span>
                {header && header.ok ? (
                  <pre className="tk-pre" style={{ padding: 0 }}>{JSON.stringify(header.value, null, 2)}</pre>
                ) : (
                  <strong className="mono">{header ? header.error : '—'}</strong>
                )}
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '载荷', 'Payload')}</span>
                {payload && payload.ok ? (
                  <pre className="tk-pre" style={{ padding: 0 }}>{JSON.stringify(payload.value, null, 2)}</pre>
                ) : (
                  <strong className="mono">{payload ? payload.error : '—'}</strong>
                )}
              </div>
              <div className="tk-result-tile tk-result-tile--wide">
                <span>{uiText(locale, '签名', 'Signature')}</span>
                <strong className="mono" style={{ fontSize: 13 }}>{parts.signature || '—'}</strong>
                <small>{uiText(locale, '本页只解码，不验证签名。', 'Decoded only — the signature is not verified here.')}</small>
              </div>
            </div>
          </Card>
        ) : null}
        {token && payloadObj ? (
          <Card
            title={uiText(locale, '声明', 'Claims')}
            meta={stateLabel}
          >
            {claims.length ? (
              claims.map(([key, value]) => <ResultRow key={key} label={key} value={value} />)
            ) : (
              <div className="tk-empty-hint">{uiText(locale, '载荷中没有常见的 iss / sub / exp 声明。', 'No common iss / sub / exp claims in the payload yet.')}</div>
            )}
          </Card>
        ) : null}
      </Center>
    </>
  );
}
