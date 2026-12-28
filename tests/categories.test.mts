import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaults,
  shareLabel,
  lookup,
  visibleItems,
  upsert,
  moveItem,
  problem,
  type CategoryItem,
} from '../src/services/categories.ts';
import { newDraft, toEntry } from '../src/services/transactions.ts';
import { cycleFor } from '../src/services/cycle.ts';
import { summarize } from '../src/services/ledger.ts';
import { budgetFor, titleFor } from '../src/services/budgets.ts';
const child: CategoryItem = {
  ...defaults[0],
  id: 'custom-test',
  parent: 'dining',
  name: 'Ăn sáng',
};
const catalog = upsert(defaults, child);
test('reject duplicates, invalid parent links and hiding the final category', () => {
  assert.ok(problem(catalog, { ...child, name: '  ĂN   uống ' }));
  assert.ok(problem(catalog, { ...child, parent: 'salary' }));
  assert.ok(problem(catalog, { ...child, parent: child.id }));
  assert.ok(problem(catalog, { ...defaults[0], parent: 'shopping' }));
  assert.ok(problem([defaults[0]], { ...defaults[0], hidden: true }));
  assert.equal(problem(defaults, child), '');
});
test('parent visibility preserves independent child settings', () => {
  const hidden = upsert(catalog, { ...defaults[0], hidden: true });
  assert.ok(!visibleItems(hidden, false).some((i) => i.id === child.id));
  assert.ok(
    visibleItems(upsert(hidden, defaults[0]), false).some(
      (i) => i.id === child.id,
    ),
  );
  const both = upsert(hidden, { ...child, hidden: true });
  assert.ok(
    !visibleItems(upsert(both, defaults[0]), false).some(
      (i) => i.id === child.id,
    ),
  );
  assert.equal(lookup(hidden, child.id).name, child.name);
});
test('ordering only swaps visible siblings of the same type', () => {
  const moved = moveItem(catalog, 'shopping', -1);
  assert.deepEqual(
    visibleItems(moved, false)
      .slice(0, 3)
      .map((i) => i.id),
    ['shopping', 'dining', child.id],
  );
  assert.deepEqual(visibleItems(moved, true), visibleItems(defaults, true));
  assert.deepEqual(moveItem(moved, child.id, -1), moved);
});
test('renaming and hiding preserve custom allocation and budget history', () => {
  const date = '2026-12-22',
    period = cycleFor(date);
  const entry = toEntry(
    { ...newDraft(date), amount: 85000, category: child.id },
    'id',
    catalog,
  );
  const changed = upsert(catalog, { ...child, name: 'Bữa sáng', hidden: true });
  assert.equal(entry.title, 'Ăn sáng');
  assert.equal(titleFor(entry.category, changed), 'Bữa sáng');
  assert.deepEqual(summarize([entry], period, 0).allocation, [
    { category: child.id, total: 85000, fraction: 1 },
  ]);
  assert.equal(
    budgetFor(
      child.id,
      [{ scope: child.id, amount: 100000, from: date, rollover: false }],
      [entry],
      period,
      25,
    ).balance,
    15000,
  );
});

test('positive small shares are not displayed as zero', () => {
  assert.equal(shareLabel(35000 / 8640000), '<1%');
  assert.equal(shareLabel(1), '100%');
});
