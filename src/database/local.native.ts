import { untouched } from '../services/setup';
import { embeddedImage } from '../services/backup';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { Directory, File, Paths } from 'expo-file-system';
import {
  isSetupComplete,
  initialize,
  saveChanges,
  type LedgerData,
} from './repository';
import type { Entry } from '../services/ledger';

export const persistent = true;
let database: SQLiteDatabase | undefined;
const folder = new Directory(Paths.document, 'ocean-receipts');
const managed = /\/ocean-receipts\/(receipt-[\d-]+\.[a-zA-Z0-9]+)$/;
let sequence = 0;
function copyImage(uri: string) {
  const embedded = uri.startsWith('data:') ? embeddedImage(uri) : null;
  const name = embedded ? undefined : managed.exec(uri)?.[1];
  if (name) return new File(folder, name).uri;
  folder.create({ idempotent: true });
  const ext =
    embedded?.extension ?? uri.match(/\.([a-zA-Z0-9]{1,6})$/)?.[1] ?? 'jpg';
  let destination: File;
  do {
    destination = new File(
      folder,
      'receipt-' + Date.now() + '-' + sequence++ + '.' + ext,
    );
  } while (destination.exists);
  if (embedded) {
    destination.writeSync(embedded.content, { encoding: 'base64' });
    if (destination.base64Sync() !== embedded.content)
      throw Error('Image write failed');
  } else new File(uri).copySync(destination);
  return destination.uri;
}
function images<T extends LedgerData>(data: T, previous?: LedgerData): T {
  // Remap document paths on launch if the OS moved the app sandbox.
  const hasImages = (entry: Entry) => !!entry.images?.length;
  if (
    !data.entries.some(hasImages) &&
    !data.schedules.some((s) => hasImages(s.template))
  )
    return data;
  const existing = new Set<Entry>(previous?.entries.filter(hasImages));
  for (const s of previous?.schedules ?? []) existing.add(s.template);
  const mapped = new Map<string, string>();
  function entry(e: Entry) {
    if (existing.has(e) || !e.images?.length) return e;
    return {
      ...e,
      images: e.images.map((uri) => {
        if (!mapped.has(uri)) mapped.set(uri, copyImage(uri));
        return mapped.get(uri)!;
      }),
    };
  }
  return {
    ...data,
    entries:
      data.entries === previous?.entries
        ? data.entries
        : data.entries.map(entry),
    schedules:
      data.schedules === previous?.schedules
        ? data.schedules
        : data.schedules.map((s) => {
            const template = entry(s.template);
            return template === s.template ? s : { ...s, template };
          }),
  };
}
function cleanup(data: LedgerData) {
  try {
    if (!folder.exists) return;
    const used = new Set<string>();
    function collect(entry: Entry) {
      entry.images?.forEach((uri) => used.add(uri));
    }
    data.entries.forEach(collect);
    data.schedules.forEach((s) => collect(s.template));
    for (const file of folder.list()) {
      if (file instanceof File && managed.test(file.uri) && !used.has(file.uri))
        file.delete();
    }
  } catch {
    // A failed cleanup must never invalidate a successful commit. Retry on launch.
  }
}
export function openLedger(seed: LedgerData) {
  const db = openDatabaseSync('ocean-finance.db');
  try {
    db.execSync('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
    const data = images(initialize(db, seed));
    const done = isSetupComplete(db);
    const setupPending = !done && untouched(data, seed);
    if (!setupPending && !done) saveChanges(db, data, data, true);
    database = db;
    cleanup(data);
    return { ...data, setupPending };
  } catch (error) {
    db.closeSync();
    throw error;
  }
}
export function commitLedger<T extends LedgerData>(
  prev: T,
  next: T,
  finishSetup = false,
): T {
  if (!database) throw Error('Ledger not initialized');
  const changed =
    prev.entries !== next.entries || prev.schedules !== next.schedules;
  let saved: T;
  try {
    saved = changed ? images(next, prev) : next;
    saveChanges(database, prev, saved, finishSetup);
  } catch (error) {
    if (changed) cleanup(prev);
    throw error;
  }
  if (changed) cleanup(saved);
  return saved;
}
