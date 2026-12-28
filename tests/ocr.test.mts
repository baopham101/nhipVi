import assert from 'node:assert/strict';
import test from 'node:test';
import { defaults } from '../src/services/categories.ts';
import { suggestions, applySuggestion } from '../src/services/ocr.ts';
import { newDraft, similar, toEntry } from '../src/services/transactions.ts';
const parse = (s: string) => suggestions(s, defaults);
test('VND receipt prefers total, not discounts, cash or change', () => {
  const rows = parse(
    'Highlands Coffee\nNgày 29/02/2024\nCà phê 90.000đ\nGiảm giá 5.000đ\nTổng cộng: 85.000,00 VNĐ\nTiền khách đưa 100.000đ\nTiền thừa 15.000đ',
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].category?.id, 'coffee');
  assert.equal(rows[0].date, '2024-02-29');
  assert.equal(rows[0].amount, 85000);
});
test('Bank screenshot recognizes income and ignores the balance', () => {
  const [row] = parse(
    '2026-12-25\nTrả lương tháng 12\n+18,500,000 VND\nSố dư: 19.500.000đ',
  );
  assert.equal(row.amount, 18500000);
  assert.equal(row.type, 'income');
  assert.equal(row.category?.id, 'salary');
  assert.equal(row.date, '2026-12-25');
});
test('Separate signed transactions keep their respective dates and directions', () => {
  const rows = parse('24/12/2026 Grab\n−150 000 ₫\n25/12/2026\n+420000đ');
  assert.deepEqual(
    rows.map((r) => [r.amount, r.type, r.date]),
    [
      [150000, 'expense', '2026-12-24'],
      [420000, 'income', '2026-12-25'],
    ],
  );
  assert.equal(rows[0].category?.id, 'car');
});
test('Invalid dates, unsupported currencies and identifiers do not become amounts', () => {
  assert.deepEqual(
    parse(
      'Mã giao dịch: 123456789\nTài khoản 12345678\nSố tiền: 10.00 USD\nSố dư\n500.000đ\n-0đ\n30/01/2026',
    ),
    [],
  );
  assert.equal(parse('29/02/2025\nSố tiền\n125000')[0].date, undefined);
});
test('A hidden category is never suggested', () => {
  assert.equal(
    suggestions(
      'GrabFood\nTổng tiền: 50.000đ',
      defaults.map((c) => ({ ...c, hidden: c.id === 'dining' })),
    )[0].category,
    undefined,
  );
});
test('Choosing a suggestion retains attachments, wallet and note, and triggers duplicate detection', () => {
  const d = {
    ...newDraft('2026-12-24'),
    title: 'Ăn sáng',
    images: ['file:///sample.jpg'],
  };
  const row = parse('GrabFood\nTổng tiền: 50.000đ')[0];
  const next = { ...d, ...applySuggestion(d, row, 'dining') };
  assert.equal(d.amount, 0);
  assert.equal(next.date, d.date);
  assert.equal(next.title, d.title);
  assert.equal(next.wallet, d.wallet);
  assert.deepEqual(next.images, d.images);
  assert.equal(similar(next, [toEntry(next, 'existing')])?.id, 'existing');
});

test('Separate currency label, mixed amount headings and signed history', () => {
  const rows = parse('Số tiền: -120.000đ\n+25.000đ');
  assert.deepEqual(
    rows.map((row) => row.amount),
    [120000, 25000],
  );
  assert.equal(parse('1.500.000\nVNĐ')[0].amount, 1500000);
  assert.deepEqual(parse('Số tiền lúc 12:30'), []);
});
