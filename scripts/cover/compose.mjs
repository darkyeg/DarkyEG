import { readFileSync, writeFileSync } from "node:fs";
import { lettering } from "../type/lettering.mjs";
import { frame } from "../tools/frame.mjs";

const path = (name) => new URL(name, import.meta.url);
const read = (name) => readFileSync(path(name), "utf8");
const shapes = (name) => read(name).replace(/^[\s\S]*?<\/title>/, "").replace(/<\/svg>\s*$/, "");
const place = ([x, y, scale], body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const write = (name, svg) => writeFileSync(path("../../" + name + ".svg"), svg);

// Keep the original position for print and reduced motion. Start the loop
// there too, and wrap only when both the cars and headlight have left view.
function journey(view) {
  const [x, , scale] = view.city;
  const start = Math.floor(-x / scale - 1290);
  const end = Math.ceil((view.size[0] - x) / scale - 720);
  const duration = (end - start) / 58;
  return `<style>
@media screen and (prefers-reduced-motion: no-preference) {
  .train { animation:crossing ${duration.toFixed(3)}s linear ${(start / 58).toFixed(3)}s infinite }
  @keyframes crossing {
    from { transform:translateX(${start}px) }
    to { transform:translateX(${end}px) }
  }
}
</style>`;
}

const layout = JSON.parse(read("layout.json"));
const letters = shapes("paper.svg");
const seal = shapes("nightflight.svg");
const city = shapes("railway.svg").replace(/<rect width="100%"[^>]+\/>/, "");
for (const [name, view] of Object.entries(layout)) {
  const [x, y, scale] = view.sun;
  // Nest the insignia inside the sun. The foreground rooftops paint over both.
  const sun = /(<g class="sun"[^>]*>\s*<g transform=")[^"]+">[\s\S]*?<\/circle>\s*<path [^>]+><\/path>/;
  if (!sun.test(city)) throw new Error("The railway illustration needs a sun group with a disc.");
  const panorama = city.replace(sun,
    `$1translate(${x} ${y}) scale(${scale})"><g id="solar-mark" stroke="none">${place(view.seal, seal)}</g>`,
  );
  const body = [
    journey(view),
    '<rect width="100%" height="100%" fill="#0c0b12"/>',
    place(view.city, panorama),
    place(view.letters, letters),
  ].join("\n");
  write(name, frame(...view.size, body, "Darky · Youssef Khalil"));
}
const type = lettering();
const subtitle = type.line("Programming language", 56, 310, 55, 435, "italic", "#0c0b12");
write("assets/oroo", frame(1600, 384, type.definitions() + shapes("oroo.svg") + subtitle, "Oroo · Programming language"));
