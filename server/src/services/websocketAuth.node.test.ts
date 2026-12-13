import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { accessUserId } from './websocketAuth.js';

const secret = 'test-only-secret-with-at-least-32-characters';
process.env.JWT_SECRET = secret;

test('rejects missing, invalid, and refresh WebSocket tokens', () => {
  assert.equal(accessUserId(null), null);
  assert.equal(accessUserId('invalid'), null);
  assert.equal(accessUserId(jwt.sign({ userId: 'user-1', type: 'refresh' }, secret)), null);
});

test('uses the signed access identity', () => {
  assert.equal(accessUserId(jwt.sign({ userId: 'user-1' }, secret)), 'user-1');
});
