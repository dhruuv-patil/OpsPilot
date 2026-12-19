import { z } from 'zod';
import { ENVIRONMENTS, EVENT_LEVELS } from '../config/constants.js';
import { objectIdString } from './auth.validator.js';

export const ingestEventSchema = z.object({
  serviceId: objectIdString,
  level: z.enum(EVENT_LEVELS).default('INFO'),
  message: z.string().trim().min(1, 'Event message is required').max(2000),
  source: z.string().trim().min(1).max(120).optional().default('api-ingest'),
  environment: z.enum(ENVIRONMENTS).optional(),
  timestamp: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  metadata: z
    .record(z.unknown())
    .refine(
      (obj) => JSON.stringify(obj).length <= 8000,
      'Metadata payload must be under 8 KB'
    )
    .optional()
    .default({}),
});
