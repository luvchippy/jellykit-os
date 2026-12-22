'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

const BITS = [2048, 3072, 4096] as const;
type Bits = (typeof BITS)[number];

function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function toPem(label: string, der: ArrayBuffer): string {
  const lines = bytesToB64(new Uint8Array(der)).match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

interface RsaResult { bits: Bits; publicPem: string; privatePem: string; fingerprint: string; ms: number; }

async function generateRsa(bits: Bits): Promise<RsaResult> {
  const started = performance.now();
  const params: RsaHashedKeyGenParams = {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: bits,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  };
  const pair = await crypto.subtle.generateKey(params, true, ['sign', 'verify']);
  const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', spki));
  return {
    bits,
    publicPem: toPem('PUBLIC KEY', spki),
    privatePem: toPem('PRIVATE KEY', pkcs8),
    fingerprint: 'SHA256:' + bytesToB64(digest).replace(/=+$/, ''),
    ms: Math.round(performance.now() - started),
  };
}

/** RSA Key Generator: T5 with 2048 / 3072 / 4096-bit selector, PEM output and SHA-256 key fingerprint. */
export default function RsaKeyGeneratorPage({ locale }: PageProps) {
  const tool = useTool('rsa-key-generator', { auto: false });
  const c = wsCopy(locale);
  const [bits, setBits] = useState<Bits>(2048);
  const [keys, setKeys] = useState<RsaResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'pub' | 'priv' | ''>('');
  const seq = useRef(0);
  const specReady = Boolean(tool.spec);

  const make = useCallback(async (target: Bits) => {
    const mine = ++seq.current;
    setBusy(true);
    setError('');
    try {
      const next = await generateRsa(target);
      if (mine === seq.current) setKeys(next);
    } catch (e) {
      if (mine === seq.current) {
        setError(e instanceof Error ? e.message : String(e));
        setKeys(null);
      }
    } finally {
      if (mine === seq.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!specReady) return;
    void make(bits);
  }, [specReady, bits, make]);

  if (!tool.spec) return <ToolLoading />;

  const copy = async (which: 'pub' | 'priv') => {
    if (!keys) return;
    const value = which === 'pub' ? keys.publicPem : keys.privatePem;
    if (await copyText(value)) {
      setCopied(which);
      window.setTimeout(() => setCopied(''), 1400);
    }
  };
  const exportPem = (which: 'pub' | 'priv') => {
    if (!keys) return;
    const value = which === 'pub' ? keys.publicPem : keys.privatePem;
    downloadBlob(new Blob([value + '\n'], { type: 'application/x-pem-file' }), which === 'pub' ? 'rsa-public.pem' : 'rsa-private.pem');
  };

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={() => void make(bits)} disabled={busy}>
          <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '生成 RSA 密钥', 'Generate RSA key')}
        </button>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy('pub')} disabled={!keys}>
          <Icon name={copied === 'pub' ? 'check' : 'copy'} size={14} />{uiText(locale, '复制公钥', 'Copy public key')}
        </button>
        <button className="ws-act" type="button" onClick={() => exportPem('priv')} disabled={!keys}>
          <Icon name="download" size={14} />{uiText(locale, '导出私钥', 'Export private key')}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : keys ? 'ok' : undefined}>
        {error ? error : busy ? c.running : keys ? `RSA-${keys.bits} · ${keys.ms} ms` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <div style={{ padding: '16px 16px 0' }}>
            <span className="ws-field-label">{uiText(locale, '密钥长度', 'Key size')}</span>
            <div className="ws-seg" style={{ marginTop: 6 }}>
              {BITS.map((value) => (
                <button key={value} type="button" className="ws-seg-btn" data-on={bits === value} onClick={() => setBits(value)}>
                  {value}-bit
                </button>
              ))}
            </div>
          </div>
          <div className="tk-actions-row" style={{ padding: '14px 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={() => void make(bits)} disabled={busy}>
              <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '生成 RSA 密钥', 'Generate RSA key')}
            </button>
            <span className="tk-note">{uiText(locale, 'RSASSA-PKCS1-v1_5 · SHA-256 · 公钥 SPKI / 私钥 PKCS#8', 'RSASSA-PKCS1-v1_5 · SHA-256 · public SPKI / private PKCS#8')}</span>
          </div>
        </Card>
        {error ? (
          <Card title={c.result}>
            <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
          </Card>
        ) : null}
        <Card title={uiText(locale, '公钥', 'Public key')} meta={keys ? `${keys.bits}-bit · SPKI` : 'SPKI · PEM'} tools={keys ? (
          <>
            <CopyIconButton onClick={() => void copy('pub')} label={copied === 'pub' ? c.copied : c.copy} done={copied === 'pub'} />
            <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => exportPem('pub')}>
              <Icon name="download" size={15} />
            </button>
          </>
        ) : undefined}>
          {keys ? <pre className="tk-pre">{keys.publicPem}</pre> : <div className="tk-empty-hint">{busy ? c.running : c.emptyResultTitle}</div>}
        </Card>
        <Card title={uiText(locale, '私钥', 'Private key')} meta={keys ? `${keys.bits}-bit · PKCS#8` : 'PKCS#8 · PEM'} tools={keys ? (
          <>
            <CopyIconButton onClick={() => void copy('priv')} label={copied === 'priv' ? c.copied : c.copy} done={copied === 'priv'} />
            <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => exportPem('priv')}>
              <Icon name="download" size={15} />
            </button>
          </>
        ) : undefined}>
          {keys ? <pre className="tk-pre">{keys.privatePem}</pre> : <div className="tk-empty-hint">{busy ? c.running : c.emptyResultTitle}</div>}
        </Card>
        {keys ? (
          <Card title={uiText(locale, '密钥指纹', 'Key fingerprint')} meta="SHA-256">
            <ResultRow label="SHA256" value={keys.fingerprint} />
          </Card>
        ) : null}
      </Center>
    </>
  );
}
