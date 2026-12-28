import assert from 'node:assert/strict';
import test from 'node:test';
import {
  colors,
  darkColors,
  parseMode,
  paletteFor,
} from '../src/theme/index.ts';

test('System appearance follows the device with a light fallback', () => {
  for (const value of [undefined, null, 'system', 'auto', true])
    assert.equal(parseMode(value), 'system');
  assert.equal(paletteFor('system', null), colors);
  assert.equal(paletteFor('system', 'light'), colors);
  assert.equal(paletteFor('system', 'dark'), darkColors);
});
test('Explicit themes override the OS without changing category colors', () => {
  assert.equal(paletteFor(parseMode('light'), 'dark'), colors);
  assert.equal(paletteFor(parseMode('dark'), 'light'), darkColors);
  assert.deepEqual(colors.categories, darkColors.categories);
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function checkContrast(first: string, second: string) {
  const a = luminance(first),
    b = luminance(second);
  assert.ok(
    (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5,
    first + ' / ' + second,
  );
}
for (const c of [colors, darkColors]) {
  test(
    'Text contrast on cards and buttons in ' +
      (c.dark ? 'dark' : 'light') +
      ' mode',
    () => {
      for (const text of [
        c.ink,
        c.sub,
        c.link,
        c.positive,
        c.negative,
        c.amber,
      ])
        checkContrast(text, c.card);
      for (const background of [c.action, c.selected, c.destructive])
        checkContrast(c.onAction, background);
    },
  );
}
