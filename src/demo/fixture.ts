import { defaultWallets } from '../services/wallets.ts';
import type { CategoryItem } from '../services/categories';
import type { Rule } from '../services/budgets';
import type { Entry, Category } from '../services/ledger';
const opening: Record<string, number> = {
  cash: 1100000,
  'bank-a': 700000,
  digital: 400000,
  credit: -1100000,
};
export const demoWallets = defaultWallets.map((w) => ({
  ...w,
  initial: opening[w.id] ?? 0,
}));
export const demoDate = '2026-12-22';
export const demoLimit = 15000000;
export const demoBudgets: Rule[] = [
  { scope: 'total', amount: demoLimit, rollover: true, from: demoDate },
  { scope: 'shopping', amount: 1200000, rollover: false, from: demoDate },
  { scope: 'dining', amount: 2400000, rollover: false, from: demoDate },
  { scope: 'car', amount: 1250000, rollover: false, from: demoDate },
  { scope: 'home', amount: 5000000, rollover: false, from: demoDate },
];
export const demoUpcoming: Entry = {
  id: 'internet',
  wallet: 'bank-b',
  frequency: 'Hằng tháng',
  title: 'Internet',
  date: '2026-12-24',
  type: 'expense',
  category: 'bills',
  amount: 220000,
};
const purchases: [string, string, Category, number][] = [
  ['12-22', 'Áo thun', 'shopping', 120000],
  ['12-22', 'Cà phê sáng', 'dining', 35000],
  ['12-22', 'Đặt xe đi làm', 'car', 88800],
  ['12-21', 'Đi chợ', 'dining', 425000],
  ['12-20', 'Tiền điện', 'home', 456000],
  ['12-19', 'Mua sách', 'other', 191200],
  ['12-18', 'Giày chạy bộ', 'shopping', 650000],
  ['12-17', 'Xăng xe', 'car', 250000],
  ['12-16', 'Ăn trưa', 'dining', 100000],
  ['12-15', 'Quà tặng', 'other', 500000],
  ['12-14', 'Siêu thị', 'dining', 600000],
  ['12-11', 'Vé xe', 'car', 398000],
  ['12-08', 'Ba lô', 'shopping', 326000],
  ['12-06', 'Bữa tối', 'dining', 450000],
  ['12-04', 'Vé tháng', 'car', 300000],
  ['12-02', 'Đồ dùng', 'shopping', 200000],
  ['11-28', 'Thực phẩm', 'dining', 550000],
  ['11-25', 'Tiền nhà', 'home', 3000000],
];
// These four earlier demo cycles balance out across the same wallet.
const priorCycles: [string, string, number, number][] = [
  ['06', '07', 15000000, 12600000],
  ['07', '08', 14500000, 16200000],
  ['08', '09', 16000000, 13100000],
  ['09', '10', 15400000, 19000000],
];
const history: Entry[] = priorCycles.flatMap(
  ([start, end, income, spent]): Entry[] => [
    {
      id: 'income-' + start,
      date: '2026-' + start + '-25',
      title: 'Lương',
      wallet: 'bank-b',
      category: 'salary',
      type: 'income',
      amount: income,
    },
    {
      id: 'home-' + end,
      date: '2026-' + end + '-01',
      title: 'Tiền nhà',
      wallet: 'bank-b',
      category: 'home',
      type: 'expense',
      amount: 3600000,
    },
    {
      id: 'living-' + end,
      date: '2026-' + end + '-12',
      title: 'Chi phí sinh hoạt',
      wallet: 'bank-b',
      category: 'other',
      type: 'expense',
      amount: spent - 3600000,
    },
  ],
);
export const demoEntries: Entry[] = [
  ...purchases.map(([date, title, category, amount], index): Entry => ({
    id: String(index),
    date: '2026-' + date,
    title,
    wallet:
      title === 'Cà phê sáng'
        ? 'cash'
        : category === 'shopping'
          ? 'credit'
          : 'bank-b',
    category,
    amount,
    type: 'expense',
  })),
  {
    id: 'salary',
    wallet: 'bank-b',
    type: 'income',
    date: '2026-11-25',
    title: 'Lương',
    category: 'salary',
    amount: 18500000,
  },
  {
    id: 'lastSalary',
    wallet: 'bank-b',
    type: 'income',
    date: '2026-10-25',
    title: 'Lương',
    category: 'salary',
    amount: 17500000,
  },
  {
    id: 'lastRent',
    wallet: 'bank-b',
    type: 'expense',
    date: '2026-11-01',
    title: 'Tiền nhà',
    category: 'home',
    amount: 3456000,
  },
  {
    id: 'lastOther',
    wallet: 'bank-b',
    type: 'expense',
    date: '2026-11-20',
    title: 'Chi tiêu khác',
    category: 'other',
    amount: 6144000,
  },
  ...history,
];

export const demoCategories: CategoryItem[] = [
  {
    id: 'custom-personal',
    name: 'Cá nhân',
    icon: 'family',
    color: '#BB88DD',
    income: false,
    hidden: false,
  },
  {
    id: 'custom-gift',
    parent: 'custom-personal',
    name: 'Quà tặng',
    icon: 'bonus',
    color: '#FA7B98',
    income: false,
    hidden: false,
  },
];
