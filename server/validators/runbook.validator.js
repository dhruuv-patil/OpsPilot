import { z } from 'zod';
import { RUNBOOK_CATEGORIES } from '../config/constants.js';
import { objectIdString } from './auth.validator.js';

const stepSchema = z.object({
  order: z.number().int().min(1).optional(),
  title: z.string().trim().min(2, 'Step title is required').max(140),
  instruction: z.string().trim().min(2, 'Step instruction is required').max(2000),
  command: z.string().trim().max(500).optional().default(''),
  expectedOutcome: z.string().trim().max(500).optional().default(''),
});

export const createRunbookSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(1000),
  category: z.enum(RUNBOOK_CATEGORIES).default('General'),
  serviceId: objectIdString,
  steps: z.array(stepSchema).min(1, 'Add at least one troubleshooting step').max(30),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional().default([]),
});

export const updateRunbookSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().min(5).max(1000).optional(),
  category: z.enum(RUNBOOK_CATEGORIES).optional(),
  serviceId: objectIdString.optional(),
  steps: z.array(stepSchema).min(1).max(30).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
});
