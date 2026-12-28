const fs = require('node:fs');
const {
  title,
  name,
  email,
  updated,
  sections,
} = require('../src/features/settings/privacy.json');
const escapeText = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const html = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(title)} · ${escapeText(name)}</title>
<style>
body{margin:0;background:#f1f7fb;color:#17344e;font:17px/1.65 system-ui,sans-serif}
main{max-width:700px;margin:auto;background:white;padding:clamp(20px,6vw,60px);border-top:6px solid #00b7a9}
h1{font-size:clamp(26px,5vw,36px);line-height:1.25;margin:12px 0}h2{font-size:21px;margin:1.6em 0 0}p{margin:6px 0}a,strong{color:#005ca8}
</style></head><body><main>
<strong>${escapeText(name)}</strong><h1>${escapeText(title)}</h1>
<p>Cập nhật ngày ${escapeText(updated)} · Android</p>
${sections.map(({ id, heading, text }) => '<h2' + (id ? ' id="' + escapeText(id) + '"' : '') + '>' + escapeText(heading) + '</h2><p>' + escapeText(text) + '</p>').join('\n')}
<a href="mailto:${escapeText(email)}">${escapeText(email)}</a>
</main></body></html>\n`;
fs.writeFileSync('docs/privacy.html', html);
