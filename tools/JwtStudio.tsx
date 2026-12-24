'use client';

import { useEffect, useMemo, useState } from 'react';
import { uiText } from '@/lib/custom-i18n';
import type { Locale } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import {
  JWT_ALGS, b64urlEncodeText, decodeJsonPart, formatJwtTime, isJwtAlg, signJwtParts, splitToken, verifyJwtSignature, type JwtAlg,
} from '@/lib/jwt-crypto';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsPanel, WsSection, WsSwitch } from '@/components/Workspace';

const SAMPLE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const SAMPLE_SECRET = 'your-256-bit-secret';

function pretty(encoded: string): string {
  const decoded = decodeJsonPart(encoded);
  return decoded.ok ? JSON.stringify(decoded.value, null, 2) : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function JwtStudio({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const zh = locale === 'zh';
  const initial = splitToken(SAMPLE);
  const [parts, setParts] = useState(initial);
  const [headerDraft, setHeaderDraft] = useState(() => pretty(initial.header));
  const [payloadDraft, setPayloadDraft] = useState(() => pretty(initial.payload));
  const [keyText, setKeyText] = useState(SAMPLE_SECRET);
  const [keyBase64, setKeyBase64] = useState(false);
  const [mode, setMode] = useState<'verify' | 'sign'>('verify');
  const [busy, setBusy] = useState(false);
  const [verdict, setVerdict] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [copied, setCopied] = useState('');

  const decodedHeader = useMemo(() => decodeJsonPart(parts.header), [parts.header]);
  const decodedPayload = useMemo(() => decodeJsonPart(parts.payload), [parts.payload]);
  const headerObj = decodedHeader.ok && isRecord(decodedHeader.value) ? decodedHeader.value : null;
  const payloadObj = decodedPayload.ok && isRecord(decodedPayload.value) ? decodedPayload.value : null;
  const alg: JwtAlg = headerObj && typeof headerObj.alg === 'string' && isJwtAlg(headerObj.alg) ? headerObj.alg : 'HS256';
  const token = `${parts.header}.${parts.payload}.${parts.signature}`;
  const headerDraftValid = useMemo(() => { try { JSON.parse(headerDraft); return true; } catch { return false; } }, [headerDraft]);
  const payloadDraftValid = useMemo(() => { try { JSON.parse(payloadDraft); return true; } catch { return false; } }, [payloadDraft]);

  useEffect(() => {
    setHeaderDraft(decodedHeader.ok ? JSON.stringify(decodedHeader.value, null, 2) : '');
    setPayloadDraft(decodedPayload.ok ? JSON.stringify(decodedPayload.value, null, 2) : '');
  }, [parts.header, parts.payload]);

  const copy = async (value: string, key: string) => {
    if (!value) return;
    await copyText(value);
    setCopied(key);
    window.setTimeout(() => setCopied(''), 1400);
  };

  const updateDecoded = (which: 'header' | 'payload', text: string) => {
    if (which === 'header') setHeaderDraft(text); else setPayloadDraft(text);
    setVerdict(null);
    try {
      const parsed = JSON.parse(text);
      setParts((prev) => ({ ...prev, [which]: b64urlEncodeText(JSON.stringify(parsed)) }));
    } catch { /* keep the draft until it becomes valid JSON */ }
  };

  const changeAlg = (next: JwtAlg) => {
    const base = headerObj ?? {};
    const text = JSON.stringify({ ...base, alg: next }, null, 2);
    setHeaderDraft(text);
    setParts((prev) => ({ ...prev, header: b64urlEncodeText(text) }));
    setVerdict(null);
  };

  const run = async () => {
    setBusy(true);
    setVerdict(null);
    try {
      if (mode === 'verify') {
        if (!parts.signature) {
          setVerdict({ kind: 'error', text: uiText(locale, '缺少签名段，无法验证。', 'No signature segment to verify.') });
          return;
        }
        const result = await verifyJwtSignature(parts, alg, keyText, keyBase64);
        setVerdict(result.ok ? { kind: 'ok', text: uiText(locale, '签名有效（已验证）', 'Signature verified') } : { kind: 'error', text: result.error ? `${uiText(locale, '验证失败：', 'Verification failed: ')}${result.error}` : (uiText(locale, '签名无效', 'Invalid signature')) });
      } else {
        if (!keyText.trim()) {
          setVerdict({ kind: 'error', text: uiText(locale, '请填写密钥。', 'Enter a key first.') });
          return;
        }
        const signature = await signJwtParts(parts, alg, keyText, keyBase64);
        setParts((prev) => ({ ...prev, signature }));
        setVerdict({ kind: 'ok', text: uiText(locale, '已签名，Token 已更新。', 'Signed — the token has been updated.') });
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setVerdict({ kind: 'error', text: `${uiText(locale, '操作失败：', 'Failed: ')}${message}` });
    } finally {
      setBusy(false);
    }
  };

  const exportToken = () => {
    downloadBlob(new Blob([token], { type: 'text/plain;charset=utf-8' }), 'token.jwt');
  };

  const loadSample = () => {
    setParts(initial);
    setKeyText(SAMPLE_SECRET);
    setKeyBase64(false);
    setVerdict(null);
  };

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
  const keyPlaceholder = alg.startsWith('HS')
    ? (uiText(locale, '输入 HMAC 密钥，例如 your-256-bit-secret', 'Enter the HMAC secret, e.g. your-256-bit-secret'))
    : (mode === 'verify' ? (uiText(locale, '粘贴公钥 PEM 或公钥 JWK（RS / PS / ES / EdDSA）', 'Paste a public key PEM or public JWK (RS / PS / ES / EdDSA)')) : (uiText(locale, '粘贴私钥 PEM 或私钥 JWK（RS / PS / ES / EdDSA）', 'Paste a private key PEM or private JWK (RS / PS / ES / EdDSA)')));

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={busy} onClick={run}>{busy ? c.running : (mode === 'verify' ? (uiText(locale, '验证', 'Verify')) : (uiText(locale, '签名', 'Sign')))}</button>
        <button className="ws-act ws-act-copy" type="button" onClick={() => copy(token, 'token')}><Icon name={copied === 'token' ? 'check' : 'copy'} size={14} />{copied === 'token' ? c.copied : c.copy}</button>
        <button className="ws-act ws-act-primary" type="button" onClick={exportToken}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={verdict?.kind === 'ok' ? 'ok' : verdict?.kind === 'error' ? 'error' : undefined} aria-hidden />
        {verdict ? verdict.text : `${alg} · ${token.length} ${c.chars} · ${uiText(locale, '3 段式 Token', '3-part token')}`}
      </WorkspaceStatus>

      <div className="ws-main">
        <div className="ws-panes ws-panes--jwt">
          <WsPanel title={uiText(locale, '编码后的 Token', 'Encoded')} meta={`${token.length} ${c.chars}`} tools={<button className="ws-icon-btn" type="button" title={uiText(locale, '复制 Token', 'Copy token')} aria-label={uiText(locale, '复制 Token', 'Copy token')} onClick={() => copy(token, 'token')}><Icon name={copied === 'token' ? 'check' : 'copy'} size={15} /></button>}>
            <div className="ws-jwt-stack">
              <label className="ws-jwt-block ws-jwt-block--sm ws-jwt-header"><span>{uiText(locale, '头部', 'Header')}</span><textarea className="ws-jwt-area" aria-label={uiText(locale, '编码后的头部', 'Encoded header')} value={parts.header} onChange={(e) => { setParts((prev) => ({ ...prev, header: e.target.value.replace(/\s/g, '') })); setVerdict(null); }} spellCheck={false} wrap="off" /></label>
              <label className="ws-jwt-block ws-jwt-payload"><span>{uiText(locale, '载荷', 'Payload')}</span><textarea className="ws-jwt-area" aria-label={uiText(locale, '编码后的载荷', 'Encoded payload')} value={parts.payload} onChange={(e) => { setParts((prev) => ({ ...prev, payload: e.target.value.replace(/\s/g, '') })); setVerdict(null); }} spellCheck={false} wrap="off" /></label>
              <label className="ws-jwt-block ws-jwt-block--sm ws-jwt-signature"><span>{uiText(locale, '签名', 'Signature')}</span><textarea className="ws-jwt-area" aria-label={uiText(locale, '编码后的签名', 'Encoded signature')} value={parts.signature} onChange={(e) => { setParts((prev) => ({ ...prev, signature: e.target.value.replace(/\s/g, '') })); setVerdict(null); }} spellCheck={false} wrap="off" /></label>
            </div>
          </WsPanel>

          <WsPanel title={uiText(locale, '解码后的内容', 'Decoded')} meta={headerDraftValid && payloadDraftValid ? (uiText(locale, '编辑即更新 Token', 'edits update the token')) : (uiText(locale, 'JSON 无效', 'invalid JSON'))} tools={<button className="ws-icon-btn" type="button" title={uiText(locale, '复制 Token', 'Copy token')} aria-label={uiText(locale, '复制 Token', 'Copy token')} onClick={() => copy(token, 'token')}><Icon name={copied === 'token' ? 'check' : 'copy'} size={15} /></button>}>
            <div className="ws-jwt-stack">
              <label className="ws-jwt-block ws-jwt-block--sm ws-jwt-header"><span>{uiText(locale, '头部', 'Header')} {headerDraftValid ? '' : uiText(locale, '· JSON 无效', '· invalid JSON')}</span><textarea className="ws-jwt-area" aria-label={uiText(locale, '解码后的头部 JSON', 'Decoded header JSON')} value={headerDraft} onChange={(e) => updateDecoded('header', e.target.value)} spellCheck={false} wrap="off" /></label>
              <label className="ws-jwt-block ws-jwt-payload"><span>{uiText(locale, '载荷', 'Payload')} {payloadDraftValid ? '' : uiText(locale, '· JSON 无效', '· invalid JSON')}</span><textarea className="ws-jwt-area" aria-label={uiText(locale, '解码后的载荷 JSON', 'Decoded payload JSON')} value={payloadDraft} onChange={(e) => updateDecoded('payload', e.target.value)} spellCheck={false} wrap="off" /></label>
              <div className="ws-result-foot"><span>{alg} · {token.length} {c.chars}</span><button className="ws-mini-btn" type="button" onClick={() => copy(token, 'token')}><Icon name={copied === 'token' ? 'check' : 'copy'} size={12} />{copied === 'token' ? c.copied : c.copy}</button></div>
            </div>
          </WsPanel>
        </div>
      </div>

      <WsAside label={c.options}>
        <WsSection title={uiText(locale, '模式', 'Mode')}>
          <div className="ws-seg" role="radiogroup" aria-label={uiText(locale, '模式', 'Mode')}>
            <button type="button" role="radio" aria-checked={mode === 'verify'} className="ws-seg-btn" data-on={mode === 'verify'} onClick={() => { setMode('verify'); setVerdict(null); }}>{uiText(locale, '验证', 'Verify')}</button>
            <button type="button" role="radio" aria-checked={mode === 'sign'} className="ws-seg-btn" data-on={mode === 'sign'} onClick={() => { setMode('sign'); setVerdict(null); }}>{uiText(locale, '签名', 'Sign')}</button>
          </div>
        </WsSection>

        <WsSection title={mode === 'verify' ? (uiText(locale, '验证签名', 'Verify signature')) : (uiText(locale, '签发 Token', 'Sign token'))}>
          <label className="ws-field">
            <span className="ws-field-label">{uiText(locale, '算法', 'Algorithm')}</span>
            <select className="ws-select" value={alg} onChange={(e) => changeAlg(e.target.value as JwtAlg)}>
              {JWT_ALGS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="ws-field" style={{ marginTop: 12 }}>
            <span className="ws-field-label">{alg.startsWith('HS') ? (uiText(locale, '密钥', 'Secret')) : mode === 'verify' ? (uiText(locale, '公钥', 'Public key')) : (uiText(locale, '私钥', 'Private key'))}</span>
            <textarea className="ws-input ws-input-area" rows={5} value={keyText} onChange={(e) => setKeyText(e.target.value)} placeholder={keyPlaceholder} spellCheck={false} />
          </label>
          {alg.startsWith('HS') && (
            <div style={{ marginTop: 12 }}>
              <WsSwitch checked={keyBase64} onChange={setKeyBase64} label={uiText(locale, '密钥是 Base64 编码', 'Secret is base64 encoded')} />
            </div>
          )}
          <button className="btn btn-primary ws-btn-full" type="button" disabled={busy} onClick={run}><Icon name={mode === 'verify' ? 'shield' : 'lock'} size={14} />{busy ? c.running : mode === 'verify' ? (uiText(locale, '验证签名', 'Verify signature')) : (uiText(locale, '签发 Token', 'Sign token'))}</button>
          {verdict && <div className={'ws-verdict ws-verdict--' + verdict.kind} role="status"><Icon name={verdict.kind === 'ok' ? 'check' : 'close'} size={14} /><span>{verdict.text}</span></div>}
        </WsSection>

        <WsSection title={uiText(locale, '声明时间', 'Claims')} extra={expired ? <span className="ws-claim-expired">{uiText(locale, '已过期', 'expired')}</span> : exp !== null ? <span className="ws-claim-valid">{uiText(locale, '有效', 'valid')}</span> : undefined}>
          {claims.length ? (
            <dl className="ws-about">
              {claims.map(([key, value]) => <div key={key}><dt className="mono">{key}</dt><dd>{value}</dd></div>)}
            </dl>
          ) : (
            <p className="ws-aside-hint">{uiText(locale, 'Payload 中还没有 iss / sub / exp 等常见声明。', 'No common iss / sub / exp claims in the payload yet.')}</p>
          )}
        </WsSection>

        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" onClick={() => copy(token, 'token')}><Icon name={copied === 'token' ? 'check' : 'copy'} size={14} />{uiText(locale, '复制完整 Token', 'Copy full token')}</button>
          <button className="btn ws-btn-full" type="button" onClick={exportToken}><Icon name="download" size={14} />{uiText(locale, '导出 .jwt 文件', 'Export .jwt file')}</button>
          <button className="btn ws-btn-full" type="button" onClick={loadSample}>{uiText(locale, '恢复示例 Token', 'Load sample token')}</button>
        </WsSection>

        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '解码、编辑、HMAC / RSA / ECDSA / EdDSA 验证与签名全部用 Web Crypto 在本地完成；Token 和密钥不会上传。对称算法请使用足够长的随机密钥。', 'Decoding, editing and HMAC / RSA / ECDSA / EdDSA verification and signing run locally with Web Crypto. Tokens and keys never leave this tab. Use a long random secret for symmetric algorithms.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
