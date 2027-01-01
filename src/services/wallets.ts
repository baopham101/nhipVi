import { money, type Entry } from './ledger.ts';
import { colors } from '../theme/index.ts';
import { freeLimits } from './plans.ts';

export const kinds = {
  cash: 'Tiền mặt',
  bank: 'Tài khoản ngân hàng',
  digital: 'Ví điện tử',
  credit: 'Thẻ tín dụng',
};
export type Kind = keyof typeof kinds;
export const walletIcons = {
  cash: 'Tiền giấy',
  bank: 'Ngân hàng',
  digital: 'Ví',
  credit: 'Thẻ',
  saving: 'Tiết kiệm',
  travel: 'Du lịch',
};
export type WalletIcon = keyof typeof walletIcons;
export interface Wallet {
  id: string;
  name: string;
  kind: Kind;
  icon: WalletIcon;
  color: string;
  initial: number;
  active: boolean;
}
export const cashId = 'cash';
export const defaultWallets: Wallet[] = [
  {
    id: cashId,
    name: 'Tiền mặt',
    kind: 'cash',
    icon: 'cash',
    color: colors.positive,
    initial: 0,
    active: true,
  },
  {
    id: 'bank-a',
    name: 'Tài khoản A',
    kind: 'bank',
    icon: 'bank',
    color: colors.primary,
    initial: 0,
    active: true,
  },
  {
    id: 'bank-b',
    name: 'Tài khoản B',
    kind: 'bank',
    icon: 'bank',
    color: colors.categories.education,
    initial: 0,
    active: true,
  },
  {
    id: 'digital',
    name: 'Ví điện tử',
    kind: 'digital',
    icon: 'digital',
    color: colors.categories.investment,
    initial: 0,
    active: true,
  },
  {
    id: 'credit',
    name: 'Thẻ tín dụng',
    kind: 'credit',
    icon: 'credit',
    color: colors.negative,
    initial: 0,
    active: true,
  },
];
export const freeWalletLimit = freeLimits.wallets;

// Only use these templates when completing first-run setup. Existing ledgers
// and restored backups may contain more wallets and must stay intact.
export function starterWallets(
  templates: readonly Wallet[],
  selectedId = cashId,
) {
  const companion = selectedId === cashId ? 'bank-a' : cashId;
  return templates.filter((w) => w.id === selectedId || w.id === companion);
}

export function walletLimitReached(list: readonly Wallet[], premium = false) {
  return !premium && list.filter((w) => w.active).length >= freeWalletLimit;
}

export function walletName(list: readonly Wallet[], id = cashId) {
  return list.find((w) => w.id === id)?.name ?? 'Ví không xác định';
}
export const cleanName = (name: string) =>
  name.trim().normalize('NFC').replace(/\s+/g, ' ');
export function walletProblem(
  list: readonly Wallet[],
  item: Wallet,
  premium = false,
) {
  const name = cleanName(item.name);
  if (!name) return 'Nhập tên ví.';
  if (
    list.some(
      (w) =>
        w.id !== item.id &&
        cleanName(w.name).toLowerCase() === name.toLowerCase(),
    )
  )
    return 'Tên ví đã tồn tại.';
  if (
    !Number.isSafeInteger(item.initial) ||
    (item.initial < 0 && item.kind !== 'credit')
  )
    return 'Số dư ban đầu không hợp lệ.';
  if (
    item.active &&
    !list.some((w) => w.id === item.id && w.active) &&
    walletLimitReached(list, premium)
  )
    return 'Gói miễn phí cho phép dùng cùng lúc 2 ví. Hãy ngừng sử dụng một ví trước khi thêm hoặc bật lại ví khác.';
  if (!item.active && !list.some((w) => w.id !== item.id && w.active))
    return 'Cần giữ ít nhất một ví đang dùng.';
  return '';
}
export function movement(e: Entry, id: string) {
  if (e.type === 'transfer' && e.destination === id) return e.amount;
  if ((e.wallet ?? cashId) !== id) return 0;
  return e.type === 'income' ? e.amount : -e.amount;
}
export function walletChange(entries: readonly Entry[], id: string) {
  return entries.reduce((sum, e) => sum + movement(e, id), 0);
}
export function balances(
  list: readonly Wallet[],
  entries: readonly Entry[],
  through: string,
  except?: string,
) {
  const rows = entries.filter((e) => e.date <= through && e.id !== except);
  return list.map((w) => ({
    ...w,
    balance: w.initial + walletChange(rows, w.id),
  }));
}
export function walletTotals(items: ReturnType<typeof balances>) {
  const assets = items.reduce((n, w) => n + Math.max(0, w.balance), 0);
  const debt = items.reduce((n, w) => n + Math.max(0, -w.balance), 0);
  return { assets, debt, net: assets - debt };
}
export function fundingError(
  items: ReturnType<typeof balances>,
  entry: Pick<Entry, 'wallet' | 'destination' | 'type' | 'amount'>,
  hidden = false,
) {
  const source = items.find((w) => w.id === (entry.wallet ?? cashId));
  if (!source?.active) return 'Chọn một ví đang dùng.';
  if (entry.type !== 'transfer') return '';
  if (
    !items.some(
      (w) => w.active && w.id === entry.destination && w.id !== source.id,
    )
  )
    return 'Chọn một ví nhận khác đang dùng.';
  if (entry.amount > 0 && entry.amount > source.balance)
    return hidden
      ? 'Ví chuyển không đủ tiền.'
      : 'Ví chuyển còn thiếu ' + money(entry.amount - source.balance) + '.';
  return '';
}

export function sourceWallet(
  accounts: readonly Wallet[],
  preferred: string,
  transfer: boolean,
  explicit?: string,
) {
  const active = accounts.filter((w) => w.active);
  const source =
    active.find((w) => w.id === explicit) ??
    active.find((w) => w.id === preferred) ??
    (transfer ? active.find((w) => w.kind === 'bank') : undefined) ??
    active[0];
  if (!source) throw Error('No active wallet');
  return source;
}
