const fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require(
  require.resolve('playwright-core', {
    paths: [process.cwd(), path.resolve('.expo/qa')],
  }),
);
const { PNG } = require('pngjs');
const root = 'docs/google-play',
  dest = root + '/vi';
fs.mkdirSync(dest, { recursive: true });
const asset = (f) =>
  'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const font = (weight) =>
  '@font-face{font-family:Be;font-weight:' +
  weight +
  ';src:url(data:font/ttf;base64,' +
  fs
    .readFileSync(
      'node_modules/@expo-google-fonts/be-vietnam-pro/' +
        weight +
        'Bold/BeVietnamPro_' +
        weight +
        'Bold.ttf',
    )
    .toString('base64') +
  ')}';
const css =
  font(700) +
  '*{box-sizing:border-box}body{margin:0;font:700 24px Be;background:#eef7ff;color:#072f65;overflow:hidden}img{display:block}svg{display:block}';
const series = [
  ['dashboard', 'Tổng quan', 'thu chi theo kỳ'],
  ['cycle', 'Chọn ngày', 'bắt đầu kỳ lương'],
  ['entry', 'Phân loại', 'từng khoản chi'],
  ['calendar', 'Xem thu chi', 'theo từng ngày'],
  ['budget', 'Theo dõi', 'ngân sách còn lại'],
  ['reports', 'So sánh', 'các kỳ lương'],
  ['wallets', 'Nhiều ví,', 'một nơi quản lý'],
  ['recurring', 'Nhắc lịch', 'thanh toán'],
];
const boat = `<g><path fill="#ffbb36" d="M60 1v19L32 10Z"/><path fill="#fcfeff" d="M58 22L5 98H58Z M65 37L110 98H65Z"/><path fill="#b1e8ff" d="M65 37L78 98H65Z M58 22L39 98H58Z"/><path fill="white" d="M0 104H121L95 124H23Z"/><path fill="#abe7f7" d="M0 104H121L112 111H8Z"/></g>`;
const birds = `<g stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"><path d="M0 21Q14 19 22 31Q29 18 44 19M45 3Q55 2 61 10Q68 0 77 2"/></g>`;
const waves = `<path d="M-20 345 C270 488 545 342 748 316 S1036 259 1090 189V510H-20" fill="#66e7d7"/>
<path d="M-20 320 C316 520 624 257 1090 356V510H-20" fill="#0ebdbb"/>
<path d="M-20 363 C384 576 663 277 1090 301V510H-20" fill="#067bbc"/>
<path d="M-20 395 C333 503 640 305 1090 412V510H-20" fill="#04539f"/>
<path d="M-20 428 C402 547 637 402 1090 371V510H-20" fill="#003f89"/>`;
const banner = `<svg viewBox="0 0 1024 500"><defs>
<linearGradient id="sky" x2="1" y2=".55"><stop stop-color="#002c78"/><stop offset=".53" stop-color="#005db6"/><stop offset="1" stop-color="#00a4c6"/></linearGradient>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffeb9d"/><stop offset="1" stop-color="#ffaf3b"/></linearGradient></defs>
<rect width="1024" height="500" fill="url(#sky)"/>
<g transform="translate(810,200)"><circle r="188" fill="#dbffff" opacity=".08"/><circle r="145" fill="#dfffff" opacity=".13"/><circle r="107" fill="url(#sun)"/></g>
<g transform="translate(516 103) scale(.78)">${birds}</g>
<g transform="translate(140 112)"><path d="M0 10H9L16 0L26 22L34 10H44" stroke="#63f3da" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none"/><text x="57" y="20" font-size="26" fill="#fff">Nhịp Ví</text></g>
<g font-size="64" letter-spacing="-2.4"><text x="136" y="222" fill="#fff">Chi tiêu theo</text><text x="136" y="299" fill="#8dfce1">kỳ lương</text></g>
<g transform="translate(604 141) rotate(-9 100 100)">
<rect x="5" y="9" width="201" height="202" rx="29" fill="#063e81"/>
<rect width="201" height="202" rx="29" fill="#f7fcff"/>
<path d="M0 55V29Q0 0 29 0H172Q201 0 201 29V55Z" fill="#02c7bb"/>
<g stroke-linecap="round" stroke-width="14"><path d="M49 -9V22M152 -9V22" stroke="#005099"/><path d="M46 -11V18M149 -11V18" stroke="#f3ffff"/></g>
<text x="100" y="163" text-anchor="middle" font-size="108" letter-spacing="-6" fill="#004c9c">25</text>
</g>
${waves}<g transform="translate(777 226) scale(.95)">${boat}</g>
<g fill="none" stroke="#acfff8" stroke-width="3" opacity=".72" stroke-linecap="round"><path d="M774 349h34m13 0h12m-152 38h69m14 0h8m-430 56h42"/></g></svg>`;
function poster([name, first, last], index) {
  const alt = index % 2 === 1;
  return `<style>
 body{background:linear-gradient(155deg,${alt ? '#e6fff8,#a7ebec 64%,#2bbdc5' : '#edf8ff,#a3d8ff 58%,#0085dc'});}
 h1{margin:0;text-align:center;position:absolute;top:60px;left:0;width:100%;font:700 85px/1.12 Be;letter-spacing:-3.6px;color:#073567}
 span{display:block;color:${alt ? '#007371' : '#005cbb'};font-size:${last.length > 20 ? 69 : 85}px}
 .screen{position:absolute;width:754px;left:163px;top:310px;background:white;border:10px solid white;border-radius:63px;overflow:hidden;box-shadow:0 35px 68px #0030664a,0 4px 14px #00325c17;}
 .screen img{width:100%}
 </style>
 <svg width="1080" height="1920" viewBox="0 0 1080 1920">
 <g transform="translate(${alt ? 50 : 1030},660)"><circle r="310" fill="white" opacity=".13"/><circle r="230" fill="white" opacity=".22"/><circle r="145" fill="#ffe18e"/></g>
 <g transform="translate(${alt ? 939 : 43},400) scale(1.26)">${birds}</g>
 <g transform="translate(0,905) scale(1.06,2.06)">${waves}</g>
 <g transform="translate(${alt ? 18 : 931},1560) scale(1.03)">${boat}</g>
 </svg>
 <h1>${first}<span>${last}</span></h1>
 <div class="screen"><img src="${asset('.expo/qa/play-captures/' + name + '.png')}"></div>`;
}
async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    async function render(file, w, h, body, alpha = false) {
      if (
        process.argv.includes('--entry') &&
        !/\/(03-entry|preview)\.png$/.test(file)
      )
        return;
      await page.setViewportSize({ width: w, height: h });
      await page.setContent(
        '<meta charset="utf-8"><style>' + css + '</style>' + body,
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      const raw = PNG.sync.read(await page.screenshot());
      const buffer = PNG.sync.write(raw, { colorType: alpha ? 6 : 2 });
      if (
        buffer.readUInt32BE(16) !== w ||
        buffer.readUInt32BE(20) !== h ||
        buffer[25] !== (alpha ? 6 : 2) ||
        buffer.length > (alpha ? 1024 : 8192) * 1024
      )
        throw Error(file);
      fs.writeFileSync(file, buffer);
    }
    const bannerFile = dest + '/feature.png',
      iconFile = dest + '/icon.png';
    await render(bannerFile, 1024, 500, banner);
    await render(
      iconFile,
      512,
      512,
      '<img width="512" height="512" src="' +
        asset('src/assets/app-icon.png') +
        '">',
      true,
    );
    let cards = '';
    for (const [i, item] of series.entries()) {
      const f = dest + '/0' + (i + 1) + '-' + item[0] + '.png';
      await render(f, 1080, 1920, poster(item, i));
      cards += '<img width="270" src="' + asset(f) + '">';
    }
    await render(
      root + '/preview.png',
      1200,
      1372,
      `<style>body{padding:42px;background:#f2f7fb}header,main{display:flex;align-items:center;justify-content:space-between}header{padding:0 44px 34px}main{flex-wrap:wrap;row-gap:15px}main img,header img{border-radius:16px}aside{text-align:center;font-size:36px}aside img{margin:0 auto 12px;border-radius:40px}</style><header><aside><img width="162" src="${asset(iconFile)}">Nhịp Ví</aside><img width="600" src="${asset(bannerFile)}"></header><main>${cards}</main>`,
    );
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
