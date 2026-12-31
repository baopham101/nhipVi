import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAccount,
  premiumValid,
  apiEndpoint,
} from '../src/services/entitlement.ts';
import { defaultWallets, walletProblem } from '../src/services/wallets.ts';

const now = Date.parse('2026-12-31T01:00:00Z');
const account = {
  ...parseAccount({
    plan: 'premium',
    accountId: 'user',
    checkedAt: '2026-12-31T01:00:00Z',
    premiumUntil: '2027-01-03T01:00:00Z',
  }),
  subject: 'google-user',
  verifiedAt: now,
};
test('Premium is bounded by server validity and one day of offline access', () => {
  assert.equal(premiumValid(account, now), true);
  assert.equal(premiumValid(account, now + 86400000), false);
  assert.equal(
    premiumValid(
      { ...account, premiumUntil: '2026-12-31T01:00:20Z' },
      now + 20000,
    ),
    false,
  );
  assert.equal(premiumValid(account, now - 1), false);
  assert.equal(premiumValid({ ...account, plan: 'free' }, now), false);
  assert.equal(premiumValid(null, now), false);
});
test('malformed plans and insecure API origins fail closed', () => {
  assert.throws(() => parseAccount({ ...account, plan: 'admin' }));
  assert.throws(() => parseAccount({ ...account, premiumUntil: null }));
  for (const origin of [
    undefined,
    'http://example.com',
    'https://user@example.com',
    'https://api.example.com/path',
  ])
    assert.equal(apiEndpoint(origin), null);
  assert.equal(
    apiEndpoint('https://api.example.com/'),
    'https://api.example.com/v1/me',
  );
});
test('premium removes only the wallet limit, downgrade preserves editing', () => {
  const [a, b, c] = defaultWallets;
  assert.equal(walletProblem([a, b], c, true), '');
  assert.ok(walletProblem([a, b], { ...c, name: a.name }, true));
  assert.ok(walletProblem([a, b], c, false));
  assert.equal(walletProblem([a, b, c], c, false), '');
});
