'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

interface AsciiRow { dec: string; hex: string; oct: string; bin: string; ch: string; }

/** ASCII table: the full 128-entry table rendered in a filterable grid (T5). */
export default function AsciiTablePage({ locale }: PageProps) {
  const tool = useTool('ascii-table');
  const c = wsCopy(locale);
  const started = useRef(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (tool.spec && !started.current) {
      started.current = true;
      void tool.run();
    }
  }, [tool.spec, tool.run]);

  const rows = useMemo<AsciiRow[]>(() => {
    const raw = tool.result?.text ?? '';
    return raw.split('\n').slice(1).map((line) => {
      const parts = line.trim().split(/\s+/);
      return { dec: parts[0] ?? '', hex: parts[1] ?? '', oct: parts[2] ?? '', bin: parts[3] ?? '', ch: parts.slice(4).join(' ') };
    }).filter((row) => row.dec);
  }, [tool.result]);

  if (!tool.spec) return <ToolLoading />;

  const q = query.trim().toLowerCase();
  const filtered = q ? rows.filter((row) => row.dec === q || row.hex === q || row.ch.toLowerCase() === q) : rows;
  const title = uiText(locale, 'ASCII 码表', 'ASCII table');
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} />
      <ToolStatus tone={tool.error ? 'error' : rows.length ? 'ok' : undefined}>
        {tool.error ? tool.error : filtered.length + ' / ' + rows.length + ' ' + uiText(locale, '个字符', 'characters')}
      </ToolStatus>
      <Center wide>
        <Card
          title={title}
          meta={rows.length + ' x 4'}
          tools={
            <input
              className="ws-input"
              style={{ height: 30, width: 180 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={uiText(locale, '筛选（字符或十进制）', 'Filter (char or decimal)')}
              aria-label={uiText(locale, '筛选', 'Filter')}
              spellCheck={false}
            />
          }
        >
          {rows.length ? (
            <div className="tk-scroll" style={{ maxHeight: '62vh', overflow: 'auto' }}>
              <table className="json-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th>DEC</th><th>HEX</th><th>OCT</th><th>BIN</th><th>CHAR</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr key={row.dec}>
                      <td>{row.dec}</td>
                      <td>{row.hex}</td>
                      <td>{row.oct}</td>
                      <td>{row.bin}</td>
                      <td>{row.ch}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filtered.length && <div className="tk-empty-hint">{uiText(locale, '没有匹配的字符', 'No matching characters')}</div>}
            </div>
          ) : (
            <div className="tk-empty-hint">{tool.busy ? c.running : c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}
