import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkout,
  savings,
  type Offer,
  type Purchase,
  type StoreClient,
} from '../src/services/billing.ts';

const yearly: Offer = {
  id: 'yearly',
  price: '149.000đ',
  currency: 'VND',
  micros: 149000e6,
};
const item: Purchase = {
  token: 'abc',
  product: 'nhipvi_premium',
  pending: false,
  binding: 'alice',
};
function fixture(owned: Purchase[] = [], bought: Purchase[] = [item]) {
  const calls: string[] = [];
  const store: StoreClient = {
    plans: async () => [yearly],
    owned: async () => owned,
    buy: async (id, binding, price) => {
      calls.push([id, binding, price].join('/'));
      return bought;
    },
  };
  const verify = async (receipt?: Purchase) => {
    calls.push(receipt?.token ?? 'account');
    return { plan: receipt ? 'premium' : 'free', billingId: 'alice' };
  };
  return { calls, store, verify };
}
test('Google Play uses displayed price and linked account', async () => {
  const { calls, store, verify } = fixture();
  assert.equal(await checkout(store, verify, yearly), 'success');
  assert.deepEqual(calls, ['account', 'yearly/alice/149.000đ', 'abc']);
  const month: Offer = { ...yearly, id: 'monthly', micros: 19000e6 };
  assert.equal(savings([month, yearly]), 35);
  assert.equal(savings([month, { ...yearly, currency: 'USD' }]), 0);
});
test('Only a new purchase requests a purchase celebration', async () => {
  for (const [client, expected] of [
    [fixture(), 'purchased'],
    [fixture([item]), 'restored'],
    [fixture([], [{ ...item, existing: true }]), 'restored'],
  ] as const) {
    const events: string[] = [];
    await checkout(
      client.store,
      async (receipt, completion) => {
        if (completion) events.push(completion);
        return client.verify(receipt);
      },
      yearly,
    );
    assert.deepEqual(events, [expected]);
  }
});
test('Pending, cancelled or mismatched receipts cannot grant access', async () => {
  for (const [list, status] of [
    [[{ ...item, pending: true }], 'pending'],
    [[{ ...item, binding: 'bob' }], 'owner'],
    [[], 'cancelled'],
  ] as const) {
    const { calls, store, verify } = fixture(
      [],
      Array.from(list as readonly Purchase[]),
    );
    assert.equal(await checkout(store, verify, yearly), status);
    assert.equal(calls.length, 2);
  }
});
test('Restore, existing purchases and disabled billing never launch checkout', async () => {
  const { calls, store, verify } = fixture([item]);
  assert.equal(await checkout(store, verify), 'success');
  assert.equal(await checkout(store, verify, yearly), 'success');
  assert.deepEqual(calls, ['account', 'abc', 'account', 'abc']);
  const empty = fixture();
  assert.equal(await checkout(empty.store, empty.verify), 'empty');
  assert.equal(
    await checkout(empty.store, async () => ({ plan: 'free' }), yearly),
    'disabled',
  );
  assert.equal(
    await checkout(
      empty.store,
      async () => ({ plan: 'premium', billingId: 'alice' }),
      yearly,
    ),
    'active',
  );
  assert.deepEqual(empty.calls, ['account']);
});
