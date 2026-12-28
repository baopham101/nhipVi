import { budgetFor } from '../../services/budgets';
import { useMemo } from 'react';
import { cycleFor } from '../../services/cycle';
import { summarize } from '../../services/ledger';
import { useSession } from '../../store';
export function useDashboard() {
  const session = useSession((state) => state);
  const { today, day, offset, entries, budgets } = session;
  const period = useMemo(
    () => cycleFor(today, day, offset),
    [today, day, offset],
  );
  const budget = useMemo(
    () => budgetFor('total', budgets, entries, period, day),
    [budgets, entries, period, day],
  );
  const limit = budget.limit;
  const totals = useMemo(
    () => summarize(entries, period, limit),
    [entries, period, limit],
  );
  return { ...session, period, totals, budget };
}
export type DashboardData = ReturnType<typeof useDashboard>;
