'use client';

import { useEffect, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { JWT_ALGS, b64urlEncodeText, signJwtParts, type JwtAlg } from '@/lib/jwt-crypto';
import { Icon } from '@/components/icons';
import { WsSwitch } from '@/components/Workspace';
import { Card, Center, FieldGrid, PageProps, ResultPre, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** JWT Generator: payload + algorithm + key, signed locally with Web Crypto (T5). */
export default function JwtGeneratorPage({ locale }: PageProps) {
  const tool = useTool('jwt-generator');
  const c = wsCopy(locale);
  const [alg, setAlg] = useState<JwtAlg>('HS256');
  const [keyText, setKeyText] = useState('your-256-bit-secret');
  const [keyBase64, setKeyBase64] = useState(false);
  const [token, setToken] = useState('');
  const [signError, setSignError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!tool.spec) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      void (async () => {
        if (!alive) return;
        setBusy(true);
        setSignError('');
        let payload: unknown;
        try {
          payload = JSON.parse(tool.text || '{}');
        } catch (error) {
          if (alive) {
            setToken('');
            setSignError(uiText(locale, 'Payload 不是有效 JSON：', 'Payload is not valid JSON: ') + (error instanceof Error ? error.message : String(error)));
            setBusy(false);
          }
          return;
        }
        try {
          if (!keyText.trim()) {
            if (alive) {
              setToken('');
              setSignError(uiText(locale, '请填写密钥。', 'Enter a key first.'));
            }
            return;
          }
          const header = { alg, typ: 'JWT' };
          const head = b64urlEncodeText(JSON.stringify(header));
          const body = b64urlEncodeText(JSON.stringify(payload));
          const signature = await signJwtParts({ header: head, payload: body }, alg, keyText, keyBase64);
          if (alive) {
            setToken(head + '.' + body + '.' + signature);
            setSignError('');
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (alive) {
            setToken('');
            if (alg === 'EdDSA' && /ed25519|not supported|unsupported|notsupported|operation/i.test(message)) {
              setSignError(uiText(locale, '当前浏览器不支持 Ed25519 签名，请换用其他算法。', 'This browser does not support Ed25519 signing; choose another algorithm.'));
            } else {
              setSignError(message || uiText(locale, '签名失败', 'Signing failed'));
            }
          }
        } finally {
          if (alive) setBusy(false);
        }
      })();
    }, 200);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [tool.spec, tool.text, alg, keyText, keyBase64, locale]);

  const copyToken = async () => {
    if (!token) return;
    const ok = await copyText(token);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const exportToken = () => {
    if (token) downloadBlob(new Blob([token], { type: 'text/plain;charset=utf-8' }), 'token.jwt');
  };

  if (!tool.spec) return <ToolLoading />;
  const statusText = signError ? signError : busy ? c.running : token ? alg + ' · ' + uiText(locale, '已签名', 'signed') + ' · ' + token.length + ' ' + c.chars : c.emptyResultTitle;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-copy" type="button" disabled={!token} onClick={() => void copyToken()}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!token} onClick={exportToken}>
          <Icon name="download" size={14} />{c.export}
        </button>
      </ToolActions>
      <ToolStatus tone={signError ? 'error' : token ? 'ok' : undefined}>{statusText}</ToolStatus>
      <Center>
        <Card
          title={uiText(locale, '载荷与密钥', 'Payload and key')}
          tools={(
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => tool.reset()}>
              <Icon name="close" size={15} />
            </button>
          )}
        >
          <FieldGrid>
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{uiText(locale, '载荷（JSON）', 'Payload (JSON)')}</span>
              <textarea
                className="ws-input ws-input-area mono"
                rows={6}
                value={tool.text}
                onChange={(e) => tool.setText(e.target.value)}
                placeholder='{"sub":"1234567890","name":"Ada"}'
                spellCheck={false}
              />
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '算法', 'Algorithm')}</span>
              <select className="ws-select mono" value={alg} onChange={(e) => setAlg(e.target.value as JwtAlg)}>
                {JWT_ALGS.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{alg.startsWith('HS') ? uiText(locale, '密钥', 'Secret') : uiText(locale, '私钥', 'Private key')}</span>
              <textarea
                className="ws-input ws-input-area mono"
                rows={alg.startsWith('HS') ? 3 : 6}
                value={keyText}
                onChange={(e) => setKeyText(e.target.value)}
                placeholder={alg.startsWith('HS') ? 'your-256-bit-secret' : uiText(locale, '粘贴 PEM 或 JWK 私钥', 'Paste a PEM or JWK private key')}
                spellCheck={false}
              />
            </label>
            {alg.startsWith('HS') ? (
              <div style={{ gridColumn: '1 / -1' }}>
                <WsSwitch checked={keyBase64} onChange={setKeyBase64} label={uiText(locale, '密钥是 Base64 编码', 'Secret is base64 encoded')} />
              </div>
            ) : null}
          </FieldGrid>
          <p className="tk-note" style={{ padding: '0 16px 14px' }}>{uiText(locale, '使用 Web Crypto 在本地签名；RS / PS / ES 需要对应的 PEM 或 JWK 私钥，EdDSA 取决于浏览器是否支持 Ed25519。', 'Signing runs locally with Web Crypto; RS / PS / ES need a matching PEM or JWK private key, and EdDSA depends on browser Ed25519 support.')}</p>
        </Card>
        <Card
          title={uiText(locale, '已签名 Token', 'Signed token')}
          meta={token ? alg + ' · ' + token.length + ' ' + c.chars : undefined}
          tools={token ? (
            <button className="ws-icon-btn" type="button" title={copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void copyToken()}>
              <Icon name={copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {token ? (
            <>
              <pre className="tk-pre" style={{ wordBreak: 'break-all' }}>{token}</pre>
              <div style={{ padding: '0 16px 14px' }}>
                <div className="tk-result-grid">
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '算法', 'Algorithm')}</span>
                    <strong className="mono" style={{ fontSize: 16 }}>{alg}</strong>
                  </div>
                  <div className="tk-result-tile">
                    <span>{uiText(locale, '签名长度', 'Signature length')}</span>
                    <strong className="mono" style={{ fontSize: 16 }}>{token.split('.')[2]?.length ?? 0}</strong>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="tk-empty-hint" data-tone={signError ? 'error' : undefined}>{busy ? c.running : (signError || c.emptyResultTitle)}</div>
          )}
          {tool.result?.text ? (
            <details className="tk-note" style={{ padding: '0 16px 14px' }}>
              <summary>{uiText(locale, '引擎原始输出（未签名）', 'Raw engine output (unsigned)')}</summary>
              <ResultPre>{tool.result.text}</ResultPre>
            </details>
          ) : null}
        </Card>
      </Center>
    </>
  );
}
