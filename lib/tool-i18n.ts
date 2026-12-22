import type { Locale } from './i18n';
import type { Tool } from './registry';
import { TOOL_TRANSLATIONS } from './tool-translations';

/** Localised tool title; falls back to zh/en from the catalogue. */
export function toolTitle(tool: Tool, locale: Locale): string {
  const translated = TOOL_TRANSLATIONS[tool.id]?.[locale];
  if (translated?.title) return translated.title;
  return locale === 'zh' ? tool.title.zh : tool.title.en;
}

/** Localised tool description; falls back to zh/en from the catalogue. */
export function toolDesc(tool: Tool, locale: Locale): string {
  const translated = TOOL_TRANSLATIONS[tool.id]?.[locale];
  if (translated?.desc) return translated.desc;
  return locale === 'zh' ? tool.desc.zh : tool.desc.en;
}
