import { visibleItems, type CategoryItem } from './categories.ts';
import type { SymbolId } from './ledger.ts';
import type { Draft } from './transactions.ts';

const categories: [RegExp, SymbolId][] = [
  [/\b(ca phe|coffee|highlands|starbucks|phuc long)\b/, 'coffee'],
  [
    /\b(grabfood|shopeefood|nha hang|quan an|an sang|an trua|an toi|banh mi|com tam)\b/,
    'dining',
  ],
  [/\b(taxi|grab|xanh sm|xang dau|gui xe|gojek)\b/, 'car'],
  [
    /\b(dien luc|evn|tien dien|tien nuoc|internet|wifi|nap dien thoai)\b/,
    'bills',
  ],
  [/\b(shopee|lazada|sieu thi|winmart|tiki)\b/, 'shopping'],
  [/\b(benh vien|nha thuoc|phong kham)\b/, 'health'],
  [/\b(netflix|spotify|cgv)\b/, 'entertainment'],
  [/\b(thue nha|tien nha)\b/, 'home'],
  [/\b(hoc phi|khoa hoc)\b/, 'education'],
  [/\b(tra luong|tien luong|luong thang|salary|payroll)\b/, 'salary'],
  [/\b(tien thuong|thuong tet|bonus)\b/, 'bonus'],
];
const total =
  /\b(tong cong|tong tien|tong thanh toan|can thanh toan|phai tra|thuc tra|so tien|amount|grand total|total)\b/;
const ignore =
  /\b(so du|balance|ma giao dich|ma tham chieu|so tai khoan|tam tinh|tien thua|tien khach dua|giam gia|thue vat|phi giao dich|phi chuyen tien|cashback|hoan xu)\b/;
const incoming =
  /\b(ghi co|bao co|tien vao|nhan tien|chuyen den|chuyen vao|cong tien)\b/;
const outgoing =
  /\b(ghi no|bao no|tien ra|chuyen di|chuyen ra|tru tien|thanh toan)\b/;

function findDate(text: string) {
  const match = text.match(
    /\b(?:(20\d\d)[./-](\d{1,2})[./-](\d{1,2})|(\d{1,2})[./-](\d{1,2})[./-](20\d\d))\b/,
  );
  if (!match) return;
  const iso = [match[1] || match[6], match[2] || match[5], match[3] || match[4]]
    .map((v) => v.padStart(2, '0'))
    .join('-');
  if (
    Number.isFinite(Date.parse(iso)) &&
    new Date(iso).toISOString().slice(0, 10) === iso
  )
    return iso;
}

export interface Suggestion {
  amount: number;
  date?: string;
  type: 'expense' | 'income';
  category?: CategoryItem;
}

export function suggestions(
  raw: string,
  catalog: readonly CategoryItem[],
): Suggestion[] {
  const lines = raw
    .slice(0, 32000)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/−/g, '-')
    .split(/\r?\n/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter(Boolean);
  const all = lines.join(' ');
  const dates = lines.map(findDate);
  const singleDate =
    new Set(dates.filter(Boolean)).size === 1 ? dates.find(Boolean) : undefined;
  const rows: { amount: number; sign: string; rank: number; index: number }[] =
    [];
  for (const [index, line] of lines.entries()) {
    if (ignore.test(line) || /\b(usd|eur)\b|[$€]/.test(line)) continue;
    const prev = lines[index - 1] ?? '';
    const isolated = /^[+-]?\s*(?:vnd\s*)?\d[\d., ]*(?:vnd|d|₫|dong)?$/.test(
      line,
    );
    if (isolated && ignore.test(prev) && !/\d/.test(prev)) continue;
    const isTotal =
      total.test(line) || (isolated && total.test(prev) && !/\d/.test(prev));
    const match = line.match(
      /(?:^|[^\da-z.,:/-]|:\s*)([+-]?)\s*(vnd\s*)?(\d{1,3}(?:[., ]\d{3})+|\d{1,12})(?:[.,]00)?\s*(vnd|d|₫|dong)?$/,
    );
    if (!match) continue;
    const [, sign, prefix, value, suffix] = match;
    const currencyBelow =
      isolated && /^(?:vnd|d|₫|dong)$/.test(lines[index + 1] ?? '');
    if (!suffix && !prefix && !isTotal && !sign && !currencyBelow) continue;
    if (!suffix && !prefix && /\d:\d\d$/.test(line)) continue;
    const amount = Number(value.replace(/\D/g, ''));
    if (!amount || amount > 999999999999) continue;
    rows.push({ amount, sign, rank: isTotal ? 3 : sign ? 2 : 1, index });
  }
  const top = rows.reduce((n, r) => Math.max(n, r.rank), 0);
  const selected = rows.filter((r) => r.rank === top || r.sign !== '');
  return selected.slice(0, 12).map(({ amount, index, sign }) => {
    const context =
      selected.length === 1
        ? all
        : [
            rows.some((r) => r.index === index - 1) ? '' : lines[index - 1],
            lines[index],
          ].join(' ');
    const categoryId = categories.find(([pattern]) =>
      pattern.test(context),
    )?.[1];
    const income = sign
      ? sign === '+'
      : incoming.test(context) ||
        (!outgoing.test(context) &&
          (categoryId === 'salary' || categoryId === 'bonus'));
    const category = visibleItems(catalog, income).find(
      (item) => item.id === categoryId,
    );
    return {
      amount,
      date: dates[index] ?? dates[index - 1] ?? singleDate,
      type: income ? 'income' : 'expense',
      category,
    };
  });
}

export function applySuggestion(
  draft: Draft,
  row: Suggestion,
  fallback: Draft['category'],
): Partial<Draft> {
  return {
    amount: row.amount,
    type: row.type,
    date: row.date ?? draft.date,
    category:
      row.category?.id ?? (draft.type === row.type ? draft.category : fallback),
  };
}
