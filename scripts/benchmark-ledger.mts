import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import {
  initialize,
  saveChanges,
  type Database,
  type LedgerData,
} from '../src/database/repository.ts';
import { defaults } from '../src/services/categories.ts';
import { defaultWallets } from '../src/services/wallets.ts';

const folder = mkdtempSync(join(tmpdir(), 'nhip-vi-bench-'));
const path = join(folder, 'bench.db');
let file = new DatabaseSync(path);
const db: Database = {
  execSync: (sql) => file.exec(sql),
  runSync: (sql, ...params) => file.prepare(sql).run(...params),
  getAllSync: <T,>(sql: string) => file.prepare(sql).all() as T[],
};
const seed: LedgerData = {
  accounts: defaultWallets,
  catalog: defaults,
  day: 25,
  defaultWalletId: '',
  hidden: false,
  remindersEnabled: true,
  goals: [],
  budgets: [],
  schedules: [],
  entries: [],
};
function measure(label: string, fn: () => void) {
  const samples: number[] = [];
  for (let i = 0; i < 21; i++) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  console.log(
    label,
    'median',
    samples[10].toFixed(2),
    'ms, p95',
    samples[19].toFixed(2),
    'ms',
  );
}
try {
  file.exec('PRAGMA journal_mode=WAL');
  let data = initialize(db, seed);
  const entries: LedgerData['entries'] = Array.from(
    { length: 10000 },
    (_, i) => ({
      id: String(i),
      type: 'expense',
      title: 'Bữa trưa',
      category: 'dining',
      amount: 45000,
      date: '2026-12-15',
    }),
  );
  saveChanges(db, data, { ...data, entries });
  measure('Open 10k', () => {
    file.close();
    file = new DatabaseSync(path);
    data = initialize(db, seed);
  });
  assert.deepEqual(data.entries, entries);
  measure('Add', () => {
    const next = {
      ...data,
      entries: [
        { ...entries[0], id: String(data.entries.length) },
        ...data.entries,
      ],
    };
    saveChanges(db, data, next);
    data = next;
  });
  measure('Edit latest', () => {
    const next = { ...data, entries: data.entries.slice() };
    next.entries[0] = {
      ...next.entries[0],
      amount: next.entries[0].amount + 1,
    };
    saveChanges(db, data, next);
    data = next;
  });
  assert.deepEqual(initialize(db, seed), data);
} finally {
  file.close();
  rmSync(folder, { recursive: true, force: true });
}
