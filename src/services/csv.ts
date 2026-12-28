import type { LedgerData } from '../database/repository.ts';
import { lookup } from './categories.ts';
import { walletName } from './wallets.ts';
import { types } from './transactions.ts';
import { dateLabel } from './cycle.ts';

function cell(value: string) {
  const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}
export function transactionsCsv({ entries, catalog, accounts }: LedgerData) {
  const header =
    'Ngày,Loại giao dịch,Tên giao dịch,Danh mục,Ví,Ví nhận,Số tiền (VND),Số ảnh';
  const lines = entries.map((e) =>
    [
      dateLabel(e.date),
      types[e.type],
      cell(e.title),
      cell(e.type === 'transfer' ? '' : lookup(catalog, e.category).name),
      cell(walletName(accounts, e.wallet)),
      cell(e.destination ? walletName(accounts, e.destination) : ''),
      e.amount,
      e.images?.length ?? 0,
    ].join(','),
  );
  return '\uFEFF' + [header, ...lines].join('\r\n') + '\r\n';
}
