'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { localeBase } from '@/lib/i18n';
import { wsCopy } from '@/lib/ws-copy';
import { uiText } from '@/lib/custom-i18n';
import { PLATFORMS, parsePlatformLinks, platformDisplay, type ParsedLink } from '@/lib/platforms';
import { resolveUrl, type ResolvedResult } from '@/lib/resolver-client';
import { botForPlatform, botLinkWithText } from '@/lib/platform-bots';
import { copyText, downloadBlob } from '@/lib/format';
import { Icon } from '@/components/icons';
import { WorkspaceActions, WorkspaceStatus, WsAside, WsEmpty, WsPanel, WsSection } from '@/components/Workspace';

interface HistoryItem { url: string; platform: string; title: string; at: number; }

const SAMPLE = '复制打开抖音，看看【示例】的作品 https://v.douyin.com/iRNBho6/ 还有小红书 https://www.xiaohongshu.com/explore/65f0a1b2c3d4e5f6a7b8c9d0?utm_source=copy&xsec_token=abc';

const SERVER_COPY: Record<string, Record<string, string>> = {
  zh: { notice: '解析与下载会经过 Luv\'s Hub 的 Cloudflare Worker 服务端，仅用于获取公开内容。', resolver: '解析服务', parse: '解析并获取下载链接', busy: '正在通过服务端解析…', hint: '点击“解析”，由服务端获取标题、封面和直链下载地址。', files: '可下载文件', download: '下载', copyLink: '复制直链', notConfigured: '服务端尚未配置，请先按文档部署 Cloudflare Worker。', guide: '查看服务端配置教程', result: '服务端解析结果', statusLinks: '条链接', statusFiles: '个文件' },
  en: { notice: 'Parsing and downloading go through Luv\'s Hub’s Cloudflare Worker server, only for public content.', resolver: 'Resolver', parse: 'Parse & get download link', busy: 'Parsing via server…', hint: 'Press Resolve to fetch the title, cover and direct download links from the server.', files: 'Downloadable files', download: 'Download', copyLink: 'Copy direct URL', notConfigured: 'The server is not configured yet. Deploy the Cloudflare Worker following the docs.', guide: 'Open the server setup guide', result: 'Server result', statusLinks: 'link(s)', statusFiles: 'file(s)' },
  ja: { notice: '解析とダウンロードは Luv\'s Hub の Cloudflare Worker サーバーを経由します（公開コンテンツの取得のみ）。', resolver: '解析サーバー', parse: '解析してダウンロードリンクを取得', busy: 'サーバーで解析中…', hint: '「解析」を押すと、サーバーからタイトル・カバー・直接ダウンロードリンクを取得します。', files: 'ダウンロード可能なファイル', download: 'ダウンロード', copyLink: '直リンクをコピー', notConfigured: 'サーバーが未設定です。ドキュメントに従って Cloudflare Worker をデプロイしてください。', guide: 'サーバー設定ガイドを見る', result: 'サーバー解析結果', statusLinks: '件のリンク', statusFiles: '件のファイル' },
  ko: { notice: '파싱과 다운로드는 Luv\'s Hub의 Cloudflare Worker 서버를 거치며, 공개 콘텐츠 조회에만 사용됩니다.', resolver: '파싱 서버', parse: '파싱하고 다운로드 링크 받기', busy: '서버에서 파싱 중…', hint: '파싱을 누르면 서버에서 제목, 커버, 직접 다운로드 링크를 가져옵니다.', files: '다운로드 가능한 파일', download: '다운로드', copyLink: '직접 링크 복사', notConfigured: '서버가 아직 설정되지 않았습니다. 문서에 따라 Cloudflare Worker를 배포하세요.', guide: '서버 설정 가이드 보기', result: '서버 파싱 결과', statusLinks: '개 링크', statusFiles: '개 파일' },
  ru: { notice: 'Разбор и скачивание проходят через сервер Luv\'s Hub Cloudflare Worker — только для публичного контента.', resolver: 'Сервер разбора', parse: 'Разобрать и получить ссылку', busy: 'Разбор через сервер…', hint: 'Нажмите «Разобрать», чтобы сервер получил название, обложку и прямые ссылки для скачивания.', files: 'Файлы для скачивания', download: 'Скачать', copyLink: 'Копировать прямую ссылку', notConfigured: 'Сервер ещё не настроен. Разверните Cloudflare Worker по инструкции в документации.', guide: 'Открыть инструкцию по настройке сервера', result: 'Результат сервера', statusLinks: 'ссылок', statusFiles: 'файлов' },
};

