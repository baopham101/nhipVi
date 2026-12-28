import { defaults, lookup, type CategoryItem } from './categories.ts';
import { cycleFor, type Cycle } from './cycle.ts';
import { type Category, type Entry } from './ledger.ts';

export type Scope = 'total' | Category;
export interface Rule {
  scope: Scope;
  amount: number;
  rollover: boolean;
  from: string;
}
export function titleFor(
  scope: Scope,
  catalog: readonly CategoryItem[] = defaults,
) {
  return scope === 'total' ? 'Ngân sách tổng' : lookup(catalog, scope).name;
}
export function setRule(rules: readonly Rule[], rule: Rule, period: Cycle) {
  if (
    !Number.isSafeInteger(rule.amount) ||
    rule.amount < 0 ||
    rule.from < period.start ||
    rule.from >= period.next
  )
    throw RangeError('Invalid budget');
  return [
    ...rules.filter(
      (r) =>
        r.scope !== rule.scope ||
        r.from < period.start ||
        r.from >= period.next,
    ),
    rule,
  ].sort((a, b) => a.from.localeCompare(b.from));
}
export function budgetStatus(spent: number, limit: number) {
  if (!limit) return 'Chưa đặt';
  if (spent > limit) return 'Vượt hạn mức';
  if (spent === limit) return 'Đã hết';
  if (spent >= limit * 0.9) return 'Đã dùng ≥ 90%';
  if (spent >= limit * 0.8) return 'Đã dùng ≥ 80%';
  return 'Tốt';
}
export function usageLabel(usage: number) {
  // Rounded percentages should never announce a threshold prematurely.
  const percent = usage * 100;
  const rounded = Math.round(percent);
  return (
    ([80, 90, 100].includes(rounded) && percent < rounded
      ? Math.floor(percent)
      : rounded) + '%'
  );
}
export function budgetFor(
  scope: Scope,
  rules: readonly Rule[],
  entries: readonly Entry[],
  period: Cycle,
  day: number,
) {
  const versions = rules
    .filter((r) => r.scope === scope && r.from < period.next)
    .sort((a, b) => a.from.localeCompare(b.from));
  const expenses = entries.filter(
    (e) =>
      e.type === 'expense' &&
      (scope === 'total' || scope === e.category) &&
      e.date < period.next,
  );
  const rows = expenses
    .filter((e) => e.date >= period.start)
    .sort((a, b) => b.date.localeCompare(a.date));
  const spent = rows.reduce((sum, e) => sum + e.amount, 0);
  const current = versions.at(-1);
  const base = current?.amount ?? 0;
  let carry = 0;
  // Recompute from civil dates so edits to past expenses flow into later periods.
  if (base && versions.length) {
    const byCycle = new Map<string, number>();
    for (const e of expenses) {
      if (e.date >= period.start) continue;
      const key = cycleFor(e.date, day).start;
      byCycle.set(key, (byCycle.get(key) ?? 0) + e.amount);
    }
    let index = 0;
    for (
      let p = cycleFor(versions[0].from, day);
      p.start < period.start;
      p = cycleFor(p.next, day)
    ) {
      while (index + 1 < versions.length && versions[index + 1].from < p.next)
        index++;
      const rule = versions[index];
      carry =
        rule.amount && rule.rollover
          ? Math.max(0, rule.amount + carry - (byCycle.get(p.start) ?? 0))
          : 0;
    }
  }
  const limit = base + carry;
  const balance = limit - spent;
  const usage = limit ? spent / limit : 0;
  const daily = period.remaining
    ? Math.max(0, Math.floor(balance / period.remaining))
    : 0;
  const rollover = current?.rollover ?? false;
  const afterNext = cycleFor(period.next, day).next;
  const nextRule = rules
    .filter(
      (r) => r.scope === scope && r.from >= period.next && r.from < afterNext,
    )
    .sort((a, b) => a.from.localeCompare(b.from))
    .at(-1);
  const canCarry = rollover && nextRule?.amount !== 0;
  return {
    scope,
    base,
    carry,
    limit,
    balance,
    usage,
    spent,
    daily,
    rows,
    rollover,
    status: budgetStatus(spent, limit),
    canCarry,
    outgoing: canCarry ? Math.max(0, balance) : 0,
  };
}
export type Budget = ReturnType<typeof budgetFor>;
export function categoryBudgets(
  rules: readonly Rule[],
  entries: readonly Entry[],
  period: Cycle,
  day: number,
) {
  return Array.from(new Set(rules.map((r) => r.scope)))
    .filter((scope) => scope !== 'total')
    .map((scope) => budgetFor(scope, rules, entries, period, day))
    .filter((b) => b.limit > 0)
    .sort((a, b) => b.usage - a.usage);
}
