import type { ToolDefinition } from './types/tool';
import batch0 from './tools/business/batch-m5-5';
import batch1 from './tools/data/batch-m6-1';
import batch2 from './tools/design/batch-m7-1';
import batch3 from './tools/developer/batch-m4-1';
import batch4 from './tools/developer/batch-m4-2';
import batch5 from './tools/developer/batch-m4-3';
import batch6 from './tools/developer/batch-m4-4';
import batch7 from './tools/developer/batch-m4-5';
import batch8 from './tools/files/batch-m6-3';
import batch9 from './tools/images/batch-m8-1';
import batch10 from './tools/images/batch-m8-2';
import batch11 from './tools/images/batch-m8-3';
import batch12 from './tools/media/batch-m10-1';
import batch13 from './tools/media/batch-m10-2';
import batch14 from './tools/pdf/batch-m9-1';
import batch15 from './tools/pdf/batch-m9-2';
import batch16 from './tools/pdf/batch-m9-3';
import batch17 from './tools/pdf/batch-m9-4';
import batch18 from './tools/pdf/batch-m9-5';
import batch19 from './tools/security/batch-m6-2';
import batch20 from './tools/social/batch-m7-2';
import batch21 from './tools/text/batch-m3-1';
import batch22 from './tools/text/batch-m3-2';
import batch23 from './tools/text/batch-m3-3';
import batch24 from './tools/utilities/batch-m5-1';
import batch25 from './tools/utilities/batch-m5-2';
import batch26 from './tools/utilities/batch-m5-3';
import batch27 from './tools/utilities/batch-m5-4';

const BATCHES: readonly (readonly ToolDefinition[])[] = [
  batch0,
  batch1,
  batch2,
  batch3,
  batch4,
  batch5,
  batch6,
  batch7,
  batch8,
  batch9,
  batch10,
  batch11,
  batch12,
  batch13,
  batch14,
  batch15,
  batch16,
  batch17,
  batch18,
  batch19,
  batch20,
  batch21,
  batch22,
  batch23,
  batch24,
  batch25,
  batch26,
  batch27,
];

export const TOOL_MAP = new Map<string, ToolDefinition>();
for (const batch of BATCHES) for (const tool of batch) TOOL_MAP.set(tool.slug, tool);
