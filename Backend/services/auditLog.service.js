import AuditLog from '../models/AuditLog.js';

export async function createAuditLog({
  userId,
  userName,
  userRole,
  action,
  entityType,
  entityId,
  description,
  changes,
  ipAddress,
  userAgent,
}) {
  try {
    await AuditLog.create({
      userId,
      userName,
      userRole,
      action,
      entityType,
      entityId,
      description,
      changes,
      ipAddress,
      userAgent,
      createdAt: new Date(),
    });
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
}
