import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarWeeks, compactMoney } from '../src/services/calendar.ts';
import { cycleFor } from '../src/services/cycle.ts';
test('calendar keeps Monday first and includes every salary date once', () => {
  const p = cycleFor('2026-12-22');
  const weeks = calendarWeeks(p, []);
  assert.ok(weeks.every((w) => w.length === 7));
  assert.equal(weeks[0][2]?.date, p.start);
  const dates = weeks
    .flat()
    .filter((d) => d !== null)
    .map((d) => d.date);
  assert.equal(new Set(dates).size, p.length);
  assert.equal(dates.at(-1), p.end);
});
test('short units retain a decimal and omit trailing zero', () => {
  assert.deepEqual([50000, 154500, 2000000, 3200000].map(compactMoney), [
    '50k',
    '154.5k',
    '2tr',
    '3.2tr',
  ]);
});
