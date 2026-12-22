'use client';

import { useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { copyText } from '@/lib/format';
import { Icon } from '@/components/icons';
import { Card, Center, CopyIconButton, PageProps, ResultRow, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

/** GitHub URL Parser: paste a repository, tree or blob URL to get owner/repo/ref/path and derived links (T5). */
export default function GithubUrlParserPage({ locale }: PageProps) {
  const tool = useTool('github-url-parser');
  const c = wsCopy(locale);
  const [copied, setCopied] = useState('');
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('github-url-parser')!, locale);
  const out = tool.result?.text ?? '';
  const info: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const idx = line.indexOf(': ');
    if (idx > 0) info[line.slice(0, idx)] = line.slice(idx + 2);
  }
  const ok = Boolean(info.owner && info.repo);
  const ref = info.ref && info.ref !== '(repository root)' ? info.ref : '';
  const path = info.path && info.path !== '—' ? info.path : '';
  const repoUrl = ok ? `https://github.com/${info.owner}/${info.repo}` : '';
  const cloneUrl = ok ? `${repoUrl}.git` : '';
  const rawUrl = ok && ref && path ? `https://raw.githubusercontent.com/${info.owner}/${info.repo}/${ref}/${path}` : '';
  const zipUrl = ok ? `https://github.com/${info.owner}/${info.repo}/archive/${ref || 'HEAD'}.zip` : '';
  const copy = async (value: string) => {
    const done = await copyText(value);
    if (done) {
      setCopied(value);
      window.setTimeout(() => setCopied((cur) => (cur === value ? '' : cur)), 1400);
    }
  };
  const linkRow = (label: string, url: string) => (
    <ResultRow
      label={label}
      value={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <a href={url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', overflowWrap: 'anywhere', textAlign: 'end' }}>{url}</a>
          <CopyIconButton onClick={() => void copy(url)} label={copied === url ? c.copied : c.copy} done={copied === url} />
        </span>
      }
    />
  );
  const tone: 'ok' | 'error' | undefined = tool.result?.tone === 'error' || (out && !ok) ? 'error' : ok ? 'ok' : undefined;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : tone}>
        {tool.error ? tool.error : ok ? `${info.owner}/${info.repo}${ref ? '@' + ref : ''}` : out || c.emptyResultTitle}
      </ToolStatus>
      <Center>
        <Card title={title} meta="github.com">
          <label className="ws-field">
            <span className="ws-field-label">{specText(locale, 'URL')}</span>
            <input
              className="ws-input"
              type="url"
              value={tool.text}
              onChange={(e) => tool.setText(e.target.value)}
              placeholder="https://github.com/vercel/next.js/tree/canary/packages/next"
              spellCheck={false}
              autoComplete="off"
            />
          </label>
        </Card>
        <Card
          title={c.result}
          meta={ok ? `${info.owner}/${info.repo}` : undefined}
          tools={out ? (
            <button className="ws-icon-btn" type="button" title={tool.copied ? c.copied : c.copy} aria-label={c.copy} onClick={() => void tool.copyResult()}>
              <Icon name={tool.copied ? 'check' : 'copy'} size={15} />
            </button>
          ) : undefined}
        >
          {ok ? (
            <div>
              <ResultRow label={uiText(locale, '所有者', 'Owner')} value={info.owner} />
              <ResultRow label={uiText(locale, '仓库', 'Repository')} value={info.repo} />
              <ResultRow label={uiText(locale, '分支', 'Ref')} value={ref || '—'} />
              <ResultRow label={uiText(locale, '路径', 'Path')} value={path || '—'} />
              {linkRow(uiText(locale, '克隆地址', 'Clone URL'), cloneUrl)}
              {rawUrl ? linkRow(uiText(locale, '原始文件', 'Raw file'), rawUrl) : null}
              {linkRow(uiText(locale, 'ZIP 下载', 'ZIP download'), zipUrl)}
            </div>
          ) : (
            <div className="tk-empty-hint" data-tone="error">{tool.busy ? c.running : out || c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
