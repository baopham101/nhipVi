import { defaults, lookup, type CategoryItem } from './categories.ts';
import { type Entry } from './ledger.ts';
import { cycleFor } from './cycle.ts';
import { defaultWallets } from './wallets.ts';
export { walletChange } from './wallets.ts';
export const wallets = defaultWallets.map((w) => w.id);
export const frequencies = [
  'Không lặp lại',
  'Hằng ngày',
  'Hằng tuần',
  'Hằng tháng',
  'Hằng năm',
  'Tùy chỉnh',
];
export const types = {
  expense: 'Chi tiêu',
  income: 'Thu nhập',
  transfer: 'Chuyển tiền',
};
export function newDraft(today: string, entry?: Entry) {
  return {
    wallet: wallets[0],
    ...entry,
    id: entry?.id ?? '',
    title: entry?.title ?? '',
    amount: entry?.amount ?? 0,
    date: entry?.date ?? today,
    type: entry?.type ?? 'expense',
    category: entry?.category ?? 'dining',
    destination: entry?.destination ?? wallets[1],
    frequency: entry?.frequency ?? frequencies[0],
    interval: entry?.interval ?? 7,
    images: entry?.images ?? [],
  };
}
export type Draft = ReturnType<typeof newDraft>;
export function validate(d: Draft) {
  if (!Number.isSafeInteger(d.amount) || d.amount <= 0)
    return 'Nhập số tiền lớn hơn 0đ.';
  if (!d.wallet) return 'Chọn ví giao dịch.';
  if (d.type === 'transfer' && (!d.destination || d.destination === d.wallet))
    return 'Ví nhận phải khác ví chuyển.';
  if (
    d.frequency === 'Tùy chỉnh' &&
    (!Number.isInteger(d.interval) || d.interval < 1)
  )
    return 'Chọn số ngày lặp lại.';
  return '';
}
export function toEntry(
  d: Draft,
  id: string,
  catalog: readonly CategoryItem[] = defaults,
): Entry {
  const transfer = d.type === 'transfer';
  return {
    ...d,
    id,
    title:
      d.title.trim() ||
      (transfer ? 'Chuyển nội bộ' : lookup(catalog, d.category).name),
    category: transfer ? 'other' : d.category,
    destination: transfer ? d.destination : undefined,
    interval: d.frequency === 'Tùy chỉnh' ? d.interval : undefined,
  };
}
export function similar(d: Draft, entries: readonly Entry[]) {
  return entries.find(
    (e) =>
      e.id !== d.id &&
      e.type === d.type &&
      e.date === d.date &&
      e.amount === d.amount &&
      (e.wallet ?? wallets[0]) === d.wallet &&
      (d.type !== 'transfer' || d.destination === e.destination),
  );
}
export function offsetFor(today: string, date: string, day: number) {
  const month = (iso: string) =>
    Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7));
  return month(cycleFor(date, day).start) - month(cycleFor(today, day).start);
}
