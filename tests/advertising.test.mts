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
