import { cycleFor, type Cycle } from './cycle.ts';
import type { Rule, Scope } from './budgets.ts';

export const freeLimits = {
  wallets: 2,
  budgets: 2,
  schedules: 3,
  goals: 2,
  ocr: 5,
} as const;
export type LimitedFeature = keyof typeof freeLimits | 'csv' | 'comparison';

export function atLimit(
  feature: keyof typeof freeLimits,
  count: number,
  premium: boolean,
) {
  return !premium && count >= freeLimits[feature];
}

// Only changes that increase the number of active scopes are limited.
// A new rule can carry into a future period with other scheduled rules.
export function exceedsBudgetLimit(
  rules: readonly Rule[],
  scope: Scope,
  period: Cycle,
  day: number,
) {
  const active = new Set<Scope>();
  const groups = new Map<string, Rule[]>();
  for (const rule of [...rules].sort((a, b) => a.from.localeCompare(b.from))) {
    if (rule.from < period.next) {
      if (rule.amount) active.add(rule.scope);
      else active.delete(rule.scope);
    } else {
      const key = cycleFor(rule.from, day).start;
      const group = groups.get(key) ?? [];
      group.push(rule);
      groups.set(key, group);
    }
  }
  if (active.has(scope)) return false;
  if (active.size >= freeLimits.budgets) return true;
  for (const group of groups.values()) {
    for (const rule of group) {
      if (rule.scope === scope) return false;
      if (rule.amount) active.add(rule.scope);
      else active.delete(rule.scope);
    }
    if (active.size >= freeLimits.budgets) return true;
  }
  return false;
}

export interface UsageStore {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
}
export function monthlyScans(store: UsageStore, date: string) {
  const key = 'nhipvi.ocr.' + date.slice(0, 7);
  function remaining() {
    const used = Number(store.getItemSync(key));
    return Number.isSafeInteger(used) && used >= 0
      ? Math.max(0, freeLimits.ocr - used)
      : 0;
  }
  return {
    remaining,
    consume() {
      const left = remaining();
      if (!left) return false;
      store.setItemSync(key, String(freeLimits.ocr - left + 1));
      return true;
    },
  };
}
