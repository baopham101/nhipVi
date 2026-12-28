import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  comparePeriods,
  reportWindow,
  breakdown,
} from '../src/services/reports.ts';
import { demoDate, demoEntries } from '../src/demo/fixture.ts';
import { summarize } from '../src/services/ledger.ts';
import { cycleFor } from '../src/services/cycle.ts';

test('six stable selectable cycles and December allocation', () => {
  const points = reportWindow(demoEntries, demoDate, 25, 0);
  assert.equal(points.length, 6);
  assert.deepEqual(reportWindow(demoEntries, demoDate, 25, -1), points);
  assert.equal(points[4].spent, 9600000);
  assert.equal(points[5].net, 9860000);
  const { rows } = summarize(demoEntries, cycleFor(demoDate), 0);
  const home = breakdown(rows, 'expense')[0];
  assert.equal(home.total, 3456000);
  assert.equal(home.fraction, 0.4);
  assert.equal(home.rows.length, 2);
  assert.equal(breakdown(rows, 'income')[0].total, 18500000);
});
test('same day comparison includes today and excludes later rows and transfers', () => {
  const extra = { ...demoEntries[0], amount: 999999 };
  const result = comparePeriods(
    [
      ...demoEntries,
      { ...extra, date: '2026-11-22' },
      { ...extra, date: '2026-12-23' },
      { ...extra, type: 'transfer' },
    ],
    demoDate,
    25,
    0,
  );
  assert.equal(result?.days, 28);
  assert.equal(result?.previous.end, '2026-11-21');
  assert.equal(result?.current.spent, 8640000);
  assert.equal(result?.previous.spent, 9600000);
});
test('shorter prior month caps comparison, completed periods use full totals', () => {
  assert.equal(comparePeriods([], '2028-03-31', 1, 0)?.days, 29);
  assert.equal(comparePeriods([], '2027-03-31', 1, 0)?.days, 28);
  assert.equal(
    comparePeriods([], '2027-03-31', 1, -1)?.previous.end,
    '2027-01-31',
  );
  assert.equal(comparePeriods([], '2027-03-31', 1, 1), null);
  assert.equal(comparePeriods([], '2027-02-28', 31, 0)?.days, 1);
});
test('empty windows cross year boundaries and preserve cycle settings', () => {
  const points = reportWindow([], '2027-01-01', 31, 0);
  assert.equal(points[5].start, '2026-12-31');
  assert.equal(points[5].end, '2027-01-30');
  assert.ok(points.every((p) => !p.income && !p.spent));
  assert.deepEqual(breakdown([], 'income'), []);
});
