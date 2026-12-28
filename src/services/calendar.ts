import { offsetDate, type Cycle } from './cycle.ts';
import type { Entry } from './ledger.ts';
export function compactMoney(amount: number) {
  if (amount < 1000) return String(amount);
  const million = amount >= 1000000;
  return (
    String(Math.round(amount / (million ? 100000 : 100)) / 10) +
    (million ? 'tr' : 'k')
  );
}
export function calendarWeeks(period: Cycle, entries: readonly Entry[]) {
  const pad = (new Date(period.start).getUTCDay() + 6) % 7;
  const days = Array.from(
    { length: Math.ceil((period.length + pad) / 7) * 7 },
    (_, i) => {
      if (i < pad || i >= period.length + pad) return null;
      const date = offsetDate(period.start, i - pad);
      let income = 0,
        expense = 0;
      for (const e of entries)
        if (e.date === date) {
          if (e.type === 'income') income += e.amount;
          if (e.type === 'expense') expense += e.amount;
        }
      return { date, income, expense };
    },
  );
  return Array.from({ length: days.length / 7 }, (_, i) =>
    days.slice(i * 7, i * 7 + 7),
  );
}
