import { Deployment } from '../models/Deployment.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import {
  DEPLOYMENT_STATUSES,
  DEPLOYMENT_TRANSITIONS,
  ENVIRONMENTS,
} from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, parsePagination, escapeRegex } from '../utils/response.js';
import { recordAudit } from '../utils/audit.js';

export const listDeployments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const filter = {};

  if (req.query.serviceId) filter.serviceId = req.query.serviceId;
  if (req.query.environment && ENVIRONMENTS.includes(req.query.environment)) {
    filter.environment = req.query.environment;
  }
  if (req.query.status && DEPLOYMENT_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ version: regex }, { releaseNotes: regex }];
  }

  const [items, total] = await Promise.all([
    Deployment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('serviceId', 'name environment status')
      .populate('triggeredBy', 'name email role')
      .populate('rollbackOf', 'version')
      .lean(),
    Deployment.countDocuments(filter),
  ]);

  return sendPaginated(res, items, { page, limit, total });
});

export const createDeployment = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.body.serviceId);
  if (!service) {
    throw new AppError('Selected service does not exist.', 404, 'SERVICE_NOT_FOUND');
  }

  const ownerId =
    req.user.role === 'Admin' && req.body.triggeredBy
      ? req.body.triggeredBy
      : req.user._id;
  const owner = await User.findById(ownerId);
  if (!owner) {
    throw new AppError('Assigned deployment owner not found.', 400, 'INVALID_USER');
  }

  const initialStatus = req.body.status || 'Pending';

  const deployment = await Deployment.create({
    serviceId: service._id,
    version: req.body.version,
    environment: req.body.environment,
    status: initialStatus,
    triggeredBy: owner._id,
    startedAt: new Date(),
    releaseNotes: req.body.releaseNotes || '',
    isSimulated: true,
    statusHistory: [
      {
        status: initialStatus,
        changedBy: req.user._id,
        note: 'Simulated deployment record created',
        changedAt: new Date(),
      },
    ],
  });

  await deployment.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'triggeredBy', select: 'name email role' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'deployment.create',
    resourceType: 'Deployment',
    resourceId: deployment._id,
    resourceName: `${service.name}@${deployment.version}`,
    environment: deployment.environment,
    summary: `Created simulated deployment ${deployment.version} for ${service.name} (${deployment.environment})`,
    metadata: { status: deployment.status, isSimulated: true },
    ipAddress: req.ip,
  });

  return sendSuccess(res, deployment, 201);
});

export const getDeployment = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findById(req.params.id)
    .populate('serviceId', 'name environment status endpoint')
    .populate('triggeredBy', 'name email role')
    .populate('rollbackOf', 'version status createdAt')
    .populate('statusHistory.changedBy', 'name email')
    .lean();

  if (!deployment) {
    throw new AppError('Deployment not found.', 404, 'DEPLOYMENT_NOT_FOUND');
  }

  return sendSuccess(res, deployment);
});

export const updateDeploymentStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus, note } = req.body;

  const deployment = await Deployment.findById(req.params.id).populate('serviceId', 'name');
  if (!deployment) {
    throw new AppError('Deployment not found.', 404, 'DEPLOYMENT_NOT_FOUND');
  }

  const currentStatus = deployment.status;
  const allowed = DEPLOYMENT_TRANSITIONS[currentStatus] || [];

  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Invalid simulated deployment transition from "${currentStatus}" to "${nextStatus}". Allowed transitions: ${
        allowed.length ? allowed.join(', ') : 'none'
      }.`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  deployment.status = nextStatus;
  if (nextStatus === 'Running') {
    deployment.startedAt = new Date();
    deployment.completedAt = null;
  }
  if (['Successful', 'Failed', 'Rolled Back'].includes(nextStatus)) {
    deployment.completedAt = new Date();
  }
  deployment.statusHistory.push({
    status: nextStatus,
    changedBy: req.user._id,
    note: note || `Simulated transition to ${nextStatus}`,
    changedAt: new Date(),
  });

  await deployment.save();
  await deployment.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'triggeredBy', select: 'name email role' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'deployment.status_change',
    resourceType: 'Deployment',
    resourceId: deployment._id,
    resourceName: `${deployment.serviceId?.name || 'Service'}@${deployment.version}`,
    environment: deployment.environment,
    summary: `Transitioned simulated deployment ${deployment.version} from ${currentStatus} to ${nextStatus}`,
    metadata: { from: currentStatus, to: nextStatus, note, isSimulated: true },
    ipAddress: req.ip,
  });

  return sendSuccess(res, deployment);
});

export const rollbackDeployment = asyncHandler(async (req, res) => {
  const { note, targetVersion } = req.body;

  const deployment = await Deployment.findById(req.params.id).populate('serviceId', 'name');
  if (!deployment) {
    throw new AppError('Deployment not found.', 404, 'DEPLOYMENT_NOT_FOUND');
  }

  if (deployment.status !== 'Successful') {
    throw new AppError(
      `Only Successful deployments can be rolled back. Current status is "${deployment.status}".`,
      400,
      'INVALID_ROLLBACK'
    );
  }

  deployment.status = 'Rolled Back';
  deployment.completedAt = new Date();
  deployment.statusHistory.push({
    status: 'Rolled Back',
    changedBy: req.user._id,
    note: note || 'Simulated rollback executed from OpsPilot',
    changedAt: new Date(),
  });
  await deployment.save();

  const rollbackRecord = await Deployment.create({
    serviceId: deployment.serviceId._id,
    version: targetVersion || `${deployment.version}-rollback`,
    environment: deployment.environment,
    status: 'Rolled Back',
    triggeredBy: req.user._id,
    startedAt: new Date(),
    completedAt: new Date(),
    releaseNotes: note || `Simulated rollback record for ${deployment.version}. No live infrastructure was modified.`,
    rollbackOf: deployment._id,
    isSimulated: true,
    statusHistory: [
      {
        status: 'Rolled Back',
        changedBy: req.user._id,
        note: `Rollback record referencing ${deployment.version}`,
        changedAt: new Date(),
      },
    ],
  });

  await deployment.populate('triggeredBy', 'name email role');
  await rollbackRecord.populate([
    { path: 'serviceId', select: 'name environment status' },
    { path: 'triggeredBy', select: 'name email role' },
    { path: 'rollbackOf', select: 'version' },
  ]);

  await recordAudit({
    actor: req.user,
    action: 'deployment.rollback',
    resourceType: 'Deployment',
    resourceId: rollbackRecord._id,
    resourceName: `${deployment.serviceId?.name || 'Service'}@${rollbackRecord.version}`,
    environment: deployment.environment,
    summary: `Recorded simulated rollback for deployment ${deployment.version}`,
    metadata: { originalDeploymentId: deployment._id, note, isSimulated: true },
    ipAddress: req.ip,
  });

  return sendSuccess(res, { originalDeployment: deployment, rollbackRecord }, 201);
});
