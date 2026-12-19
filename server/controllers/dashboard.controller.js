import { Service } from '../models/Service.js';
import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Event } from '../models/Event.js';
import { MetricSnapshot } from '../models/MetricSnapshot.js';
import { ENVIRONMENTS } from '../config/constants.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { seedSimulatedMetrics } from '../services/telemetry.service.js';
import { recordAudit } from '../utils/audit.js';

function buildEnvFilter(environment) {
  if (environment && ENVIRONMENTS.includes(environment)) {
    return { environment };
  }
  return {};
}

export const getOverview = asyncHandler(async (req, res) => {
  const envFilter = buildEnvFilter(req.query.environment);

  const [
    serviceStatusAgg,
    activeIncidentsCount,
    totalDeployments,
    recentDeployments,
    recentIncidents,
    recentEvents,
    services,
  ] = await Promise.all([
    Service.aggregate([
      { $match: envFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Incident.countDocuments({
      ...envFilter,
      status: { $in: ['Open', 'Investigating', 'Identified'] },
    }),
    Deployment.countDocuments(envFilter),
    Deployment.find(envFilter)
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('serviceId', 'name environment status')
      .populate('triggeredBy', 'name email role')
      .lean(),
    Incident.find(envFilter)
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('serviceId', 'name environment')
      .populate('assignedTo', 'name email')
      .lean(),
    Event.find(envFilter)
      .sort({ timestamp: -1 })
      .limit(8)
      .populate('serviceId', 'name environment')
      .lean(),
    Service.find(envFilter)
      .sort({ status: 1, name: 1 })
      .populate('owner', 'name email role')
      .lean(),
  ]);

  const countsByStatus = {
    Healthy: 0,
    Degraded: 0,
    Down: 0,
    Unknown: 0,
  };
  for (const row of serviceStatusAgg) {
    if (Object.hasOwn(countsByStatus, row._id)) {
      countsByStatus[row._id] = row.count;
    }
  }

  const totalServices =
    countsByStatus.Healthy +
    countsByStatus.Degraded +
    countsByStatus.Down +
    countsByStatus.Unknown;

  return sendSuccess(res, {
    kpis: {
      totalServices,
      healthyServices: countsByStatus.Healthy,
      degradedServices: countsByStatus.Degraded,
      downServices: countsByStatus.Down,
      unknownServices: countsByStatus.Unknown,
      activeIncidents: activeIncidentsCount,
      totalDeployments,
    },
    services,
    recentDeployments,
    recentIncidents,
    recentEvents,
    environmentFilter: envFilter.environment || 'All',
  });
});

export const getMetrics = asyncHandler(async (req, res) => {
  const { environment, range = '24h' } = req.query;
  const envFilter = buildEnvFilter(environment);
  const limitPoints = range === '6h' ? 6 : range === '12h' ? 12 : 24;

  const existingCount = await MetricSnapshot.countDocuments();
  let snapshots;

  if (existingCount === 0) {
    snapshots = [];
  } else if (envFilter.environment) {
    const docs = await MetricSnapshot.find(envFilter)
      .sort({ timestamp: -1 })
      .limit(limitPoints)
      .lean();
    snapshots = docs.reverse();
  } else {
    // Average across environments per time bucket label for the "All" view
    const agg = await MetricSnapshot.aggregate([
      {
        $group: {
          _id: '$label',
          timestamp: { $max: '$timestamp' },
          cpuPercent: { $avg: '$cpuPercent' },
          memoryPercent: { $avg: '$memoryPercent' },
          responseTimeMs: { $avg: '$responseTimeMs' },
          availabilityPercent: { $avg: '$availabilityPercent' },
        },
      },
      { $sort: { timestamp: -1 } },
      { $limit: limitPoints },
    ]);
    snapshots = agg
      .reverse()
      .map((item) => ({
        label: item._id,
        timestamp: item.timestamp,
        cpuPercent: Number(item.cpuPercent.toFixed(1)),
        memoryPercent: Number(item.memoryPercent.toFixed(1)),
        responseTimeMs: Math.round(item.responseTimeMs),
        availabilityPercent: Number(item.availabilityPercent.toFixed(2)),
        isSimulated: true,
        dataSource: 'simulated-demo',
      }));
  }

  return sendSuccess(res, {
    series: snapshots,
    isSimulated: true,
    dataSource: 'simulated-demo',
    disclaimer:
      'Simulated demo telemetry persisted in MongoDB. Connect a live metrics collector to replace with real infrastructure measurements.',
    environmentFilter: envFilter.environment || 'All',
    range,
  });
});

export const generateDemoMetrics = asyncHandler(async (req, res) => {
  const count = await seedSimulatedMetrics({ force: true });

  await recordAudit({
    actor: req.user,
    action: 'telemetry.generate_demo',
    resourceType: 'Telemetry',
    resourceName: 'Simulated Metric Snapshots',
    summary: `Generated ${count} simulated demo telemetry snapshots`,
    ipAddress: req.ip,
  });

  return sendSuccess(res, {
    generated: count,
    isSimulated: true,
    message: `Generated ${count} simulated telemetry snapshots for demo visualization.`,
  });
});
