// news-image-20261206 — "The World in One Day"
// A newspaper front page summing up Sunday 6 December 2026 in one image.
// Drawn entirely in code: own PNG encoder, own 5x7 bitmap font, own pictograms.
// Node 22 standard library only. Deterministic: no time, no randomness, no network.
import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---- palette (restrained: paper, ink, one red, one blue) ----
type RGB = [number, number, number];
const PAPER: RGB = [248, 244, 233];
const PANEL: RGB = [255, 253, 246];
const INK: RGB = [22, 22, 26];
const RED: RGB = [176, 32, 32];
const BLUE: RGB = [26, 66, 138];
const GREY: RGB = [128, 124, 114];
const LIGHT: RGB = [226, 220, 205];
const SKY: RGB = [205, 220, 232];
const SEA: RGB = [64, 110, 168];
const ORANGE: RGB = [224, 110, 28];
const FLAME: RGB = [240, 178, 32];
const BROWN: RGB = [122, 96, 66];
const GREEN: RGB = [58, 104, 66];

// ---- canvas ----
const px = new Uint8Array(W * H * 3);
function fillAll(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
    }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const dx = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -dx; x <= dx; x++) setPx(cx + x, cy + y, c);
  }
}
// Filled triangle via scanline edge walk.
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.max(0, Math.floor(Math.min(...xs)));
      const b = Math.min(W - 1, Math.ceil(Math.max(...xs)));
      for (let x = a; x <= b; x++) setPx(x, y, c);
    }
  }
}
// Bresenham line with square thickness.
function drawLine(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  const half = Math.floor(t / 2);
  for (;;) {
    fillRect(x - half, y - half, t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

// ---- 5x7 bitmap font (written by hand) ----
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", "..##.", "..#..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", "..#..", ".#..."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", "#..#.", "#..#."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "'": ["..#..", "..#..", "..#..", ".....", ".....", ".....", "....."],
};
const BLANK = [".....", ".....", ".....", ".....", ".....", ".....", "....."];

function drawChar(x: number, y: number, ch: string, s: number, c: RGB): void {
  const g = GLYPHS[ch] ?? BLANK;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "#") fillRect(x + col * s, y + r * s, s, s, c);
    }
  }
}
function textWidth(t: string, s: number): number {
  return t.length === 0 ? 0 : t.length * 6 * s - s;
}
function drawText(x: number, y: number, t: string, s: number, c: RGB): void {
  const up = t.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    drawChar(x + i * 6 * s, y, up[i], s, c);
  }
}
function drawTextCentered(cx: number, y: number, t: string, s: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(t, s) / 2), y, t, s, c);
}
// Greedy word wrap into lines no wider than maxW px at scale s.
function wrapText(t: string, s: number, maxW: number): string[] {
  const words = t.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur === "" ? w : cur + " " + w;
    if (textWidth(next, s) <= maxW) {
      cur = next;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---- pictograms (each drawn inside a 150x150 box at bx,by) ----
function picCourthouse(bx: number, by: number): void {
  fillRect(bx, by, 150, 150, LIGHT);
  // pediment
  fillTriangle(bx + 15, by + 38, bx + 135, by + 38, bx + 75, by + 14, INK);
  fillRect(bx + 15, by + 38, 120, 8, INK);
  // columns
  for (const cx of [28, 57, 86, 115]) {
    fillRect(bx + cx, by + 50, 10, 62, INK);
  }
  // door
  fillRect(bx + 65, by + 82, 20, 30, RED);
  // steps
  fillRect(bx + 15, by + 112, 120, 7, INK);
  fillRect(bx + 8, by + 119, 134, 7, INK);
  fillRect(bx + 2, by + 126, 146, 7, GREY);
  // small flag on top
  drawLine(bx + 75, by + 4, bx + 75, by + 14, 2, INK);
  fillRect(bx + 75, by + 4, 16, 9, RED);
}
function picTunnelFire(bx: number, by: number): void {
  fillRect(bx, by, 150, 150, LIGHT);
  // tunnel mouth: dark arch
  fillRect(bx + 25, by + 45, 100, 75, INK);
  fillCircle(bx + 75, by + 45, 50, INK);
  fillRect(bx + 25, by + 40, 100, 10, INK);
  // road
  fillRect(bx + 25, by + 104, 100, 16, GREY);
  fillRect(bx + 45, by + 111, 14, 3, PAPER);
  fillRect(bx + 68, by + 111, 14, 3, PAPER);
  fillRect(bx + 91, by + 111, 14, 3, PAPER);
  // flames inside the tunnel
  fillTriangle(bx + 55, by + 100, bx + 70, by + 100, bx + 62, by + 62, ORANGE);
  fillTriangle(bx + 72, by + 100, bx + 92, by + 100, bx + 84, by + 56, RED);
  fillTriangle(bx + 88, by + 100, bx + 102, by + 100, bx + 96, by + 76, FLAME);
  fillTriangle(bx + 62, by + 100, bx + 78, by + 100, bx + 70, by + 82, FLAME);
  // smoke
  fillCircle(bx + 62, by + 44, 8, GREY);
  fillCircle(bx + 84, by + 38, 10, GREY);
}
function picMine(bx: number, by: number): void {
  fillRect(bx, by, 150, 150, LIGHT);
  // mountain
  fillTriangle(bx + 8, by + 130, bx + 75, by + 18, bx + 142, by + 130, BROWN);
  fillTriangle(bx + 55, by + 52, bx + 75, by + 18, bx + 95, by + 52, PAPER);
  // mine entrance: dark arch
  fillRect(bx + 58, by + 96, 34, 34, INK);
  fillCircle(bx + 75, by + 96, 17, INK);
  fillRect(bx + 58, by + 92, 34, 8, INK);
  // support beams
  fillRect(bx + 62, by + 100, 4, 30, BROWN);
  fillRect(bx + 84, by + 100, 4, 30, BROWN);
  // rocks
  fillCircle(bx + 22, by + 132, 7, GREY);
  fillCircle(bx + 128, by + 134, 6, GREY);
  fillCircle(bx + 110, by + 128, 5, GREY);
  // warning sign
  fillRect(bx + 106, by + 94, 26, 20, FLAME);
  drawText(bx + 114, by + 97, "!", 2, INK);
}
function picGulf(bx: number, by: number): void {
  fillRect(bx, by, 150, 150, SKY);
  // sun
  fillCircle(bx + 122, by + 26, 14, FLAME);
  // sea
  fillRect(bx, by + 92, 150, 58, SEA);
  drawLine(bx + 8, by + 106, bx + 60, by + 106, 3, PANEL);
  drawLine(bx + 84, by + 118, bx + 142, by + 118, 3, PANEL);
  drawLine(bx + 8, by + 132, bx + 70, by + 132, 3, PANEL);
  // jet silhouette over the sea
  fillTriangle(bx + 28, by + 66, bx + 108, by + 66, bx + 122, by + 58, INK);
  fillTriangle(bx + 108, by + 66, bx + 122, by + 58, bx + 122, by + 72, INK);
  fillTriangle(bx + 58, by + 66, bx + 82, by + 66, bx + 62, by + 84, INK);
  fillTriangle(bx + 92, by + 66, bx + 104, by + 66, bx + 98, by + 80, INK);
  fillRect(bx + 30, by + 62, 78, 7, INK);
  // missile streak hint
  drawLine(bx + 14, by + 40, bx + 44, by + 52, 2, RED);
  drawLine(bx + 22, by + 32, bx + 48, by + 44, 2, RED);
}
function picSoldier(bx: number, by: number): void {
  fillRect(bx, by, 150, 150, LIGHT);
  // ground line
  fillRect(bx + 12, by + 132, 126, 4, GREY);
  // soldier silhouette
  fillCircle(bx + 66, by + 42, 14, INK); // head
  fillRect(bx + 48, by + 30, 36, 10, INK); // helmet brim
  fillRect(bx + 52, by + 56, 28, 44, INK); // torso
  fillRect(bx + 54, by + 100, 10, 32, INK); // leg
  fillRect(bx + 68, by + 100, 10, 32, INK); // leg
  // rifle held diagonally
  drawLine(bx + 88, by + 52, bx + 118, by + 104, 5, INK);
  drawLine(bx + 96, by + 58, bx + 106, by + 58, 3, INK);
  // rising bars, top right: the mounting toll
  fillRect(bx + 106, by + 34, 8, 10, RED);
  fillRect(bx + 117, by + 27, 8, 17, RED);
  fillRect(bx + 128, by + 20, 8, 24, RED);
  fillRect(bx + 104, by + 44, 34, 2, RED);
}
function picCapitol(bx: number, by: number): void {
  fillRect(bx, by, 150, 150, LIGHT);
  // flag pole + flag
  drawLine(bx + 75, by + 8, bx + 75, by + 34, 2, INK);
  fillRect(bx + 75, by + 8, 18, 10, RED);
  // dome
  fillCircle(bx + 75, by + 52, 26, BLUE);
  fillRect(bx + 49, by + 52, 52, 10, BLUE);
  fillRect(bx + 70, by + 24, 10, 10, BLUE);
  // base building
  fillRect(bx + 30, by + 62, 90, 56, INK);
  // columns (paper gaps)
  for (const cx of [38, 55, 72, 89, 106]) {
    fillRect(bx + cx, by + 66, 7, 48, PAPER);
  }
  // steps
  fillRect(bx + 24, by + 118, 102, 7, INK);
  fillRect(bx + 18, by + 125, 114, 7, GREY);
}

// ---- stories: tag, headline, caption, pictogram ----
interface Story {
  tag: string;
  headline: string;
  caption: string;
  pic: (bx: number, by: number) => void;
}
const STORIES: Story[] = [
  {
    tag: "USA",
    headline: "EXECUTED AT FORT HOOD",
    caption:
      "Ex-Army Maj. Nidal Hasan, who killed 13 in 2009, shot by firing squad. The Supreme Court refused a last halt.",
    pic: picCourthouse,
  },
  {
    tag: "CHINA",
    headline: "26 DIE IN TUNNEL FIRE",
    caption:
      "A lorry fire in a Guangdong expressway tunnel kills 26 people in China.",
    pic: picTunnelFire,
  },
  {
    tag: "PAKISTAN",
    headline: "ATTACK AT REKO DIQ MINE",
    caption:
      "Militants hit the Reko Diq mine in Balochistan: 8 killed, about 30 staff taken hostage. The army moves in.",
    pic: picMine,
  },
  {
    tag: "GULF",
    headline: "GULF TENSIONS RISE",
    caption:
      "Houthis threaten Riyadh and Aramco; Iran warns it can hit US bases. A US F-16 fell near Hormuz, pilot safe.",
    pic: picGulf,
  },
  {
    tag: "UKRAINE",
    headline: "600,000 RUSSIAN DEAD",
    caption:
      "UK spy chief: more than 600,000 Russian troops have been killed in the Ukraine war.",
    pic: picSoldier,
  },
  {
    tag: "USA",
    headline: "WALTZ TO PRESS PODIUM",
    caption:
      "Trump names Mike Waltz press secretary from 1 January. Ex-adviser John Bolton is jailed for 6 months.",
    pic: picCapitol,
  },
];

// ---- compose the front page ----
function drawPanel(x: number, y: number, w: number, h: number, s: Story): void {
  fillRect(x, y, w, h, PANEL);
  // border
  fillRect(x, y, w, 3, INK);
  fillRect(x, y + h - 3, w, 3, INK);
  fillRect(x, y, 3, h, INK);
  fillRect(x + w - 3, y, 3, h, INK);
  // region tag
  drawText(x + 16, y + 13, s.tag, 2, RED);
  // headline (wrapped, scale 3)
  const headLines = wrapText(s.headline, 3, w - 32);
  let hy = y + 36;
  for (const ln of headLines) {
    drawText(x + 16, hy, ln, 3, INK);
    hy += 26;
  }
  // rule under headline
  fillRect(x + 16, y + 66, w - 32, 2, GREY);
  // pictogram box
  const picX = x + 16;
  const picY = y + 78;
  s.pic(picX, picY);
  fillRect(picX, picY, 150, 3, INK);
  fillRect(picX, picY + 147, 150, 3, INK);
  fillRect(picX, picY, 3, 150, INK);
  fillRect(picX + 147, picY, 3, 150, INK);
  // caption, wrapped at scale 2
  const capLines = wrapText(s.caption, 2, w - 16 - 166 - 16);
  let cy = y + 82;
  for (const ln of capLines) {
    drawText(x + 182, cy, ln, 2, INK);
    cy += 19;
  }
}

function compose(): void {
  fillAll(PAPER);
  // masthead
  drawTextCentered(512, 32, "THE WORLD IN ONE DAY", 7, INK);
  fillRect(28, 92, 968, 5, RED);
  fillRect(28, 101, 968, 2, INK);
  // date line
  drawTextCentered(512, 112, "SUNDAY 6 DECEMBER 2026", 4, RED);
  // kicker
  drawTextCentered(512, 152, "SIX STORIES FROM AROUND THE WORLD", 2, INK);
  // grid: 2 columns x 3 rows
  const colW = 476;
  const rowH = 261;
  const gx = [28, 520];
  const gy = [186, 461, 736];
  for (let i = 0; i < 6; i++) {
    drawPanel(gx[i % 2], gy[Math.floor(i / 2)], colW, rowH, STORIES[i]);
  }
}

// ---- minimal PNG encoder (RGB, filter 0, zlib deflate) ----
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- main ----
function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || path.join(process.cwd(), "out");
  fs.mkdirSync(outDir, { recursive: true });
  compose();
  const png = encodePNG();
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
