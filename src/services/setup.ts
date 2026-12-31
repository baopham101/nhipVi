import { cycleFor, validStartDay } from './cycle.ts';
import {
  starterWallets,
  cleanName,
  walletProblem,
  type Wallet,
} from './wallets.ts';
import type { LedgerData } from '../database/repository.ts';
import type { Rule } from './budgets.ts';

export interface Setup {
  day: number;
  walletId: string;
  name: string;
  balance: number;
  budget: number;
}

export function untouched(data: LedgerData, seed: LedgerData) {
  return (
    !data.entries.length &&
    !data.schedules.length &&
    !data.goals.length &&
    !data.budgets.length &&
    data.day === seed.day &&
    data.hidden === seed.hidden &&
    data.remindersEnabled === seed.remindersEnabled &&
    !data.defaultWalletId &&
    JSON.stringify(data.accounts) === JSON.stringify(seed.accounts) &&
    JSON.stringify(data.catalog) === JSON.stringify(seed.catalog)
  );
}

export function setupWallet(accounts: Wallet[], draft: Setup) {
  const wallet = accounts.find(
    (w) => w.id === draft.walletId && w.active && w.kind !== 'credit',
  );
  if (!wallet) return;
  return { ...wallet, name: cleanName(draft.name), initial: draft.balance };
}

export function planSetup(data: LedgerData, draft: Setup, today: string) {
  const wallet = setupWallet(data.accounts, draft);
  if (
    !wallet ||
    walletProblem(data.accounts, wallet) ||
    !validStartDay(draft.day) ||
    !Number.isSafeInteger(draft.budget) ||
    draft.budget < 0 ||
    data.budgets.length ||
    data.entries.length ||
    data.schedules.length ||
    data.goals.length
  )
    return;
  const budgets: Rule[] = draft.budget
    ? [
        {
          scope: 'total',
          from: cycleFor(today, draft.day).start,
          amount: draft.budget,
          rollover: false,
        },
      ]
    : [];
  return {
    accounts: starterWallets(data.accounts, wallet.id).map((w) =>
      w.id === wallet.id ? wallet : w,
    ),
    defaultWalletId: wallet.id,
    day: draft.day,
    budgets,
  };
}
