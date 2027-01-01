import {
  liveUnits,
  mayRequestAd,
  adIssue,
  resolveConsent,
} from '../src/services/advertising.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { expo } = require('../app.json');
const { blocked, writeManifest } = require('../plugins/withOfflineRelease.js');

test('Android release suppresses duplicate native ad validator overlays', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'nhipvi-ads-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'app'));
  await writeFile(join(root, 'app/proguard-rules.pro'), '');
  await writeManifest(root);
  await writeManifest(root);
  const xml = await readFile(
    join(root, 'app/src/release/AndroidManifest.xml'),
    'utf8',
  );
  const flag = 'com.google.android.gms.ads.flag.NATIVE_AD_DEBUGGER_ENABLED';
  assert.equal(xml.split(flag).length, 2);
  assert.ok(xml.includes('android:name="' + flag + '" android:value="false"'));
});

test('internal builds use the Google sample app IDs and delay measurement', () => {
  const plugin = expo.plugins.find(
    (entry: unknown) =>
      Array.isArray(entry) && entry[0] === 'react-native-google-mobile-ads',
  );
  assert.deepEqual(plugin?.[1], {
    androidAppId: 'ca-app-pub-3940256099942544~3347511713',
    iosAppId: 'ca-app-pub-3940256099942544~1458002511',
    delayAppMeasurementInit: true,
  });
});

test('release allows network access but removes Android advertising ID permissions', () => {
  assert.ok(!blocked.includes('android.permission.INTERNET'));
  for (const permission of [
    'com.google.android.gms.permission.AD_ID',
    'android.permission.ACCESS_ADSERVICES_AD_ID',
    'android.permission.ACCESS_ADSERVICES_TOPICS',
    'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  ]) {
    assert.ok(blocked.includes(permission));
  }
});

test('public Android builds include distinct Nhịp Ví placements', (t) => {
  const configure = require('../app.config.js');
  const profiles = require('../eas.json').build;
  const before = process.env;
  t.after(() => {
    process.env = before;
  });
  process.env = { ...profiles.production.env, EAS_BUILD_PROFILE: 'production' };
  assert.deepEqual(configure({ config: expo }), expo);
  process.env = {
    ...profiles['play-public'].env,
    EAS_BUILD_PROFILE: 'play-public',
    EAS_BUILD_PLATFORM: 'android',
  };
  const app = configure({ config: expo });
  assert.equal(app.extra.adMobTestVersion, undefined);
  assert.throws(() => configure({ config: { ...expo, version: '0.3.2' } }));
  assert.throws(() =>
    configure({ config: { ...expo, extra: { adMobTestVersion: '1.0.0' } } }),
  );
  process.env.NHIP_VI_LIVE_ADS = '0';
  assert.throws(() => configure({ config: expo }));
  process.env.NHIP_VI_LIVE_ADS = '1';
  const ids = app.extra.androidNativeAds;
  assert.equal(
    app.plugins[1][1].androidAppId,
    'ca-app-pub-6727108646518405~4184597366',
  );
  assert.equal(app.plugins[1][1].delayAppMeasurementInit, true);
  assert.deepEqual(liveUnits('android', false, ids), {
    dashboard: 'ca-app-pub-6727108646518405/4230285668',
    reports: 'ca-app-pub-6727108646518405/1220978944',
  });
  assert.equal(liveUnits('android', true, ids), null);
  assert.equal(liveUnits('ios', false, ids), null);
  assert.equal(
    liveUnits('android', false, { ...ids, reports: ids.dashboard }),
    null,
  );
  assert.equal(liveUnits('android', false, undefined), null);
  for (const override of [
    { NHIP_VI_EMULATOR: '1' },
    { EXPO_PUBLIC_DEMO: '1' },
    { EAS_BUILD_PROFILE: 'production' },
    { EAS_BUILD_PLATFORM: 'ios' },
  ]) {
    process.env = {
      ...profiles['play-public'].env,
      EAS_BUILD_PROFILE: 'play-public',
      ...override,
    };
    assert.throws(() => configure({ config: expo }), /public Android/);
  }
});

test('ad request needs opt-in, focus, permission and a free account', () => {
  assert.equal(mayRequestAd(true, false, true, true), true);
  assert.equal(mayRequestAd(false, false, true, true), false);
  assert.equal(mayRequestAd(true, true, true, true), false);
  assert.equal(mayRequestAd(true, false, false, true), false);
  assert.equal(mayRequestAd(true, false, true, false), false);
});

test('AdMob Test apps uses the assigned units only for the approved Android build', (t) => {
  const configure = require('../app.config.js');
  const profiles = require('../eas.json').build;
  const before = process.env;
  t.after(() => {
    process.env = before;
  });
  process.env = {
    ...profiles['admob-test'].env,
    EAS_BUILD_PROFILE: 'admob-test',
    EAS_BUILD_PLATFORM: 'android',
  };
  assert.throws(() => configure({ config: expo }));
  const previous = {
    ...expo,
    version: '0.3.2',
    android: { ...expo.android, versionCode: 17 },
  };
  const config = configure({ config: previous });
  assert.equal(config.extra.adMobTestVersion, '0.3.2');
  assert.equal(
    config.plugins[1][1].androidAppId,
    'ca-app-pub-6727108646518405~4184597366',
  );
  assert.deepEqual(config.extra.androidNativeAds, {
    dashboard: 'ca-app-pub-6727108646518405/4230285668',
    reports: 'ca-app-pub-6727108646518405/1220978944',
  });
  assert.throws(() => configure({ config: { ...previous, version: '0.3.3' } }));
  assert.throws(() =>
    configure({
      config: {
        ...previous,
        android: { ...previous.android, versionCode: 18 },
      },
    }),
  );
  process.env.NHIP_VI_LIVE_ADS = '1';
  assert.throws(() => configure({ config: previous }));
});

test('UMP failure only permits a request when Google still allows it', async () => {
  const fail = async () => {
    throw Error('offline');
  };
  const allow = async () => ({ canRequestAds: true });
  const deny = async () => ({ canRequestAds: false });
  assert.equal((await resolveConsent(fail, allow)).canRequestAds, true);
  await assert.rejects(resolveConsent(fail, deny), /offline/);
  assert.equal((await resolveConsent(deny, allow)).canRequestAds, false);
});
test('test diagnostics distinguish network errors from unavailable inventory', () => {
  assert.notEqual(adIssue('no-fill'), adIssue('network-error'));
  assert.equal(adIssue('no-fill'), adIssue('mediation-no-fill'));
});
