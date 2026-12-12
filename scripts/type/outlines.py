"""Rebuild the outlined Newsreader alphabet from Darky-Kit/fonts with fontTools[woff]."""
import json
import sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.varLib.instancer import instantiateVariableFont

def alphabet(style, weight, size, chars):
    font = TTFont(Path(sys.argv[1]) / f"newsreader-{style}.woff2")
    instantiateVariableFont(font, {"wght": weight, "opsz": size}, inplace=True)
    glyphs = font.getGlyphSet()
    cmap = font.getBestCmap()
    letters = {}
    for c in sorted(set(chars)):
        glyph = glyphs[cmap[ord(c)]]
        pen = SVGPathPen(glyphs, ntos=lambda value: str(round(value)))
        glyph.draw(pen)
        letters[c] = [round(glyph.width), pen.getCommands()]
    return {"em": font["head"].unitsPerEm, "letters": letters}

label = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ,.+#_-·"
typefaces = {
    "display": alphabet("normal", 545, 64, "0123456789,"),
    "roman": alphabet("normal", 535, 30, label),
    "italic": alphabet("italic", 500, 23, "Contributions SinceLast weeksActive daysMerged PRsCoding hoursProgramming languageSoftware engineer0123456789"),
}
Path(__file__).with_name("newsreader.json").write_text(json.dumps(typefaces, separators=(",", ":")) + "\n")
