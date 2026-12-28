import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseLock,
  validPin,
  verify,
  remainingSeconds,
} from '../src/services/security.ts';

const record = {
  salt: 'a'.repeat(64),
  verifier: 'b'.repeat(64),
  failures: 0,
  retryAt: 0,
  biometric: true,
};
test('PIN format preserves leading zeroes and accepts only six digits', () => {
  assert.ok(validPin('001234'));
  for (const input of ['12345', '1234567', 'abcdef', '123 45', ''])
    assert.ok(!validPin(input));
});
test('no record means no lock, corrupt settings never open the ledger', () => {
  assert.equal(parseLock(null), null);
  assert.deepEqual(parseLock(JSON.stringify(record)), record);
  for (const raw of [
    'null',
    'false',
    '{}',
    '[',
    JSON.stringify({ ...record, retryAt: -1 }),
    JSON.stringify({ ...record, salt: '' }),
  ])
    assert.throws(() => parseLock(raw));
});
test('cooldown survives reload and a valid PIN resets attempts only after waiting', () => {
  let next = record;
  for (let i = 1; i <= 5; i++) next = verify(next, 'wrong', 1000).record;
  const restored = parseLock(JSON.stringify(next))!;
  assert.equal(remainingSeconds(restored, 1000), 30);
  assert.equal(remainingSeconds(restored, 30999), 1);
  assert.equal(verify(restored, record.verifier, 30999).ok, false);
  assert.deepEqual(verify(restored, record.verifier, 31000), {
    ok: true,
    record,
  });
  const sixth = verify(restored, 'wrong', 31000);
  assert.equal(remainingSeconds(sixth.record, 31000), 60);
});
test('long retry delays cap at five minutes', () => {
  const result = verify({ ...record, failures: 100 }, 'bad', 1000);
  assert.equal(remainingSeconds(result.record, 1000), 300);
});
