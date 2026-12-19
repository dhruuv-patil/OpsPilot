import { z } from 'zod';
import { ENVIRONMENTS, SERVICE_STATUSES } from '../config/constants.js';
import { objectIdString } from './auth.validator.js';

const optionalUrl = z
  .string()
  .trim()
  .max(250)
  .refine(
    (val) => !val || /^https?:\/\/.+/i.test(val),
    'URL must start with http:// or https://'
  )
  .optional()
  .or(z.literal(''));

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(100),
  description: z.string().trim().max(600).optional().default(''),
  environment: z.enum(ENVIRONMENTS).default('Development'),
  owner: objectIdString.optional(),
  status: z.enum(SERVICE_STATUSES).optional().default('Healthy'),
  endpoint: optionalUrl.default(''),
  repositoryUrl: optionalUrl.default(''),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional().default([]),
});

export const updateServiceSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(600).optional(),
  environment: z.enum(ENVIRONMENTS).optional(),
  owner: objectIdString.optional(),
  status: z.enum(SERVICE_STATUSES).optional(),
  endpoint: optionalUrl,
  repositoryUrl: optionalUrl,
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
});
