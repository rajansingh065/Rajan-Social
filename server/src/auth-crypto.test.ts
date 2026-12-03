import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createEmailCode,
  createRefreshToken,
  digestEmailCode,
  digestRefreshToken,
  normalizeEmail,
  verifyEmailCodeDigest,
} from './auth-crypto.js';

test('email normalization is stable and validates input', () => {
  assert.equal(normalizeEmail('  User@Example.COM '), 'user@example.com');
  assert.throws(() => normalizeEmail('not-an-email'));
});

test('email codes are six digits and use keyed digests', () => {
  const secret = 'test-only-secret-that-is-long-enough-32';
  const code = createEmailCode();
  assert.match(code, /^\d{6}$/);
  const digest = digestEmailCode('User@example.com', code, secret);
  assert.equal(verifyEmailCodeDigest('user@example.com', code, secret, digest), true);
  assert.equal(verifyEmailCodeDigest('user@example.com', '000000', secret, digest), false);
  assert.equal(verifyEmailCodeDigest('other@example.com', code, secret, digest), false);
  assert.throws(() => digestEmailCode('user@example.com', code, 'short',));
});

test('refresh tokens are opaque and only their digest is stored', () => {
  const token = createRefreshToken();
  assert.match(token, /^[A-Za-z0-9_-]{40,50}$/);
  const digest = digestRefreshToken(token);
  assert.equal(digest.length, 32);
  assert.notEqual(digest.toString('base64url'), token);
  assert.throws(() => digestRefreshToken('not-a-token'));
});
