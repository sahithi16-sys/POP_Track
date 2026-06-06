import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const accessSecret = () => process.env.JWT_SECRET;
const refreshSecret = () => process.env.JWT_REFRESH_SECRET;

export function signAccessToken(payload) {
  const jti = crypto.randomBytes(16).toString('hex');
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';
  const token = jwt.sign(
    {
      ...payload,
      jti,
      type: 'access',
    },
    accessSecret(),
    { expiresIn }
  );
  return { token, jti };
}

export function signRefreshToken(userId) {
  const jti = crypto.randomBytes(16).toString('hex');
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
  const token = jwt.sign(
    { userId, jti, type: 'refresh' },
    refreshSecret(),
    { expiresIn }
  );
  return { token, jti };
}

export function verifyAccessToken(token) {
  return jwt.verify(token, accessSecret());
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, refreshSecret());
}

export function signPasswordResetToken(userId) {
  return jwt.sign({ userId, type: 'password_reset' }, accessSecret(), {
    expiresIn: '15m',
  });
}

export function verifyPasswordResetToken(token) {
  const decoded = jwt.verify(token, accessSecret());
  if (decoded.type !== 'password_reset') throw new Error('Invalid reset token');
  return decoded;
}
