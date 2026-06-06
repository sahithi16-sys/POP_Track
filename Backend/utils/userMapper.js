/** Strip password and normalize user for API responses */
export function toPublicUser(userDoc) {
  if (!userDoc) return null;
  const u = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete u.password;
  u._id = u._id?.toString?.() ?? u._id;
  return u;
}
