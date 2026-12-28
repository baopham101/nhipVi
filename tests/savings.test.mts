import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progress, validGoal } from '../src/services/savings.ts';

const item = { id: '1', date: '2026-12-01', amount: 100000, note: '' };
const goal = {
  id: 'g',
  name: 'Du lịch',
  target: 1000001,
  deadline: '2026-12-25',
  contributions: [item],
};
test('salary boundary includes both today and deadline and rounds VND up', () => {
  const current = progress(goal, '2026-12-24', 25);
  assert.equal(current.cycles, 2);
  assert.equal(current.perCycle, 450001);
  assert.equal(progress(goal, '2026-12-25', 25).perCycle, 900001);
  assert.equal(progress(goal, '2026-12-24', 1).cycles, 1);
  assert.equal(
    progress({ ...goal, deadline: '2027-01-25' }, '2026-12-24', 25).cycles,
    3,
  );
});
test('February clamp resets in March even in leap years', () => {
  assert.equal(
    progress({ ...goal, deadline: '2028-03-30' }, '2028-02-29', 31).cycles,
    1,
  );
  assert.equal(
    progress({ ...goal, deadline: '2028-03-31' }, '2028-02-29', 31).cycles,
    2,
  );
});
test('overdue and completed goals require no periodic contribution', () => {
  const late = progress(goal, '2026-12-26', 25);
  assert.ok(late.overdue);
  assert.equal(late.perCycle, 0);
  const done = progress({ ...goal, target: item.amount }, '2026-12-26', 25);
  assert.equal(done.overdue, false);
  assert.equal(done.fraction, 1);
  assert.equal(done.perCycle, 0);
});
test('reject invalid dates, duplicate contributions, invalid VND and overfunding', () => {
  assert.ok(validGoal(goal));
  for (const amount of [0, -1, 0.5, NaN, goal.target + 1])
    assert.ok(!validGoal({ ...goal, contributions: [{ ...item, amount }] }));
  assert.ok(!validGoal({ ...goal, deadline: '2026-02-29' }));
  assert.ok(!validGoal({ ...goal, contributions: [item, item] }));
});
