import Department from '../models/Department.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES } from '../constants/index.js';

export const listDepartments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.isActive !== undefined) {
    filter.isActive =
      req.query.isActive === true ||
      req.query.isActive === 'true' ||
      req.query.isActive === '1';
  } else {
    filter.isActive = true;
  }

  const depts = await Department.find(filter).sort({ name: 1 }).lean();
  const out = [];
  for (const d of depts) {
    let hodName = null;
    if (d.hodId) {
      const h = await User.findById(d.hodId).select('name').lean();
      hodName = h?.name;
    }
    out.push({ ...d, hodName });
  }
  return success(res, out, undefined, 200);
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { code, name, hodId } = req.body;
  const doc = {
    code: code.toUpperCase(),
    name: name.trim(),
    isActive: true,
  };
  if (hodId) doc.hodId = hodId;
  const d = await Department.create(doc);
  return success(res, d.toObject(), 'Department created successfully', 201);
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id);
  if (!d) throw new AppError('Department not found', 404, ERROR_CODES.NOT_FOUND);
  if (req.body.name) d.name = req.body.name;
  if (req.body.hodId !== undefined) d.hodId = req.body.hodId || null;
  if (req.body.isActive !== undefined) d.isActive = req.body.isActive;
  await d.save();
  return success(res, null, 'Department updated successfully', 200);
});
