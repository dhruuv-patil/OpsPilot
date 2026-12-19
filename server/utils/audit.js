import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({
  actor = null,
  action,
  resourceType,
  resourceId = null,
  resourceName = '',
  environment = null,
  summary,
  metadata = {},
  ipAddress = '',
}) {
  try {
    await AuditLog.create({
      actor: actor?._id || actor || null,
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'System',
      action,
      resourceType,
      resourceId,
      resourceName,
      environment,
      summary,
      metadata,
      ipAddress,
    });
  } catch (err) {
    // Keep operational requests resilient while surfacing audit failures in logs.
    console.error('[AuditLog] Failed to record audit entry:', err.message);
  }
}
