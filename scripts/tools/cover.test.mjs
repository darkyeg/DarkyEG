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

test('the orbiting flare clears the ink and stays within the seal at every angle', () => {
  const seal = readFileSync(new URL('../cover/nightflight.svg', import.meta.url), 'utf8');
  const [, scale, cx, cy] = seal.match(/translate\(512 512\) scale\(([\d.]+)\) translate\(-(\d+) -(\d+)\)/);
  const [, rays] = seal.match(/<path class="flare" [^>]*d="([^"]+)"/);
  const vertices = [...rays.matchAll(/(\d+) (\d+)/g)];
  assert.ok(vertices.length > 0);
  for (const [, x, y] of vertices) {
    assert.ok(Math.hypot(x - cx, y - cy) * scale < 512, 'a rotating ray crosses the viewBox');
  }
  const ring = seal.slice(0, seal.indexOf('<g transform="translate(44 57)'));
  assert.ok(ring.indexOf('class="glint"') > ring.lastIndexOf('fill="#ff6448"'));
});
