export interface LockRecord {
  salt: string;
  verifier: string;
  biometric: boolean;
  failures: number;
  retryAt: number;
}
export function parseLock(raw: string | null): LockRecord | null {
  if (raw === null) return null;
  const value: LockRecord = JSON.parse(raw);
  const hex = (s: string) => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);
  if (
    !value ||
    !hex(value.salt) ||
    !hex(value.verifier) ||
    typeof value.biometric !== 'boolean' ||
    !Number.isSafeInteger(value.failures) ||
    value.failures < 0 ||
    !Number.isSafeInteger(value.retryAt) ||
    value.retryAt < 0
  )
    throw Error('Invalid lock record');
  return value;
}
export const validPin = (pin: string) => /^[0-9]{6}$/.test(pin);
export function remainingSeconds(record: LockRecord, now: number) {
  return Math.max(0, Math.ceil((record.retryAt - now) / 1000));
}
export function resetAttempts(record: LockRecord) {
  return { ...record, failures: 0, retryAt: 0 };
}
export function verify(record: LockRecord, candidate: string, now: number) {
  if (remainingSeconds(record, now)) return { ok: false, record };
  if (candidate === record.verifier)
    return { ok: true, record: resetAttempts(record) };
  const failures = record.failures + 1;
  const delay = failures < 5 ? 0 : Math.min(300, 30 * 2 ** (failures - 5));
  return {
    ok: false,
    record: { ...record, failures, retryAt: delay ? now + delay * 1000 : 0 },
  };
}
