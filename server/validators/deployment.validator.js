import { z } from 'zod';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS } from '../config/constants.js';
import { objectIdString } from './auth.validator.js';

export const createDeploymentSchema = z.object({
  serviceId: objectIdString,
  version: z.string().trim().min(1, 'Release version is required').max(60),
  environment: z.enum(ENVIRONMENTS),
  triggeredBy: objectIdString.optional(),
  releaseNotes: z.string().trim().max(2000).optional().default(''),
  status: z.enum(['Pending', 'Running']).optional().default('Pending'),
});

export const updateDeploymentStatusSchema = z.object({
  status: z.enum(DEPLOYMENT_STATUSES),
  note: z.string().trim().max(300).optional().default(''),
});

export const rollbackDeploymentSchema = z.object({
  note: z.string().trim().max(500).optional().default('Simulated rollback triggered from console'),
  targetVersion: z.string().trim().max(60).optional(),
});
