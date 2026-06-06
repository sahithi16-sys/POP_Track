import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginated } from '../utils/response.js';
import { ROLES } from '../constants/index.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortOrder } = parsePagination({
    ...req.query,
    limit: req.query.limit || 50,
  });
  const filter = {};

  if (req.query.userId) filter.userId = req.query.userId;
  if (req.query.action) filter.action = req.query.action;
  if (req.query.entityType) filter.entityType = req.query.entityType;
  if (req.query.fromDate || req.query.toDate) {
    filter.createdAt = {};
    if (req.query.fromDate) filter.createdAt.$gte = new Date(req.query.fromDate);
    if (req.query.toDate) filter.createdAt.$lte = new Date(req.query.toDate);
  }

  if (req.user.role === ROLES.HOD && req.user.department) {
    const usersInDept = await User.find({ department: req.user.department }).select('_id').lean();
    const ids = usersInDept.map((u) => u._id);
    filter.userId = { $in: ids };
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return paginated(res, items, buildPaginationMeta(page, limit, total));
});
