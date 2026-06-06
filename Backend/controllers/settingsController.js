import SystemSetting from '../models/SystemSetting.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, AUDIT_ACTIONS } from '../constants/index.js';
import mongoose from 'mongoose';
import { createAuditLog } from '../services/auditLog.service.js';

export const listSettings = asyncHandler(async (req, res) => {
  const items = await SystemSetting.find().sort({ category: 1, key: 1 }).lean();
  return success(res, items, undefined, 200);
});

export const getSettingByKey = asyncHandler(async (req, res) => {
  const key = req.params.key;
  const doc = await SystemSetting.findOne({ key });
  if (!doc) throw new AppError('Setting not found', 404, ERROR_CODES.NOT_FOUND);
  return success(
    res,
    {
      key: doc.key,
      value: doc.value,
      dataType: doc.dataType,
      description: doc.description,
    },
    undefined,
    200
  );
});

export const updateSetting = asyncHandler(async (req, res) => {
  const doc = await SystemSetting.findOne({ key: req.params.key });
  if (!doc) throw new AppError('Setting not found', 404, ERROR_CODES.NOT_FOUND);
  if (doc.isEditable === false) {
    throw new AppError('Setting is not editable', 403, ERROR_CODES.FORBIDDEN);
  }

  doc.value = req.body.value;
  doc.updatedBy = new mongoose.Types.ObjectId(req.user.userId);
  doc.updatedAt = new Date();
  await doc.save();

  await createAuditLog({
    userId: req.user.userId,
    userName: req.user.name,
    userRole: req.user.role,
    action: AUDIT_ACTIONS.SETTING_UPDATED,
    entityType: 'SYSTEM',
    entityId: doc._id,
    description: `Updated setting ${doc.key}`,
    changes: { value: req.body.value },
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(
    res,
    { key: doc.key, value: doc.value, updatedAt: doc.updatedAt },
    'Setting updated successfully',
    200
  );
});
