import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import * as Secure from 'expo-secure-store';
import { Platform } from 'react-native';
import {
  apiEndpoint,
  elapsedSinceCheck,
  demoSession,
  parseDemoCode,
  parseAccount,
  type CachedAccount,
} from './entitlement';
import { accountClock } from './accountClock';
import {
  getAccount,
  publishAccount,
  hasPremium,
  type AccountCommand,
  type PremiumCompletion,
} from './accountState';

const endpoint = apiEndpoint(process.env.EXPO_PUBLIC_API_ORIGIN);
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const key = 'nhipvi.account.v1';
const validId = (id?: string) =>
  !!id && /^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(id);
export const configured =
  !!endpoint &&
  validId(webClientId) &&
  !isRunningInExpoGo() &&
  process.env.EXPO_PUBLIC_DEMO !== '1' &&
  (Platform.OS !== 'ios' || validId(iosClientId));
async function google() {
  const { GoogleSignin } =
    await import('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ webClientId, iosClientId });
  return GoogleSignin;
}
async function attest(
  account: CachedAccount,
  receipt: { product: string; token: string },
) {
  if (
    Platform.OS !== 'android' ||
    !account.integrityProject ||
    !account.billingId
  )
    return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const module = requireOptionalNativeModule<{
      attest: (
        project: string,
        owner: string,
        product: string,
        token: string,
      ) => Promise<string>;
    }>('NhipViBilling');
    if (!module?.attest) return;
    return await Promise.race([
      module.attest(
        account.integrityProject,
        account.billingId,
        receipt.product,
        receipt.token,
      ),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), 15000);
      }),
    ]);
  } catch {
    // Only the server decides whether a missing proof blocks verification.
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export async function billingRequest(
  receipt?: {
    product: string;
    token: string;
  },
  completion?: PremiumCompletion,
) {
  const current = getAccount().account;
  if (!configured || !current || !endpoint) throw Error('LOGIN');
  const client = await google();
  const result = await client.signInSilently();
  if (
    result.type !== 'success' ||
    result.data.user.id !== current.subject ||
    !result.data.idToken
  )
    throw Error('LOGIN');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90_000);
  try {
    const integrityToken = receipt ? await attest(current, receipt) : undefined;
    if (getAccount().account?.accountId !== current.accountId)
      throw Error('LOGIN');
    const response = await fetch(endpoint + (receipt ? '/play' : ''), {
      method: receipt ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + result.data.idToken,
        ...(receipt ? { 'Content-Type': 'application/json' } : {}),
      },
      body: receipt
        ? JSON.stringify({
            product: receipt.product,
            token: receipt.token,
            integrityToken,
          })
        : undefined,
      signal: controller.signal,
      credentials: 'omit',
      redirect: 'error',
    });
    if (response.status === 412) throw Error('INTEGRITY');
    if (!response.ok) throw Error(response.status === 403 ? 'OWNER' : 'VERIFY');
    const next = parseAccount(await response.json());
    if (
      next.accountId !== current.accountId ||
      getAccount().account?.accountId !== current.accountId
    )
      throw Error('LOGIN');
    save(
      { ...next, subject: current.subject, verifiedAt: Date.now() },
      receipt && next.plan === 'premium' ? completion : undefined,
    );
    return next;
  } finally {
    clearTimeout(timeout);
  }
}
function save(account: CachedAccount | null, completion?: PremiumCompletion) {
  if (account) account = { ...account, clock: accountClock() };
  Secure.setItem(key, account ? JSON.stringify(account) : '', {
    keychainAccessible: Secure.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  publishAccount({ account, ...(completion ? { completion } : {}) });
}
export function restoreAccount() {
  if (!configured) return;
  try {
    const raw = Secure.getItem(key);
    if (!raw) return;
    const cached = JSON.parse(raw);
    if (
      typeof cached.subject === 'string' &&
      Number.isSafeInteger(cached.verifiedAt)
    )
      publishAccount({
        account: {
          ...parseAccount(cached),
          subject: cached.subject,
          verifiedAt: cached.verifiedAt,
          clock: cached.clock?.boot === 'session' ? undefined : cached.clock,
        },
      });
  } catch {
    publishAccount({ account: null });
  }
}
// Start waking the service only after the user chooses Google sign-in.
// No Google token, cookies or ledger data accompany this request.
function warmServer() {
  if (!endpoint) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  void fetch(endpoint, {
    credentials: 'omit',
    redirect: 'error',
    signal: controller.signal,
  })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
  return () => controller.abort();
}

async function request(
  method: string,
  idToken: string,
  abort: AbortController,
  refreshPlan: boolean,
) {
  if (!endpoint) throw Error('Missing API');
  // Render Free can take about a minute to wake after idle periods.
  const timeout = setTimeout(() => abort.abort(), 90_000);
  try {
    const response = await fetch(
      endpoint + (refreshPlan ? '?refreshPlan=true' : ''),
      {
        method,
        headers: { Authorization: 'Bearer ' + idToken },
        signal: abort.signal,
        redirect: 'error',
        credentials: 'omit',
      },
    );
    if (
      response.status === 401 ||
      response.status === 403 ||
      response.status === 404
    )
      return null;
    if (!response.ok) throw Error('Service error');
    if (method === 'DELETE') return true;
    return parseAccount(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

let active: AbortController | undefined;
export async function manageAccount(command: AccountCommand) {
  const { account, operation } = getAccount();
  if (getAccount().demo || getAccount().demoPending) return;
  const login = command === 'login';
  const silent = command === 'sync';
  if (!configured || Boolean(account) === login) return;
  if (operation && (operation !== 'sync' || silent)) return;
  // Manual actions supersede a background refresh, even during a cold start.
  active?.abort();
  const controller = new AbortController();
  active = controller;
  publishAccount({
    operation: command,
    loginStage: 'starting',
    message: '',
    ...(!silent && { notice: null }),
  });
  const startedAt = Date.now();
  const stopWarmup = login ? warmServer() : undefined;
  const verifying = login
    ? setTimeout(() => publishAccount({ loginStage: 'verifying' }), 3000)
    : undefined;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  function report(text: string) {
    publishAccount(
      login ? { notice: { text, success: false } } : { message: text },
    );
  }
  try {
    const client = await google();
    if (active !== controller) return;
    if (command === 'logout') {
      save(null);
      await client.signOut();
      return;
    }
    if (login && Platform.OS === 'android') await client.hasPlayServices();
    const result = login
      ? await client.signIn()
      : await client.signInSilently();
    if (active !== controller) return;
    if (result.type !== 'success') {
      if (!login) {
        save(null);
        publishAccount({ message: 'Vui lòng đăng nhập lại.' });
      }
      return;
    }
    const { idToken, user } = result.data;
    if (!idToken || !user.id || (!login && account?.subject !== user.id)) {
      save(null);
      report('Tài khoản đã thay đổi. Vui lòng đăng nhập lại.');
      return;
    }
    const method = login ? 'POST' : command === 'delete' ? 'DELETE' : 'GET';
    if (login) {
      waiting = setTimeout(
        () => {
          clearTimeout(verifying);
          publishAccount({ loginStage: 'waiting' });
        },
        Math.max(0, 10_000 - (Date.now() - startedAt)),
      );
    }
    const reply = await request(
      method,
      idToken,
      controller,
      command === 'refresh',
    );
    if (active !== controller) return;
    if (reply === null) {
      save(null);
      report('Không xác minh được tài khoản. Vui lòng đăng nhập lại.');
      return;
    }
    if (reply === true) {
      save(null);
      await client.revokeAccess().catch(() => client.signOut().catch(() => {}));
      publishAccount({
        message: 'Đã xóa tài khoản Nhịp Ví. Sổ trên máy vẫn được giữ.',
      });
      return;
    }
    save({ ...reply, subject: user.id, verifiedAt: Date.now() });
    if (login)
      publishAccount({
        notice: { text: 'Đăng nhập thành công', success: true },
      });
  } catch {
    if (active !== controller || silent) return;
    report(
      command === 'delete'
        ? 'Chưa xác nhận được việc xóa tài khoản. Hãy kiểm tra kết nối và thử lại.'
        : 'Chưa thể kết nối tài khoản. Bạn vẫn có thể dùng sổ trên máy.',
    );
  } finally {
    stopWarmup?.();
    clearTimeout(verifying);
    clearTimeout(waiting);
    if (active === controller) {
      active = undefined;
      publishAccount({ operation: null, loginStage: 'starting' });
    }
  }
}

export function checkAccount() {
  const { account, premium } = getAccount();
  const active = hasPremium();
  if (premium !== active) publishAccount({});
  if (
    account &&
    (elapsedSinceCheck(account, accountClock()) >= 3600000 ||
      (!active && account.plan === 'premium'))
  )
    void manageAccount('sync');
}

export async function startDemo(input: string) {
  const state = getAccount();
  if (
    !configured ||
    !endpoint ||
    state.operation ||
    state.account ||
    state.demoPending ||
    state.demo
  )
    return;
  const { code, error } = parseDemoCode(input);
  if (!code) return error;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  publishAccount({ demoPending: true, message: '', notice: null });
  try {
    const response = await fetch(endpoint.slice(0, -3) + '/demo', {
      method: 'POST',
      headers: { Authorization: 'Demo ' + code },
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal,
    });
    if (response.status === 429)
      return 'Bạn đã thử nhiều lần. Vui lòng chờ một phút.';
    if (response.status === 401)
      return 'Mã Demo không đúng. Vui lòng kiểm tra lại.';
    if (!response.ok) return 'Chưa mở được phiên Demo. Vui lòng thử lại sau.';
    const demo = demoSession(await response.json(), accountClock());
    if (!getAccount().account)
      publishAccount({
        demo,
        notice: { text: 'Đã mở Premium Demo', success: true },
      });
  } catch {
    return 'Không thể xác minh mã Demo. Kiểm tra mạng và thử lại.';
  } finally {
    clearTimeout(timer);
    publishAccount({ demoPending: false });
  }
}
