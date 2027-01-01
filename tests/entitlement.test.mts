import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseAccount,
  parseDemoCode,
  demoSession,
  demoValid,
  premiumValid,
  membership,
  apiEndpoint,
} from '../src/services/entitlement.ts';
import { defaultWallets, walletProblem } from '../src/services/wallets.ts';

const now = Date.parse('2026-12-31T01:00:00Z');
const at = (elapsed: number) => ({ boot: 'boot:4', ms: 1000 + elapsed });
const account = {
  clock: at(0),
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
  assert.equal(premiumValid(account, at(0)), true);
  assert.equal(premiumValid(account, at(86400000)), false);
  assert.equal(
    premiumValid(
      { ...account, premiumUntil: '2026-12-31T01:00:20Z' },
      at(20000),
    ),
    false,
  );
  assert.equal(premiumValid(account, at(-1)), false);
  assert.equal(premiumValid({ ...account, plan: 'free' }, at(0)), false);
  assert.equal(premiumValid(null, at(0)), false);
});
test('membership separates cancellation, renewal, lifetime and expired access', () => {
  for (const renewal of ['renewing', 'cancelled', 'grace']) {
    const plan = parseAccount({ ...account, premiumKind: 'monthly', renewal });
    assert.equal(plan.premiumKind, 'monthly');
    assert.equal(membership(plan, true), renewal);
    assert.equal(membership(plan, false), 'unverified');
  }
  assert.equal(
    membership(parseAccount({ ...account, renewal: 'unknown' }), true),
    'active',
  );
  assert.equal(
    membership({ ...account, premiumKind: 'manual' }, true),
    'manual',
  );
  assert.equal(
    membership({ ...account, premiumUntil: '9999-12-31T00:00:00Z' }, true),
    'lifetime',
  );
  assert.equal(
    membership(
      { ...account, plan: 'free', premiumUntil: null, premiumKind: 'expired' },
      false,
    ),
    'expired',
  );
  assert.equal(membership(null, false), 'free');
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

test('wall time changes cannot extend or shorten the server window', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now });
  const stored = JSON.parse(JSON.stringify(account));
  t.mock.timers.setTime(now + 864000000);
  assert.equal(premiumValid(stored, at(86399999)), true);
  t.mock.timers.setTime(now);
  assert.equal(premiumValid(stored, at(86400001)), false);
});
test('legacy or damaged clock snapshots require verification', () => {
  for (const clock of [undefined, at(-2000), at(NaN), at(Infinity)])
    assert.equal(premiumValid({ ...account, clock }, at(0)), false);
  assert.equal(premiumValid(account, at(NaN)), false);
});

test('demo sessions require exact grants and expire without a Google entitlement', () => {
  const grant = { mode: 'demo', seconds: 14400 };
  const session = demoSession(grant, at(0));
  assert.equal(demoValid(session, at(14399999)), true);
  assert.equal(demoValid(session, at(14400000)), false);
  assert.equal(demoValid(session, at(-1)), false);
  assert.equal(demoValid(session, { ...at(100), boot: 'other' }), false);
  assert.equal(demoValid(null, at(0)), false);
  assert.throws(() => demoSession({ ...grant, seconds: 86400 }, at(0)));
  assert.throws(() => demoSession({ plan: 'premium' }, at(0)));
});

test('demo input accepts pasted separators and rejects hashes, typos and truncated codes', () => {
  const code = 'ab3f'.repeat(8);
  assert.equal(parseDemoCode(' AB3F-\n'.repeat(8) + '\u200b').code, code);
  assert.equal(parseDemoCode(code).code, code);
  for (const input of [
    '',
    code.slice(1),
    code + '0',
    code + code,
    'đ' + code.slice(1),
  ]) {
    assert.equal(parseDemoCode(input).code, undefined);
    assert.ok(parseDemoCode(input).error);
  }
  assert.match(parseDemoCode(code + code).error ?? '', /64/);
});
