import type { Cycle } from './cycle.ts';
export const categories = {
  home: 'Nhà cửa',
  dining: 'Ăn uống',
  shopping: 'Mua sắm',
  car: 'Di chuyển',
  other: 'Khác',
  coffee: 'Cà phê',
  bills: 'Hóa đơn',
  entertainment: 'Giải trí',
  travel: 'Du lịch',
  health: 'Sức khỏe',
  education: 'Giáo dục',
  family: 'Người thân',
  pets: 'Thú cưng',
  investment: 'Đầu tư',
  salary: 'Lương',
  bonus: 'Thưởng',
  business: 'Kinh doanh',
  interest: 'Lãi tiết kiệm',
  dividend: 'Cổ tức',
  otherIncome: 'Thu nhập khác',
};
export type SymbolId = keyof typeof categories;
export type Category = SymbolId | `custom-${string}`;
export const incomeCategories: Category[] = [
  'salary',
  'bonus',
  'business',
  'interest',
  'dividend',
  'otherIncome',
];
export interface Entry {
  recurringId?: string;
  dueDate?: string;
  id: string;
  date: string;
  title: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  category: Category;
  wallet?: string;
  destination?: string;
  frequency?: string;
  interval?: number;
  images?: string[];
}
export function money(amount: number, hidden = false) {
  return hidden
    ? '•••• đ'
    : (amount < 0 ? '−' : '') +
        String(Math.abs(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') +
        'đ';
}
export function summarize(
  entries: readonly Entry[],
  period: Cycle,
  limit: number,
) {
  const rows = entries
    .filter((e) => e.date >= period.start && e.date < period.next)
    .sort((a, b) => b.date.localeCompare(a.date));
  const expenses = rows.filter((e) => e.type === 'expense');
  const sum = (items: Entry[]) => items.reduce((v, e) => v + e.amount, 0);
  const spent = sum(expenses),
    income = sum(rows.filter((e) => e.type === 'income'));
  const allocation = Array.from(new Set(expenses.map((e) => e.category)))
    .map((category) => {
      const total = sum(expenses.filter((e) => e.category === category));
      return { category, total, fraction: spent ? total / spent : 0 };
    })
    .filter((a) => a.total > 0)
    .sort((a, b) => b.total - a.total);
  const balance = limit - spent;
  return {
    rows,
    expenses,
    allocation,
    spent,
    income,
    net: income - spent,
    limit,
    balance,
    usage: limit > 0 ? spent / limit : 0,
    daily: period.remaining
      ? Math.max(0, Math.floor(balance / period.remaining))
      : 0,
  };
}
export type Summary = ReturnType<typeof summarize>;
