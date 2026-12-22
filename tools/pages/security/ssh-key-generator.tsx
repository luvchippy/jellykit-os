'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, FieldGrid, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

type Algo = 'ed25519' | 'rsa2048' | 'rsa3072' | 'rsa4096';
type Tab = 'public' | 'private' | 'pem';

const ALGOS: { value: Algo; label: string }[] = [
  { value: 'ed25519', label: 'Ed25519' },
  { value: 'rsa2048', label: 'RSA 2048' },
  { value: 'rsa3072', label: 'RSA 3072' },
  { value: 'rsa4096', label: 'RSA 4096' },
];

const isRsa = (algo: Algo) => algo !== 'ed25519';

function enc(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function concat(...parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const part of parts) total += part.length;
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function u32(value: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, false);
  return out;
}

function sshString(value: Uint8Array): Uint8Array {
  return concat(u32(value.length), value);
}

function sshText(value: string): Uint8Array {
  return sshString(enc(value));
}

function b64urlBytes(value: string): Uint8Array {
  const norm = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function wrap70(value: string): string {
  return (value.match(/.{1,70}/g) ?? []).join('\n');
}

function mpint(raw: Uint8Array): Uint8Array {
  let i = 0;
  while (i < raw.length - 1 && raw[i] === 0) i++;
  let value = raw.slice(i);
  if (value.length === 0) value = new Uint8Array([0]);
  if (value[0] & 0x80) {
    const padded = new Uint8Array(value.length + 1);
    padded.set(value, 1);
    value = padded;
  }
  return sshString(value);
}

function toPem(label: string, der: ArrayBuffer): string {
  const lines = bytesToB64(new Uint8Array(der)).match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`;
}

interface KeyMaterial { algo: Algo; publicJwk: JsonWebKey; privateJwk: JsonWebKey; pemPrivate: string; ms: number; }

async function generateSshKey(algo: Algo): Promise<KeyMaterial> {
  const started = performance.now();
  const params: RsaHashedKeyGenParams | EcKeyGenParams = isRsa(algo)
    ? { name: 'RSASSA-PKCS1-v1_5', modulusLength: Number(algo.slice(3)), publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
    : ({ name: 'Ed25519' } as unknown as EcKeyGenParams);
  const pair = await crypto.subtle.generateKey(params, true, ['sign', 'verify']);
  const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
  return { algo, publicJwk, privateJwk, pemPrivate: toPem('PRIVATE KEY', pkcs8), ms: Math.round(performance.now() - started) };
}

function publicBlob(key: KeyMaterial): Uint8Array {
  if (!isRsa(key.algo)) {
    return concat(sshText('ssh-ed25519'), sshString(b64urlBytes(key.publicJwk.x ?? '')));
  }
  return concat(sshText('ssh-rsa'), mpint(b64urlBytes(key.publicJwk.e ?? '')), mpint(b64urlBytes(key.publicJwk.n ?? '')));
}

function publicLine(key: KeyMaterial, comment: string): string {
  const type = isRsa(key.algo) ? 'ssh-rsa' : 'ssh-ed25519';
  const trimmed = comment.trim();
  return `${type} ${bytesToB64(publicBlob(key))}${trimmed ? ' ' + trimmed : ''}`;
}

function privateSection(key: KeyMaterial, comment: string): Uint8Array {
  const check = crypto.getRandomValues(new Uint32Array(1))[0];
  let body: Uint8Array;
  if (!isRsa(key.algo)) {
    const pub = b64urlBytes(key.publicJwk.x ?? '');
    const seed = b64urlBytes(key.privateJwk.d ?? '');
    body = concat(sshText('ssh-ed25519'), sshString(pub), sshString(concat(seed, pub)));
  } else {
    body = concat(
      sshText('ssh-rsa'),
      mpint(b64urlBytes(key.privateJwk.n ?? '')),
      mpint(b64urlBytes(key.privateJwk.e ?? '')),
      mpint(b64urlBytes(key.privateJwk.d ?? '')),
      mpint(b64urlBytes(key.privateJwk.qi ?? '')),
      mpint(b64urlBytes(key.privateJwk.p ?? '')),
      mpint(b64urlBytes(key.privateJwk.q ?? '')),
    );
  }
  let section = concat(u32(check), u32(check), body, sshText(comment.trim()));
  const remainder = section.length % 8;
  if (remainder) {
    const pad = new Uint8Array(8 - remainder);
    for (let i = 0; i < pad.length; i++) pad[i] = i + 1;
    section = concat(section, pad);
  }
  return section;
}

function openSshPrivate(key: KeyMaterial, comment: string): string {
  const container = concat(
    enc('openssh-key-v1\0'),
    sshText('none'),
    sshText('none'),
    sshText(''),
    u32(1),
    sshString(publicBlob(key)),
    sshString(privateSection(key, comment)),
  );
  return `-----BEGIN OPENSSH PRIVATE KEY-----\n${wrap70(bytesToB64(container))}\n-----END OPENSSH PRIVATE KEY-----`;
}

/** SSH Key Generator: T5 with real Ed25519 / RSA OpenSSH key pair (private key, public key line for GitHub) plus PEM. */
export default function SshKeyGeneratorPage({ locale }: PageProps) {
  const tool = useTool('ssh-key-generator', { auto: false });
  const c = wsCopy(locale);
  const [algo, setAlgo] = useState<Algo>('ed25519');
  const [comment, setComment] = useState('jellykit');
  const [key, setKey] = useState<KeyMaterial | null>(null);
  const [tab, setTab] = useState<Tab>('private');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const seq = useRef(0);
  const specReady = Boolean(tool.spec);

  const make = useCallback(async (target: Algo) => {
    const mine = ++seq.current;
    setBusy(true);
    setError('');
    try {
      const next = await generateSshKey(target);
      if (mine === seq.current) setKey(next);
    } catch (e) {
      if (mine === seq.current) {
        setError(e instanceof Error ? e.message : String(e));
        setKey(null);
      }
    } finally {
      if (mine === seq.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!specReady) return;
    void make(algo);
  }, [specReady, algo, make]);

  const outputs = useMemo(() => (key ? { public: publicLine(key, comment), private: openSshPrivate(key, comment), pem: key.pemPrivate } : null), [key, comment]);

  if (!tool.spec) return <ToolLoading />;

  const current = outputs ? outputs[tab] : '';
  const baseName = key && isRsa(key.algo) ? 'id_rsa' : 'id_ed25519';
  const filename = tab === 'public' ? `${baseName}.pub` : tab === 'private' ? baseName : `${baseName}.pem`;
  const tabs: { value: Tab; label: string }[] = [
    { value: 'public', label: uiText(locale, 'OpenSSH 公钥', 'OpenSSH public') },
    { value: 'private', label: uiText(locale, 'OpenSSH 私钥', 'OpenSSH private') },
    { value: 'pem', label: uiText(locale, 'PEM 私钥', 'PEM private') },
  ];
  const hints: Record<Tab, string> = {
    public: uiText(locale, '保存为 ~/.ssh/id_ed25519.pub，或粘贴到 GitHub → Settings → SSH and GPG keys。', 'Save as ~/.ssh/id_ed25519.pub, or paste it into GitHub → Settings → SSH and GPG keys.'),
    private: uiText(locale, '保存为 ~/.ssh/id_ed25519 并执行 chmod 600 ~/.ssh/id_ed25519。', 'Save as ~/.ssh/id_ed25519 and run chmod 600 ~/.ssh/id_ed25519.'),
    pem: uiText(locale, 'PKCS#8 PEM 私钥，可用于 TLS、代码签名等场景。', 'PKCS#8 PEM private key for TLS, code signing and similar uses.'),
  };

  const copy = async () => {
    if (!current) return;
    if (await copyText(current)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };
  const download = () => {
    if (!current) return;
    downloadBlob(new Blob([current + '\n'], { type: 'text/plain;charset=utf-8' }), filename);
  };
  const algoLabel = ALGOS.find((item) => item.value === (key?.algo ?? algo))?.label ?? algo;

  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={false} export={false}>
        <button className="ws-act ws-act-primary" type="button" onClick={() => void make(algo)} disabled={busy}>
          <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '生成 SSH 密钥', 'Generate SSH key')}
        </button>
        <button className="ws-act ws-act-copy" type="button" onClick={() => void copy()} disabled={!current}>
          <Icon name={copied ? 'check' : 'copy'} size={14} />{copied ? c.copied : c.copy}
        </button>
        <button className="ws-act" type="button" onClick={download} disabled={!current}>
          <Icon name="download" size={14} />{c.download}
        </button>
      </ToolActions>
      <ToolStatus tone={error ? 'error' : key ? 'ok' : undefined}>
        {error ? error : busy ? c.running : key ? `${algoLabel} · ${key.ms} ms · ${filename}` : c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={c.options}>
          <FieldGrid>
            <label className="ws-field">
              <span className="ws-field-label">{specText(locale, 'Algorithm')}</span>
              <select className="ws-select" value={algo} onChange={(e) => setAlgo(e.target.value as Algo)}>
                {ALGOS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, '注释', 'Comment')}</span>
              <input className="ws-input" type="text" value={comment} onChange={(e) => setComment(e.target.value)} spellCheck={false} placeholder="user@host" />
              <small>{uiText(locale, '附加到公钥行末尾（可留空）', 'Appended to the public key line (optional)')}</small>
            </label>
          </FieldGrid>
          <div className="tk-actions-row" style={{ padding: '0 16px 16px' }}>
            <button className="btn btn-primary" type="button" onClick={() => void make(algo)} disabled={busy}>
              <Icon name="wand" size={14} />{busy ? c.running : uiText(locale, '生成 SSH 密钥', 'Generate SSH key')}
            </button>
            <span className="tk-note">{uiText(locale, '私钥为无口令 OpenSSH 格式；公钥可直接用于 ~/.ssh 与 GitHub。', 'Private key is unencrypted OpenSSH format; the public key works with ~/.ssh and GitHub.')}</span>
          </div>
        </Card>
        <Card
          title={c.result}
          meta={key ? `${algoLabel} · ${key.ms} ms` : busy ? c.running : undefined}
          tools={current ? (
            <>
              <CopyIconButton onClick={() => void copy()} label={copied ? c.copied : c.copy} done={copied} />
              <button className="ws-icon-btn" type="button" title={c.download} aria-label={c.download} onClick={download}>
                <Icon name="download" size={15} />
              </button>
            </>
          ) : undefined}
        >
          <div className="ws-result-pad ws-result-stack">
            <div className="ws-seg">
              {tabs.map((item) => (
                <button key={item.value} type="button" className="ws-seg-btn" data-on={tab === item.value} onClick={() => setTab(item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
            {error ? (
              <div className="notice" data-tone="error">{error}</div>
            ) : current ? (
              <>
                <pre className="tk-pre" style={{ padding: 12, border: '1px solid var(--edge)', borderRadius: 'var(--r)', background: 'var(--field)' }}>{current}</pre>
                <p className="tk-note">{hints[tab]}</p>
              </>
            ) : (
              <div className="tk-empty-hint">{busy ? c.running : c.emptyResultTitle}</div>
            )}
          </div>
        </Card>
      </Center>
    </>
  );
}
