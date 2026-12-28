import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  defaultFilters,
  searchRange,
  searchTransactions,
  filterProblem,
} from '../src/services/search.ts';
import { demoDate, demoEntries, demoWallets } from '../src/demo/fixture.ts';
import { defaults } from '../src/services/categories.ts';
import type { Entry } from '../src/services/ledger.ts';

const state = {
  today: demoDate,
  day: 25,
  entries: demoEntries,
  accounts: demoWallets,
  catalog: defaults,
};
const base = defaultFilters(demoDate, 25);
test('Vietnamese search ignores accents, spaces and order, including đ and wallet names', () => {
  assert.equal(searchTransactions(state, '  sang CA  PHE ', base).spent, 35000);
  assert.equal(searchTransactions(state, 'lam di dat', base).spent, 88800);
  assert.equal(searchTransactions(state, 'tien mat', base).spent, 35000);
  assert.equal(
    searchTransactions(state, 'ao thun', { ...base, period: 'previous' }).rows
      .length,
    0,
  );
});
test('dates are inclusive, relative ranges respect salary and Monday boundaries', () => {
  assert.deepEqual(searchRange('2027-01-03', 25, { ...base, period: 'week' }), {
    start: '2026-12-28',
    next: '2027-01-04',
  });
  assert.equal(
    searchRange('2028-03-01', 31, { ...base, period: 'cycle' })?.start,
    '2028-02-29',
  );
  assert.equal(
    searchRange('2028-03-01', 31, { ...base, period: 'previous' })?.next,
    '2028-02-29',
  );
  assert.equal(
    searchRange('2026-12-31', 1, { ...base, period: 'year' })?.next,
    '2027-01-01',
  );
  const today = searchTransactions(state, '', { ...base, period: 'today' });
  assert.equal(today.rows.length, 3);
  assert.deepEqual(
    searchTransactions(state, '', {
      ...base,
      period: 'custom',
      start: demoDate,
      end: demoDate,
    }),
    today,
  );
  assert.equal(
    searchTransactions(state, '', { ...base, period: 'cycle' }).net,
    9860000,
  );
});
test('filter both wallets in transfers without affecting income or expense', () => {
  const entry: Entry = {
    ...demoEntries[0],
    type: 'transfer',
    wallet: 'cash',
    destination: 'bank-a',
    category: 'other',
    title: 'Chuyển nội bộ',
  };
  for (const wallet of ['cash', 'bank-a']) {
    const r = searchTransactions(
      { ...state, entries: [entry] },
      'tai khoan a',
      { ...base, wallet },
    );
    assert.equal(r.rows.length, 1);
    assert.equal(r.spent, 0);
    assert.equal(r.income, 0);
  }
  assert.equal(
    searchTransactions({ ...state, entries: [entry] }, '', {
      ...base,
      category: 'other',
    }).rows.length,
    0,
  );
});
test('combine hidden child categories, photos and amount boundaries', () => {
  const item: Entry = {
    ...demoEntries[0],
    category: 'custom-child',
    images: ['file:///receipt.jpg'],
  };
  const catalog = [
    ...defaults,
    {
      ...defaults[0],
      id: 'custom-child' as const,
      parent: 'shopping' as const,
      hidden: true,
    },
  ];
  const f = {
    ...base,
    category: 'shopping' as const,
    attached: true,
    min: item.amount,
    max: item.amount,
  };
  assert.deepEqual(
    searchTransactions(
      { ...state, catalog, entries: [item, ...demoEntries] },
      '',
      f,
    ).rows,
    [item],
  );
  assert.ok(filterProblem({ ...base, min: 200, max: 100 }));
  assert.ok(
    filterProblem({
      ...base,
      period: 'custom',
      start: base.end,
      end: base.start,
    }),
  );
  assert.equal(filterProblem({ ...base, min: 200 }), '');
});
