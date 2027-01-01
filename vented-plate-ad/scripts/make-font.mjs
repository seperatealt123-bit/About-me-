// Luckiest Guy (Apache 2.0) -> three.js "typeface" outlines for the 3D lettering.
import { readFileSync, writeFileSync } from "node:fs";
import * as ot from "opentype.js";

const parse = ot.parse ?? ot.default.parse;
const b = readFileSync("node_modules/@expo-google-fonts/luckiest-guy/400Regular/LuckiestGuy_400Regular.ttf");
const font = parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const keep = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;!?$%&'\"()[]-+/";
const n = Math.round;
const glyphs = {};
// The thick outline eats the gaps, so open up letters a little and word spaces a lot.
const advance = (ch, w) => n(ch === " " ? w * 1.7 : w + font.unitsPerEm * 0.025);
for (const ch of keep) {
  const g = font.charToGlyph(ch);
  if (ch !== " " && !g.index) { console.warn("missing glyph", ch); continue; }
  const o = g.path.commands.map((c) =>
    c.type === "M" ? `m ${n(c.x)} ${n(c.y)}`
      : c.type === "L" ? `l ${n(c.x)} ${n(c.y)}`
        : c.type === "Q" ? `q ${n(c.x)} ${n(c.y)} ${n(c.x1)} ${n(c.y1)}`
          : c.type === "C" ? `b ${n(c.x)} ${n(c.y)} ${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)}` : "").filter(Boolean).join(" ");
  glyphs[ch] = { ha: advance(ch, g.advanceWidth), x_min: 0, x_max: n(g.advanceWidth), o };
}
writeFileSync("src/three/font.json", JSON.stringify({
  glyphs, familyName: "Luckiest Guy", resolution: font.unitsPerEm,
  ascender: font.ascender, descender: font.descender, underlinePosition: 0, underlineThickness: 0,
  boundingBox: { xMin: 0, xMax: font.unitsPerEm, yMin: font.descender, yMax: font.ascender },
}));
console.log(Object.keys(glyphs).join(""));
