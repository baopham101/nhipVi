import { offsetFor } from './transactions.ts';

export interface Contribution {
  id: string;
  amount: number;
  date: string;
  note: string;
}
export interface Goal {
  id: string;
  name: string;
  target: number;
  deadline: string;
  contributions: Contribution[];
}

const validAmount = (n: number) => Number.isSafeInteger(n) && n > 0 && n < 1e12;
const validDate = (value: string) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
const validText = (s: string) => typeof s === 'string' && !!s.trim();

export function saved(goal: Goal) {
  return goal.contributions.reduce((sum, item) => sum + item.amount, 0);
}
export function validGoal(goal: Goal) {
  return (
    validText(goal.id) &&
    validText(goal.name) &&
    validAmount(goal.target) &&
    validDate(goal.deadline) &&
    Array.isArray(goal.contributions) &&
    goal.contributions.every(
      (item) =>
        validText(item.id) &&
        validAmount(item.amount) &&
        validDate(item.date) &&
        typeof item.note === 'string',
    ) &&
    new Set(goal.contributions.map((item) => item.id)).size ===
      goal.contributions.length &&
    saved(goal) <= goal.target
  );
}
export function progress(goal: Goal, today: string, day: number) {
  const amount = saved(goal),
    remaining = goal.target - amount;
  const overdue = remaining > 0 && goal.deadline < today;
  const cycles =
    remaining && !overdue ? offsetFor(today, goal.deadline, day) + 1 : 0;
  return {
    amount,
    remaining,
    overdue,
    cycles,
    fraction: amount / goal.target,
    perCycle: cycles ? Math.ceil(remaining / cycles) : 0,
  };
}
