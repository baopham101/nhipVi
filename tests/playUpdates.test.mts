import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createUpdateCheck } from '../src/services/playUpdates.ts';

function preference() {
  let value = 0;
  return {
    read: () => value,
    write: (code: number) => {
      value = code;
    },
  };
}

test('Play must report an eligible version newer than the installed one', async () => {
  for (const code of [0, 7, 9, 10]) {
    const check = createUpdateCheck(async () => code, 9, preference());
    await check.check();
    assert.equal(
      check.snapshot().status,
      code === 10 ? 'available' : 'current',
    );
  }
});

test('later hides only the offered release across launches, while settings can still update', async () => {
  let code = 10;
  const stored = preference();
  const start = () => createUpdateCheck(async () => code, 9, stored);
  const first = start();
  await first.check();
  first.dismiss();
  const reopened = start();
  await reopened.check();
  assert.deepEqual(reopened.snapshot(), {
    status: 'available',
    hidden: true,
    version: 10,
  });
  code++;
  await reopened.check(true);
  assert.deepEqual(reopened.snapshot(), {
    status: 'available',
    hidden: false,
    version: 11,
  });
});

test('coalesces requests, throttles automatic checks and allows manual retry', async (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  let calls = 0;
  const check = createUpdateCheck(
    async () => {
      calls++;
      return 0;
    },
    9,
    preference(),
  );
  await Promise.all([check.check(), check.check(true)]);
  await check.check();
  assert.equal(calls, 1);
  await check.check(true);
  assert.equal(calls, 2);
  t.mock.timers.tick(900000);
  await check.check();
  assert.equal(calls, 3);
});

test('offline, timeout and unavailable storage do not falsely announce an update', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const fail = () => {
    throw Error('unavailable');
  };
  const check = createUpdateCheck(fail, 9, { read: fail, write: fail });
  await check.check();
  assert.equal(check.snapshot().status, 'error');
  const stalled = createUpdateCheck(
    () => new Promise(() => {}),
    9,
    preference(),
  );
  const pending = stalled.check();
  t.mock.timers.tick(12000);
  await pending;
  assert.equal(stalled.snapshot().status, 'error');
});
