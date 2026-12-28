import * as Secure from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as Auth from 'expo-local-authentication';
import {
  parseLock,
  validPin,
  verify,
  resetAttempts,
  type LockRecord,
} from './security';

const key = 'ocean.lock.v1';
const options = { keychainAccessible: Secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
export async function readLock() {
  return parseLock(await Secure.getItemAsync(key, options));
}
async function save(record: LockRecord) {
  await Secure.setItemAsync(key, JSON.stringify(record), options);
  return record;
}
function digest(salt: string, pin: string) {
  if (!validPin(pin)) throw Error('Invalid PIN');
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    salt + pin,
  );
}
export async function createLock(pin: string, biometric = false) {
  const bytes = await Crypto.getRandomBytesAsync(32);
  const salt = Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join(
    '',
  );
  const verifier = await digest(salt, pin);
  return save({ salt, verifier, biometric, failures: 0, retryAt: 0 });
}
export async function checkPin(record: LockRecord, pin: string) {
  const result = verify(record, await digest(record.salt, pin), Date.now());
  if (result.record !== record) await save(result.record);
  return result;
}
export async function removeLock() {
  await Secure.deleteItemAsync(key, options);
}
export async function authenticate() {
  if (
    (await Auth.getEnrolledLevelAsync()) !== Auth.SecurityLevel.BIOMETRIC_STRONG
  )
    return false;
  const result = await Auth.authenticateAsync({
    promptMessage: 'Xác thực Nhịp Ví',
    cancelLabel: 'Hủy',
    fallbackLabel: '',
    disableDeviceFallback: true,
    biometricsSecurityLevel: 'strong',
  });
  return result.success;
}
export function setBiometric(record: LockRecord, enabled: boolean) {
  return save({ ...resetAttempts(record), biometric: enabled });
}
