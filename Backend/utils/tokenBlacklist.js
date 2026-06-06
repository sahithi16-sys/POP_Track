/** In-memory token id blacklist (logout). For production consider Redis. */
const blacklistedJtis = new Set();

export function blacklistToken(jti) {
  if (jti) blacklistedJtis.add(jti);
}

export function isTokenBlacklisted(jti) {
  return jti && blacklistedJtis.has(jti);
}