const BOT_COPY: Record<string, {
  title: string; openWeb: string; send: string; copyLink: string; steps: string; note: string; copied: string;
}> = {
  zh: { title: 'Telegram 机器人解析', openWeb: '在 Telegram 中打开机器人', send: '带链接直接发给机器人', copyLink: '复制链接', steps: '复制帖子链接 → 打开机器人 → 发送给机器人，等待它回复可下载文件。', note: '机器人是第三方公开服务，需要登录 Telegram；解析结果以机器人回复为准。', copied: '链接已复制，请粘贴发送给机器人' },
  en: { title: 'Parse with a Telegram bot', openWeb: 'Open the bot in Telegram', send: 'Send the link to the bot', copyLink: 'Copy link', steps: 'Copy the post link → open the bot → send it the link and wait for the downloadable file.', note: 'The bot is a third-party public service and requires a Telegram login; the bot reply is the final result.', copied: 'Link copied — paste it to the bot' },
  ja: { title: 'Telegram Bot で解析', openWeb: 'Telegram で Bot を開く', send: 'リンクを Bot に送る', copyLink: 'リンクをコピー', steps: '投稿リンクをコピー → Bot を開く → リンクを送信し、ダウンロード可能なファイルの返信を待ちます。', note: 'Bot は第三者の公開サービスで Telegram へのログインが必要です。結果は Bot の返信が基準です。', copied: 'リンクをコピーしました。Bot に貼り付けて送信してください' },
  ko: { title: 'Telegram 봇으로 파싱', openWeb: 'Telegram에서 봇 열기', send: '링크를 봇에게 보내기', copyLink: '링크 복사', steps: '게시물 링크를 복사 → 봇 열기 → 링크 전송 후 내려받을 수 있는 파일 회신을 기다립니다.', note: '봇은 제3자 공개 서비스이며 Telegram 로그인이 필요합니다. 결과는 봇의 회신을 기준으로 합니다.', copied: '링크를 복사했습니다. 봇에 붙여 넣어 보내세요' },
  ru: { title: 'Разбор через Telegram-бота', openWeb: 'Открыть бота в Telegram', send: 'Отправить ссылку боту', copyLink: 'Копировать ссылку', steps: 'Скопируйте ссылку на пост → откройте бота → отправьте ему ссылку и дождитесь файла.', note: 'Бот — сторонний публичный сервис, нужен вход в Telegram; итоговый результат — ответ бота.', copied: 'Ссылка скопирована — вставьте её боту' },
};

