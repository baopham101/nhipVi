import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createArchive,
  parseArchive,
  ArchiveError,
  checkSize,
  maxBytes,
} from '../src/services/backup.ts';
import { transactionsCsv } from '../src/services/csv.ts';
import {
  demoEntries,
  demoUpcoming,
  demoDate,
  demoWallets,
  demoBudgets,
} from '../src/demo/fixture.ts';
import { defaults } from '../src/services/categories.ts';
import { makeSchedule } from '../src/services/recurring.ts';
import type { LedgerData } from '../src/database/repository.ts';

const ledger: LedgerData = {
  defaultWalletId: '',
  goals: [],
  accounts: demoWallets,
  catalog: defaults,
  entries: demoEntries,
  schedules: [makeSchedule(demoUpcoming, 1)],
  budgets: demoBudgets,
  day: 31,
  hidden: true,
  remindersEnabled: false,
};
const sample = await createArchive(ledger, demoDate, true, async (s) => s);
test('portable archive includes only persistent data, preserves settings and scheduled items', () => {
  assert.deepEqual(parseArchive(sample, true).data, ledger);
  assert.throws(() => parseArchive(sample, false), ArchiveError);
  assert.throws(() => parseArchive('invalid', true), ArchiveError);
  assert.throws(() => checkSize(maxBytes + 1), ArchiveError);
});
test('images survive independent of local paths and missing photos stop an incomplete export', async () => {
  const uri = 'file:///receipt.png';
  const image =
    'data:image/png;base64,' +
    readFileSync('docs/swipe.png').toString('base64');
  const data = { ...ledger, entries: [{ ...demoEntries[0], images: [uri] }] };
  const raw = await createArchive(data, demoDate, false, async () => image);
  assert.ok(!raw.includes(uri));
  assert.equal(parseArchive(raw, false).data.entries[0].images?.[0], image);
  await assert.rejects(
    createArchive(data, demoDate, false, async () => {
      throw Error('missing');
    }),
  );
});
test('reject malformed or inconsistent archives before updating the ledger', () => {
  for (const mutate of [
    (d: LedgerData) => {
      d.day = 32;
    },
    (d: LedgerData) => {
      d.entries[0].amount = 0.5;
    },
    (d: LedgerData) => {
      d.entries[0].date = '2026-02-29';
    },
    (d: LedgerData) => {
      d.entries.push(d.entries[0]);
    },
    (d: LedgerData) => {
      d.entries[0].wallet = 'missing';
    },
    (d: LedgerData) => {
      d.entries[0].images = ['file:///private.jpg'];
    },
    (d: LedgerData) => {
      d.entries[0].images = ['https://example.com/a.jpg'];
    },
    (d: LedgerData) => {
      d.accounts.forEach((a) => (a.active = false));
    },
    (d: LedgerData) => {
      d.catalog[0].parent = d.catalog[0].id;
    },
    (d: LedgerData) => {
      d.schedules[0].anchorDay = 0;
    },
    (d: LedgerData) => {
      d.budgets[0].amount = -1;
    },
  ]) {
    const a = parseArchive(sample, true);
    mutate(a.data);
    assert.throws(() => parseArchive(JSON.stringify(a), true), ArchiveError);
  }
});
test('CSV handles Vietnamese, quotes, line breaks, formula-like text and transfers', () => {
  const csv = transactionsCsv({
    ...ledger,
    entries: [
      {
        ...demoEntries[0],
        title: ' =1,"x"\nViệt',
        type: 'transfer',
        wallet: 'cash',
        destination: 'bank-a',
      },
    ],
  });
  assert.ok(csv.startsWith('\uFEFFNgày,'));
  assert.ok(csv.includes(`"' =1,""x""\nViệt"`));
  assert.ok(csv.includes('"Tiền mặt","Tài khoản A",120000,0'));
  assert.ok(!csv.includes('Internet'));
});

test('archive v1 defaults to no goals, v2 requires valid goals and preserves contributions', async () => {
  const old = JSON.parse(sample);
  delete old.data.goals;
  assert.throws(() => parseArchive(JSON.stringify(old), true), ArchiveError);
  delete old.data.defaultWalletId;
  old.version = 1;
  assert.deepEqual(parseArchive(JSON.stringify(old), true).data, ledger);
  const data = {
    ...ledger,
    goals: [
      {
        id: 'g',
        name: 'Laptop',
        target: 30000000,
        deadline: '2027-06-01',
        contributions: [
          { id: 'c', date: '2026-12-22', amount: 100000, note: '' },
        ],
      },
    ],
  };
  const raw = await createArchive(data, demoDate, true, async (s) => s);
  assert.deepEqual(parseArchive(raw, true).data, data);
  const bad = JSON.parse(raw);
  bad.data.goals[0].target = 1;
  assert.throws(() => parseArchive(JSON.stringify(bad), true), ArchiveError);
});

test('v2 restores automatic selection and v3 requires an active default wallet or automatic', async () => {
  const previous = JSON.parse(sample);
  previous.version = 2;
  delete previous.data.defaultWalletId;
  assert.deepEqual(parseArchive(JSON.stringify(previous), true).data, ledger);
  const selected = { ...ledger, defaultWalletId: 'bank-a' };
  const raw = await createArchive(selected, demoDate, true, async (uri) => uri);
  assert.deepEqual(parseArchive(raw, true).data, selected);
  const broken = JSON.parse(raw);
  broken.data.accounts.find((w: { id: string }) => w.id === 'bank-a').active =
    false;
  assert.throws(() => parseArchive(JSON.stringify(broken), true), ArchiveError);
  broken.data.defaultWalletId = 'missing';
  assert.throws(() => parseArchive(JSON.stringify(broken), true), ArchiveError);
});
