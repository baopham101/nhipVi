const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { homedir } = require('node:os');
const { join, resolve } = require('node:path');

const root = resolve(__dirname, '..');
const android = join(root, 'android');
const windows = process.platform === 'win32';
const pkg = 'com.oceanfinance.smoketest';
const env = {
  ...process.env,
  NHIP_VI_EMULATOR: '1',
  EXPO_PUBLIC_DEMO: '0',
  EXPO_NO_TELEMETRY: '1',
  NODE_ENV: 'production',
};

function run(command, args, cwd = root, capture = false) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    windowsHide: true,
    encoding: 'utf8',
    stdio: ['inherit', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (result.stdout) console.error(result.stdout);
    throw Error('Lệnh thất bại khi chạy ' + command);
  }
  return result.stdout?.trim();
}

function main() {
  const sdk =
    env.ANDROID_HOME ||
    env.ANDROID_SDK_ROOT ||
    (windows
      ? join(
          env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'),
          'Android',
          'Sdk',
        )
      : process.platform === 'darwin'
        ? join(homedir(), 'Library', 'Android', 'sdk')
        : join(homedir(), 'Android', 'Sdk'));
  const adb = join(sdk, 'platform-tools', windows ? 'adb.exe' : 'adb');
  if (!existsSync(adb))
    throw Error(
      'Không tìm thấy adb. Hãy đặt ANDROID_HOME tới thư mục Android SDK.',
    );
  env.ANDROID_HOME = sdk;
  if (windows && !env.JAVA_HOME) {
    const jbr = join(
      env.ProgramFiles || 'C:\\Program Files',
      'Android',
      'Android Studio',
      'jbr',
    );
    if (existsSync(join(jbr, 'bin', 'java.exe'))) env.JAVA_HOME = jbr;
  }
  const devices = run(adb, ['devices'], root, true)
    .split(/\r?\n/)
    .flatMap((line) => {
      const match = line.match(/^(emulator-\d+)\s+device$/);
      return match ? [match[1]] : [];
    });
  if (!devices.length)
    throw Error(
      'Hãy mở máy ảo trong Android Studio → Device Manager và đợi máy khởi động.',
    );
  const serial = env.ANDROID_SERIAL || (devices.length === 1 && devices[0]);
  if (!devices.includes(serial))
    throw Error(
      'Hãy đặt ANDROID_SERIAL cho một máy ảo đang chạy trong danh sách ' +
        devices.join(', '),
    );
  const device = (...args) => run(adb, ['-s', serial, ...args], root, true);
  const abi = device('shell', 'getprop', 'ro.product.cpu.abi');
  if (!['x86_64', 'arm64-v8a', 'x86', 'armeabi-v7a'].includes(abi))
    throw Error('Máy ảo chưa sẵn sàng hoặc kiến trúc không hỗ trợ.');
  console.log('Đang tạo bản Nhịp Ví độc lập cho', serial, abi);
  function verifyPackage() {
    const gradle = readFileSync(join(android, 'app', 'build.gradle'), 'utf8');
    if (gradle.match(/\bapplicationId\s*=?\s*['"]([^'"]+)['"]/)?.[1] !== pkg)
      throw Error(
        'Mã gói Android hiện tại không phải bản máy ảo. Đã dừng để giữ nguyên cấu hình.',
      );
  }
  if (existsSync(android)) verifyPackage();
  const manifest = join(android, 'app/src/main/AndroidManifest.xml');
  if (
    !existsSync(android) ||
    (existsSync(manifest) &&
      !readFileSync(manifest, 'utf8').includes(
        'com.google.android.gms.ads.APPLICATION_ID',
      ))
  ) {
    run(process.execPath, [
      require.resolve('expo/bin/cli'),
      'prebuild',
      '--platform',
      'android',
      '--no-install',
    ]);
  }
  verifyPackage();
  run(process.execPath, ['plugins/withOfflineRelease.js']);
  const args = [
    ':app:assembleRelease',
    '-PreactNativeArchitectures=' + abi,
    '--max-workers=3',
    '--console=plain',
  ];
  if (windows) run('cmd.exe', ['/d', '/c', 'gradlew.bat', ...args], android);
  else run('./gradlew', args, android);
  const apk = join(android, 'app/build/outputs/apk/release/app-release.apk');
  run(process.execPath, ['scripts/check-apk.cjs', apk, 'emulator']);
  console.log('Đang cập nhật Nhịp Ví và giữ nguyên sổ trên máy ảo…');
  const installed = device('install', '-r', apk);
  if (!installed.includes('Success')) throw Error(installed);
  const started = device(
    'shell',
    'am',
    'start',
    '-W',
    '-n',
    pkg + '/.MainActivity',
  );
  if (!started.includes('Status: ok')) throw Error(started);
  console.log('Đã mở Nhịp Ví trên', serial);
}
try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
