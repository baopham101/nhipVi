import type { Goal } from '../services/savings.ts';
import type { Wallet } from '../services/wallets.ts';
import type { Entry } from '../services/ledger.ts';
import type { CategoryItem } from '../services/categories.ts';
import type { Schedule } from '../services/recurring.ts';
import type { Rule } from '../services/budgets.ts';

export interface LedgerData {
  defaultWalletId: string;
  accounts: Wallet[];
  catalog: CategoryItem[];
  entries: Entry[];
  schedules: Schedule[];
  goals: Goal[];
  budgets: Rule[];
  day: number;
  hidden: boolean;
  remindersEnabled: boolean;
}
export interface Database {
  execSync(sql: string): void;
  runSync(sql: string, ...params: (string | number)[]): unknown;
  getAllSync<T>(sql: string): T[];
}
type Table =
  | 'transactions'
  | 'wallets'
  | 'categories'
  | 'saving_goals'
  | 'budgets'
  | 'recurring_transactions';
const schema = `
 CREATE TABLE settings(id INTEGER PRIMARY KEY CHECK(id=1), day INTEGER NOT NULL CHECK(day BETWEEN 1 AND 31), hidden INTEGER NOT NULL, reminders INTEGER NOT NULL);
 CREATE TABLE wallets(id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL,
 initial INTEGER GENERATED ALWAYS AS (json_extract(data,'$.initial')) STORED NOT NULL CHECK(typeof(initial)='integer'));
 CREATE TABLE categories(id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL CHECK(json_valid(data)));
 CREATE TABLE transactions(id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL,
 date TEXT GENERATED ALWAYS AS (json_extract(data,'$.date')) STORED NOT NULL,
 amount INTEGER GENERATED ALWAYS AS (json_extract(data,'$.amount')) STORED NOT NULL CHECK(typeof(amount)='integer' AND amount>0));
 CREATE INDEX transactions_by_date ON transactions(date);
 CREATE TABLE recurring_transactions(id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL,
 amount INTEGER GENERATED ALWAYS AS (json_extract(data,'$.template.amount')) STORED NOT NULL CHECK(typeof(amount)='integer' AND amount>0));
 CREATE TABLE budgets(id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL,
 amount INTEGER GENERATED ALWAYS AS (json_extract(data,'$.amount')) STORED NOT NULL CHECK(typeof(amount)='integer' AND amount>=0));
 PRAGMA user_version=1;
`;
function atomic(db: Database, write: () => void) {
  db.execSync('BEGIN IMMEDIATE');
  try {
    write();
    db.execSync('COMMIT');
  } catch (error) {
    db.execSync('ROLLBACK');
    throw error;
  }
}
// Transactions read newest rowid first. Skip shared history for recent changes.
function updateEntries(db: Database, prev: Entry[], next: Entry[]) {
  if (prev === next) return;
  const insert = (entry: Entry) =>
    db.runSync(
      'INSERT INTO transactions(id,position,data) VALUES(?,0,?)',
      entry.id,
      JSON.stringify(entry),
    );
  let oldCount = prev.length,
    newCount = next.length;
  while (oldCount && newCount && prev[oldCount - 1] === next[newCount - 1]) {
    oldCount--;
    newCount--;
  }
  // An archive may mix existing and new IDs in any order. Rebuild only
  // the changed prefix when updates in place cannot preserve rowid order.
  let matching = 0;
  while (
    matching < oldCount &&
    matching < newCount &&
    prev[matching].id === next[matching].id
  )
    matching++;
  if (matching === newCount) {
    for (let n = 0; n < newCount; n++) {
      if (prev[n] !== next[n])
        db.runSync(
          'UPDATE transactions SET data=? WHERE id=?',
          JSON.stringify(next[n]),
          next[n].id,
        );
    }
    for (let n = newCount; n < oldCount; n++)
      db.runSync('DELETE FROM transactions WHERE id=?', prev[n].id);
    return;
  }
  for (let n = 0; n < oldCount; n++)
    db.runSync('DELETE FROM transactions WHERE id=?', prev[n].id);
  // Plain INSERT also rejects collisions with untouched rows.
  for (let n = newCount - 1; n >= 0; n--) insert(next[n]);
}
function updateRows<T>(
  db: Database,
  table: Exclude<Table, 'transactions'>,
  prev: T[],
  next: T[],
  key: (item: T) => string,
) {
  if (prev === next) return;
  const before = new Map(prev.map((v, i) => [key(v), { v, i }]));
  const seen = new Set<string>();
  for (let i = 0; i < next.length; i++) {
    const item = next[i],
      id = key(item);
    if (seen.has(id)) throw Error('Duplicate record');
    seen.add(id);
    const old = before.get(id);
    if (old?.v === item && old.i === i) continue;
    db.runSync(
      'INSERT INTO ' +
        table +
        '(id,position,data) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET position=excluded.position,data=excluded.data',
      id,
      i,
      JSON.stringify(item),
    );
  }
  for (const id of before.keys())
    if (!seen.has(id)) db.runSync('DELETE FROM ' + table + ' WHERE id=?', id);
}
function write(db: Database, next: LedgerData, prev?: LedgerData) {
  if (
    !prev ||
    prev.defaultWalletId !== next.defaultWalletId ||
    prev.day !== next.day ||
    prev.hidden !== next.hidden ||
    prev.remindersEnabled !== next.remindersEnabled
  ) {
    db.runSync(
      'INSERT OR REPLACE INTO settings(id,day,hidden,reminders,default_wallet) VALUES(1,?,?,?,?)',
      next.day,
      Number(next.hidden),
      Number(next.remindersEnabled),
      next.defaultWalletId,
    );
  }
  updateRows(db, 'saving_goals', prev?.goals ?? [], next.goals, (v) => v.id);
  updateRows(db, 'wallets', prev?.accounts ?? [], next.accounts, (v) => v.id);
  updateRows(db, 'categories', prev?.catalog ?? [], next.catalog, (v) => v.id);
  updateEntries(db, prev?.entries ?? [], next.entries);
  updateRows(
    db,
    'recurring_transactions',
    prev?.schedules ?? [],
    next.schedules,
    (v) => v.template.id,
  );
  updateRows(db, 'budgets', prev?.budgets ?? [], next.budgets, (v) =>
    JSON.stringify([v.scope, v.from]),
  );
}
export function isSetupComplete(db: Database) {
  return db.getAllSync('SELECT 1 FROM onboarding WHERE id=1').length > 0;
}
export function saveChanges(
  db: Database,
  prev: LedgerData,
  next: LedgerData,
  finishSetup = false,
) {
  if (
    !finishSetup &&
    prev.defaultWalletId === next.defaultWalletId &&
    prev.day === next.day &&
    prev.hidden === next.hidden &&
    prev.remindersEnabled === next.remindersEnabled &&
    prev.goals === next.goals &&
    prev.accounts === next.accounts &&
    prev.entries === next.entries &&
    prev.catalog === next.catalog &&
    prev.schedules === next.schedules &&
    prev.budgets === next.budgets
  )
    return;
  atomic(db, () => {
    write(db, next, prev);
    if (finishSetup)
      db.execSync('INSERT OR IGNORE INTO onboarding(id) VALUES(1)');
  });
}
export function initialize(db: Database, defaults: LedgerData): LedgerData {
  const version = db.getAllSync<{ user_version: number }>(
    'PRAGMA user_version',
  )[0].user_version;
  if (version > 4) throw Error('Newer schema');
  if (version < 4)
    atomic(db, () => {
      if (!version) db.execSync(schema);
      if (version < 2)
        db.execSync(
          `CREATE TABLE saving_goals(id TEXT PRIMARY KEY NOT NULL, position INTEGER NOT NULL, data TEXT NOT NULL, target INTEGER GENERATED ALWAYS AS (json_extract(data,'$.target')) STORED NOT NULL CHECK(typeof(target)='integer' AND target>0)); PRAGMA user_version=2;`,
        );
      if (version < 3)
        db.execSync(
          "ALTER TABLE settings ADD COLUMN default_wallet TEXT NOT NULL DEFAULT ''; PRAGMA user_version=3;",
        );
      db.execSync(
        'CREATE TABLE IF NOT EXISTS onboarding(id INTEGER PRIMARY KEY CHECK(id=1)); PRAGMA user_version=4;',
      );
      if (!version) write(db, defaults);
    });
  const settings = db.getAllSync<{
    day: number;
    hidden: number;
    reminders: number;
    default_wallet: string;
  }>('SELECT * FROM settings WHERE id=1')[0];
  if (!settings) throw Error('Missing settings');
  function read<T>(table: Table): T[] {
    const order = table === 'transactions' ? 'rowid DESC' : 'position';
    return db
      .getAllSync<{ data: string }>(
        'SELECT data FROM ' + table + ' ORDER BY ' + order,
      )
      .map((row) => JSON.parse(row.data) as T);
  }
  return {
    goals: read<Goal>('saving_goals'),
    accounts: read<Wallet>('wallets'),
    catalog: read<CategoryItem>('categories'),
    entries: read<Entry>('transactions'),
    schedules: read<Schedule>('recurring_transactions'),
    budgets: read<Rule>('budgets'),
    defaultWalletId: settings.default_wallet,
    day: settings.day,
    hidden: !!settings.hidden,
    remindersEnabled: !!settings.reminders,
  };
}
