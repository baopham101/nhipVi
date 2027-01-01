import { useSyncExternalStore } from 'react';
import { accountClock } from './accountClock';
import {
  demoValid,
  type DemoSession,
  premiumValid,
  type CachedAccount,
} from './entitlement';

export type AccountCommand = 'login' | 'logout' | 'refresh' | 'delete' | 'sync';
export type PremiumCompletion = 'purchased' | 'restored';
interface Snapshot {
  completion: PremiumCompletion | null;
  demo: DemoSession | null;
  demoPending: boolean;
  account: CachedAccount | null;
  operation: AccountCommand | null;
  loginStage: 'starting' | 'verifying' | 'waiting';
  notice: { text: string; success: boolean } | null;
  message: string;
  premium: boolean;
}
let snapshot: Snapshot = {
  completion: null,
  demo: null,
  demoPending: false,
  account: null,
  operation: null,
  loginStage: 'starting',
  notice: null,
  message: '',
  premium: false,
};
const listeners = new Set<() => void>();
export function getAccount() {
  return snapshot;
}
export function hasPremium() {
  return snapshot.account
    ? premiumValid(snapshot.account, accountClock())
    : demoValid(snapshot.demo, accountClock());
}
export function publishAccount(change: Partial<Omit<Snapshot, 'premium'>>) {
  const next = { ...snapshot, ...change };
  const now = accountClock();
  if (next.account || !demoValid(next.demo, now)) next.demo = null;
  next.premium = next.account ? premiumValid(next.account, now) : !!next.demo;
  if (!next.premium || next.account?.accountId !== snapshot.account?.accountId)
    next.completion = null;
  snapshot = next;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const useAccount = () =>
  useSyncExternalStore(subscribe, getAccount, getAccount);
export const usePremium = () => useAccount().premium;
