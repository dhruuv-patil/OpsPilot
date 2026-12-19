import { Event } from '../models/Event.js';
import { Service } from '../models/Service.js';
import { ENVIRONMENTS, EVENT_LEVELS } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, sendPaginated, parsePagination, escapeRegex } from '../utils/response.js';

function getTimeRangeDate(range) {
  const now = Date.now();
  switch (range) {
    case '1h':
      return new Date(now - 60 * 60 * 1000);
    case '6h':
      return new Date(now - 6 * 60 * 60 * 1000);
    case '24h':
      return new Date(now - 24 * 60 * 60 * 1000);
    case '7d':
      return new Date(now - 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return new Date(now - 30 * 24 * 60 * 60 * 1000);
    default:
      return null;
  }
}

export const listEvents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 25, 100);
  const filter = {};

  if (req.query.serviceId && /^[0-9a-fA-F]{24}$/.test(req.query.serviceId)) {
    filter.serviceId = req.query.serviceId;
  }
  if (req.query.level && EVENT_LEVELS.includes(req.query.level.toUpperCase())) {
    filter.level = req.query.level.toUpperCase();
  }
  if (req.query.environment && ENVIRONMENTS.includes(req.query.environment)) {
    filter.environment = req.query.environment;
  }
  if (req.query.dataSource && ['ingested', 'simulated-demo', 'system'].includes(req.query.dataSource)) {
    filter.dataSource = req.query.dataSource;
  }

  const fromDate = getTimeRangeDate(req.query.range);
  if (fromDate) {
    filter.timestamp = { $gte: fromDate };
  }

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ message: regex }, { source: regex }];
  }

  const [events, total, levelCountsRaw] = await Promise.all([
    Event.find(filter)
      .populate('serviceId', 'name environment status')
      .populate('ingestedBy', 'name email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Event.countDocuments(filter),
    Event.aggregate([
      { $match: filter },
      { $group: { _id: '$level', count: { $sum: 1 } } },
    ]),
  ]);

  const countsByLevel = { INFO: 0, WARN: 0, ERROR: 0, DEBUG: 0 };
  for (const row of levelCountsRaw) {
    if (row._id in countsByLevel) countsByLevel[row._id] = row.count;
  }

  return sendPaginated(res, events, { page, limit, total }, { countsByLevel });
});

export const ingestEvent = asyncHandler(async (req, res) => {
  const { serviceId, level, message, source, environment, timestamp, metadata } = req.body;

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Referenced service does not exist.', 404, 'NOT_FOUND');
  }

  const event = await Event.create({
    serviceId: service._id,
    level,
    // Store event messages strictly as inert plain text; never execute.
    message,
    source: req.ingestAuthMode === 'api-key' ? source || 'external-api' : source || 'console-ingest',
    environment: environment || service.environment,
    timestamp: timestamp ? new Date(timestamp) : new Date(),
    metadata: metadata || {},
    dataSource: 'ingested',
    ingestedBy: req.user?._id || null,
  });

  const populated = await Event.findById(event._id).populate('serviceId', 'name environment status');
  return sendSuccess(res, populated, 201);
});

export const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('serviceId', 'name environment status endpoint')
    .populate('ingestedBy', 'name email role');

  if (!event) {
    throw new AppError('Event not found.', 404, 'NOT_FOUND');
  }

  return sendSuccess(res, event);
});
