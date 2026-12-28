import { cycleFor, offsetDate, type Cycle } from './cycle.ts';
import type { Category, Entry } from './ledger.ts';

export function cashFlow(
  entries: readonly Entry[],
  period: Cycle,
  days = period.length,
) {
  const next = offsetDate(period.start, Math.min(days, period.length));
  let income = 0,
    spent = 0;
  for (const row of entries) {
    if (row.date < period.start || row.date >= next) continue;
    if (row.type === 'income') income += row.amount;
    if (row.type === 'expense') spent += row.amount;
  }
  return {
    start: period.start,
    end: offsetDate(next, -1),
    income,
    spent,
    net: income - spent,
  };
}
export function reportWindow(
  entries: readonly Entry[],
  today: string,
  day: number,
  offset: number,
) {
  // Keep the six columns in place when selecting another column.
  const last = Math.ceil(offset / 6) * 6;
  return Array.from({ length: 6 }, (_, i) => {
    const index = last - 5 + i;
    const period = cycleFor(today, day, index);
    return { ...cashFlow(entries, period), offset: index };
  });
}
export type ReportPoint = ReturnType<typeof reportWindow>[number];

export function comparePeriods(
  entries: readonly Entry[],
  today: string,
  day: number,
  offset: number,
) {
  const period = cycleFor(today, day, offset);
  const prior = cycleFor(today, day, offset - 1);
  if (offset > 0) return null;
  const days =
    offset === 0
      ? Math.min(period.length - period.remaining + 1, prior.length)
      : undefined;
  return {
    days,
    current: cashFlow(entries, period, days),
    previous: cashFlow(entries, prior, days),
  };
}
export function breakdown(rows: readonly Entry[], type: 'income' | 'expense') {
  const groups = new Map<Category, { total: number; rows: Entry[] }>();
  let total = 0;
  for (const entry of rows) {
    if (entry.type !== type) continue;
    const group = groups.get(entry.category) ?? { total: 0, rows: [] };
    group.total += entry.amount;
    group.rows.push(entry);
    groups.set(entry.category, group);
    total += entry.amount;
  }
  return Array.from(groups, ([category, group]) => ({
    ...group,
    category,
    fraction: total ? group.total / total : 0,
  })).sort((a, b) => b.total - a.total);
}
