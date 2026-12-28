import { validGoal } from './savings.ts';
import type { LedgerData } from '../database/repository.ts';
import { validStartDay } from './cycle.ts';
import { cashId, kinds, walletIcons } from './wallets.ts';
import { categories, type Entry } from './ledger.ts';
import { frequencies, types } from './transactions.ts';
import { reminderDays } from './recurring.ts';

export const maxBytes = 32 * 1024 * 1024;
export class ArchiveError extends Error {}
export function checkSize(size: number) {
  if (size > maxBytes)
    throw new ArchiveError('Bản sao lưu vượt quá giới hạn 32 MB.');
}
function check(condition: unknown): asserts condition {
  if (!condition)
    throw new ArchiveError('Tệp không hợp lệ hoặc dữ liệu không đầy đủ.');
}
const text = (s: unknown) => typeof s === 'string' && s.trim().length > 0;
const color = (s: string) => typeof s === 'string' && /^#[\da-f]{6}$/i.test(s);
const date = (d: string) =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  Number.isFinite(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
function keys(item: object, allowed: string) {
  check(item && typeof item === 'object' && !Array.isArray(item));
  const names = allowed.split(' ');
  check(Object.keys(item).every((k) => names.includes(k)));
}
function unique(rows: string[]) {
  check(rows.every(text) && new Set(rows).size === rows.length);
}
export function embeddedImage(uri: string) {
  check(typeof uri === 'string');
  const header =
    /^data:image\/(jpeg|png|webp|gif|heic|heif|avif|bmp);base64,/.exec(uri);
  check(header);
  const content = uri.slice(header[0].length);
  check(
    content.length >= 12 &&
      content.length % 4 === 0 &&
      !/[^A-Za-z0-9+/]/.test(content.replace(/={1,2}$/, '')),
  );
  const mime = header[1];
  const signatures: Record<string, string> = {
    png: 'iVBORw0KGgo',
    jpeg: '/9j/',
    gif: 'R0lGOD',
    webp: 'UklGR',
    bmp: 'Qk',
  };
  check(
    signatures[mime]
      ? content.startsWith(signatures[mime])
      : /^Z0eX[A-D]/.test(content.slice(6, 11)),
  );
  return { content, extension: mime === 'jpeg' ? 'jpg' : mime };
}
function validate(d: LedgerData) {
  keys(
    d,
    'accounts catalog entries schedules budgets goals defaultWalletId day hidden remindersEnabled',
  );
  check(
    validStartDay(d.day) &&
      typeof d.hidden === 'boolean' &&
      typeof d.remindersEnabled === 'boolean',
  );
  check(
    [d.accounts, d.catalog, d.entries, d.budgets, d.goals, d.schedules].every(
      Array.isArray,
    ),
  );
  unique(d.goals.map((g) => g.id));
  for (const g of d.goals) {
    keys(g, 'id name target deadline contributions');
    check(validGoal(g));
    for (const item of g.contributions) keys(item, 'id amount date note');
  }
  unique(d.accounts.map((a) => a.id));
  unique(d.accounts.map((a) => a.name.trim().toLowerCase()));
  check(
    d.defaultWalletId === '' ||
      d.accounts.some((w) => w.active && w.id === d.defaultWalletId),
  );
  const wallets = new Set(d.accounts.map((a) => a.id));
  check(wallets.has(cashId) && d.accounts.some((a) => a.active));
  for (const a of d.accounts) {
    keys(a, 'id name kind icon color initial active');
    check(
      text(a.name) &&
        Object.hasOwn(kinds, a.kind) &&
        Object.hasOwn(walletIcons, a.icon) &&
        color(a.color) &&
        typeof a.active === 'boolean' &&
        Number.isSafeInteger(a.initial) &&
        (a.kind === 'credit' || a.initial >= 0),
    );
  }
  unique(d.catalog.map((c) => c.id));
  const catalog = new Map(d.catalog.map((c) => [c.id, c]));
  check(
    Object.keys(categories).every((id) => d.catalog.some((c) => c.id === id)),
  );
  for (const c of d.catalog) {
    keys(c, 'id name icon color income parent hidden');
    check(
      text(c.name) &&
        Object.hasOwn(categories, c.icon) &&
        color(c.color) &&
        typeof c.income === 'boolean' &&
        typeof c.hidden === 'boolean',
    );
    if (c.parent !== undefined) {
      const parent = catalog.get(c.parent);
      check(parent && !parent.parent && parent.income === c.income);
    }
  }
  for (const income of [false, true])
    check(d.catalog.some((c) => !c.parent && !c.hidden && c.income === income));
  function entry(e: Entry) {
    keys(
      e,
      'id title amount type date category wallet destination frequency interval images recurringId dueDate',
    );
    check(
      text(e.title) &&
        date(e.date) &&
        Number.isSafeInteger(e.amount) &&
        e.amount > 0 &&
        typeof e.type === 'string' &&
        Object.hasOwn(types, e.type),
    );
    check(wallets.has(e.wallet ?? cashId) && catalog.has(e.category));
    if (e.type === 'transfer')
      check(
        e.destination &&
          wallets.has(e.destination) &&
          e.destination !== (e.wallet ?? cashId),
      );
    else
      check(
        catalog.get(e.category)?.income === (e.type === 'income') &&
          e.destination === undefined,
      );
    if (e.frequency !== undefined) check(frequencies.includes(e.frequency));
    if (e.interval !== undefined || e.frequency === 'Tùy chỉnh')
      check(
        Number.isSafeInteger(e.interval) &&
          e.interval! > 0 &&
          e.interval! <= 1000000,
      );
    if (e.dueDate !== undefined) check(date(e.dueDate));
    if (e.recurringId !== undefined) check(text(e.recurringId));
    if (e.images !== undefined) {
      check(Array.isArray(e.images) && e.images.length <= 3);
      e.images.forEach(embeddedImage);
    }
  }
  unique(d.entries.map((e) => e.id));
  d.entries.forEach(entry);
  unique(d.schedules.map((s) => s.template.id));
  for (const s of d.schedules) {
    keys(s, 'template anchorDay reminder paused');
    check(
      validStartDay(s.anchorDay) &&
        typeof s.paused === 'boolean' &&
        reminderDays.includes(s.reminder),
    );
    entry(s.template);
  }
  unique(d.budgets.map((b) => JSON.stringify([b.scope, b.from])));
  for (const b of d.budgets) {
    keys(b, 'scope from amount rollover');
    check(
      (b.scope === 'total' || catalog.get(b.scope)?.income === false) &&
        date(b.from) &&
        Number.isSafeInteger(b.amount) &&
        b.amount >= 0 &&
        typeof b.rollover === 'boolean',
    );
  }
}
export interface Archive {
  format: 'ocean-finance';
  version: 3;
  created: string;
  demo: boolean;
  data: LedgerData;
}
export function parseArchive(raw: string, demo: boolean): Archive {
  checkSize(raw.length);
  try {
    const a: Omit<Archive, 'version'> & { version: number } = JSON.parse(
      raw.replace(/^\uFEFF/, ''),
    );
    check(
      a.format === 'ocean-finance' &&
        date(a.created) &&
        typeof a.demo === 'boolean',
    );
    if (a.version === 1 || a.version === 2) {
      check(!Object.hasOwn(a.data, 'defaultWalletId'));
      a.data.defaultWalletId = '';
    }
    if (a.version === 1) {
      check(!Object.prototype.hasOwnProperty.call(a.data, 'goals'));
      a.data.goals = [];
    } else if (a.version !== 2 && a.version !== 3)
      throw new ArchiveError('Phiên bản sao lưu này chưa được hỗ trợ.');
    if (a.demo !== demo)
      throw new ArchiveError(
        'Sổ cá nhân và sổ minh họa phải dùng bản sao lưu riêng.',
      );
    validate(a.data);
    return { ...a, version: 3 };
  } catch (err) {
    if (err instanceof ArchiveError) throw err;
    throw new ArchiveError('Không đọc được tệp sao lưu Nhịp Ví.');
  }
}
export async function createArchive(
  source: LedgerData,
  created: string,
  demo: boolean,
  readImage: (uri: string) => Promise<string>,
) {
  const { accounts, catalog, day, hidden, remindersEnabled, budgets } = source;
  let bytes = 0;
  async function embed(e: Entry) {
    if (!e.images?.length) return e;
    const images: string[] = [];
    for (const uri of e.images) {
      const image = await readImage(uri);
      bytes += image.length;
      checkSize(bytes);
      images.push(image);
    }
    return { ...e, images };
  }
  const entries: Entry[] = [],
    schedules: LedgerData['schedules'] = [];
  for (const e of source.entries) entries.push(await embed(e));
  for (const s of source.schedules)
    schedules.push({ ...s, template: await embed(s.template) });
  const data = {
    defaultWalletId: source.defaultWalletId,
    goals: source.goals,
    accounts,
    catalog,
    entries,
    schedules,
    budgets,
    day,
    hidden,
    remindersEnabled,
  };
  validate(data);
  const archive: Archive = {
    format: 'ocean-finance',
    version: 3,
    created,
    demo,
    data,
  };
  const raw = JSON.stringify(archive);
  checkSize(new TextEncoder().encode(raw).length);
  return raw;
}
