import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { expo } = require('../app.json');
const { blocked } = require('../plugins/withOfflineRelease.js');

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
