import crypto from 'crypto';

export function hashPassword(password) {
  return crypto
    .createHash('sha256')
    .update(password + 'IPSUM_SALT')
    .digest('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createResetToken() {
  return crypto.randomBytes(32).toString('hex');
}
