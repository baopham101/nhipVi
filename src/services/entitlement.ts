export interface Account {
  accountId: string;
  checkedAt: string;
  premiumUntil: string | null;
  plan: 'free' | 'premium';
}
export interface CachedAccount extends Account {
  subject: string;
  verifiedAt: number;
}
export function parseAccount(value: unknown): Account {
  if (!value || typeof value !== 'object') throw Error('Invalid account');
  const v = value as Partial<Account>;
  if (
    typeof v.accountId !== 'string' ||
    !v.accountId ||
    typeof v.checkedAt !== 'string' ||
    !Number.isFinite(Date.parse(v.checkedAt)) ||
    !(
      (v.plan === 'free' && v.premiumUntil === null) ||
      (v.plan === 'premium' &&
        typeof v.premiumUntil === 'string' &&
        Date.parse(v.premiumUntil) > Date.parse(v.checkedAt))
    )
  )
    throw Error('Invalid entitlement');
  return {
    accountId: v.accountId,
    plan: v.plan,
    checkedAt: v.checkedAt,
    premiumUntil: v.premiumUntil,
  };
}
export function premiumValid(account: CachedAccount | null, now = Date.now()) {
  if (!account?.subject || account.plan !== 'premium' || !account.premiumUntil)
    return false;
  const elapsed = now - account.verifiedAt;
  return (
    elapsed >= 0 &&
    elapsed < 86400000 &&
    elapsed < Date.parse(account.premiumUntil) - Date.parse(account.checkedAt)
  );
}
export function apiEndpoint(origin: string | undefined) {
  if (!origin || !/^https:\/\/[a-zA-Z0-9.-]+(:[0-9]+)?\/?$/.test(origin))
    return null;
  return origin.replace(/\/$/, '') + '/v1/me';
}
