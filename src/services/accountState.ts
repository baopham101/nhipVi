import { useSyncExternalStore } from 'react';
import { premiumValid, type CachedAccount } from './entitlement';

export type AccountCommand = 'login' | 'logout' | 'refresh' | 'delete' | 'sync';
interface Snapshot {
  account: CachedAccount | null;
  operation: AccountCommand | null;
  loginStage: 'starting' | 'verifying' | 'waiting';
  notice: { text: string; success: boolean } | null;
  message: string;
  premium: boolean;
}
let snapshot: Snapshot = {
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
  return premiumValid(snapshot.account);
}
export function publishAccount(change: Partial<Omit<Snapshot, 'premium'>>) {
  const next = { ...snapshot, ...change };
  next.premium = premiumValid(next.account);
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
