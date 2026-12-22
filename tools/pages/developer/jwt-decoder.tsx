'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText } from '@/lib/format';
import { decodeJsonPart, formatJwtTime, isJwtAlg, splitToken, verifyJwtSignature, type JwtAlg } from '@/lib/jwt-crypto';
import { Icon } from '@/components/icons';
import { WsAside, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';
import { PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** JWT Decoder: token input, decoded parts and local signature verification (T2). */
export default function JwtDecoderPage({ locale }: PageProps) {
  const tool = useTool('jwt-decoder');
  const c = wsCopy(locale);
  const [keyText, setKeyText] = useState('your-256-bit-secret');
  const [keyBase64, setKeyBase64] = useState(false);
  const [verdict, setVerdict] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  const parts = splitToken(tool.text);
  const headerDecoded = decodeJsonPart(parts.header);
  const payloadDecoded = decodeJsonPart(parts.payload);
  const headerObj = headerDecoded.ok && headerDecoded.value && typeof headerDecoded.value === 'object' && !Array.isArray(headerDecoded.value)
    ? headerDecoded.value as Record<string, unknown>
    : null;
  const payloadObj = payloadDecoded.ok && payloadDecoded.value && typeof payloadDecoded.value === 'object' && !Array.isArray(payloadDecoded.value)
    ? payloadDecoded.value as Record<string, unknown>
    : null;
  const rawAlg = headerObj && typeof headerObj.alg === 'string' ? headerObj.alg : '';
  const alg: JwtAlg = isJwtAlg(rawAlg) ? rawAlg : 'HS256';
  const claims: [string, string][] = [];
  if (payloadObj) {
    for (const key of ['iss', 'sub', 'aud', 'iat', 'nbf', 'exp']) {
      const value = payloadObj[key];
      if (value === undefined) continue;
      if (key === 'iat' || key === 'nbf' || key === 'exp') claims.push([key, formatJwtTime(value)]);
      else claims.push([key, typeof value === 'string' ? value : JSON.stringify(value)]);
    }
  }
  const exp = payloadObj && typeof payloadObj.exp === 'number' ? payloadObj.exp : null;
  const expired = exp !== null && exp * 1000 < Date.now();

  const copyToken = async () => {
    const token = tool.text.trim();
    if (!token) return;
    const ok = await copyText(token);
    if (ok) {
      setCopiedToken(true);
      window.setTimeout(() => setCopiedToken(false), 1400);
    }
  };

  const verify = async () => {
    setBusy(true);
    setVerdict(null);
    try {
      if (!parts.signature) {
        setVerdict({ kind: 'error', text: uiText(locale, '缺少签名段，无法验证。', 'No signature segment to verify.') });
        return;
      }
      if (rawAlg && !isJwtAlg(rawAlg)) {
        setVerdict({ kind: 'error', text: uiText(locale, '不支持的算法：', 'Unsupported algorithm: ') + rawAlg });
        return;
      }
      if (!keyText.trim()) {
        setVerdict({ kind: 'error', text: uiText(locale, '请填写密钥。', 'Enter a key first.') });
        return;
      }
      const result = await verifyJwtSignature(parts, alg, keyText, keyBase64);
      if (result.ok) setVerdict({ kind: 'ok', text: uiText(locale, '签名有效（已验证）', 'Signature verified') });
      else setVerdict({ kind: 'error', text: result.error ? uiText(locale, '验证失败：', 'Verification failed: ') + result.error : uiText(locale, '签名无效', 'Invalid signature') });
    } catch (error) {
      setVerdict({ kind: 'error', text: uiText(locale, '验证失败：', 'Verification failed: ') + (error instanceof Error ? error.message : String(error)) });
    } finally {
      setBusy(false);
    }
  };

  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const token = tool.text.trim();
  const statusText = verdict
    ? verdict.text
    : tool.error
      ? tool.error
      : token
        ? (rawAlg || 'JWT') + ' · ' + token.split('.').length + ' ' + uiText(locale, '段 Token', 'token parts') + ' · ' + [...token].length + ' ' + c.chars
        : c.emptyResultTitle;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={verdict ? (verdict.kind === 'ok' ? 'ok' : 'error') : tool.error ? 'error' : token ? 'ok' : undefined}>
        {statusText}
      </ToolStatus>
      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, 'Token', 'Token')}
            meta={token ? token.length + ' ' + c.chars : undefined}
            tools={(
              <>
                <button className="ws-icon-btn" type="button" title={copiedToken ? c.copied : c.copy} aria-label={uiText(locale, '复制 Token', 'Copy token')} disabled={!token} onClick={() => void copyToken()}>
                  <Icon name={copiedToken ? 'check' : 'copy'} size={15} />
                </button>
                <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => { tool.reset(); setVerdict(null); }}>
                  <Icon name="close" size={15} />
                </button>
              </>
            )}
          >
            <textarea
              className="ws-textarea"
              aria-label="JWT token"
              placeholder={uiText(locale, '粘贴 JWT，例如 header.payload.signature', 'Paste a JWT, e.g. header.payload.signature')}
              value={tool.text}
              onChange={(e) => { tool.setText(e.target.value); setVerdict(null); }}
              spellCheck={false}
              wrap="off"
            />
          </WsPanel>
          <WsPanel
            title={uiText(locale, '解码结果', 'Decoded')}
            meta={out ? uiText(locale, '头部 · 载荷 · 签名', 'Header · payload · signature') : undefined}
            tools={out ? (
              <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
                <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
              </button>
            ) : undefined}
          >
            {out ? (
              <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                <pre className="tk-pre">{out}</pre>
              </div>
            ) : (
              <div className="tk-empty-hint" data-tone={tool.error ? 'error' : undefined}>{tool.error || c.emptyResultTitle}</div>
            )}
          </WsPanel>
        </div>
      </div>
      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '签名验证', 'Signature verification')}>
          <div className="tk-result-row" style={{ padding: '8px 0', borderBottom: '1px solid var(--edge)' }}>
            <span>{uiText(locale, '算法', 'Algorithm')}</span>
            <strong className="mono">{rawAlg || '—'}</strong>
          </div>
          <label className="ws-field" style={{ marginTop: 10 }}>
            <span className="ws-field-label">{alg.startsWith('HS') ? uiText(locale, 'HMAC 密钥', 'HMAC secret') : uiText(locale, '公钥', 'Public key')}</span>
            <textarea
              className="ws-input ws-input-area mono"
              rows={4}
              value={keyText}
              onChange={(e) => { setKeyText(e.target.value); setVerdict(null); }}
              placeholder={alg.startsWith('HS') ? uiText(locale, '输入 HMAC 密钥', 'Enter the HMAC secret') : uiText(locale, '粘贴公钥 PEM 或公钥 JWK', 'Paste a public key PEM or public JWK')}
              spellCheck={false}
            />
          </label>
          {alg.startsWith('HS') ? (
            <div style={{ marginTop: 10 }}>
              <WsSwitch checked={keyBase64} onChange={(next) => { setKeyBase64(next); setVerdict(null); }} label={uiText(locale, '密钥是 Base64 编码', 'Secret is base64 encoded')} />
            </div>
          ) : null}
          <button className="btn btn-primary ws-btn-full" type="button" disabled={busy || !token} onClick={() => void verify()}>
            <Icon name="shield" size={14} />{busy ? c.running : uiText(locale, '验证签名', 'Verify signature')}
          </button>
          {verdict ? (
            <div className={'ws-verdict ws-verdict--' + (verdict.kind === 'ok' ? 'ok' : 'error')} role="status" style={{ marginTop: 10 }}>
              <Icon name={verdict.kind === 'ok' ? 'check' : 'close'} size={14} /><span>{verdict.text}</span>
            </div>
          ) : null}
        </WsSection>
        <WsSection
          title={uiText(locale, '声明', 'Claims')}
          extra={expired ? <span className="ws-claim-expired">{uiText(locale, '已过期', 'expired')}</span> : exp !== null ? <span className="ws-claim-valid">{uiText(locale, '有效', 'valid')}</span> : undefined}
        >
          {claims.length ? (
            <dl className="ws-about">
              {claims.map(([key, value]) => (
                <div key={key}><dt className="mono">{key}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="ws-aside-hint">{uiText(locale, 'Payload 中没有 iss / sub / aud / iat / nbf / exp 等常见声明。', 'No common iss / sub / aud / iat / nbf / exp claims in the payload.')}</p>
          )}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '解码与 HMAC / RSA / ECDSA / EdDSA 验证都在本地用 Web Crypto 完成，Token 与密钥不会上传。', 'Decoding and HMAC / RSA / ECDSA / EdDSA verification run locally with Web Crypto; tokens and keys never leave this tab.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
