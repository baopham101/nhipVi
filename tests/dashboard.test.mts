import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cycleFor, localDate, offsetDate } from '../src/services/cycle.ts';
import { money, summarize } from '../src/services/ledger.ts';
import { demoEntries, demoDate, demoLimit } from '../src/demo/fixture.ts';
test('salary starts a new cycle on the 25th', () => {
  const p = cycleFor(demoDate);
  assert.deepEqual(p, {
    start: '2026-11-25',
    next: '2026-12-25',
    end: '2026-12-24',
    month: 12,
    length: 30,
    remaining: 3,
    elapsed: 0.9,
  });
  assert.equal(cycleFor('2026-12-25').end, '2027-01-24');
  assert.equal(cycleFor('2026-12-24').remaining, 1);
  assert.equal(cycleFor('2026-12-25', 25, -1).remaining, 0);
  assert.equal(cycleFor('2026-12-25', 25, 1).start, '2027-01-25');
});
test('calendar month, short months and leap days', () => {
  assert.equal(cycleFor('2028-02-01', 1).length, 29);
  assert.equal(cycleFor('2027-02-28', 31).next, '2027-03-31');
  assert.equal(cycleFor('2028-02-29', 30).next, '2028-03-30');
  assert.equal(cycleFor('2027-02-28', 29).next, '2027-03-29');
  for (const d of [0, -1, 32, 1.5, NaN])
    assert.throws(() => cycleFor(demoDate, d), RangeError);
});
test('no overlaps or gaps for every setting across five years', () => {
  for (let day = 1; day <= 31; day++) {
    let p = cycleFor('2025-01-01', day);
    for (let m = 0; m < 60; m++) {
      const q = cycleFor(offsetDate(p.end, 1), day);
      assert.equal(p.next, q.start);
      assert.equal(cycleFor(p.end, day).start, p.start);
      assert.ok(p.length >= 28 && p.length <= 31);
      p = q;
    }
  }
});
test('Ho Chi Minh local midnight', () => {
  assert.equal(localDate(new Date('2026-12-24T16:59:59Z')), '2026-12-24');
  assert.equal(localDate(new Date('2026-12-24T17:00:00Z')), '2026-12-25');
});
test('approved V2 balances, allocation and transfers', () => {
  const p = cycleFor(demoDate);
  const t = summarize(
    [
      ...demoEntries,
      {
        id: 'transfer',
        title: 'ATM',
        amount: 1000000,
        category: 'other',
        date: demoDate,
        type: 'transfer',
      },
    ],
    p,
    demoLimit,
  );
  assert.equal(t.income, 18500000);
  assert.equal(t.spent, 8640000);
  assert.equal(t.net, 9860000);
  assert.equal(t.expenses.length, 18);
  assert.equal(t.daily, 2120000);
  assert.equal(t.balance, 6360000);
  assert.deepEqual(
    t.allocation.map((a) => Math.round(a.fraction * 100)),
    [40, 25, 15, 12, 8],
  );
  assert.equal(money(t.net), '9.860.000đ');
  assert.equal(money(t.net, true), '•••• đ');
});
test('zero, exceeded and closed budgets', () => {
  const p = cycleFor(demoDate);
  assert.equal(summarize([], p, 0).usage, 0);
  assert.equal(summarize(demoEntries, p, 20000).daily, 0);
  assert.equal(summarize([], cycleFor(demoDate, 25, -1), 100).daily, 0);
});
