import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  budgetFor,
  budgetStatus,
  setRule,
  usageLabel,
  categoryBudgets,
  type Rule,
} from '../src/services/budgets.ts';
import { cycleFor } from '../src/services/cycle.ts';
import { demoDate, demoBudgets, demoEntries } from '../src/demo/fixture.ts';
const current = cycleFor(demoDate),
  next = cycleFor(demoDate, 25, 1);
const rule: Rule = {
  scope: 'total',
  amount: 15000000,
  rollover: false,
  from: demoDate,
};
test('only positive balances roll over and category budgets stay separate', () => {
  const b = budgetFor('total', demoBudgets, demoEntries, next, 25);
  assert.equal(b.limit, 21360000);
  assert.equal(b.carry, 6360000);
  const off = setRule(demoBudgets, rule, current);
  assert.equal(budgetFor('total', off, demoEntries, next, 25).limit, 15000000);
  const low = setRule(
    demoBudgets,
    { ...rule, amount: 1, rollover: true },
    current,
  );
  assert.equal(budgetFor('total', low, demoEntries, next, 25).carry, 0);
  const groups = categoryBudgets(demoBudgets, demoEntries, current, 25);
  assert.equal(groups[0].scope, 'shopping');
  assert.equal(groups[0].spent, 1296000);
  assert.equal(groups[0].daily, 0);
  assert.equal(groups[0].status, 'Vượt hạn mức');
});
test('future changes preserve current budget and recompute from prior expenses', () => {
  const versions = setRule(
    demoBudgets,
    { ...rule, amount: 10000000, from: next.start },
    next,
  );
  assert.equal(
    budgetFor('total', versions, demoEntries, current, 25).limit,
    15000000,
  );
  assert.equal(
    budgetFor('total', versions, demoEntries, next, 25).limit,
    16360000,
  );
  assert.equal(budgetFor('total', versions, [], next, 25).limit, 25000000);
  assert.equal(
    budgetFor('total', versions, [], cycleFor(demoDate, 25, 2), 25).limit,
    10000000,
  );
  const disabled = setRule(
    versions,
    { ...rule, amount: 0, from: next.start },
    next,
  );
  assert.equal(budgetFor('total', disabled, demoEntries, next, 25).limit, 0);
  assert.equal(
    budgetFor('total', disabled, demoEntries, current, 25).outgoing,
    0,
  );
  assert.throws(() => setRule(versions, { ...rule, amount: -1 }, current));
});
test('exact warnings, no rounding across alert thresholds', () => {
  assert.deepEqual(
    [799, 800, 900, 1000, 1001].map((n) => budgetStatus(n, 1000)),
    ['Tốt', 'Đã dùng ≥ 80%', 'Đã dùng ≥ 90%', 'Đã hết', 'Vượt hạn mức'],
  );
  assert.equal(usageLabel(0.9999), '99%');
  assert.equal(budgetStatus(12, 0), 'Chưa đặt');
});
test('leap-year rollover excludes internal transfers and uses independent month boundaries', () => {
  const rules = [{ ...rule, amount: 1000, rollover: true, from: '2024-01-31' }];
  const period = cycleFor('2024-03-31', 31);
  const rows = [
    {
      ...demoEntries[0],
      type: 'expense' as const,
      date: '2024-02-29',
      amount: 500,
    },
    {
      ...demoEntries[0],
      type: 'transfer' as const,
      date: '2024-03-30',
      amount: 9000,
    },
  ];
  const b = budgetFor('total', rules, rows, period, 31);
  assert.equal(b.limit, 2500);
  assert.equal(b.spent, 0);
  assert.equal(
    budgetFor('total', rules, rows, cycleFor('2024-03-31', 31, -1), 31).daily,
    0,
  );
});
