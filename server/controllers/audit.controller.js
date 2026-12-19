import { AuditLog } from '../models/AuditLog.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, parsePagination, escapeRegex } from '../utils/response.js';

const VALID_TYPES = ['Auth', 'Service', 'Deployment', 'Incident', 'Event', 'Runbook', 'Telemetry'];

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 25, 100);
  const filter = {};

  if (req.query.resourceType && VALID_TYPES.includes(req.query.resourceType)) {
    filter.resourceType = req.query.resourceType;
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ summary: regex }, { action: regex }, { actorName: regex }, { resourceName: regex }];
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return sendPaginated(res, logs, { page, limit, total });
});

export const listTeamMembers = asyncHandler(async (_req, res) => {
  const users = await User.find({})
    .select('name email role title team lastLoginAt createdAt')
    .sort({ name: 1 })
    .lean();

  return sendSuccess(res, users);
});
