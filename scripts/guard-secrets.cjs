const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function git(...args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}
const blockedName =
  /(^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|_netrc|\.git-credentials|\.pypirc|(?:local|key|keystore)\.properties|id_(?:rsa|ed25519|ecdsa|dsa).*|GoogleService-Info\.plist|(?:google-services|credentials|.*firebase-adminsdk.*|service[-_]account.*|.*backup.*)\.json)$/i;
const blockedDir =
  /(^|\/)(?:\.aws|\.ssh|\.secrets|backups|ocean-receipts|receipts)\//i;
const blockedExt =
  /\.(?:pem|key|jks|keystore|der|p12|p8|pfx|pkcs12|kdbx|mobileprovision|provisionprofile|har|tfstate.*|db(?:-.*)?|sqlite.*|sql|bak|csv|xlsx?|apk|aab|ipa|zip|rar|7z|tar|gz|secret)$/i;
const reviewedZip = 'docs/google-play/nhip-vi-vi.zip';
const inspected = new Set();
function inspect(records) {
  for (const record of records.split('\0')) {
    if (!record) continue;
    const split = record.indexOf('\t');
    const file = record.slice(split + 1);
    const header = record.slice(0, split).split(' ');
    const oid = header[1] === 'blob' ? header[2] : header[1];
    if (
      blockedName.test(file) ||
      blockedDir.test(file) ||
      (blockedExt.test(file) && file !== reviewedZip)
    ) {
      throw Error(
        'Tệp nhạy cảm hoặc tệp nén chưa duyệt. Kiểm tra danh sách tệp Git.',
      );
    }
    if (
      file === reviewedZip &&
      oid !== '80f6d283386f35c1a3a1c53abc139392585f9bd8'
    )
      throw Error(
        'Cần kiểm tra nội dung gói ảnh mới trước khi cập nhật mã đối chiếu.',
      );
    if (inspected.has(oid) || header[0] === '160000') continue;
    inspected.add(oid);
  }
}
function checkContents() {
  const ids = [...inspected];
  for (let i = 0; i < ids.length; i += 32) {
    const data = execFileSync('git', ['cat-file', '--batch'], {
      input: ids.slice(i, i + 32).join('\n') + '\n',
      encoding: 'latin1',
      maxBuffer: 128 * 1024 * 1024,
    });
    if (
      /SQLite format 3\x00/.test(data) ||
      /"format"\s*:\s*"ocean-finance"/.test(data) ||
      /"type"\s*:\s*"service_account"/.test(data)
    )
      throw Error('Phát hiện sổ dữ liệu hoặc thông tin tài khoản dịch vụ.');
  }
}
function run() {
  const [, , mode, ref] = process.argv;
  if (mode === 'message') return scan(['stdin'], fs.readFileSync(ref));
  const staged = mode === 'staged';
  if (staged) inspect(git('ls-files', '--stage', '-z'));
  else if (mode === 'history' && (!ref || /^[a-f0-9]{40,64}$/.test(ref))) {
    const revisions = git('rev-list', ref || '--all')
      .trim()
      .split('\n');
    for (const revision of revisions) inspect(git('ls-tree', '-rz', revision));
    scan(['stdin'], git('log', '--format=%B', ref || '--all'));
  } else throw Error('Chế độ không hợp lệ.');
  checkContents();
  scan(['git', '.', staged ? '--staged' : '--log-opts=' + (ref || '--all')]);
}
function scan(args, input) {
  const local = path.resolve(
    git('rev-parse', '--git-path', 'security-tools').trim(),
    process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks',
  );
  const result = spawnSync(
    fs.existsSync(local) ? local : 'gitleaks',
    [
      ...args,
      '--no-color',
      '--log-level=error',
      '--redact=100',
      '--max-decode-depth=3',
      '--max-archive-depth=3',
      '--no-banner',
    ],
    { input, encoding: 'utf8' },
  );
  // Some Git read errors only appear on stderr even when the scanner exits 0.
  if (result.error || result.status !== 0 || result.stderr.trim())
    throw Error(
      'Kiểm tra Gitleaks thất bại. Kiểm tra công cụ và các tệp trước khi tiếp tục.',
    );
}
try {
  run();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