export function HotPlatformParser({ locale }: { locale: Locale }) {
  const c = wsCopy(locale);
  const sc = SERVER_COPY[locale] ?? SERVER_COPY.en;
  const bc = BOT_COPY[locale] ?? BOT_COPY.en;
  const [input, setInput] = useState(SAMPLE);
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<ResolvedResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showAllPlatforms, setShowAllPlatforms] = useState(false);
  const [platformQuery, setPlatformQuery] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('jk-platform-history');
      if (raw) setHistory(JSON.parse(raw).slice(0, 20));
    } catch { /* history is optional */ }
  }, []);

  const parsed = useMemo(() => parsePlatformLinks(input), [input]);
  const current: ParsedLink | null = parsed[selected] ?? parsed[0] ?? null;
  const currentBot = current ? botForPlatform(current.platform.id) : null;

  useEffect(() => {
    setSelected(0);
    setResult(null);
    setError('');
  }, [input]);

  const remember = (link: ParsedLink, title?: string) => {
    setHistory((prev) => {
      const next: HistoryItem[] = [
        { url: link.cleanUrl, platform: link.platform.id, title: title || link.contentId || link.cleanUrl, at: Date.now() },
        ...prev.filter((item) => item.url !== link.cleanUrl),
      ].slice(0, 20);
      try { localStorage.setItem('jk-platform-history', JSON.stringify(next)); } catch { /* storage blocked */ }
      return next;
    });
  };

  const copy = async (value: string, key: string) => {
    if (!value) return;
    await copyText(value);
    setCopied(key);
    window.setTimeout(() => setCopied(''), 1400);
  };

  const resolve = async () => {
    if (!current) return;
    remember(current);
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const data = await resolveUrl(current.url);
      if (!data.ok) {
        setError(data.error || uiText(locale, '解析失败', 'Parse failed'));
        if (data.title || data.thumbnail) setResult(data);
      } else {
        setResult(data);
        if (data.title) remember(current, data.title);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      setError(message === 'RESOLVER_NOT_CONFIGURED' ? sc.notConfigured : message);
    } finally {
      setBusy(false);
    }
  };

  const exportJson = () => {
    if (!current) return;
    const payload = {
      tool: 'hot-platform-parser',
      generatedAt: new Date().toISOString(),
      links: parsed.map((item) => ({ platform: item.platform.id, platformName: item.platform.name, contentId: item.contentId, url: item.url, cleanUrl: item.cleanUrl })),
      selected: { platform: current.platform.id, contentId: current.contentId, cleanUrl: current.cleanUrl },
      result,
      note: '解析与下载经由 Luv\'s Hub Cloudflare Worker 服务端完成。',
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'platform-links.json');
  };

  const jsonSummary = current ? JSON.stringify({ platform: current.platform.id, contentId: current.contentId, cleanUrl: current.cleanUrl, result: result && result.ok ? { title: result.title, media: result.media } : null }, null, 2) : '';
  const media = result?.media ?? [];
  const docsHref = `${localeBase(locale)}/docs/#worker`;
  const filteredPlatforms = PLATFORMS.filter((p) => (p.name + ' ' + p.zh + ' ' + p.id).toLowerCase().includes(platformQuery.trim().toLowerCase()));

  return (
    <>
      <WorkspaceActions>
        <button className="ws-act" type="button" disabled={!current || busy} onClick={resolve}>{busy ? c.running : uiText(locale, '解析', 'Resolve')}</button>
        <button className="ws-act ws-act-copy" type="button" disabled={!current} onClick={() => copy(jsonSummary, 'json')}>
          <Icon name={copied === 'json' ? 'check' : 'copy'} size={14} />{copied === 'json' ? c.copied : c.copy}
        </button>
        <button className="ws-act ws-act-primary" type="button" disabled={!current} onClick={exportJson}><Icon name="download" size={14} />{c.export}</button>
      </WorkspaceActions>
      <WorkspaceStatus>
        <i className="ws-status-dot" data-tone={error ? 'error' : media.length ? 'ok' : undefined} aria-hidden />
        {busy ? sc.busy : media.length ? `${result?.platformName || platformDisplay(current!.platform, locale)} · ${media.length} ${sc.statusFiles}` : current ? `${platformDisplay(current.platform, locale)} · ${parsed.length} ${sc.statusLinks}` : uiText(locale, '粘贴分享文本或链接开始解析', 'Paste share text or a link to begin')}
      </WorkspaceStatus>

      <div className="ws-main">
        <div className="ws-panes">
          <WsPanel
            title={uiText(locale, '分享文本 / 链接', 'Share text / link')}
            meta={parsed.length ? `${parsed.length} ${sc.statusLinks}` : undefined}
            tools={
              <>
                <button className="ws-icon-btn" type="button" title={uiText(locale, '从剪贴板粘贴', 'Paste from clipboard')} aria-label={uiText(locale, '从剪贴板粘贴', 'Paste from clipboard')} onClick={async () => { try { const t = await navigator.clipboard.readText(); if (t) setInput(t); } catch { /* permission denied */ } }}>
                  <Icon name="copy" size={15} />
                </button>
                {input && <button className="ws-icon-btn" type="button" title={c.reset} aria-label={c.reset} onClick={() => setInput('')}><Icon name="trash" size={15} /></button>}
              </>
            }
          >
            <textarea
              className="ws-textarea"
              aria-label={uiText(locale, '分享文本或链接', 'Share text or link')}
              placeholder={uiText(locale, '粘贴抖音、小红书、B站、快手、微博、YouTube 等平台的分享文本或链接…', 'Paste share text or links from Douyin, Xiaohongshu, Bilibili, Kuaishou, Weibo, YouTube and more…')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              wrap="off"
            />
            <div className="ws-result-foot">
              <span>{parsed.length ? uiText(locale, `已识别 ${parsed.length} 条链接，支持 ${PLATFORMS.length} 个平台`, `${parsed.length} link(s) found · ${PLATFORMS.length} platforms`) : uiText(locale, '支持自动识别分享文本中的链接', 'Links inside share text are detected automatically')}</span>
            </div>
          </WsPanel>

          <WsPanel
            title={uiText(locale, '解析结果', 'Parsed result')}
            meta={current ? platformDisplay(current.platform, locale) : undefined}
            tools={current ? <button className="ws-icon-btn" type="button" title={uiText(locale, '复制干净链接', 'Copy clean link')} aria-label={uiText(locale, '复制干净链接', 'Copy clean link')} onClick={() => copy(current.cleanUrl, 'clean')}><Icon name={copied === 'clean' ? 'check' : 'copy'} size={15} /></button> : undefined}
          >
            {!current ? (
              <WsEmpty icon="link" title={c.emptyResultTitle} body={uiText(locale, '粘贴一条分享链接或整段分享文本，识别结果会显示在这里。', 'Paste a share link or the whole share text and the detection appears here.')} />
            ) : (
              <div className="ws-plat-scroll">
                {parsed.length > 1 && (
                  <div className="ws-plat-list" aria-label={uiText(locale, '识别到的链接', 'Detected links')}>
                    {parsed.map((link, index) => (
                      <button key={link.url + index} type="button" className="ws-plat-row" data-on={index === selected} onClick={() => { setSelected(index); setResult(null); setError(''); }}>
                        <span className="ws-plat-dot" style={{ background: link.platform.color }} />
                        <span>{platformDisplay(link.platform, locale)}</span>
                        <small>{link.contentId || link.url.slice(0, 34)}</small>
                      </button>
                    ))}
                  </div>
                )}

                <div className="ws-plat-hero">
                  <span className="ws-plat-badge" style={{ background: current.platform.color }}>{current.platform.name.slice(0, 2).toUpperCase()}</span>
                  <div className="ws-plat-title">
                    <strong>{platformDisplay(current.platform, locale)}</strong>
                    <span>{current.platform.domains[0]} · {uiText(locale, '已识别', 'detected')}</span>
                  </div>
                  <span className="ws-plat-pill">ID <b>{current.contentId || '—'}</b></span>
                </div>

                <div className="ws-keyval">
                  <div className="ws-keyval-head"><span>{uiText(locale, '干净链接（已移除跟踪参数）', 'Clean link (tracking removed)')}</span><button type="button" className="ws-mini-btn" onClick={() => copy(current.cleanUrl, 'clean')}><Icon name={copied === 'clean' ? 'check' : 'copy'} size={12} />{copied === 'clean' ? c.copied : c.copy}</button></div>
                  <code>{current.cleanUrl}</code>
                </div>
                {current.url !== current.cleanUrl && (
                  <div className="ws-keyval">
                    <div className="ws-keyval-head"><span>{uiText(locale, '原始链接', 'Original link')}</span></div>
                    <code className="ws-plat-orig">{current.url}</code>
                  </div>
                )}

                <div className="ws-plat-actions">
                  <a className="btn ws-plat-open" href={current.url} target="_blank" rel="noreferrer"><Icon name="external" size={14} />{uiText(locale, '打开原链接', 'Open original')}</a>
                  <button className="btn" type="button" onClick={() => copy(current.contentId || current.cleanUrl, 'id')}><Icon name={copied === 'id' ? 'check' : 'copy'} size={14} />{uiText(locale, '复制内容 ID', 'Copy content ID')}</button>
                </div>

                {currentBot && (
                  <div className="ws-bot-card" data-testid="platform-bot">
                    <div className="ws-bot-head">
                      <span className="ws-bot-badge"><Icon name="message" size={15} /></span>
                      <div className="ws-bot-title">
                        <strong>{bc.title}</strong>
                        <span>{currentBot.handle} · {currentBot.name[locale as keyof typeof currentBot.name] ?? currentBot.name.en}</span>
                      </div>
                    </div>
                    <p className="ws-bot-desc">{currentBot.desc[locale as keyof typeof currentBot.desc] ?? currentBot.desc.en}</p>
                    <p className="ws-bot-steps">{bc.steps}</p>
                    <div className="ws-bot-actions">
                      <a className="btn btn-primary" href={botLinkWithText(currentBot, current.cleanUrl)} target="_blank" rel="noreferrer" onClick={() => void copy(current.cleanUrl, 'bot')}>
                        <Icon name="arrow-up-right" size={14} />{bc.send}
                      </a>
                      <a className="btn" href={currentBot.webUrl} target="_blank" rel="noreferrer">
                        <Icon name="external" size={14} />{bc.openWeb}
                      </a>
                    </div>
                    <div className="ws-bot-foot">
                      <button type="button" className="btn" onClick={() => void copy(current.cleanUrl, 'bot')}>
                        <Icon name={copied === 'bot' ? 'check' : 'copy'} size={14} />{copied === 'bot' ? bc.copied : bc.copyLink}
                      </button>
                      <span>{bc.note}</span>
                    </div>
                  </div>
                )}

                <div className="ws-server-note"><Icon name="shield" size={14} /><span>{sc.notice}</span></div>

                <div className="ws-meta-card">
                  <div className="ws-meta-head"><span>{sc.result}</span><span className="ws-meta-source">Cloudflare Worker</span></div>
                  {busy ? (
                    <div className="ws-meta-empty"><span className="ws-spinner" aria-hidden />{sc.busy}</div>
                  ) : error ? (
                    <div className="ws-server-error">
                      <div className="notice" data-tone="error">{error}</div>
                      <a className="btn ws-btn-full" href={docsHref}><Icon name="book" size={14} />{sc.guide}</a>
                    </div>
                  ) : result ? (
                    <>
                      {(result.title || result.thumbnail || result.author) && (
                        <div className="ws-meta-body">
                          {result.thumbnail && <img className="ws-meta-thumb" src={result.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />}
                          <div className="ws-meta-info">
                            <strong>{result.title || uiText(locale, '未命名内容', 'Untitled')}</strong>
                            <p>{[result.author, result.platformName].filter(Boolean).join(' · ') || current.platform.name}</p>
                          </div>
                        </div>
                      )}
                      {media.length > 0 ? (
                        <div className="ws-media-list">
                          <div className="ws-media-head">{sc.files} · {media.length}</div>
                          {media.map((item, index) => (
                            <div className="ws-media-row" key={item.downloadUrl + index}>
                              <span className="ws-media-kind"><Icon name={item.type === 'image' ? 'image' : item.type === 'audio' ? 'play' : 'play'} size={15} /></span>
                              <div className="ws-media-copy"><strong>{item.label || item.type}</strong><small>{item.filename}</small></div>
                              <button className="ws-mini-btn" type="button" title={sc.copyLink} aria-label={sc.copyLink} onClick={() => copy(item.downloadUrl, 'dl' + index)}><Icon name={copied === 'dl' + index ? 'check' : 'copy'} size={13} /></button>
                              <a className="btn btn-primary ws-media-dl" href={item.downloadUrl} target="_blank" rel="noreferrer"><Icon name="download" size={14} />{sc.download}</a>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="notice" data-tone="warn">{result.notice || uiText(locale, '没有获取到可下载直链。', 'No direct download link was returned.')}</div>
                      )}
                      {result.notice && media.length > 0 && <p className="ws-aside-hint">{result.notice}</p>}
                    </>
                  ) : (
                    <div className="ws-meta-empty">{sc.hint}</div>
                  )}
                </div>
              </div>
            )}
          </WsPanel>
        </div>
      </div>

      <WsAside label={c.options}>
        <WsSection title={sc.resolver}>
          <div className="ws-server-card">
            <span className="ws-server-badge"><Icon name="shield" size={15} />Cloudflare Worker</span>
            <p>{sc.notice}</p>
          </div>
          <button className="btn btn-primary ws-btn-full" type="button" disabled={!current || busy} onClick={resolve}><Icon name="sparkles" size={14} />{busy ? sc.busy : sc.parse}</button>
          <a className="btn ws-btn-full" href={docsHref}><Icon name="book" size={14} />{sc.guide}</a>
        </WsSection>
        <WsSection title={c.actions}>
          <button className="btn ws-btn-full" type="button" disabled={!current} onClick={() => copy(current?.cleanUrl ?? '', 'clean')}><Icon name={copied === 'clean' ? 'check' : 'copy'} size={14} />{uiText(locale, '复制干净链接', 'Copy clean link')}</button>
          <button className="btn ws-btn-full" type="button" disabled={!current} onClick={exportJson}><Icon name="download" size={14} />{uiText(locale, '导出 JSON', 'Export JSON')}</button>
        </WsSection>
        <WsSection title={`${uiText(locale, '支持的平台', 'Supported platforms')} · ${PLATFORMS.length}`}>
          <input
            className="ws-input ws-plat-search"
            value={platformQuery}
            onChange={(e) => setPlatformQuery(e.target.value)}
            placeholder={uiText(locale, '搜索平台…', 'Filter platforms…')}
            aria-label={uiText(locale, '搜索支持的平台', 'Filter supported platforms')}
          />
          <div className="ws-plat-chips">
            {(platformQuery.trim() ? filteredPlatforms : showAllPlatforms ? PLATFORMS : PLATFORMS.slice(0, 12)).map((platform) => (
              <span className="ws-plat-chip" key={platform.id}><i style={{ background: platform.color }} />{platformDisplay(platform, locale)}</span>
            ))}
          </div>
          {platformQuery.trim() && filteredPlatforms.length === 0 && (
            <p className="ws-aside-hint" style={{ marginTop: 8 }}>{uiText(locale, '没有匹配的平台。', 'No platform matches that filter.')}</p>
          )}
          {!platformQuery.trim() && PLATFORMS.length > 12 && (
            <button className="btn ws-btn-full ws-plat-more" type="button" onClick={() => setShowAllPlatforms((value) => !value)}>
              {showAllPlatforms ? uiText(locale, '收起平台列表', 'Show fewer platforms') : uiText(locale, `展开全部 ${PLATFORMS.length} 个平台`, `Show all ${PLATFORMS.length} platforms`)}
            </button>
          )}
        </WsSection>
        <WsSection title={`${uiText(locale, '最近解析', 'Recent')}${history.length ? ` · ${history.length}` : ''}`} extra={history.length ? <button className="ws-mini-btn" type="button" onClick={() => { setHistory([]); try { localStorage.removeItem('jk-platform-history'); } catch { /* ignore */ } }}>{uiText(locale, '清空', 'Clear')}</button> : undefined}>
          {history.length ? (
            <div className="ws-hist-list">
              {history.slice(0, 5).map((item) => (
                <button key={item.url + item.at} type="button" className="ws-hist-row" onClick={() => { setInput(item.url); setSelected(0); setResult(null); setError(''); }} title={item.url}>
                  <span className="ws-hist-platform">{item.platform}</span>
                  <span className="ws-hist-title">{item.title}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="ws-aside-hint">{uiText(locale, '解析过的链接会保存在这台设备上，最多 20 条。', 'Links you resolve are kept on this device, up to 20 items.')}</p>
          )}
        </WsSection>
        <WsSection title={c.about}>
          <p className="ws-aside-hint">{uiText(locale, '链接识别、跟踪参数清理、ID 提取在本地完成；点击解析后，链接会发送到 Cloudflare Worker 服务端获取公开元数据与直链下载地址，并由服务端代理下载。', 'Link detection, tracking cleanup and ID extraction run locally. When you press Resolve, the link is sent to the Cloudflare Worker server to fetch public metadata and direct download URLs, and downloads are proxied by that server.')}</p>
        </WsSection>
      </WsAside>
    </>
  );
}
