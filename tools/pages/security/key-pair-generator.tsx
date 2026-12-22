'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Algo = 'ed25519' | 'p256' | 'p384' | 'rsa2048' | 'rsa3072' | 'rsa4096';

const ALGOS: { value: Algo; label: string }[] = [
  { value: 'ed25519', label: 'Ed25519' },
  { value: 'p256', label: 'ECDSA P-256' },
  { value: 'p384', label: 'ECDSA P-384' },
  { value: 'rsa2048', label: 'RSA 2048' },
  { value: 'rsa3072', label: 'RSA 3072' },
  { value: 'rsa4096', label: 'RSA 4096' },
];

function toPem(label: string, der: ArrayBuffer): string {
  const bytes = new Uint8Array(der);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const lines = btoa(binary).match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

interface KeyResult { algo: Algo; publicPem: string; privatePem: string; ms: number; }

async function generatePair(algo: Algo): Promise<KeyResult> {
  const started = performance.now();
  let params: RsaHashedKeyGenParams | EcKeyGenParams;
  if (algo === 'ed25519') params = { name: 'Ed25519' } as unknown as EcKeyGenParams;
  else if (algo === 'p256' || algo === 'p384') params = { name: 'ECDSA', namedCurve: algo === 'p256' ? 'P-256' : 'P-384' };
  else params = { name: 'RSASSA-PKCS1-v1_5', modulusLength: Number(algo.slice(3)), publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  const pair = await crypto.subtle.generateKey(params, true, ['sign', 'verify']);
  const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  return {
    algo,
    publicPem: toPem('PUBLIC KEY', spki),
    privatePem: toPem('PRIVATE KEY', pkcs8),
    ms: Math.round(performance.now() - started),
  };
}

/** Key Pair Generator: T5 with Ed25519 / ECDSA / RSA PEM output (SPKI public + PKCS#8 private). */
export default function KeyPairGeneratorPage({ locale }: PageProps) {
  const tool = useTool('key-pair-generator', { auto: false });
  const c = wsCopy(locale);
  const [algo, setAlgo] = useState<Algo>('ed25519');
  const [keys, setKeys] = useState<KeyResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'pub' | 'priv' | ''>('');
  const seq = useRef(0);
  const specReady = Boolean(tool.spec);

  const make = useCallback(async (target: Algo) => {
    const mine = ++seq.current;
    setBusy(true);
    setError('');
    try {
      const next = await generatePair(target);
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
    void make(algo);
  }, [specReady, algo, make]);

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
    downloadBlob(new Blob([value + '\n'], { type: 'application/x-pem-file' }), which === 'pub' ? 'public-key.pem' : 'private-key.pem');
  };
  const algoLabel = ALGOS.find((item) => item.value === (keys?.algo ?? algo))?.label ?? algo;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={() => void make(algo)} disabled={busy}>
          <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '生成密钥对', 'Generate key pair')}
        </button>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy('pub')} disabled={!keys}>
          <Icon name={copied === 'pub' ? 'check' : 'copy'} size={14} />{uiText(locale, '复制公钥', 'Copy public key')}
        </button>
        <button className="ws-act" type="button" onClick={() => exportPem('priv')} disabled={!keys}>
          <Icon name="download" size={14} />{uiText(locale, '导出私钥', 'Export private key')}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : keys ? 'ok' : undefined}>
        {error ? error : busy ? c.running : keys ? `${algoLabel} · ${keys.ms} ms` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Algorithm')}</span>
              <select className="ws-select" value={algo} onChange={(e) => setAlgo(e.target.value as Algo)}>
                {ALGOS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              <small>{uiText(locale, 'PEM 输出：SPKI 公钥 + PKCS#8 私钥', 'PEM output: SPKI public key + PKCS#8 private key')}</small>
            </label>
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={() => void make(algo)} disabled={busy}>
              <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '生成密钥对', 'Generate key pair')}
            </button>
            <span className="tk-note">{uiText(locale, '密钥在本机由 Web Crypto 生成，私钥不会上传；请妥善保存。', 'Keys are generated locally with Web Crypto; the private key is never uploaded.')}</span>
          </div>
        </Card>
        {error ? (
          <Card title={c.result}>
            <div className="ws-result-pad"><div className="notice" data-tone="error">{error}</div></div>
          </Card>
        ) : null}
        <Card
          title={uiText(locale, '公钥', 'Public key')}
          meta="SPKI · PEM"
          tools={keys ? (
            <>
              <CopyIconButton onClick={() => void copy('pub')} label={copied === 'pub' ? c.copied : c.copy} done={copied === 'pub'} />
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => exportPem('pub')}>
                <Icon name="download" size={15} />
              </button>
            </>
          ) : undefined}
        >
          {keys ? <pre className="tk-pre">{keys.publicPem}</pre> : <div className="tk-empty-hint">{busy ? c.running : c.emptyResultTitle}</div>}
        </Card>
        <Card
          title={uiText(locale, '私钥', 'Private key')}
          meta="PKCS#8 · PEM"
          tools={keys ? (
            <>
              <CopyIconButton onClick={() => void copy('priv')} label={copied === 'priv' ? c.copied : c.copy} done={copied === 'priv'} />
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={() => exportPem('priv')}>
                <Icon name="download" size={15} />
              </button>
            </>
          ) : undefined}
        >
          {keys ? <pre className="tk-pre">{keys.privatePem}</pre> : <div className="tk-empty-hint">{busy ? c.running : c.emptyResultTitle}</div>}
        </Card>
      </Center>
    </>
  );
}
