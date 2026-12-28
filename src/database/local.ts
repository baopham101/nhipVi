import type { LedgerData } from './repository';
export const persistent: boolean = false;
export function openLedger(seed: LedgerData): LedgerData {
  return seed;
}
export function commitLedger<T extends LedgerData>(
  _prev: T,
  next: T,
  _finishSetup = false,
): T {
  return next;
}
