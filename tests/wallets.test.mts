import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  balances,
  walletTotals,
  walletName,
  fundingError,
  walletProblem,
  starterWallets,
  movement,
  defaultWallets,
  sourceWallet,
} from '../src/services/wallets.ts';
import { demoDate, demoEntries, demoWallets } from '../src/demo/fixture.ts';
import { summarize, type Entry } from '../src/services/ledger.ts';
import { cycleFor } from '../src/services/cycle.ts';
const all = balances(demoWallets, demoEntries, demoDate);
const transfer: Entry = {
  id: 'transfer',
  date: demoDate,
  title: 'Chuyển nội bộ',
  type: 'transfer',
  amount: 2000000,
  category: 'other',
  wallet: 'bank-b',
  destination: 'cash',
};
test('demo insufficient funds and successful transfer conserve net balance', () => {
  assert.equal(walletTotals(all).net, 18860000);
  assert.equal(
    fundingError(all, { ...transfer, wallet: 'bank-a' }),
    'Ví chuyển còn thiếu 1.300.000đ.',
  );
  assert.equal(fundingError(all, transfer), '');
  assert.equal(movement(transfer, 'bank-b'), -2000000);
  assert.equal(movement(transfer, 'cash'), 2000000);
  const entries = [transfer, ...demoEntries];
  assert.equal(
    walletTotals(balances(demoWallets, entries, demoDate)).net,
    18860000,
  );
  assert.equal(summarize(entries, cycleFor(demoDate), 0).spent, 8640000);
});
test('rename and deactivate preserve history but block new transfers', () => {
  const renamed = demoWallets.map((w) =>
    w.id === 'bank-b' ? { ...w, name: 'Tiết kiệm', active: false } : w,
  );
  const after = balances(renamed, [transfer, ...demoEntries], demoDate);
  assert.equal(walletName(renamed, transfer.wallet), 'Tiết kiệm');
  assert.equal(walletTotals(after).net, 18860000);
  assert.ok(fundingError(after, transfer));
  assert.ok(
    fundingError(after, { ...transfer, destination: 'bank-b', wallet: 'cash' }),
  );
  assert.ok(fundingError(all, { ...transfer, destination: 'bank-b' }));
});
test('editing, deleting and dating transactions recompute balances once', () => {
  const rows = [transfer, ...demoEntries];
  assert.deepEqual(balances(demoWallets, rows, demoDate, transfer.id), all);
  const revised = balances(
    demoWallets,
    [{ ...transfer, amount: 123 }, ...demoEntries],
    demoDate,
  );
  assert.equal(revised[0].balance, all[0].balance + 123);
  assert.deepEqual(
    balances(
      demoWallets,
      [{ ...transfer, date: '2027-01-01' }, ...demoEntries],
      demoDate,
    ),
    all,
  );
  assert.deepEqual(balances(demoWallets, rows.slice(1), demoDate), all);
});
test('credit balances include debt and repayments without creating income', () => {
  const rows = balances(
    demoWallets,
    [{ ...transfer, destination: 'credit' }, ...demoEntries],
    demoDate,
  );
  assert.equal(walletTotals(all).debt, 2396000);
  assert.equal(walletTotals(rows).debt, 396000);
  assert.equal(walletTotals(rows).net, walletTotals(all).net);
});
test('validate wallet names, opening amounts, and last active account', () => {
  const w = defaultWallets[0];
  assert.ok(walletProblem([w], { ...w, active: false }));
  assert.ok(walletProblem([w], { ...w, id: 'new', name: '  tiền   mặt ' }));
  assert.ok(walletProblem([w], { ...w, initial: 1.5 }));
  assert.ok(walletProblem([w], { ...w, initial: -1 }));
  assert.equal(walletProblem([w], { ...w, kind: 'credit', initial: -100 }), '');
});

test('explicit wallet takes priority over preferred and inactive wallets are skipped', () => {
  assert.equal(sourceWallet(defaultWallets, 'bank-b', false).id, 'bank-b');
  assert.equal(sourceWallet(defaultWallets, 'bank-b', true, 'cash').id, 'cash');
  assert.equal(sourceWallet(defaultWallets, '', true).id, 'bank-a');
  assert.equal(sourceWallet(defaultWallets, '', false).id, 'cash');
  const list = defaultWallets.map((w) => ({ ...w, active: w.id !== 'bank-b' }));
  assert.equal(sourceWallet(list, 'bank-b', false, 'bank-b').id, 'cash');
  assert.equal(sourceWallet(list, 'bank-b', true).id, 'bank-a');
});

test('free setup pairs cash and the selected wallet and supports internal transfers', () => {
  for (const choice of ['cash', 'bank-a', 'bank-b', 'digital']) {
    const wallets = starterWallets(defaultWallets, choice);
    assert.deepEqual(
      wallets.map((w) => w.id),
      ['cash', choice === 'cash' ? 'bank-a' : choice],
    );
    const rows = balances(
      wallets.map((w) => ({ ...w, initial: transfer.amount })),
      [],
      demoDate,
    );
    assert.equal(
      fundingError(rows, {
        ...transfer,
        wallet: wallets[0].id,
        destination: wallets[1].id,
      }),
      '',
    );
  }
});

test('limit applies only to creation and reactivation, preserving existing wallets', () => {
  const [a, b, c] = defaultWallets;
  const archived = { ...c, active: false };
  assert.ok(walletProblem([a, b], c));
  assert.ok(walletProblem([a, b, archived], c));
  assert.equal(walletProblem([a, b, c], { ...c, name: 'Ví cũ' }), '');
  assert.equal(walletProblem([a, b, c], archived), '');
  assert.equal(walletProblem([a, { ...b, active: false }, archived], c), '');
  assert.equal(walletProblem([a], b), '');
});
