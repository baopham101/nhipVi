import type { Offer } from './billing';
export const store = null as import('./billing').StoreClient | null;
export async function purchase(
  _offer?: Offer,
  _visible?: () => boolean,
): Promise<string> {
  return 'disabled';
}
export async function loginForPurchase() {}

export async function recoverPurchase() {}
export async function refreshPlan() {}
