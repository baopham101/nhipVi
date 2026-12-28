const { chromium } = require(
  require.resolve('playwright-core', {
    paths: [process.cwd(), process.cwd() + '/.expo/qa'],
  }),
);
const fs = require('node:fs'),
  path = require('node:path');
const root = path.resolve('.expo/qa/store-demo');
const server = require('node:http').createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  const file = path.resolve(root, '.' + (url === '/' ? '/index.html' : url));
  if (
    !file.startsWith(root + path.sep) ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    'Content-Type',
    {
      '.js': 'application/javascript',
      '.html': 'text/html',
      '.ttf': 'font/ttf',
    }[path.extname(file)] || 'application/octet-stream',
  );
  fs.createReadStream(file).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    const page = await browser.newPage({
      viewport: { width: 390, height: 810 },
      deviceScaleFactor: 3,
      reducedMotion: 'reduce',
      colorScheme: 'light',
    });
    page.setDefaultTimeout(4000);
    page.on('pageerror', (e) => console.log(e.message.slice(0, 300)));
    page.on('console', (msg) => {
      if (['warning', 'error'].includes(msg.type()))
        console.log(msg.text().slice(0, 150));
    });
    const out = '.expo/qa/play-captures';
    fs.mkdirSync(out, { recursive: true });
    const pause = () => page.waitForTimeout(500);
    const click = async (text) => {
      await page.getByText(text, { exact: true }).last().click();
      await pause();
    };
    const label = (text) => page.getByLabel(text, { exact: true }).last();
    const home = async () => {
      await page.goto('http://127.0.0.1:' + server.address().port);
      await page
        .getByText(/9.860.000/)
        .first()
        .waitFor();
      await page.waitForTimeout(1700);
      await page.evaluate(() => document.fonts.ready);
    };
    const snap = async (name) => {
      await page.mouse.move(0, 0);
      await pause();
      await page.screenshot({ path: path.join(out, name + '.png') });
      console.log(name);
    };
    async function captureEntry() {
      await home();
      // Match a fresh ledger by hiding the demo-only parent and its child.
      await click('Tiện ích');
      await page.getByText('Quản lý danh mục', { exact: true }).first().click();
      await click('Cá nhân');
      await click('Ẩn danh mục');
      await click('Xác nhận ẩn');
      await label('Quay lại').click();
      await pause();
      await click('Tổng quan');
      await click('Thêm');
      await label('Số tiền').fill('85000');
      await label('Số tiền').blur();
      await click('Tất cả');
      await page
        .getByText('Danh mục chi tiêu', { exact: true })
        .last()
        .waitFor();
      await page
        .getByText('Cá nhân', { exact: true })
        .last()
        .waitFor({ state: 'hidden' });
      await snap('entry');
    }
    if (process.argv.includes('--entry')) {
      await captureEntry();
      return;
    }
    await home();
    await snap('dashboard');
    await click('Xem tất cả');
    await snap('budget');
    await home();
    await click('Lịch');
    await snap('calendar');
    await click('Báo cáo');
    await snap('reports');
    await click('Tiện ích');
    await label('Cài đặt kỳ lương').click();
    await pause();
    await snap('cycle');
    await captureEntry();
    await home();
    await click('Tiện ích');
    await click('Quản lý ví');
    await snap('wallets');
    await home();
    await click('Tiện ích');
    await click('Giao dịch định kỳ');
    for (const [name, amount] of [
      ['Tiền điện', '420000'],
      ['Điện thoại', '120000'],
    ]) {
      await click('＋ Thêm lịch định kỳ');
      await label('Số tiền').fill(amount);
      await click('Tất cả');
      await click('Hóa đơn');
      await label('Tên khoản định kỳ').fill(name);
      await click('Lưu lịch');
      await page.getByText(name, { exact: true }).last().waitFor();
    }
    await snap('recurring');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.close();
  }
});
