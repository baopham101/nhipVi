export type PlanId = 'monthly' | 'yearly' | 'lifetime';
export interface Offer {
  id: PlanId;
  price: string;
  currency: string;
  micros: number;
}
export interface Purchase {
  existing?: boolean;
  product: string;
  token: string;
  pending: boolean;
  binding?: string;
}
export interface StoreClient {
  plans(): Promise<Offer[]>;
  owned(): Promise<Purchase[]>;
  buy(id: PlanId, binding: string, price: string): Promise<Purchase[]>;
}
export const plans = [
  { id: 'monthly', label: 'Hằng tháng', example: '19.000đ' },
  { id: 'yearly', label: 'Hằng năm', example: '149.000đ' },
  { id: 'lifetime', label: 'Trọn đời', example: '499.000đ' },
] as const;
export function savings(offers: Offer[]) {
  const month = offers.find((o) => o.id === 'monthly');
  const year = offers.find((o) => o.id === 'yearly');
  if (
    !month ||
    !year ||
    month.currency !== year.currency ||
    month.micros <= 0 ||
    year.micros <= 0
  )
    return 0;
  return Math.max(0, Math.round(100 * (1 - year.micros / (month.micros * 12))));
}

export async function checkout(
  store: StoreClient,
  verify: (
    purchase?: Purchase,
    completion?: 'purchased' | 'restored',
  ) => Promise<{ billingId?: string; plan: string }>,
  offer?: Offer,
) {
  const account = await verify();
  const id = account.billingId;
  if (!id) return 'disabled';
  if (account.plan === 'premium' && offer) return 'active';
  let receipts = await store.owned();
  const buying = !receipts.length && !!offer;
  if (buying && offer) receipts = await store.buy(offer.id, id, offer.price);
  if (!receipts.length) return offer ? 'cancelled' : 'empty';
  const mine = receipts.filter((r) => r.binding === id);
  if (!mine.length) return 'owner';
  let active = false;
  for (const purchase of mine) {
    if (purchase.pending) continue;
    const result = await verify(
      purchase,
      active
        ? undefined
        : buying && !purchase.existing
          ? 'purchased'
          : 'restored',
    );
    if (result.plan === 'premium') active = true;
  }
  return active ? 'success' : 'pending';
}
