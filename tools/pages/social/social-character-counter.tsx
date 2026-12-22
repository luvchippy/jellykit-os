'use client';

import { wsCopy } from '@/lib/ws-copy';
import { specText } from '@/lib/spec-i18n';
import { uiText } from '@/lib/custom-i18n';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface PlatformStat { name: string; count: number; limit: number; }

/** Social Character Counter: one editor and a grid of per-platform limit meters (T5, wide). */
export default function SocialCharacterCounterPage({ locale }: PageProps) {
  const tool = useTool('social-character-counter');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const out = tool.result?.text ?? '';
  const stats: PlatformStat[] = out.split(/\r?\n/).map((line) => {
    const match = line.match(/^(.+): (\d+) \/ (\d+)$/);
    return match ? { name: match[1], count: Number(match[2]), limit: Number(match[3]) } : null;
  }).filter((item): item is PlatformStat => item !== null);
  const labelFor = (name: string) => (name === 'YouTube title' ? uiText(locale, 'YouTube 标题', 'YouTube title') : name);
  const isOver = (stat: PlatformStat) => stat.count > stat.limit;
  const within = stats.filter((stat) => !isOver(stat)).length;
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={Boolean(out)} />
      <ToolStatus tone={tool.error ? 'error' : stats.some(isOver) ? 'warn' : out ? 'ok' : undefined}>
        {tool.error ? tool.error : stats.length ? `${[...tool.text].length} ${c.chars} · ${within}/${stats.length} ${uiText(locale, '个平台未超限', 'platforms within limit')}` : c.emptyResultTitle}
      </ToolStatus>
      <Center wide>
        <Card
          title={c.input}
          meta={`${[...tool.text].length} ${c.chars} · ${tool.text.split(/\s+/).filter(Boolean).length} ${c.words}`}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="tk-form">
            <label className="ws-field" style={{ gridColumn: '1 / -1' }}>
              <span className="ws-field-label">{specText(locale, 'Text')}</span>
              <textarea className="ws-input ws-input-area" rows={8} value={tool.text} placeholder={c.inputPlaceholder} onChange={(e) => tool.setText(e.target.value)} spellCheck={false} />
            </label>
          </div>
        </Card>
        <Card title={c.result} meta={stats.length ? `${stats.length} ${uiText(locale, '个平台', 'platforms')}` : undefined}>
          {stats.length ? (
            <div className="tk-form" style={{ gap: 14 }}>
              {stats.map((stat) => {
                const over = isOver(stat);
                const remaining = stat.limit - stat.count;
                const pct = Math.min(100, Math.max(0, (stat.count / stat.limit) * 100));
                return (
                  <div key={stat.name} className="tk-result-tile" style={{ gap: 8, borderColor: over ? 'var(--danger)' : undefined }}>
                    <span>{labelFor(stat.name)}</span>
                    <strong>{stat.count} <small style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-3)' }}>/ {stat.limit}</small></strong>
                    <small style={{ color: over ? 'var(--danger)' : 'var(--ink-3)', fontWeight: 700 }}>
                      {over ? `${Math.abs(remaining)} ${uiText(locale, '字符超出', 'over')}` : `${remaining} ${uiText(locale, '字符剩余', 'left')}`}
                    </small>
                    <div style={{ height: 6, borderRadius: 999, background: 'var(--field)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: over ? 'var(--danger)' : 'var(--accent)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}