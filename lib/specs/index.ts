import type { Spec } from '@/lib/runner/types';
import { TEXT_SPECS } from './text';
import { DATA_SPECS } from './data';
import { DEVELOPER_SPECS } from './developer';
import { UTILITY_SPECS } from './utilities';
import { IMAGE_SPECS } from './image';
import { PDF_SPECS } from './pdf';
import { SECURITY_SPECS } from './security';
import { FILE_SPECS } from './files';
import { MEDIA_SPECS } from './media';
import { SOCIAL_SPECS } from './social';
import { DESIGN_SPECS } from './design';
import { BUSINESS_SPECS } from './business';
import { NAVIGATION_SPECS } from './navigation';

/** Every engine-backed tool, keyed by its catalogue id. */
export const SPECS: Record<string, Spec> = {
  ...TEXT_SPECS,
  ...DATA_SPECS,
  ...DEVELOPER_SPECS,
  ...UTILITY_SPECS,
  ...IMAGE_SPECS,
  ...PDF_SPECS,
  ...SECURITY_SPECS,
  ...FILE_SPECS,
  ...MEDIA_SPECS,
  ...SOCIAL_SPECS,
  ...DESIGN_SPECS,
  ...BUSINESS_SPECS,
  ...NAVIGATION_SPECS,
};
