import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { Runbook } from '../models/Runbook.js';
import { User } from '../models/User.js';
import {
  ENVIRONMENTS,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  INCIDENT_TRANSITIONS,
} from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, parsePagination, escapeRegex } from '../utils/response.js';
import { recordAudit } from '../utils/audit.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const filter = {};

  if (req.query.serviceId) filter.serviceId = req.query.serviceId;
  if (req.query.environment && ENVIRONMENTS.includes(req.query.environment)) {
    filter.environment = req.query.environment;
  }
  if (req.query.status && INCIDENT_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.severity && INCIDENT_SEVERITIES.includes(req.query.severity)) {
    filter.severity = req.query.severity;
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { resolution: regex }];
  }

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('serviceId', 'name environment status')
      .populate('assignedTo', 'name email role')
      .populate('createdBy', 'name email role'),
    Incident.countDocuments(filter),
  ]);

  return sendPaginated(
    res,
    items.map((doc) => doc.toJSON()),
    { page, limit, total }
  );
});

export const createIncident = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.body.serviceId);
  if (!service) {
    throw new AppError('Associated service does not exist.', 404, 'SERVICE_NOT_FOUND');
  }

  if (req.body.assignedTo) {
    const assignee = await User.findById(req.body.assignedTo);
    if (!assignee) {
      throw new AppError('Assigned engineer not found.', 400, 'INVALID_USER');
    }
  }

  if (req.body.linkedRunbooks?.length) {
    const validCount = await Runbook.countDocuments({ _id: { $in: req.body.linkedRunbooks } });
    if (validCount !== req.body.linkedRunbooks.length) {
      throw new AppError('One or more linked runbooks do not exist.', 400, 'INVALID_RUNBOOK');
    }
  }

  const incident = await Incident.create({
    title: req.body.title,
    description: req.body.description,
    serviceId: service._id,
    environment: req.body.environment || service.environment,
    severity: req.body.severity,
    status: 'Open',
    assignedTo: req.body.assignedTo || null,
    createdBy: req.user._id,
    linkedRunbooks: req.body.linkedRunbooks || [],
    timeline: [
      {
        fromStatus: null,
        toStatus: 'Open',
        changedBy: req.user._id,
        changedByName: req.user.name,
        note: 'Incident created',
        changedAt: new Date(),
      },
    ],
  });

  await incident.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'createdBy', select: 'name email role' },
    { path: 'linkedRunbooks', select: 'title category' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'incident.create',
    resourceType: 'Incident',
    resourceId: incident._id,
    resourceName: incident.title,
    environment: incident.environment,
    summary: `Opened ${incident.severity} incident "${incident.title}" on ${service.name}`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, incident.toJSON(), 201);
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('serviceId', 'name environment status endpoint')
    .populate('assignedTo', 'name email role title')
    .populate('createdBy', 'name email role')
    .populate('linkedRunbooks', 'title category description steps');

  if (!incident) {
    throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND');
  }

  return sendSuccess(res, incident.toJSON());
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND');
  }

  if (req.body.assignedTo) {
    const assignee = await User.findById(req.body.assignedTo);
    if (!assignee) {
      throw new AppError('Assigned engineer not found.', 400, 'INVALID_USER');
    }
  }

  if (req.body.linkedRunbooks?.length) {
    const validCount = await Runbook.countDocuments({ _id: { $in: req.body.linkedRunbooks } });
    if (validCount !== req.body.linkedRunbooks.length) {
      throw new AppError('One or more linked runbooks do not exist.', 400, 'INVALID_RUNBOOK');
    }
  }

  const fields = [
    'title',
    'description',
    'severity',
    'environment',
    'assignedTo',
    'resolution',
    'linkedRunbooks',
  ];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      incident[field] = req.body[field];
    }
  }

  await incident.save();
  await incident.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'createdBy', select: 'name email role' },
    { path: 'linkedRunbooks', select: 'title category description steps' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'incident.update',
    resourceType: 'Incident',
    resourceId: incident._id,
    resourceName: incident.title,
    environment: incident.environment,
    summary: `Updated incident details for "${incident.title}"`,
    metadata: { updatedFields: Object.keys(req.body) },
    ipAddress: req.ip,
  });

  return sendSuccess(res, incident.toJSON());
});

export const updateIncidentStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus, note, resolution } = req.body;

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND');
  }

  const currentStatus = incident.status;
  const allowed = INCIDENT_TRANSITIONS[currentStatus] || [];

  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Invalid incident status transition from "${currentStatus}" to "${nextStatus}". Allowed transitions: ${
        allowed.length ? allowed.join(', ') : 'none'
      }.`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  incident.status = nextStatus;
  if (resolution !== undefined) {
    incident.resolution = resolution;
  }
  if (nextStatus === 'Resolved' && !incident.resolvedAt) {
    incident.resolvedAt = new Date();
  }
  if (nextStatus === 'Investigating' && currentStatus === 'Resolved') {
    incident.resolvedAt = null;
  }
  if (nextStatus === 'Closed') {
    incident.closedAt = new Date();
    if (!incident.resolvedAt) incident.resolvedAt = new Date();
  }

  incident.timeline.push({
    fromStatus: currentStatus,
    toStatus: nextStatus,
    changedBy: req.user._id,
    changedByName: req.user.name,
    note: note || `Status changed to ${nextStatus}`,
    changedAt: new Date(),
  });

  await incident.save();
  await incident.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'createdBy', select: 'name email role' },
    { path: 'linkedRunbooks', select: 'title category description steps' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'incident.status_change',
    resourceType: 'Incident',
    resourceId: incident._id,
    resourceName: incident.title,
    environment: incident.environment,
    summary: `Moved incident "${incident.title}" from ${currentStatus} to ${nextStatus}`,
    metadata: { from: currentStatus, to: nextStatus, note },
    ipAddress: req.ip,
  });

  return sendSuccess(res, incident.toJSON());
});

export const addIncidentNote = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND');
  }

  incident.investigationNotes.push({
    author: req.user._id,
    authorName: req.user.name,
    content: req.body.content,
    createdAt: new Date(),
  });

  await incident.save();
  await incident.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'assignedTo', select: 'name email role' },
    { path: 'createdBy', select: 'name email role' },
    { path: 'linkedRunbooks', select: 'title category description steps' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'incident.note_added',
    resourceType: 'Incident',
    resourceId: incident._id,
    resourceName: incident.title,
    environment: incident.environment,
    summary: `Added investigation note to incident "${incident.title}"`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, incident.toJSON(), 201);
});
