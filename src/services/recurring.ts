import type { Entry } from './ledger.ts';
import { offsetDate } from './cycle.ts';

export interface Schedule {
  template: Entry;
  anchorDay: number;
  reminder: number | null;
  paused: boolean;
}
export const reminders = [
  'Không nhắc',
  'Đúng ngày',
  'Trước 1 ngày',
  'Trước 2 ngày',
  'Trước 3 ngày',
  'Trước 7 ngày',
];
export const reminderDays = [null, 0, 1, 2, 3, 7];
export function makeSchedule(
  template: Entry,
  reminder: number | null,
  previous?: Schedule,
): Schedule {
  const sameDate =
    previous &&
    previous.template.date === template.date &&
    previous.template.frequency === template.frequency;
  return {
    template,
    reminder,
    paused: previous?.paused ?? false,
    anchorDay: sameDate ? previous.anchorDay : Number(template.date.slice(-2)),
  };
}
export function advance(schedule: Schedule): Schedule | null {
  const { template, anchorDay } = schedule;
  const { frequency, date, interval } = template;
  let next: string;
  switch (frequency) {
    case 'Hằng ngày':
      next = offsetDate(date, 1);
      break;
    case 'Hằng tuần':
      next = offsetDate(date, 7);
      break;
    case 'Tùy chỉnh':
      if (!interval || interval < 1 || !Number.isInteger(interval))
        throw RangeError('Invalid interval');
      next = offsetDate(date, interval);
      break;
    case 'Hằng tháng':
    case 'Hằng năm': {
      const [year, month] = date.split('-').map(Number);
      const target = month - 1 + (frequency === 'Hằng năm' ? 12 : 1);
      const last = new Date(Date.UTC(year, target + 1, 0)).getUTCDate();
      next = new Date(Date.UTC(year, target, Math.min(anchorDay, last)))
        .toISOString()
        .slice(0, 10);
      break;
    }
    default:
      return null;
  }
  return { ...schedule, template: { ...template, date: next } };
}
export function dueLabel(date: string, today: string) {
  const days = (Date.parse(date) - Date.parse(today)) / 86400000;
  return days === 0
    ? 'Đến hạn hôm nay'
    : days < 0
      ? 'Quá hạn ' + -days + ' ngày'
      : 'Còn ' + days + ' ngày';
}
export function needsReminder(s: Schedule, today: string) {
  return (
    !s.paused &&
    s.reminder !== null &&
    offsetDate(s.template.date, -s.reminder) <= today
  );
}
export function sortedSchedules(
  schedules: readonly Schedule[],
  paused = false,
) {
  return schedules
    .filter((s) => s.paused === paused)
    .sort((a, b) => a.template.date.localeCompare(b.template.date));
}
export interface Payment {
  id: string;
  due: string;
}
export function settle(s: Schedule, payment: Payment, today: string) {
  const { template } = s;
  if (s.paused || template.id !== payment.id || template.date !== payment.due)
    return null;
  const actual: Entry = {
    ...template,
    date: today,
    id: 'paid-' + template.id + '-' + template.date,
    recurringId: template.id,
    dueDate: template.date,
    frequency: undefined,
    interval: undefined,
  };
  return { actual, next: advance(s) };
}
