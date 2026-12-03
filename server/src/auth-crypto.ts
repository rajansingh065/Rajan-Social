import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';

export function normalizeEmail(input: string): string {
  const value = input.trim().toLowerCase();
  if (value.length < 3 || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new Error('Invalid email address');
  }
  return value;
}

export function createEmailCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function digestEmailCode(email: string, code: string, secret: string): Buffer {
  if (secret.length < 32) throw new Error('AUTH_CODE_SECRET must contain at least 32 characters');
  if (!/^\d{6}$/.test(code)) throw new Error('Invalid code format');
  return createHmac('sha256', secret)
    .update(normalizeEmail(email))
    .update(':')
    .update(code)
    .digest();
}

export function verifyEmailCodeDigest(
  email: string,
  code: string,
  secret: string,
  expectedDigest: Buffer,
): boolean {
  if (expectedDigest.length !== 32) return false;
  let actual: Buffer;
  try {
    actual = digestEmailCode(email, code, secret);
  } catch {
    return false;
  }
  return timingSafeEqual(actual, expectedDigest);
}

export function createRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

export function digestRefreshToken(token: string): Buffer {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) throw new Error('Invalid refresh token');
  return createHash('sha256').update(token, 'utf8').digest();
}
