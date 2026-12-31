/**
 * Public Telegram bots that act as the resolver for platforms where the
 * browser-only Worker cannot fetch media directly. The tool never calls the
 * bots automatically; it only gives users one-click entry points and copies
 * the selected link so it can be pasted to the bot.
 */
export interface PlatformBot {
  /** Platform id from lib/platforms.ts. */
  platformId: string;
  /** Bot @username, used for t.me links. */
  handle: string;
  /** The Telegram Web link supplied by the site owner. */
  webUrl: string;
  /** t.me chat link (works in the app, desktop and web). */
  chatUrl: string;
  /** Whether t.me/<bot>?text=<link> pre-fills the message. */
  supportsTextPrefill: boolean;
  name: { zh: string; en: string; ja: string; ko: string; ru: string };
  desc: { zh: string; en: string; ja: string; ko: string; ru: string };
}

export const PLATFORM_BOTS: Record<string, PlatformBot> = {
  x: {
    platformId: 'x',
    handle: '@xx_video_download_bot',
    webUrl: 'https://web.telegram.org/a/#6339680259',
    chatUrl: 'https://t.me/xx_video_download_bot',
    supportsTextPrefill: true,
    name: {
      zh: '⚡ X（Twitter）视频下载 Bot',
      en: '⚡ X (Twitter) Video Downloader Bot',
      ja: '⚡ X（Twitter）動画ダウンロード Bot',
      ko: '⚡ X(Twitter) 영상 다운로드 Bot',
      ru: '⚡ Бот для скачивания видео X (Twitter)',
    },
    desc: {
      zh: '这是公开的推特视频下载机器人 @xx_video_download_bot（Telegram 数字 ID 6339680259）。把 X / Twitter 的帖子链接发给它，机器人会解析并回复可下载的视频文件。',
      en: 'Public X/Twitter video downloader @xx_video_download_bot (Telegram numeric ID 6339680259). Send it an X / Twitter post link and the bot replies with the downloadable video.',
      ja: '公開されている X（Twitter）動画ダウンロード Bot @xx_video_download_bot（Telegram 数値 ID 6339680259）。投稿リンクを送ると、ダウンロード可能な動画を返信します。',
      ko: '공개 X(Twitter) 영상 다운로드 봇 @xx_video_download_bot(Telegram 숫자 ID 6339680259). X / Twitter 게시물 링크를 보내면 내려받을 수 있는 영상을 회신합니다.',
      ru: 'Публичный бот для скачивания видео X/Twitter @xx_video_download_bot (числовой ID в Telegram 6339680259). Отправьте ему ссылку на пост X / Twitter, и он пришлёт видео.',
    },
  },
  'netease-music': {
    platformId: 'netease-music',
    handle: '@Tuneweave_app',
    webUrl: 'https://web.telegram.org/k/#@Tuneweave_app',
    chatUrl: 'https://t.me/Tuneweave_app',
    supportsTextPrefill: true,
    name: {
      zh: '🎵 Tuneweave 网易云音乐下载 Bot',
      en: '🎵 Tuneweave NetEase Cloud Music Bot',
      ja: '🎵 Tuneweave 網易雲音楽ダウンロード Bot',
      ko: '🎵 Tuneweave 왕이윈 음악 다운로드 Bot',
      ru: '🎵 Tuneweave — бот для музыки NetEase Cloud',
    },
    desc: {
      zh: '公开的网易云音乐下载机器人 @Tuneweave_app：把网易云歌曲、歌单或专辑链接发给它，机器人会搜索并返回可下载的音频文件。',
      en: 'Public NetEase Cloud Music downloader @Tuneweave_app: send it a song, playlist or album link and the bot searches and replies with downloadable audio files.',
      ja: '公開されている網易雲音楽ダウンロード Bot @Tuneweave_app。曲・プレイリスト・アルバムのリンクを送ると、検索してダウンロード可能な音声ファイルを返信します。',
      ko: '공개 왕이윈 음악 다운로드 봇 @Tuneweave_app. 노래, 플레이리스트, 앨범 링크를 보내면 검색해 내려받을 수 있는 오디오 파일을 회신합니다.',
      ru: 'Публичный бот для скачивания музыки NetEase Cloud Music @Tuneweave_app: отправьте ссылку на песню, плейлист или альбом, и он пришлёт аудиофайлы.',
    },
  },
};

export function botForPlatform(platformId: string): PlatformBot | null {
  return PLATFORM_BOTS[platformId] ?? null;
}

/** t.me link that opens the bot chat with the link pre-filled where supported. */
export function botLinkWithText(bot: PlatformBot, text: string): string {
  return bot.chatUrl + (bot.supportsTextPrefill ? '?text=' + encodeURIComponent(text) : '');
}
