import { planSetup, untouched } from '../src/services/setup.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  initialize,
  isSetupComplete,
  saveChanges,
  type LedgerData,
  type Database,
} from '../src/database/repository.ts';
import { defaults } from '../src/services/categories.ts';
import { defaultWallets } from '../src/services/wallets.ts';
import { makeSchedule, settle } from '../src/services/recurring.ts';
import { demoUpcoming, demoEntries } from '../src/demo/fixture.ts';

const seed: LedgerData = {
  defaultWalletId: '',
  goals: [],
  accounts: defaultWallets,
  catalog: defaults,
  day: 25,
  hidden: false,
  remindersEnabled: true,
  entries: [],
  budgets: [],
  schedules: [],
};
function connect(path = ':memory:') {
  const file = new DatabaseSync(path);
  const db: Database = {
    execSync: (sql) => file.exec(sql),
    runSync: (sql, ...args) => file.prepare(sql).run(...args),
    getAllSync: <T,>(sql: string) => file.prepare(sql).all() as T[],
  };
  return { db, close: () => file.close() };
}
test('file reopen preserves settings, order, wallet, attachments, schedule, category edits and budgets', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'ocean-sqlite-'));
  const path = join(folder, 'test.db');
  let conn = connect(path);
  t.after(() => {
    conn.close();
    rmSync(folder, { recursive: true, force: true });
  });
  const empty = initialize(conn.db, seed);
  assert.deepEqual(empty, seed);
  const data: LedgerData = {
    ...empty,
    day: 31,
    hidden: true,
    remindersEnabled: false,
    accounts: empty.accounts.map((a) => ({ ...a, initial: 120000 })),
    catalog: [...defaults]
      .reverse()
      .map((c) => ({ ...c, hidden: c.id === 'other' })),
    entries: [
      { ...demoEntries[0], images: ['file:///test.jpg'] },
      demoEntries[1],
    ],
    budgets: [
      { scope: 'total', from: '2026-12-22', rollover: true, amount: 3000000 },
    ],
    schedules: [makeSchedule(demoUpcoming, 2)],
  };
  saveChanges(conn.db, empty, data);
  conn.close();
  conn = connect(path);
  const loaded = initialize(conn.db, seed);
  assert.deepEqual(loaded, data);
  const edited = {
    ...loaded,
    entries: [{ ...loaded.entries[1], title: "Cà phê 'sáng'", amount: 40000 }],
    budgets: [],
  };
  saveChanges(conn.db, loaded, edited);
  assert.deepEqual(initialize(conn.db, seed), edited);
});
test('restore keeps same-day entries in archive order across reloads', () => {
  const { db, close } = connect();
  try {
    const [a, b, c] = ['a', 'b', 'c'].map((id) => ({ ...demoEntries[0], id }));
    const prev = initialize(db, { ...seed, entries: [a, b] });
    const restored = { ...prev, entries: [b, c, a] };
    saveChanges(db, prev, restored);
    assert.deepEqual(
      initialize(db, seed).entries.map((e) => e.id),
      ['b', 'c', 'a'],
    );
    assert.throws(() =>
      saveChanges(db, restored, { ...prev, entries: [a, b, b] }),
    );
    assert.deepEqual(initialize(db, seed), restored);
  } finally {
    close();
  }
});
test('recent writes preserve untouched rows and reject IDs in shared history', () => {
  const { db, close } = connect();
  try {
    const [a, b, c] = ['a', 'b', 'c'].map((id) => ({ ...demoEntries[0], id }));
    let prev = initialize(db, { ...seed, entries: [a, b] });
    const history = prev.entries[1];
    const row = () =>
      db.getAllSync("SELECT rowid, data FROM transactions WHERE id='b'");
    const original = row();
    assert.throws(() =>
      saveChanges(db, prev, {
        ...prev,
        entries: [history, c, ...prev.entries],
      }),
    );
    assert.deepEqual(initialize(db, seed), prev);
    function commit(entries: LedgerData['entries']) {
      const next = { ...prev, entries };
      saveChanges(db, prev, next);
      assert.deepEqual(initialize(db, seed), next);
      assert.deepEqual(row(), original);
      prev = next;
    }
    commit([c, ...prev.entries]);
    commit([c, { ...a, amount: 32000 }, history]);
    commit([c, history]);
    commit([history]);
  } finally {
    close();
  }
});
test('failed update rolls back all changes and accepts a subsequent payment', () => {
  const { db, close } = connect();
  try {
    const schedule = makeSchedule(demoUpcoming, 2);
    const initial = initialize(db, { ...seed, schedules: [schedule] });
    const result = settle(
      schedule,
      { id: demoUpcoming.id, due: demoUpcoming.date },
      demoUpcoming.date,
    )!;
    const next = {
      ...initial,
      day: 1,
      entries: [result.actual],
      schedules: [result.next!],
    };
    assert.throws(() =>
      saveChanges(db, initial, {
        ...next,
        budgets: [
          {
            amount: 0.25,
            scope: 'total',
            from: demoUpcoming.date,
            rollover: false,
          },
        ],
      }),
    );
    assert.deepEqual(initialize(db, seed), initial);
    saveChanges(db, initial, next);
    const saved = initialize(db, seed);
    assert.equal(saved.entries[0].amount, 220000);
    assert.equal(saved.schedules[0].template.date, '2027-01-24');
    assert.equal(saved.day, 1);
  } finally {
    close();
  }
});
test('newer schema is never reset and an invalid first seed rolls back migration', () => {
  const { db, close } = connect();
  try {
    assert.throws(() => initialize(db, { ...seed, day: 32 }));
    assert.deepEqual(initialize(db, seed), seed);
    db.execSync('PRAGMA user_version=5');
    assert.throws(() => initialize(db, seed), /Newer schema/);
    assert.equal(
      db.getAllSync<{ day: number }>('SELECT day FROM settings')[0].day,
      25,
    );
  } finally {
    close();
  }
});

