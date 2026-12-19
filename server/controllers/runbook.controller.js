import { Runbook } from '../models/Runbook.js';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { RUNBOOK_CATEGORIES } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, parsePagination, escapeRegex } from '../utils/response.js';
import { recordAudit } from '../utils/audit.js';

function normalizeSteps(steps) {
  return steps.map((step, index) => ({
    order: step.order ?? index + 1,
    title: step.title,
    instruction: step.instruction,
    command: step.command || '',
    expectedOutcome: step.expectedOutcome || '',
  }));
}

export const listRunbooks = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 20, 100);
  const filter = {};

  if (req.query.category && RUNBOOK_CATEGORIES.includes(req.query.category)) {
    filter.category = req.query.category;
  }
  if (req.query.serviceId && /^[0-9a-fA-F]{24}$/.test(req.query.serviceId)) {
    filter.serviceId = req.query.serviceId;
  }
  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { tags: regex }];
  }

  const [runbooks, total] = await Promise.all([
    Runbook.find(filter)
      .populate('serviceId', 'name environment status')
      .populate('createdBy', 'name email role')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Runbook.countDocuments(filter),
  ]);

  return sendPaginated(res, runbooks, { page, limit, total });
});

export const createRunbook = asyncHandler(async (req, res) => {
  const { title, description, category, serviceId, steps, tags } = req.body;

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Referenced service does not exist.', 404, 'NOT_FOUND');
  }

  const runbook = await Runbook.create({
    title,
    description,
    category,
    serviceId,
    steps: normalizeSteps(steps),
    tags: tags || [],
    createdBy: req.user._id,
  });

  await recordAudit({
    actor: req.user,
    action: 'runbook.created',
    resourceType: 'Runbook',
    resourceId: runbook._id,
    resourceName: runbook.title,
    environment: service.environment,
    summary: `Created runbook "${runbook.title}" for service "${service.name}"`,
    metadata: { category, stepCount: steps.length },
    ipAddress: req.ip,
  });

  const populated = await Runbook.findById(runbook._id)
    .populate('serviceId', 'name environment status')
    .populate('createdBy', 'name email role');

  return sendSuccess(res, populated, 201);
});

export const getRunbookById = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id)
    .populate('serviceId', 'name environment status endpoint')
    .populate('createdBy', 'name email role title');

  if (!runbook) {
    throw new AppError('Runbook not found.', 404, 'NOT_FOUND');
  }

  const linkedIncidents = await Incident.find({ linkedRunbooks: runbook._id })
    .select('title severity status createdAt environment')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  return sendSuccess(res, {
    ...runbook.toJSON(),
    linkedIncidents,
  });
});

export const updateRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404, 'NOT_FOUND');
  }

  const isAuthor = runbook.createdBy.toString() === req.user._id.toString();
  if (req.user.role !== 'Admin' && !isAuthor) {
    throw new AppError(
      'You can only edit runbooks you authored unless you are an Admin.',
      403,
      'FORBIDDEN'
    );
  }

  if (req.body.serviceId) {
    const serviceExists = await Service.exists({ _id: req.body.serviceId });
    if (!serviceExists) {
      throw new AppError('Referenced service does not exist.', 404, 'NOT_FOUND');
    }
    runbook.serviceId = req.body.serviceId;
  }

  if (req.body.title !== undefined) runbook.title = req.body.title;
  if (req.body.description !== undefined) runbook.description = req.body.description;
  if (req.body.category !== undefined) runbook.category = req.body.category;
  if (req.body.tags !== undefined) runbook.tags = req.body.tags;
  if (req.body.steps !== undefined) runbook.steps = normalizeSteps(req.body.steps);

  await runbook.save();

  await recordAudit({
    actor: req.user,
    action: 'runbook.updated',
    resourceType: 'Runbook',
    resourceId: runbook._id,
    resourceName: runbook.title,
    summary: `Updated runbook "${runbook.title}"`,
    metadata: { updatedFields: Object.keys(req.body) },
    ipAddress: req.ip,
  });

  const populated = await Runbook.findById(runbook._id)
    .populate('serviceId', 'name environment status')
    .populate('createdBy', 'name email role');

  return sendSuccess(res, populated);
});

export const deleteRunbook = asyncHandler(async (req, res) => {
  const runbook = await Runbook.findById(req.params.id);
  if (!runbook) {
    throw new AppError('Runbook not found.', 404, 'NOT_FOUND');
  }

  const isAuthor = runbook.createdBy.toString() === req.user._id.toString();
  if (req.user.role !== 'Admin' && !isAuthor) {
    throw new AppError(
      'You can only delete runbooks you authored unless you are an Admin.',
      403,
      'FORBIDDEN'
    );
  }

  await Incident.updateMany(
    { linkedRunbooks: runbook._id },
    { $pull: { linkedRunbooks: runbook._id } }
  );
  await runbook.deleteOne();

  await recordAudit({
    actor: req.user,
    action: 'runbook.deleted',
    resourceType: 'Runbook',
    resourceId: runbook._id,
    resourceName: runbook.title,
    summary: `Deleted runbook "${runbook.title}"`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, { id: runbook._id, deleted: true });
});
