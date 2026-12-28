import { cycleFor, localDate, offsetDate } from './cycle.ts';
import { advance, type Schedule } from './recurring.ts';
import { budgetFor, type Rule } from './budgets.ts';
import type { Entry } from './ledger.ts';

export const prefix = 'ocean-v1-';
export const testId = prefix + 'test';
export const capacity = 48;
export interface Notice {
  id: string;
  at: number;
  title: string;
  body: string;
  screen: 'Recurring' | 'Budgets';
}
export interface NoticeSource {
  schedules: Schedule[];
  budgets: Rule[];
  entries: Entry[];
  day: number;
}
export interface History {
  period?: string;
  levels?: Record<string, number>;
  dates?: string[];
}
export interface DeviceStatus {
  mode: 'off' | 'on' | 'blocked' | 'error';
  busy: boolean;
  count: number;
  enabled: boolean;
}

// Jump over missed occurrences without changing the schedule in the ledger.
function upcoming(item: Schedule, today: string) {
  const { frequency, date, interval } = item.template;
  if (date >= today) return item;
  const days =
    frequency === 'Hằng ngày'
      ? 1
      : frequency === 'Hằng tuần'
        ? 7
        : frequency === 'Tùy chỉnh'
          ? interval
          : 0;
  if (days && days > 0) {
    const gap = (Date.parse(today) - Date.parse(date)) / 86400000;
    return {
      ...item,
      template: {
        ...item.template,
        date: offsetDate(date, Math.ceil(gap / days) * days),
      },
    };
  }
  let current: Schedule | null = item;
  while (current && current.template.date < today) current = advance(current);
  return current;
}

export function reminderPlan(
  schedules: Schedule[],
  now: number,
  previous: string[] = [],
) {
  const today = localDate(new Date(now));
  const dates = new Set<string>();
  const missed = new Set<string>();
  const earliest = offsetDate(today, -7);
  for (const item of schedules) {
    if (item.paused || item.reminder === null) continue;
    let next = upcoming(item, today);
    for (let i = 0; next && i <= capacity + item.reminder; i++) {
      // Recurrences can outgrow the four-digit civil date format.
      if (next.template.date.length !== 10) break;
      const date = offsetDate(next.template.date, -item.reminder);
      if (date >= today) dates.add(date);
      else if (
        i === 0 &&
        !previous.some((sent) => sent >= date && sent < today)
      ) {
        dates.add(today);
        if (now >= Date.parse(today + 'T09:00:00+07:00')) missed.add(date);
      }
      next = advance(next);
    }
  }
  const pending: Notice[] = [];
  const history = new Set(previous.filter((d) => d >= earliest && d <= today));
  for (const date of [...dates].sort()) {
    if (pending.length === capacity) break;
    const at = Date.parse(date + 'T09:00:00+07:00');
    if (at <= now && previous.includes(date)) continue;
    pending.push({
      id: prefix + 'due-' + date,
      at: at <= now ? 0 : at,
      title: 'Nhắc giao dịch định kỳ',
      body: 'Bạn có giao dịch đến hạn hoặc sắp đến hạn. Mở lịch định kỳ để kiểm tra.',
      screen: 'Recurring',
    });
    history.add(date);
  }
  // An OS alarm may be delayed past 09:00. Keep it until delivered or removed by an edit.
  const keep = dates.has(today) ? prefix + 'due-' + today : undefined;
  return { pending, dates: [...history, ...missed], keep };
}

export function budgetPlan(
  source: NoticeSource,
  now: number,
  previous: History,
) {
  const { day, budgets, entries } = source;
  const period = cycleFor(localDate(new Date(now)), day);
  const levels = previous.period === period.start ? { ...previous.levels } : {};
  const notices: Notice[] = [];
  for (const scope of new Set(budgets.map((r) => r.scope))) {
    const { usage } = budgetFor(scope, budgets, entries, period, day);
    const level = usage >= 1 ? 100 : usage >= 0.9 ? 90 : usage >= 0.8 ? 80 : 0;
    if (level <= (levels[scope] ?? 0)) continue;
    levels[scope] = level;
    const title = scope === 'total' ? 'Ngân sách tổng' : 'Ngân sách danh mục';
    notices.push({
      id: prefix + 'budget-' + period.start + '-' + scope + '-' + level,
      at: 0,
      title,
      body:
        'Đã sử dụng ít nhất ' +
        level +
        '% hạn mức kỳ này. Mở ngân sách để xem chi tiết.',
      screen: 'Budgets',
    });
  }
  return { notices, period: period.start, levels };
}
export function changes(
  ids: string[],
  pending: Notice[],
  enabled: boolean,
  keep?: string,
) {
  const wanted = new Set(pending.map((n) => n.id));
  return {
    cancel: ids.filter(
      (id) =>
        id.startsWith(prefix) &&
        !(enabled && (id === testId || id === keep)) &&
        !wanted.has(id),
    ),
    add: pending.filter((n) => !ids.includes(n.id)),
  };
}