test('migration from v1 preserves ledger and goal-only changes survive reload', (t) => {
  const { db, close } = connect();
  t.after(close);
  const before = initialize(db, {
    ...seed,
    day: 31,
    entries: [demoEntries[0]],
  });
  db.execSync(
    'ALTER TABLE settings DROP COLUMN default_wallet; DROP TABLE saving_goals; PRAGMA user_version=1;',
  );
  assert.deepEqual(initialize(db, seed), before);
  const goal = {
    id: 'g',
    name: 'Laptop',
    target: 30000000,
    deadline: '2027-06-01',
    contributions: [],
  };
  const first = { ...before, goals: [goal] };
  saveChanges(db, before, first);
  assert.deepEqual(initialize(db, seed), first);
  const next = {
    ...first,
    goals: [
      {
        ...goal,
        contributions: [
          { id: 'c', date: '2026-12-22', amount: 100000, note: '' },
        ],
      },
    ],
  };
  saveChanges(db, first, next);
  assert.deepEqual(initialize(db, seed), next);
  saveChanges(db, next, before);
  assert.deepEqual(initialize(db, seed), before);
});

test('upgrade v2 keeps settings and persists default wallet changes without changing transactions', (t) => {
  const { db, close } = connect();
  t.after(close);
  const before = initialize(db, {
    ...seed,
    day: 29,
    hidden: true,
    entries: [demoEntries[0]],
  });
  db.execSync(
    'ALTER TABLE settings DROP COLUMN default_wallet; PRAGMA user_version=2;',
  );
  assert.deepEqual(initialize(db, seed), before);
  const chosen = { ...before, defaultWalletId: 'bank-b' };
  saveChanges(db, before, chosen);
  assert.deepEqual(initialize(db, seed), chosen);
  saveChanges(db, chosen, before);
  assert.deepEqual(initialize(db, seed), before);
});

const chosenSetup = {
  day: 31,
  walletId: 'bank-a',
  name: 'Ví lương',
  balance: 12500000,
  budget: 5000000,
};

test('first setup writes wallet, cycle, current budget and completion together', (t) => {
  const { db, close } = connect();
  t.after(close);
  const data = initialize(db, seed);
  assert.ok(untouched(data, seed));
  assert.equal(isSetupComplete(db), false);
  const plan = planSetup(data, chosenSetup, '2028-03-01')!;
  assert.equal(plan.budgets[0].from, '2028-02-29');
  assert.equal(plan.defaultWalletId, 'bank-a');
  assert.deepEqual(
    plan.accounts.map((w) => w.id),
    ['cash', 'bank-a'],
  );
  const next = { ...data, ...plan };
  assert.throws(() => saveChanges(db, data, { ...next, day: 32 }, true));
  assert.equal(isSetupComplete(db), false);
  assert.deepEqual(initialize(db, seed), data);
  saveChanges(db, data, next, true);
  const stored = initialize(db, seed);
  assert.deepEqual(stored, next);
  assert.equal(stored.entries.length, 0);
  assert.equal(
    stored.accounts.find((w) => w.id === 'bank-a')?.initial,
    12500000,
  );
  assert.equal(isSetupComplete(db), true);
});
test('upgrading a used v3 ledger never needs setup', (t) => {
  const { db, close } = connect();
  t.after(close);
  const used = { ...seed, entries: [demoEntries[0]] };
  initialize(db, used);
  db.execSync('DROP TABLE onboarding;PRAGMA user_version=3');
  assert.equal(untouched(initialize(db, seed), seed), false);
  assert.equal(untouched({ ...seed, day: 1 }, seed), false);
  assert.equal(
    untouched(
      { ...seed, accounts: seed.accounts.map((w) => ({ ...w, initial: 1 })) },
      seed,
    ),
    false,
  );
  assert.equal(
    untouched({ ...seed, catalog: seed.catalog.slice(1) }, seed),
    false,
  );
});
test('defaults are remembered even without any ledger changes', (t) => {
  const { db, close } = connect();
  t.after(close);
  const data = initialize(db, seed);
  saveChanges(db, data, data, true);
  assert.deepEqual(initialize(db, seed), seed);
  assert.equal(isSetupComplete(db), true);
});
test('skip budget and reject duplicate names or invalid setup amounts', () => {
  const day = '2026-12-25';
  const plan = planSetup(seed, { ...chosenSetup, budget: 0 }, day)!;
  assert.deepEqual(plan.budgets, []);
  for (const invalid of [
    { name: 'Tiền mặt' },
    { balance: -10 },
    { budget: 2.5 },
    { day: 0 },
    { walletId: 'missing' },
  ]) {
    assert.equal(
      planSetup(seed, { ...chosenSetup, ...invalid }, day),
      undefined,
    );
  }
});
