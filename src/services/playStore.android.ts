import { requireOptionalNativeModule } from 'expo';
import { checkout, type Offer, type StoreClient } from './billing';
import { billingRequest, manageAccount } from './googleAccount.native';
import { getAccount } from './accountState';

const native =
  process.env.EXPO_PUBLIC_DEMO === '1'
    ? null
    : requireOptionalNativeModule<StoreClient>('NhipViBilling');
async function timed<T>(task: Promise<T>) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(Error('PLAY_TIMEOUT')), 20000);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}
export const store: StoreClient | null = native
  ? {
      plans: () => timed(native.plans()),
      owned: () => timed(native.owned()),
      buy: (...args) => native.buy(...args),
    }
  : null;
let running = false;
export async function purchase(offer?: Offer, visible = () => true) {
  if (!store || getAccount().demo || getAccount().demoPending)
    return 'disabled';
  if (running) return 'busy';
  running = true;
  try {
    const owner = getAccount().account?.accountId;
    const client: StoreClient = {
      ...store,
      buy: (...args) =>
        visible() && getAccount().account?.accountId === owner
          ? store.buy(...args)
          : Promise.resolve([]),
    };
    return await checkout(client, billingRequest, offer);
  } finally {
    running = false;
  }
}
export async function loginForPurchase() {
  await manageAccount('login');
}
export const refreshPlan = () => manageAccount('refresh');

// Recover a completed pending purchase or a callback missed during process death.
export async function recoverPurchase() {
  const account = getAccount().account;
  if (!store || running || !account?.billingId) return;
  running = true;
  try {
    for (const item of await store.owned()) {
      if (
        !item.pending &&
        item.binding === account.billingId &&
        getAccount().account?.accountId === account.accountId
      )
        await billingRequest(item);
    }
  } catch {
    /* Retry on next foreground or manual restore. */
  } finally {
    running = false;
  }
}
