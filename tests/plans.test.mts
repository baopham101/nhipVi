import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cycleFor, localDate } from '../src/services/cycle.ts';
import {
  atLimit,
  exceedsBudgetLimit,
  monthlyScans,
} from '../src/services/plans.ts';
import type { Rule, Scope } from '../src/services/budgets.ts';

test('free caps start at two wallets, two goals and three saved schedules', () => {
  for (const [key, limit] of [
    ['wallets', 2],
    ['goals', 2],
    ['schedules', 3],
  ] as const) {
    assert.equal(atLimit(key, limit - 1, false), false);
    assert.equal(atLimit(key, limit, false), true);
    assert.equal(atLimit(key, limit + 1, false), true);
    assert.equal(atLimit(key, limit + 1, true), false);
  }
});

const rule = (scope: Scope, from: string, amount = 500000): Rule => ({
  scope,
  from,
  amount,
  rollover: false,
});
const period = cycleFor('2027-01-05', 25);
test('count total and category budgets once per salary period, allow old edits after expiry', () => {
  const rules = [
    rule('total', '2026-11-25'),
    rule('total', '2026-12-25'),
    rule('dining', '2026-12-28'),
  ];
  assert.equal(exceedsBudgetLimit(rules, 'custom-test', period, 25), true);
  assert.equal(exceedsBudgetLimit(rules, 'total', period, 25), false);
  assert.equal(
    exceedsBudgetLimit(
      [...rules, rule('custom-test', '2027-01-02')],
      'dining',
      period,
      25,
    ),
    false,
  );
  assert.equal(
    exceedsBudgetLimit(
      [...rules, rule('dining', '2027-01-05', 0)],
      'custom-test',
      period,
      25,
    ),
    false,
  );
});
test('future budgets count until a replacement, including changes in a short month', () => {
  const p = cycleFor('2028-02-08', 31);
  const rules = [rule('total', '2028-01-31'), rule('dining', '2028-02-29')];
  assert.equal(exceedsBudgetLimit(rules, 'custom-test', p, 31), true);
  assert.equal(exceedsBudgetLimit(rules, 'dining', p, 31), false);
  assert.equal(
    exceedsBudgetLimit(
      [...rules, rule('total', '2028-03-01', 0)],
      'custom-test',
      p,
      31,
    ),
    false,
  );
});
test('OCR quota survives reopening, rechecks concurrent calls and resets at midnight Vietnam time', () => {
  const values = new Map<string, string>();
  const store = {
    getItemSync: (key: string) => values.get(key) ?? null,
    setItemSync: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const before = localDate(new Date('2026-12-31T16:59:59Z'));
  const after = localDate(new Date('2026-12-31T17:00:00Z'));
  const first = monthlyScans(store, before);
  const other = monthlyScans(store, before);
  assert.equal(first.remaining(), 5);
  for (let i = 0; i < 5; i++) assert.equal(first.consume(), true);
  assert.equal(other.consume(), false);
  assert.equal(monthlyScans(store, before).remaining(), 0);
  assert.equal(monthlyScans(store, after).remaining(), 5);
});
