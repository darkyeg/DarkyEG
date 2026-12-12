// SVG images in profile READMEs cannot rely on the viewer having Newsreader.
// Include only the outlines actually used, sharing glyphs between labels.
import { readFileSync } from "node:fs";
const type = JSON.parse(readFileSync(new URL("newsreader.json", import.meta.url)));

export function lettering() {
  const paths = new Map();
  function line(text, x, baseline, size, maxWidth, face = "roman", fill = "#f6efde", align = "start") {
    const { em, letters } = type[face];
    const tracking = em * (face === "display" ? -.046 : -.015);
    let advance = 0;
    const content = [...text].map(char => {
      const [width, path] = letters[char];
      const id = face[0] + char.codePointAt(0);
      if (path) paths.set(id, path);
      const use = path ? `<use href="#${id}" x="${Math.round(advance)}"/>` : "";
      advance += width + tracking;
      return use;
    }).join("");
    const width = advance - tracking;
    const scale = Math.min(size / em, maxWidth / width);
    const left = x - width * scale * (align === "middle" ? 0.5 : align === "end" ? 1 : 0);
    return `<g fill="${fill}" transform="translate(${left.toFixed(2)} ${baseline}) scale(${scale} -${scale})"><title>${text}</title>${content}</g>`;
  }
  function definitions() {
    return "<defs>" + Array.from(paths, ([id, d]) => `<path id="${id}" d="${d}"/>`).join("\n") + "</defs>";
  }
  return { line, definitions };
}
