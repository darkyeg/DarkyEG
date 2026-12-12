import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const name of ['cover', 'cover-mobile']) {
  test(name + ' keeps the train off-screen when the animation wraps', () => {
    const svg = readFileSync(new URL('../../' + name + '.svg', import.meta.url), 'utf8');
    const layout = JSON.parse(readFileSync(new URL('../cover/layout.json', import.meta.url)))[name];
    const [x, , scale] = layout.city;
    const [start, end] = Array.from(svg.matchAll(/translateX\((-?\d+)px\)/g), match => Number(match[1]));
    assert.ok((start + 730 + 459 + 94) * scale + x <= 0);
    assert.ok((end + 730) * scale + x >= layout.size[0]);
    assert.match(svg, /@media screen and \(prefers-reduced-motion: no-preference\)/);
    assert.match(svg, /id="solar-mark"/);
    assert.doesNotMatch(svg, /<script|<image|href="https?:/);
  });
}
