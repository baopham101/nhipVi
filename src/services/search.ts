import { cycleFor, offsetDate } from './cycle.ts';
import type { Category, Entry } from './ledger.ts';
import type { CategoryItem } from './categories.ts';
import { cashId, type Wallet } from './wallets.ts';
import { types } from './transactions.ts';

export const periods = {
  all: 'Mọi thời điểm',
  today: 'Hôm nay',
  week: 'Tuần này',
  month: 'Tháng dương lịch',
  cycle: 'Kỳ lương này',
  previous: 'Kỳ lương trước',
  year: 'Năm nay',
  custom: 'Tùy chỉnh',
};
export interface Filters {
  period: keyof typeof periods;
  start: string;
  end: string;
  type: Entry['type'] | 'all';
  category?: Category;
  wallet?: string;
  min: number;
  max: number;
  attached: boolean;
}
export function defaultFilters(today: string, day: number): Filters {
  const { start, end } = cycleFor(today, day);
  return {
    period: 'all',
    start,
    end,
    type: 'all',
    min: 0,
    max: 0,
    attached: false,
  };
}
export function searchRange(today: string, day: number, filter: Filters) {
  const year = Number(today.slice(0, 4));
  switch (filter.period) {
    case 'all':
      return null;
    case 'custom':
      return { start: filter.start, next: offsetDate(filter.end, 1) };
    case 'today':
      return { start: today, next: offsetDate(today, 1) };
    case 'week': {
      const start = offsetDate(today, -((new Date(today).getUTCDay() + 6) % 7));
      return { start, next: offsetDate(start, 7) };
    }
    case 'year':
      return { start: year + '-01-01', next: year + 1 + '-01-01' };
    case 'month':
      return cycleFor(today, 1);
    case 'cycle':
      return cycleFor(today, day);
    case 'previous':
      return cycleFor(today, day, -1);
  }
}
export function filterProblem(f: Filters) {
  if (f.period === 'custom' && f.start > f.end)
    return 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  if (f.max && f.max < f.min)
    return 'Số tiền tối đa phải từ mức tối thiểu trở lên.';
  return '';
}
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}
interface Context {
  today: string;
  day: number;
  entries: readonly Entry[];
  catalog: readonly CategoryItem[];
  accounts: readonly Wallet[];
}
export function searchTransactions(
  { today, day, entries, catalog, accounts }: Context,
  query: string,
  f: Filters,
) {
  const range = searchRange(today, day, f);
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const categories = new Map(catalog.map((c) => [c.id, c]));
  const wallets = new Map(accounts.map((w) => [w.id, w.name]));
  const rows = entries
    .filter((e) => {
      if (range && (e.date < range.start || e.date >= range.next)) return false;
      if (f.type !== 'all' && f.type !== e.type) return false;
      if (e.amount < f.min || (f.max && e.amount > f.max)) return false;
      if (f.attached && !e.images?.length) return false;
      const source = e.wallet ?? cashId;
      const destination = e.type === 'transfer' ? e.destination : undefined;
      if (f.wallet && source !== f.wallet && destination !== f.wallet)
        return false;
      const category =
        e.type === 'transfer' ? undefined : categories.get(e.category);
      if (
        f.category &&
        category?.id !== f.category &&
        category?.parent !== f.category
      )
        return false;
      if (!words.length) return true;
      const text = normalize(
        [
          e.title,
          types[e.type],
          category?.name,
          category?.parent && categories.get(category.parent)?.name,
          wallets.get(source),
          destination && wallets.get(destination),
        ].join(' '),
      );
      return words.every((word) => text.includes(word));
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  let income = 0,
    spent = 0;
  for (const e of rows) {
    if (e.type === 'income') income += e.amount;
    if (e.type === 'expense') spent += e.amount;
  }
  return { rows, income, spent, net: income - spent };
}
