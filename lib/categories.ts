import type { CategoryId } from './registry';

export interface CategoryMeta {
  id: CategoryId;
  name: { en: string; zh: string };
  color: string;
  icon: string;
}

/** Category order and colour coding mirror the reference site's sidebar. */
export const CATEGORIES: CategoryMeta[] = [
  { id: 'images', name: { en: 'Images', zh: '图片' }, color: 'var(--blue)', icon: 'image' },
  { id: 'pdf', name: { en: 'PDF', zh: 'PDF' }, color: 'var(--coral)', icon: 'file-text' },
  { id: 'data', name: { en: 'Data', zh: '数据' }, color: 'var(--acid)', icon: 'database' },
  { id: 'developer', name: { en: 'Developer', zh: '开发' }, color: 'var(--lavender)', icon: 'code' },
  { id: 'text', name: { en: 'Text', zh: '文本' }, color: 'var(--yellow)', icon: 'type' },
  { id: 'design', name: { en: 'Design', zh: '设计' }, color: 'var(--pink)', icon: 'palette' },
  { id: 'business', name: { en: 'Business', zh: '商务' }, color: 'var(--mint)', icon: 'briefcase' },
  { id: 'social', name: { en: 'Social', zh: '社交' }, color: 'var(--orange)', icon: 'share' },
  { id: 'security', name: { en: 'Security', zh: '安全' }, color: 'var(--cyan)', icon: 'shield' },
  { id: 'files', name: { en: 'Files', zh: '文件' }, color: 'var(--tan)', icon: 'folder' },
  { id: 'utilities', name: { en: 'Utilities', zh: '实用' }, color: 'var(--magenta)', icon: 'wrench' },
  { id: 'media', name: { en: 'Media', zh: '媒体' }, color: 'var(--rose)', icon: 'play' },
];

export const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.id, c]));

export function categoryOf(id: string) {
  return CATEGORY_MAP.get(id as CategoryId);
}
