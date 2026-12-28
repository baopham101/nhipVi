import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoUpcoming } from '../src/demo/fixture.ts';
import { makeSchedule, settle } from '../src/services/recurring.ts';
import {
  budgetPlan,
  capacity,
  changes,
  reminderPlan,
  testId,
  type NoticeSource,
} from '../src/services/notifications.ts';

const morning = Date.parse('2026-12-22T01:30:00Z');
const schedule = makeSchedule(demoUpcoming, 2);
test('9am Vietnam time, calendar recurrence, privacy and same-day grouping', () => {
  const { pending } = reminderPlan([schedule, schedule], morning);
  assert.equal(pending.length, capacity);
  assert.equal(pending[0].at, Date.parse('2026-12-22T02:00:00Z'));
  assert.equal(pending[1].at, Date.parse('2027-01-22T02:00:00Z'));
  assert.ok(!JSON.stringify(pending).includes(demoUpcoming.title));
  assert.ok(!JSON.stringify(pending).includes('220.000đ'));
});
test('missed reminders catch up once and scheduled reminders are not sent twice', () => {
  const late = morning + 3600000;
  const first = reminderPlan([schedule], late);
  assert.equal(first.pending[0].at, 0);
  assert.ok(reminderPlan([schedule], late, first.dates).pending[0].at > late);
  const scheduled = reminderPlan([schedule], morning);
  assert.ok(
    reminderPlan([schedule], late, scheduled.dates).pending[0].at > late,
  );
  const nextMorning = morning + 86400000;
  const catchup = reminderPlan([schedule], nextMorning);
  assert.deepEqual(
    reminderPlan([schedule], nextMorning, catchup.dates).pending,
    catchup.pending,
  );
  assert.equal(
    reminderPlan([schedule], nextMorning, first.dates).pending[0].at,
    first.pending[1].at,
  );
});
test('pause, delete, settle and disable remove only obsolete app alarms', () => {
  const { pending } = reminderPlan([schedule], morning);
  const ids = [...pending.map((n) => n.id), 'outside', testId];
  assert.deepEqual(changes(ids, pending, true), { cancel: [], add: [] });
  const paused = reminderPlan(
    [
      { ...schedule, paused: true },
      { ...schedule, reminder: null },
    ],
    morning,
  );
  assert.equal(paused.pending.length, 0);
  assert.deepEqual(changes(ids, [], false).cancel, [
    ...pending.map((n) => n.id),
    testId,
  ]);
  const next = settle(
    schedule,
    { id: demoUpcoming.id, due: demoUpcoming.date },
    '2026-12-22',
  )!.next!;
  const plan = reminderPlan([next], morning);
  assert.deepEqual(changes(ids, plan.pending, true).cancel, [pending[0].id]);
});
test('daily projection skips old dates, and leap February preserves anchor day', () => {
  const daily = makeSchedule(
    { ...demoUpcoming, date: '2019-03-01', frequency: 'Hằng ngày' },
    7,
  );
  const preview = reminderPlan([daily], morning);
  assert.equal(preview.pending.length, capacity);
  const month = makeSchedule({ ...demoUpcoming, date: '2028-01-31' }, 0);
  const plan = reminderPlan([month], morning);
  assert.equal(plan.pending[1].at, Date.parse('2028-02-29T02:00Z'));
  assert.equal(plan.pending[2].at, Date.parse('2028-03-31T02:00Z'));
});
function source(amount: number, date = '2026-12-22'): NoticeSource {
  return {
    day: 25,
    schedules: [],
    budgets: [
      { scope: 'total', from: '2026-11-25', amount: 1000, rollover: false },
      { scope: 'home', from: '2026-11-25', amount: 1000, rollover: false },
    ],
    entries: [
      { ...demoUpcoming, date, amount, type: 'expense', category: 'home' },
      { ...demoUpcoming, date, type: 'transfer', amount: 5000 },
    ],
  };
}
test('budget alerts fire once per scope and level, reset on payday, skip transfers', () => {
  assert.equal(budgetPlan(source(799), morning, {}).notices.length, 0);
  const first = budgetPlan(source(800), morning, {});
  assert.equal(first.notices.length, 2);
  assert.equal(first.levels.total, 80);
  assert.equal(budgetPlan(source(899), morning, first).notices.length, 0);
  const second = budgetPlan(source(900), morning, first);
  assert.equal(second.levels.home, 90);
  const full = budgetPlan(source(1001), morning, second);
  assert.equal(full.levels.total, 100);
  assert.equal(budgetPlan(source(800), morning, full).notices.length, 0);
  assert.equal(
    budgetPlan(source(800, '2026-12-25'), morning + 3 * 86400000, full).notices
      .length,
    2,
  );
});

test('do not cancel delayed Android alarms when resuming just after nine', () => {
  const initial = reminderPlan([schedule], morning);
  const later = reminderPlan([schedule], morning + 1900000, initial.dates);
  const ids = initial.pending.map((n) => n.id);
  assert.deepEqual(changes(ids, later.pending, true, later.keep).cancel, []);
  assert.equal(changes(ids, [], false, later.keep).cancel.length, ids.length);
});
test('rollover changes the threshold and zero limits never notify', () => {
  const account = source(900);
  account.budgets = [
    { scope: 'total', from: '2026-10-25', rollover: true, amount: 1000 },
  ];
  assert.equal(budgetPlan(account, morning, {}).notices.length, 0);
  account.entries[0].amount = 1600;
  assert.equal(budgetPlan(account, morning, {}).levels.total, 80);
  account.budgets[0].amount = 0;
  assert.equal(budgetPlan(account, morning, {}).notices.length, 0);
});
test('one-off schedules expire and do not manufacture repeat notifications', () => {
  const single = makeSchedule({ ...demoUpcoming, frequency: undefined }, 0);
  assert.equal(reminderPlan([single], morning).pending.length, 1);
  assert.equal(
    reminderPlan([single], morning + 3 * 86400000).pending.length,
    0,
  );
});
