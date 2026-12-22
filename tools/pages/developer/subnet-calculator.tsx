'use client';

import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { toolTitle } from '@/lib/tool-i18n';
import { TOOL_MAP } from '@/lib/registry';
import { Icon } from '@/components/icons';
import { Card, Center, PageProps, ToolActions, ToolLoading, ToolStatus, useTool } from '@/components/toolkit';

function parseFields(out: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const line of out.split('\n')) {
    const at = line.indexOf(':');
    if (at > 0) fields[line.slice(0, at)] = line.slice(at + 1).trim();
  }
  return fields;
}

/** Subnet / CIDR Calculator: single CIDR field plus a tile grid of network facts (T5). */
export default function SubnetCalculatorPage({ locale }: PageProps) {
  const tool = useTool('subnet-calculator');
  const c = wsCopy(locale);
  if (!tool.spec) return <ToolLoading />;
  const title = toolTitle(TOOL_MAP.get('subnet-calculator')!, locale);
  const out = tool.result?.text ?? '';
  const fields = parseFields(out);
  const invalid = Boolean(out) && (out.includes('NaN') || !fields.Network);
  const valid = Boolean(out) && !invalid;
  const tiles: [string, string][] = valid ? [
    [uiText(locale, '网络地址', 'Network'), fields.Network],
    [uiText(locale, '子网掩码', 'Netmask'), fields.Netmask],
    [uiText(locale, '广播地址', 'Broadcast'), fields.Broadcast],
    [uiText(locale, '可用主机范围', 'Host range'), fields['First host'] + ' – ' + fields['Last host']],
    [uiText(locale, '可用主机数', 'Usable hosts'), fields['Usable hosts']],
    [uiText(locale, '总地址数', 'Total addresses'), fields['Total addresses']],
    [uiText(locale, '通配符掩码', 'Wildcard'), fields.Wildcard],
  ] : [];
  return (
    <>
      <ToolActions tool={tool} locale={locale} apply={false} copy={valid} export={false} />
      <ToolStatus tone={tool.error || invalid ? 'error' : valid ? 'ok' : undefined}>
        {tool.error ? tool.error : invalid ? uiText(locale, '无效的 IPv4 CIDR', 'Invalid IPv4 CIDR') : valid ? fields.Network + ' · ' + fields['Usable hosts'] + ' ' + uiText(locale, '个可用主机', 'usable hosts') : c.inputPlaceholder}
      </ToolStatus>
      <Center>
        <Card
          title={title}
          meta={valid ? tool.text.trim() : undefined}
          tools={tool.text ? (
            <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={tool.clear}>
              <Icon name="close" size={15} />
            </button>
          ) : undefined}
        >
          <div className="ws-result-pad">
            <label className="ws-field">
              <span className="ws-field-label">{uiText(locale, 'IPv4 CIDR', 'IPv4 CIDR')}</span>
              <input className="ws-input mono" type="text" value={tool.text} placeholder="192.168.1.10/24" spellCheck={false} onChange={(e) => tool.setText(e.target.value)} />
            </label>
          </div>
        </Card>
        <Card title={c.result} bodyClassName="tk-card-body--pad">
          {valid ? (
            <div className="tk-result-grid">
              {tiles.map(([label, value]) => (
                <div key={label} className="tk-result-tile">
                  <span>{label}</span>
                  <strong className="mono">{value}</strong>
                </div>
              ))}
            </div>
          ) : out ? (
            <div className="tk-empty-hint" data-tone="error">{uiText(locale, '请输入有效的 IPv4 CIDR，例如 192.168.1.10/24', 'Enter a valid IPv4 CIDR such as 192.168.1.10/24')}</div>
          ) : (
            <div className="tk-empty-hint">{c.emptyResultBody}</div>
          )}
        </Card>
      </Center>
    </>
  );
}