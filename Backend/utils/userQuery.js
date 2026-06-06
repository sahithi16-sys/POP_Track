import User from '../models/User.js';

/**
 * Find user by email, popId, or employeeId (login identifier)
 */
export async function findUserByIdentifier(identifier) {
  if (!identifier || typeof identifier !== 'string') return null;
  const trimmed = identifier.trim();
  const or = [{ email: trimmed.toLowerCase() }, { popId: trimmed }, { employeeId: trimmed }];
  return User.findOne({ $or: or }).select('+password');
}

export async function findUserById(id) {
  return User.findById(id);
}
