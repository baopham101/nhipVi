import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newDraft,
  offsetFor,
  similar,
  toEntry,
  validate,
  walletChange,
  wallets,
} from '../src/services/transactions.ts';
import { cycleFor } from '../src/services/cycle.ts';
import { summarize } from '../src/services/ledger.ts';
const today = '2026-12-22';
const draft = { ...newDraft(today), amount: 85000 };
test('transfer moves integer VND between distinct wallets only', () => {
  const transfer = { ...draft, type: 'transfer' as const };
  assert.ok(validate({ ...transfer, destination: transfer.wallet }));
  assert.equal(validate(transfer), '');
  const rows = [toEntry(transfer, 't')];
  assert.equal(walletChange(rows, wallets[0]), -85000);
  assert.equal(walletChange(rows, wallets[1]), 85000);
  const report = summarize(rows, cycleFor(today), 500000);
  assert.deepEqual(
    [report.income, report.spent, report.balance],
    [0, 0, 500000],
  );
});
test('reject zero, invalid amounts and invalid intervals', () => {
  for (const amount of [0, -1, 0.25, NaN, Infinity])
    assert.ok(validate({ ...draft, amount }));
  assert.ok(validate({ ...draft, frequency: 'Tùy chỉnh', interval: 0 }));
});
test('flag duplicates by day, wallet, amount and type, excluding edits', () => {
  const rows = [toEntry(draft, 'a')];
  assert.equal(similar(draft, rows)?.id, 'a');
  assert.equal(similar({ ...draft, id: 'a' }, rows), undefined);
  assert.equal(similar({ ...draft, wallet: wallets[1] }, rows), undefined);
  assert.equal(similar({ ...draft, type: 'income' }, rows), undefined);
  assert.equal(similar({ ...draft, date: '2026-12-23' }, rows), undefined);
});
test('saved date opens the containing cycle, even after short months', () => {
  for (const day of [1, 25, 29, 30, 31])
    for (const date of [
      '2024-02-29',
      '2026-11-24',
      '2026-12-25',
      '2027-01-01',
      '2027-03-30',
    ]) {
      const p = cycleFor(today, day, offsetFor(today, date, day));
      assert.ok(p.start <= date && date < p.next);
    }
});
