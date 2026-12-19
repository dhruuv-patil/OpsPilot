import { Service } from '../models/Service.js';
import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Event } from '../models/Event.js';
import { Runbook } from '../models/Runbook.js';
import { User } from '../models/User.js';
import { ENVIRONMENTS, SERVICE_STATUSES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, parsePagination, escapeRegex } from '../utils/response.js';
import { recordAudit } from '../utils/audit.js';

function canModifyService(user, service) {
  if (user.role === 'Admin') return true;
  if (user.role === 'Engineer' && service.owner?.toString() === user._id.toString()) {
    return true;
  }
  return false;
}

export const listServices = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const filter = {};

  if (req.query.environment && ENVIRONMENTS.includes(req.query.environment)) {
    filter.environment = req.query.environment;
  }
  if (req.query.status && SERVICE_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { endpoint: regex }, { tags: regex }];
  }

  const [items, total] = await Promise.all([
    Service.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name email role title')
      .lean(),
    Service.countDocuments(filter),
  ]);

  return sendPaginated(res, items, { page, limit, total });
});

export const createService = asyncHandler(async (req, res) => {
  const ownerId =
    req.user.role === 'Admin' && req.body.owner ? req.body.owner : req.user._id;

  const owner = await User.findById(ownerId);
  if (!owner) {
    throw new AppError('Specified service owner does not exist.', 400, 'INVALID_OWNER');
  }

  const service = await Service.create({
    ...req.body,
    owner: owner._id,
  });

  await service.populate('owner', 'name email role title');

  await recordAudit({
    actor: req.user,
    action: 'service.create',
    resourceType: 'Service',
    resourceId: service._id,
    resourceName: service.name,
    environment: service.environment,
    summary: `Registered service "${service.name}" in ${service.environment}`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, service, 201);
});

export const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id)
    .populate('owner', 'name email role title')
    .lean();

  if (!service) {
    throw new AppError('Service not found.', 404, 'SERVICE_NOT_FOUND');
  }

  const [deployments, incidents, events, runbooks] = await Promise.all([
    Deployment.find({ serviceId: service._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('triggeredBy', 'name email role')
      .lean(),
    Incident.find({ serviceId: service._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('assignedTo', 'name email')
      .lean(),
    Event.find({ serviceId: service._id }).sort({ timestamp: -1 }).limit(20).lean(),
    Runbook.find({ serviceId: service._id })
      .sort({ updatedAt: -1 })
      .populate('createdBy', 'name email')
      .lean(),
  ]);

  return sendSuccess(res, {
    service,
    deployments,
    incidents,
    events,
    runbooks,
  });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found.', 404, 'SERVICE_NOT_FOUND');
  }

  if (!canModifyService(req.user, service)) {
    throw new AppError(
      'You can only edit services you own unless you are an Admin.',
      403,
      'FORBIDDEN'
    );
  }

  if (req.body.owner && req.body.owner !== service.owner.toString()) {
    if (req.user.role !== 'Admin') {
      throw new AppError('Only Admins can reassign service ownership.', 403, 'FORBIDDEN');
    }
    const newOwner = await User.findById(req.body.owner);
    if (!newOwner) {
      throw new AppError('New service owner does not exist.', 400, 'INVALID_OWNER');
    }
    service.owner = newOwner._id;
  }

  const previousStatus = service.status;
  const fields = ['name', 'description', 'environment', 'status', 'endpoint', 'repositoryUrl', 'tags'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      service[field] = req.body[field];
    }
  }

  await service.save();
  await service.populate('owner', 'name email role title');

  await recordAudit({
    actor: req.user,
    action: 'service.update',
    resourceType: 'Service',
    resourceId: service._id,
    resourceName: service.name,
    environment: service.environment,
    summary:
      previousStatus !== service.status
        ? `Updated "${service.name}" status from ${previousStatus} to ${service.status}`
        : `Updated service configuration for "${service.name}"`,
    metadata: { updatedFields: Object.keys(req.body) },
    ipAddress: req.ip,
  });

  return sendSuccess(res, service);
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found.', 404, 'SERVICE_NOT_FOUND');
  }

  if (!canModifyService(req.user, service)) {
    throw new AppError(
      'You can only delete services you own unless you are an Admin.',
      403,
      'FORBIDDEN'
    );
  }

  await Promise.all([
    Deployment.deleteMany({ serviceId: service._id }),
    Incident.deleteMany({ serviceId: service._id }),
    Event.deleteMany({ serviceId: service._id }),
    Runbook.deleteMany({ serviceId: service._id }),
    service.deleteOne(),
  ]);

  await recordAudit({
    actor: req.user,
    action: 'service.delete',
    resourceType: 'Service',
    resourceId: service._id,
    resourceName: service.name,
    environment: service.environment,
    summary: `Deleted service "${service.name}" and its associated operational records`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, { id: service._id, message: `Service "${service.name}" deleted.` });
});
