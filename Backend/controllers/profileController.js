import User from '../models/User.js';
import UserProfileImage from '../models/UserProfileImage.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { success } from '../utils/response.js';
import { AppError } from '../utils/AppError.js';
import { ERROR_CODES, ROLES, AUDIT_ACTIONS } from '../constants/index.js';
import { createAuditLog } from '../services/auditLog.service.js';
import { toPublicUser } from '../utils/userMapper.js';

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  const u = toPublicUser(user);
  u.profileImageUrl = u.profileImageId ? '/api/v1/profile/image' : null;
  return success(res, u, undefined, 200);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  if (req.body.name) user.name = req.body.name;
  if (req.body.phone) user.phone = req.body.phone;
  if (req.body.designation !== undefined) user.designation = req.body.designation;
  await user.save();

  await createAuditLog({
    userId: user._id,
    userName: user.name,
    userRole: user.role,
    action: AUDIT_ACTIONS.PROFILE_UPDATED,
    entityType: 'USER',
    entityId: user._id,
    description: 'Profile updated',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(
    res,
    {
      _id: user._id,
      name: user.name,
      phone: user.phone,
      designation: user.designation,
      updatedAt: user.updatedAt,
    },
    'Profile updated successfully',
    200
  );
});

export const uploadProfileImage = asyncHandler(async (req, res) => {
  const { imageBase64 } = req.body;
  const userId = req.user.userId;

  const buf = Buffer.byteLength(imageBase64, 'utf8');
  if (buf > 5 * 1024 * 1024) {
    throw new AppError('Image too large (max 5MB)', 400, ERROR_CODES.BAD_REQUEST);
  }

  let fileType = 'image/jpeg';
  const m = imageBase64.match(/^data:(image\/[a-zA-Z+]+);base64,/);
  if (m) fileType = m[1];

  const user = await User.findById(userId);
  let img = await UserProfileImage.findOne({ userId: user._id });
  if (img) {
    img.imageBase64 = imageBase64;
    img.fileType = fileType;
    img.fileSize = buf;
    img.uploadedAt = new Date();
    await img.save();
  } else {
    img = await UserProfileImage.create({
      userId: user._id,
      imageBase64,
      fileType,
      fileSize: buf,
      uploadedAt: new Date(),
    });
    user.profileImageId = img._id;
    await user.save();
  }

  await createAuditLog({
    userId: user._id,
    userName: user.name,
    userRole: user.role,
    action: AUDIT_ACTIONS.IMAGE_UPLOADED,
    entityType: 'USER',
    entityId: user._id,
    description: 'Profile image uploaded',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  return success(
    res,
    { profileImageId: img._id, imageUrl: '/api/v1/profile/image' },
    'Profile image uploaded successfully',
    200
  );
});

export const getMyImage = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user?.profileImageId) {
    throw new AppError('No profile image', 404, ERROR_CODES.NOT_FOUND);
  }
  const img = await UserProfileImage.findById(user.profileImageId);
  if (!img) throw new AppError('Image not found', 404, ERROR_CODES.NOT_FOUND);
  return success(
    res,
    {
      imageBase64: img.imageBase64,
      fileType: img.fileType,
      uploadedAt: img.uploadedAt,
    },
    undefined,
    200
  );
});

export const getUserImageById = asyncHandler(async (req, res) => {
  if (![ROLES.COORDINATOR, ROLES.HOD].includes(req.user.role)) {
    throw new AppError('Forbidden', 403, ERROR_CODES.FORBIDDEN);
  }
  const target = await User.findById(req.params.userId);
  if (!target?.profileImageId) {
    throw new AppError('No profile image', 404, ERROR_CODES.NOT_FOUND);
  }
  const img = await UserProfileImage.findById(target.profileImageId);
  if (!img) throw new AppError('Image not found', 404, ERROR_CODES.NOT_FOUND);
  return success(
    res,
    {
      imageBase64: img.imageBase64,
      fileType: img.fileType,
      uploadedAt: img.uploadedAt,
    },
    undefined,
    200
  );
});

export const deleteProfileImage = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (user.profileImageId) {
    await UserProfileImage.deleteOne({ _id: user.profileImageId });
    user.profileImageId = null;
    await user.save();
  }
  await createAuditLog({
    userId: user._id,
    userName: user.name,
    userRole: user.role,
    action: AUDIT_ACTIONS.IMAGE_DELETED,
    entityType: 'USER',
    entityId: user._id,
    description: 'Profile image deleted',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  return success(res, null, 'Profile image deleted successfully', 200);
});
