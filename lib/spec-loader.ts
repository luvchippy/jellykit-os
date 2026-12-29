import type { CategoryId } from './registry';
import type { Spec } from './runner/types';

/** Engine specs are split per category so a tool only loads its own group. */
export const SPEC_LOADERS: Record<CategoryId, () => Promise<Record<string, Spec>>> = {
  images: () => import('./specs/image').then((m) => m.IMAGE_SPECS),
  pdf: () => import('./specs/pdf').then((m) => m.PDF_SPECS),
  data: () => import('./specs/data').then((m) => m.DATA_SPECS),
  developer: () => import('./specs/developer').then((m) => m.DEVELOPER_SPECS),
  text: () => import('./specs/text').then((m) => m.TEXT_SPECS),
  design: () => import('./specs/design').then((m) => m.DESIGN_SPECS),
  business: () => import('./specs/business').then((m) => m.BUSINESS_SPECS),
  social: () => import('./specs/social').then((m) => m.SOCIAL_SPECS),
  security: () => import('./specs/security').then((m) => m.SECURITY_SPECS),
  files: () => import('./specs/files').then((m) => m.FILE_SPECS),
  utilities: () => import('./specs/utilities').then((m) => m.UTILITY_SPECS),
  media: () => import('./specs/media').then((m) => m.MEDIA_SPECS),
  navigation: () => import('./specs/navigation').then((m) => m.NAVIGATION_SPECS),
};

/** Load a tool's spec, falling back to the aggregate map for cross-category ids. */
export async function loadSpec(id: string, category: CategoryId): Promise<Spec | null> {
  const group = await SPEC_LOADERS[category]();
  if (group[id]) return group[id];
  const all = await import('./specs').then((m) => m.SPECS);
  return all[id] ?? null;
}
