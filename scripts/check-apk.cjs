const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const { readdirSync } = require('node:fs');
const { blocked } = require('../plugins/withOfflineRelease');
const [apk, profile] = process.argv.slice(2);
if (!apk || !['emulator', 'production'].includes(profile))
  throw Error('Expected APK path and emulator or production');
const root = join(
  process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT,
  'build-tools',
);
const version = readdirSync(root)
  .filter((v) => /^\d+\.\d+\.\d+$/.test(v))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  .pop();
const aapt = join(
  root,
  version,
  process.platform === 'win32' ? 'aapt.exe' : 'aapt',
);
const report = execFileSync(aapt, ['dump', 'badging', apk], {
  encoding: 'utf8',
});
const pkg = report.match(/^package: name='([^']+)'/m)?.[1];
const expected =
  profile === 'production' ? 'com.nhipvi.app' : 'com.oceanfinance.smoketest';
const permissions = [
  ...report.matchAll(/^uses-permission[^:]*: name='([^']+)'/gm),
].map((m) => m[1]);
console.log(
  pkg,
  permissions.filter((p) => p.startsWith('android.permission.')),
);
if (
  pkg !== expected ||
  !permissions.includes('android.permission.INTERNET') ||
  !permissions.includes('android.permission.DETECT_SCREEN_CAPTURE') ||
  !permissions.includes('android.permission.POST_NOTIFICATIONS') ||
  report.includes('application-debuggable')
)
  throw Error('Check APK identity, notifications and debug flags');
const unexpected = permissions.filter((p) => blocked.includes(p));
if (unexpected.length)
  throw Error('Unexpected permissions: ' + unexpected.join(', '));
console.log('APK permission check passed');
