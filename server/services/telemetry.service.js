import { MetricSnapshot } from '../models/MetricSnapshot.js';
import { ENVIRONMENTS } from '../config/constants.js';

/**
 * Generates deterministic, explicitly labeled simulated telemetry snapshots
 * persisted in MongoDB for the OpsPilot MVP dashboard.
 */
export async function seedSimulatedMetrics({ force = false } = {}) {
  const existing = await MetricSnapshot.countDocuments();
  if (existing > 0 && !force) {
    return existing;
  }

  if (force) {
    await MetricSnapshot.deleteMany({ isSimulated: true });
  }

  const now = Date.now();
  const points = 24;
  const docs = [];

  const envProfiles = {
    Production: { cpuBase: 48, memBase: 64, latencyBase: 142, availBase: 99.91 },
    Staging: { cpuBase: 31, memBase: 49, latencyBase: 186, availBase: 99.65 },
    Development: { cpuBase: 22, memBase: 38, latencyBase: 215, availBase: 99.2 },
  };

  for (const environment of ENVIRONMENTS) {
    const profile = envProfiles[environment];
    for (let i = points - 1; i >= 0; i -= 1) {
      const ts = new Date(now - i * 60 * 60 * 1000);
      const wave = Math.sin((points - i) * 0.45);
      const micro = Math.cos((points - i) * 0.9);
      const spike = environment === 'Production' && i === 4 ? 18 : 0;

      const hour = ts.getUTCHours().toString().padStart(2, '0');
      docs.push({
        timestamp: ts,
        label: `${hour}:00`,
        environment,
        cpuPercent: Number(
          Math.min(96, Math.max(8, profile.cpuBase + wave * 11 + micro * 4 + spike)).toFixed(1)
        ),
        memoryPercent: Number(
          Math.min(94, Math.max(15, profile.memBase + wave * 6 + micro * 3 + spike * 0.45)).toFixed(1)
        ),
        responseTimeMs: Math.round(
          Math.max(45, profile.latencyBase + wave * 28 + micro * 15 + spike * 6.5)
        ),
        availabilityPercent: Number(
          Math.min(100, Math.max(96.5, profile.availBase - (spike > 0 ? 0.52 : 0) + micro * 0.08)).toFixed(2)
        ),
        isSimulated: true,
        dataSource: 'simulated-demo',
      });
    }
  }

  await MetricSnapshot.insertMany(docs);
  return docs.length;
}
