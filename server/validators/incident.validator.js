import { z } from 'zod';
import { ENVIRONMENTS, INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../config/constants.js';
import { objectIdString } from './auth.validator.js';

export const createIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(3000),
  serviceId: objectIdString,
  environment: z.enum(ENVIRONMENTS).optional(),
  severity: z.enum(INCIDENT_SEVERITIES).default('Medium'),
  assignedTo: objectIdString.nullable().optional(),
  linkedRunbooks: z.array(objectIdString).max(10).optional().default([]),
});

export const updateIncidentSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().min(5).max(3000).optional(),
  severity: z.enum(INCIDENT_SEVERITIES).optional(),
  environment: z.enum(ENVIRONMENTS).optional(),
  assignedTo: objectIdString.nullable().optional(),
  resolution: z.string().trim().max(3000).optional(),
  linkedRunbooks: z.array(objectIdString).max(10).optional(),
});

export const updateIncidentStatusSchema = z.object({
  status: z.enum(INCIDENT_STATUSES),
  note: z.string().trim().max(400).optional().default(''),
  resolution: z.string().trim().max(3000).optional(),
});

export const addIncidentNoteSchema = z.object({
  content: z.string().trim().min(2, 'Note cannot be empty').max(2000),
});
