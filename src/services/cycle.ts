const dayMs = 86400000;
export const defaultStartDay = 25;
export function localDate(instant = new Date()) {
  // Vietnam uses UTC+7. Persist civil dates separately from timestamps.
  return new Date(instant.getTime() + 7 * 3600000).toISOString().slice(0, 10);
}
export const dateLabel = (iso: string) => iso.split('-').reverse().join('/');
export const shortDate = (iso: string) => dateLabel(iso).slice(0, 5);
export function offsetDate(iso: string, days: number) {
  return new Date(Date.parse(iso) + days * dayMs).toISOString().slice(0, 10);
}
export function validStartDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= 31;
}
export function cycleFor(today: string, day = defaultStartDay, offset = 0) {
  if (!validStartDay(day) || !Number.isInteger(offset))
    throw RangeError('Invalid cycle configuration');
  const [year, month] = today.split('-').map(Number);
  const startOf = (m: number) => {
    const last = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, m, Math.min(day, last)))
      .toISOString()
      .slice(0, 10);
  };
  const index = month - 1 + offset - (today < startOf(month - 1) ? 1 : 0);
  const start = startOf(index),
    next = startOf(index + 1),
    end = offsetDate(next, -1);
  const length = (Date.parse(next) - Date.parse(start)) / dayMs;
  const remaining = Math.max(
    0,
    Math.min(length, (Date.parse(next) - Date.parse(today)) / dayMs),
  );
  return {
    start,
    next,
    end,
    month: Number(end.slice(5, 7)),
    length,
    remaining,
    elapsed: 1 - remaining / length,
  };
}
export type Cycle = ReturnType<typeof cycleFor>;

export function previewCycles(today: string, day: number, count: 4 | 8 = 4) {
  return Array.from({ length: count }, (_, index) =>
    cycleFor(today, day, index),
  );
}
