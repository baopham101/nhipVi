const kinds = [
  'monthly',
  'yearly',
  'manual',
  'lifetime',
  'subscription',
  'expired',
] as const;
const renewals = ['renewing', 'cancelled', 'grace'] as const;
export interface Account {
  integrityProject?: string;
  premiumKind?: (typeof kinds)[number];
  renewal?: (typeof renewals)[number];
  billingId?: string;
  accountId: string;
  checkedAt: string;
  premiumUntil: string | null;
  plan: 'free' | 'premium';
}
export interface ClockReading {
  boot: string;
  ms: number;
}
export interface CachedAccount extends Account {
  clock?: ClockReading;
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
    ...(typeof v.integrityProject === 'string' &&
    /^[1-9][0-9]{4,17}$/.test(v.integrityProject)
      ? { integrityProject: v.integrityProject }
      : {}),
    ...(v.premiumKind && kinds.includes(v.premiumKind)
      ? { premiumKind: v.premiumKind }
      : {}),
    ...(v.renewal && renewals.includes(v.renewal)
      ? { renewal: v.renewal }
      : {}),
    ...(typeof v.billingId === 'string' && /^[0-9a-f]{64}$/.test(v.billingId)
      ? { billingId: v.billingId }
      : {}),
    accountId: v.accountId,
    plan: v.plan,
    checkedAt: v.checkedAt,
    premiumUntil: v.premiumUntil,
  };
}
export function membership(account: Account | null, premium: boolean) {
  if (!premium) {
    if (account?.plan === 'premium') return 'unverified';
    return account?.premiumKind === 'expired' ||
      account?.premiumKind === 'manual'
      ? 'expired'
      : 'free';
  }
  if (
    account?.premiumKind === 'lifetime' ||
    account?.premiumUntil?.startsWith('9999')
  )
    return 'lifetime';
  if (account?.premiumKind === 'manual') return 'manual';
  return account?.renewal ?? 'active';
}
export function elapsedSinceCheck(account: CachedAccount, now: ClockReading) {
  const start = account.clock;
  if (
    !start ||
    !now.boot ||
    start.boot !== now.boot ||
    !Number.isFinite(start.ms) ||
    start.ms < 0 ||
    !Number.isFinite(now.ms) ||
    now.ms < start.ms
  )
    return Infinity;
  return now.ms - start.ms;
}
export function premiumValid(account: CachedAccount | null, now: ClockReading) {
  if (!account?.subject || account.plan !== 'premium' || !account.premiumUntil)
    return false;
  const elapsed = elapsedSinceCheck(account, now);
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

export interface DemoSession {
  start: ClockReading;
  duration: number;
}
export function demoSession(value: unknown, start: ClockReading): DemoSession {
  const data = value as { mode?: string; seconds?: number } | null;
  if (data?.mode !== 'demo' || data.seconds !== 14400)
    throw Error('Invalid demo session');
  return { start, duration: data.seconds * 1000 };
}
export function demoValid(session: DemoSession | null, now: ClockReading) {
  return (
    !!session &&
    !!now.boot &&
    session.start.boot === now.boot &&
    now.ms >= session.start.ms &&
    now.ms - session.start.ms < session.duration
  );
}

export function parseDemoCode(input: string) {
  const code = input
    .replace(/[\s\u200b-\u200f\u2060-\u2069-]/gu, '')
    .toLowerCase();
  const count = code.length;
  if (/^[a-f0-9]{64}$/.test(code))
    return {
      count,
      error:
        'Đây là chuỗi 64 ký tự. Hãy dùng mã Demo 32 ký tự, không dùng mã băm của máy chủ.',
    };
  if (/[^a-f0-9]/.test(code))
    return {
      count,
      error:
        'Mã chỉ gồm số 0–9 và chữ a–f. Nếu gõ tay, hãy dùng bàn phím tiếng Anh.',
    };
  if (count !== 32)
    return {
      count,
      error:
        count < 32
          ? 'Còn thiếu ' + (32 - count) + ' ký tự.'
          : 'Thừa ' + (count - 32) + ' ký tự. Hãy kiểm tra lại mã.',
    };
  return { count, code };
}
