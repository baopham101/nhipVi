import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  advance,
  makeSchedule,
  needsReminder,
  settle,
  sortedSchedules,
  dueLabel,
} from '../src/services/recurring.ts';
import { demoUpcoming } from '../src/demo/fixture.ts';
import { summarize } from '../src/services/ledger.ts';
import { cycleFor } from '../src/services/cycle.ts';
const item = makeSchedule(demoUpcoming, 2);
const today = '2026-12-22';
const payment = { id: demoUpcoming.id, due: demoUpcoming.date };
test('pay early on the actual date and keep the original due day', () => {
  const result = settle(item, payment, today)!;
  assert.equal(result.actual.date, today);
  assert.equal(result.actual.dueDate, '2026-12-24');
  assert.equal(result.next?.template.date, '2027-01-24');
  assert.equal(summarize([result.actual], cycleFor(today), 0).spent, 220000);
  assert.equal(settle(result.next!, payment, today), null);
  assert.equal(item.template.date, payment.due);
});
test('pause suppresses reminders, upcoming list and payment', () => {
  const paused = { ...item, paused: true };
  assert.equal(needsReminder(item, today), true);
  assert.equal(needsReminder(item, '2026-12-21'), false);
  assert.equal(needsReminder({ ...item, reminder: null }, today), false);
  assert.equal(needsReminder(paused, today), false);
  assert.deepEqual(sortedSchedules([paused]), []);
  assert.equal(settle(paused, payment, today), null);
  assert.equal(dueLabel(today, '2026-12-25'), 'Quá hạn 3 ngày');
});
test('month end and leap anniversaries preserve anchors through edits', () => {
  const end = makeSchedule({ ...demoUpcoming, date: '2027-01-31' }, 1);
  const feb = advance(end)!;
  assert.equal(feb.template.date, '2027-02-28');
  const edited = makeSchedule({ ...feb.template, title: 'Tiền nhà' }, 2, feb);
  assert.equal(advance(edited)?.template.date, '2027-03-31');
  let leap = makeSchedule(
    { ...demoUpcoming, date: '2024-02-29', frequency: 'Hằng năm' },
    1,
  );
  for (let i = 0; i < 4; i++) leap = advance(leap)!;
  assert.equal(leap.template.date, '2028-02-29');
});
test('daily, weekly, custom and one-time payments', () => {
  for (const [frequency, date] of [
    ['Hằng ngày', '2026-12-25'],
    ['Hằng tuần', '2026-12-31'],
    ['Tùy chỉnh', '2027-01-03'],
  ]) {
    const next = advance(
      makeSchedule({ ...demoUpcoming, frequency, interval: 10 }, 1),
    );
    assert.equal(next?.template.date, date);
  }
  assert.equal(
    advance(makeSchedule({ ...demoUpcoming, frequency: 'Không lặp lại' }, 1)),
    null,
  );
});
