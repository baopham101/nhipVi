import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  previewCycles,
  validStartDay,
  offsetDate,
} from '../src/services/cycle.ts';
test('expanded preview preserves the first four cycles for every payday', () => {
  for (let day = 1; day <= 31; day++) {
    const full = previewCycles('2026-12-22', day, 8);
    assert.equal(full.length, 8);
    assert.deepEqual(full.slice(0, 4), previewCycles('2026-12-22', day));
    assert.ok(full[0].start <= '2026-12-22' && full[0].next > '2026-12-22');
    full
      .slice(1)
      .forEach((p, i) => assert.equal(p.start, offsetDate(full[i].end, 1)));
  }
});
test('31st previews the last day of February then restores March 31', () => {
  for (const [year, last] of [
    [2027, 28],
    [2028, 29],
  ]) {
    const periods = previewCycles(year + '-01-31', 31);
    assert.equal(periods[1].start, year + '-02-' + last);
    assert.equal(periods[2].start, year + '-03-31');
  }
});
test('reject invalid day settings before updating the session', () => {
  for (const n of [-1, 0, 1.2, 32, NaN, Infinity])
    assert.equal(validStartDay(n), false);
  for (const n of [1, 25, 31]) assert.equal(validStartDay(n), true);
});
