import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';

// Keep the real session store, replace only the native bridges in this test worker.
const bridges = new Map([
  [
    'expo',
    'export const isRunningInExpoGo = () => false; export const requireOptionalNativeModule = () => ({attest:async (...fields)=>fields.join(":"),clock:()=>({boot:process.env.TEST_BOOT ?? "boot:7",ms:1000})})',
  ],
  [
    'expo-secure-store',
    'let stored; export function setItem(key,value){stored=value} export function getItem(){return stored}',
  ],
  ['react-native', "export const Platform = { OS: 'android' }"],
  [
    '@react-native-google-signin/google-signin',
    `
    const user = {type:'success',data:{idToken:'test',user:{id:'abc'}}};
    export const GoogleSignin = {
      configure(){}, hasPlayServices(){}, signOut(){},
      signIn: () => process.env.TEST_CANCEL ? {type:'cancelled'} : user,
      signInSilently: () => user
    };
  `,
  ],
]);
registerHooks({
  resolve(name, context, next) {
    const source = bridges.get(name);
    if (source)
      return {
        shortCircuit: true,
        url: 'data:text/javascript,' + encodeURIComponent(source),
      };
    if (
      name === './accountState' ||
      name === './entitlement' ||
      name === './accountClock'
    )
      return next(name + '.ts', context);
    return next(name, context);
  },
});
process.env.EXPO_PUBLIC_DEMO = '0';
process.env.EXPO_PUBLIC_API_ORIGIN = 'https://example.invalid';
process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID =
  '123-test.apps.googleusercontent.com';
const { manageAccount, billingRequest, restoreAccount } =
  await import('../src/services/googleAccount.native.ts');
const { getAccount, publishAccount } =
  await import('../src/services/accountState.ts');
const reply = () =>
  Response.json({
    accountId: 'id',
    plan: 'free',
    premiumUntil: null,
    checkedAt: new Date().toISOString(),
  });

test('Premium confirmation needs a verified receipt and is shown once', async (t) => {
  const account = {
    subject: 'abc',
    accountId: 'id',
    plan: 'free' as const,
    premiumUntil: null,
    checkedAt: new Date().toISOString(),
    verifiedAt: Date.now(),
  };
  publishAccount({ account });
  let approved = false;
  t.mock.method(globalThis, 'fetch', async () =>
    approved
      ? Response.json({
          accountId: 'id',
          plan: 'premium',
          checkedAt: new Date().toISOString(),
          premiumUntil: new Date(Date.now() + 60000).toISOString(),
        })
      : reply(),
  );
  const receipt = { product: 'nhipvi_premium', token: 'example' };
  await billingRequest(receipt, 'purchased');
  assert.equal(getAccount().completion, null);
  approved = true;
  await billingRequest(receipt, 'purchased');
  assert.equal(getAccount().premium, true);
  assert.equal(getAccount().completion, 'purchased');
  publishAccount({ completion: null });
  await billingRequest(receipt);
  assert.equal(getAccount().completion, null);
  await billingRequest(receipt, 'restored');
  assert.equal(getAccount().completion, 'restored');
  publishAccount({ account: null });
  restoreAccount();
  assert.equal(getAccount().premium, true);
  process.env.TEST_BOOT = 'boot:8';
  try {
    restoreAccount();
    assert.equal(getAccount().account?.accountId, 'id');
    assert.equal(getAccount().premium, false);
    await billingRequest(receipt);
    assert.equal(getAccount().premium, true);
  } finally {
    delete process.env.TEST_BOOT;
  }
  publishAccount({ account: null });
  assert.equal(getAccount().completion, null);
});

test('login warms without credentials, shows stages once and clears timers', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  let finish!: (value: Response) => void;
  const calls: RequestInit[] = [];
  t.mock.method(
    globalThis,
    'fetch',
    async (_url: string, init: RequestInit) => {
      calls.push(init);
      if (!init.headers) return new Response(null, { status: 401 });
      return new Promise<Response>((resolve) => {
        finish = resolve;
      });
    },
  );
  const login = manageAccount('login');
  await manageAccount('login');
  await setImmediate();
  assert.equal(calls.length, 2);
  assert.equal(calls[0].credentials, 'omit');
  assert.equal(calls[0].headers, undefined);
  assert.equal(calls[1].method, 'POST');
  assert.equal(getAccount().loginStage, 'starting');
  t.mock.timers.tick(3000);
  assert.equal(getAccount().loginStage, 'verifying');
  t.mock.timers.tick(7000);
  assert.equal(getAccount().loginStage, 'waiting');
  finish(reply());
  await login;
  t.mock.timers.tick(100000);
  assert.equal(getAccount().operation, null);
  assert.equal(getAccount().loginStage, 'starting');
  assert.equal(getAccount().notice?.success, true);
});

test('silent refresh cannot restore the user after logout', async (t) => {
  publishAccount({
    account: {
      subject: 'abc',
      accountId: 'id',
      plan: 'free',
      premiumUntil: null,
      checkedAt: new Date().toISOString(),
      verifiedAt: Date.now(),
    },
    notice: null,
  });
  let finish!: (value: Response) => void;
  t.mock.method(
    globalThis,
    'fetch',
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  const sync = manageAccount('sync');
  await setImmediate();
  assert.equal(getAccount().operation, 'sync');
  await manageAccount('logout');
  finish(reply());
  await sync;
  assert.equal(getAccount().account, null);
  assert.equal(getAccount().notice, null);
});

test('cancelling the picker stays quiet and network errors release the button', async (t) => {
  publishAccount({ account: null, notice: null });
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('offline');
  });
  process.env.TEST_CANCEL = '1';
  await manageAccount('login');
  delete process.env.TEST_CANCEL;
  assert.equal(getAccount().notice, null);
  assert.equal(getAccount().operation, null);
  await manageAccount('login');
  assert.equal(getAccount().notice?.success, false);
  assert.equal(getAccount().operation, null);
});

test('Play proof is attached only to a configured receipt and refusal does not grant Premium', async (t) => {
  const binding = 'a'.repeat(64);
  const account = {
    subject: 'abc',
    accountId: 'id',
    billingId: binding,
    integrityProject: '123456',
    plan: 'free' as const,
    premiumUntil: null,
    checkedAt: new Date().toISOString(),
    verifiedAt: Date.now(),
  };
  publishAccount({ account });
  let body = '';
  t.mock.method(
    globalThis,
    'fetch',
    async (_url: string, init: RequestInit) => {
      body = String(init.body);
      return new Response(null, { status: 412 });
    },
  );
  const receipt = { product: 'nhipvi_premium', token: 'receipt' };
  try {
    await assert.rejects(billingRequest(receipt, 'purchased'), /INTEGRITY/);
    assert.equal(
      JSON.parse(body).integrityToken,
      '123456:' + binding + ':nhipvi_premium:receipt',
    );
    assert.equal(getAccount().premium, false);
    assert.equal(getAccount().completion, null);
    publishAccount({ account: { ...account, integrityProject: undefined } });
    await assert.rejects(billingRequest(receipt), /INTEGRITY/);
    assert.deepEqual(JSON.parse(body), receipt);
  } finally {
    publishAccount({ account: null });
  }
});
