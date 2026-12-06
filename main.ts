// The World in One Day — Sunday 6 December 2026
// Hand-drawn newspaper front page: 30 dated world-news stories.
// Node 22, standard library only. No network, no Date, no randomness.
// Writes entry.png (1024x1024) to MAKEFUN_OUTPUT_DIR (default /output).
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---- palette ----
type RGB = [number, number, number];
const PAPER: RGB = [247, 242, 231];
const INK: RGB = [26, 26, 26];
const RED: RGB = [185, 28, 28];
const BLUE: RGB = [30, 58, 95];
const GRAY: RGB = [122, 112, 96];
const PANEL: RGB = [240, 234, 220];
const RULE: RGB = [178, 168, 148];

// ---- canvas ----
const buf = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  buf[i * 3] = PAPER[0];
  buf[i * 3 + 1] = PAPER[1];
  buf[i * 3 + 2] = PAPER[2];
}
function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) px(i, j, c);
}
function rect(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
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
function circle(cx: number, cy: number, r: number, c: RGB): void {
  let x = r;
  let y = 0;
  let err = 0;
  while (x >= y) {
    px(cx + x, cy + y, c); px(cx + y, cy + x, c);
    px(cx - y, cy + x, c); px(cx - x, cy + y, c);
    px(cx - x, cy - y, c); px(cx - y, cy - x, c);
    px(cx + y, cy - x, c); px(cx + x, cy - y, c);
    y += 1;
    err += 1 + 2 * y;
    if (2 * (err - x) + 1 > 0) {
      x -= 1;
      err += 1 - 2 * x;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
      const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) px(x, y, c);
    }
  }
}

// ---- 5x7 bitmap font ('#' = on) ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};
function textWidth(s: string, scale: number): number {
  if (s.length === 0) return 0;
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] || FONT[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function drawTextC(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Greedy word wrap; returns lines that fit maxW at scale.
function wrap(s: string, scale: number, maxW: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur === "" ? w : cur + " " + w;
    if (textWidth(cand, scale) <= maxW || cur === "") cur = cand;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawLines(x: number, y: number, lines: string[], scale: number, c: RGB, lh: number): void {
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, scale, c));
}

// ---- PNG encoder (filter 0, zlib) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolor
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- pictograms: drawn in a 40x40 box centred on (cx, cy) ----
function icon(kind: string, cx: number, cy: number, r: number, c: RGB): void {
  const k = r / 20;
  const X = (u: number) => Math.round(cx + (u - 20) * k);
  const Y = (v: number) => Math.round(cy + (v - 20) * k);
  const L = (x0: number, y0: number, x1: number, y1: number) => line(X(x0), Y(y0), X(x1), Y(y1), c);
  const R = (x: number, y: number, w: number, h: number) => fillRect(X(x), Y(y), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), c);
  const O = (x: number, y: number, rad: number) => circle(X(x), Y(y), Math.max(1, Math.round(rad * k)), c);
  const D = (x: number, y: number, rad: number) => disc(X(x), Y(y), Math.max(1, Math.round(rad * k)), c);
  const T = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) =>
    tri(X(x0), Y(y0), X(x1), Y(y1), X(x2), Y(y2), c);
  const B = (x: number, y: number, w: number, h: number) => rect(X(x), Y(y), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), c, 1);
  switch (kind) {
    case "target":
      O(20, 20, 17); O(20, 20, 11); O(20, 20, 5);
      L(20, 1, 20, 39); L(1, 20, 39, 20);
      D(20, 20, 3); break;
    case "flame":
      T(20, 4, 8, 34, 32, 34); T(20, 16, 14, 32, 26, 32);
      R(8, 34, 24, 2); break;
    case "mine":
      T(6, 34, 20, 6, 34, 34); D(26, 14, 2); D(14, 22, 2); D(24, 26, 2);
      R(4, 34, 32, 2); break;
    case "burst":
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        L(20, 20, 20 + Math.round(17 * Math.cos(a)), 20 + Math.round(17 * Math.sin(a)));
      }
      D(20, 20, 4); break;
    case "podium":
      R(10, 26, 20, 10); R(14, 16, 12, 10); D(20, 10, 3); R(18, 13, 4, 3); break;
    case "plane":
      L(6, 26, 34, 14); L(14, 22, 22, 30); L(26, 16, 30, 24);
      D(10, 32, 1); D(16, 34, 1); D(24, 34, 1); break;
    case "screen":
      B(8, 8, 24, 18); L(20, 26, 20, 32); L(14, 32, 26, 32);
      L(22, 11, 17, 18); L(17, 18, 22, 18); L(22, 18, 18, 24); break;
    case "chart":
      L(8, 34, 8, 8); L(8, 34, 34, 34);
      L(10, 14, 18, 20); L(18, 20, 26, 16); L(26, 16, 33, 26);
      L(33, 26, 29, 26); L(33, 26, 33, 22); break;
    case "mega":
      T(8, 16, 28, 8, 28, 30); R(8, 16, 4, 12); L(12, 28, 12, 34); L(12, 34, 20, 34);
      L(31, 12, 34, 9); L(31, 20, 35, 20); L(31, 28, 34, 31); break;
    case "church":
      L(20, 4, 20, 10); L(16, 7, 24, 7);
      O(20, 16, 8); R(12, 16, 16, 18); R(17, 26, 6, 8); break;
    case "scales":
      L(20, 6, 20, 32); L(8, 10, 32, 10); L(14, 34, 26, 34);
      L(10, 10, 6, 20); L(10, 10, 14, 20); L(6, 20, 14, 20);
      L(30, 10, 26, 20); L(30, 10, 34, 20); L(26, 20, 34, 20);
      D(20, 6, 2); break;
    case "tree":
      T(20, 4, 10, 20, 30, 20); T(20, 12, 8, 28, 32, 28); R(18, 28, 4, 8); break;
    case "rain":
      O(14, 16, 6); O(22, 13, 7); O(28, 17, 5); R(9, 16, 22, 5);
      L(12, 26, 10, 34); L(20, 26, 18, 34); L(28, 26, 26, 34); break;
    case "return":
      L(6, 12, 6, 32); R(6, 12, 18, 10);
      L(34, 30, 14, 30); L(34, 30, 28, 25); L(34, 30, 28, 35); break;
    case "boat":
      L(20, 6, 20, 24); T(21, 8, 21, 22, 32, 22);
      T(8, 26, 32, 26, 28, 33); R(10, 33, 20, 2);
      L(4, 37, 10, 37); L(16, 37, 22, 37); L(28, 37, 34, 37); break;
    case "chip":
      B(12, 12, 16, 16); B(17, 17, 6, 6);
      for (let i = 0; i < 3; i++) {
        L(16 + i * 4, 6, 16 + i * 4, 12); L(16 + i * 4, 28, 16 + i * 4, 34);
        L(6, 16 + i * 4, 12, 16 + i * 4); L(28, 16 + i * 4, 34, 16 + i * 4);
      }
      break;
    case "bars":
      L(8, 34, 34, 34); R(11, 24, 5, 10); R(18, 18, 5, 16); R(25, 12, 5, 22); break;
    case "flag":
      L(10, 6, 10, 34); R(10, 8, 20, 8); L(10, 34, 20, 34); break;
    case "music":
      L(14, 10, 14, 30); L(14, 10, 26, 13); L(26, 13, 26, 30);
      D(12, 31, 3); D(24, 31, 3); break;
    case "gavel":
      L(12, 28, 28, 12); R(24, 8, 12, 6); R(8, 24, 12, 6);
      L(8, 34, 32, 34); break;
    case "factory":
      R(8, 22, 24, 12); T(8, 22, 16, 14, 24, 22); T(16, 22, 24, 14, 32, 22);
      R(28, 10, 4, 12); R(12, 26, 4, 4); R(20, 26, 4, 4); break;
    case "doc":
      B(12, 6, 16, 28); L(12, 6, 18, 6); L(28, 6, 28, 12); L(22, 6, 22, 12); L(22, 12, 28, 12);
      L(16, 18, 24, 18); L(16, 23, 24, 23); L(16, 28, 22, 28); break;
    case "ball":
      O(20, 20, 15); L(20, 20, 20, 8); L(20, 20, 32, 14); L(20, 20, 30, 30);
      L(20, 20, 10, 30); L(20, 20, 8, 14); break;
    case "game":
      B(8, 14, 24, 14); L(14, 18, 18, 18); L(16, 16, 16, 20);
      D(24, 18, 2); D(28, 22, 2); break;
    case "money":
      O(20, 20, 15); L(20, 8, 20, 32); L(14, 13, 26, 13); L(14, 13, 14, 19);
      L(14, 19, 26, 19); L(26, 19, 26, 26); L(26, 26, 14, 26); break;
    default:
      O(20, 20, 14); D(20, 20, 4);
  }
}

// ---- stories: every story carries its honest date tag ----
type Story = { region: string; date: string; head: string; cap: string; ic: string };
const GRID: Story[] = [
  { region: "CHINA", date: "6 DEC", head: "TUNNEL FIRE KILLS 26", cap: "LORRY FIRE IN A GUANGDONG EXPRESSWAY TUNNEL KILLS 26 PEOPLE.", ic: "flame" },
  { region: "PAKISTAN", date: "5 DEC", head: "MINE ATTACK 8 KILLED", cap: "MILITANTS HIT THE REKO DIQ MINE; 8 KILLED, ABOUT 30 STAFF HELD HOSTAGE.", ic: "mine" },
  { region: "UKRAINE", date: "5 DEC", head: "600,000 KILLED", cap: "UK SPY CHIEF: OVER 600,000 RUSSIAN TROOPS HAVE BEEN KILLED.", ic: "burst" },
  { region: "USA - POLITICS", date: "5 DEC", head: "WALTZ NAMED", cap: "TRUMP NAMES MIKE WALTZ PRESS SECRETARY; EX-ADVISER BOLTON JAILED 6 MONTHS.", ic: "podium" },
  { region: "CUBA", date: "4 DEC", head: "LEAFLETS IN HAVANA", cap: "SMALL PLANE DROPS LEAFLETS; CUBA CONDEMNS AIRSPACE VIOLATION.", ic: "plane" },
  { region: "GREECE", date: "5 DEC", head: "TAX SITE HACKED", cap: "CYBER-ATTACK TAKES GREECE'S TAX PORTAL OFFLINE FOR HOURS.", ic: "screen" },
  { region: "MARKETS", date: "5 DEC", head: "BITCOIN BELOW $50K", cap: "BITCOIN FALLS BELOW $50,000, FIRST TIME SINCE 2024.", ic: "chart" },
  { region: "LEBANON", date: "5 DEC", head: "HEZBOLLAH MOBILISES", cap: "QASSEM LAUNCHES A CAMPAIGN TO DEFEND THE GROUP'S EXISTENCE.", ic: "mega" },
  { region: "VATICAN", date: "3 DEC", head: "ABUSE IN ORDERS", cap: "VATICAN REPORT: MANY NUNS AND FRIARS ABUSED BY SUPERIORS.", ic: "church" },
  { region: "USA - COURTS", date: "5 DEC", head: "MANGIONE 25 YEARS", cap: "LAWYERS SEEK A 25-YEAR MAXIMUM; PROSECUTORS WANT LIFE.", ic: "scales" },
  { region: "USA", date: "6 DEC", head: "FOREST RENAMED", cap: "TRUMP RENAMES SAN BERNARDINO FOREST AFTER FILM STAR JOHN WAYNE.", ic: "tree" },
  { region: "GAZA", date: "6 DEC", head: "TENTS FLOODED", cap: "HEAVY RAIN FLOODS CAMPS HOUSING ABOUT 1.4 MILLION DISPLACED PEOPLE.", ic: "rain" },
  { region: "VENEZUELA", date: "5 DEC", head: "GONZALEZ RETURNS", cap: "EDMUNDO GONZALEZ RETURNS AFTER 27 MONTHS OF EXILE IN SPAIN.", ic: "return" },
  { region: "TUNISIA", date: "4 DEC", head: "BOAT SINKS, 23 DEAD", cap: "MIGRANT BOAT SINKS OFF TUNISIA; 23 DEAD, INCLUDING FOUR CHILDREN.", ic: "boat" },
  { region: "TECH", date: "5 DEC", head: "NVIDIA 10-Q DELAY", cap: "NVIDIA DELAYS ITS QUARTERLY FILING, CITING MATERIAL WEAKNESSES IN CONTROLS.", ic: "chip" },
  { region: "USA - ECONOMY", date: "5 DEC", head: "JOBS STALL", cap: "US LOSES 6,000 JOBS; UNEMPLOYMENT FALLS AS RETIREMENTS RESHAPE THE MARKET.", ic: "bars" },
  { region: "USA", date: "4 DEC", head: "BUFFETT BURIED", cap: "WARREN BUFFETT BURIED IN A SMALL CEREMONY, HIS SON TELLS THE AP.", ic: "flag" },
  { region: "USA", date: "4 DEC", head: "HOLIDAY PARDONED", cap: "TRUMP AWARDS A POSTHUMOUS PARDON TO SINGER BILLIE HOLIDAY.", ic: "music" },
  { region: "UK", date: "3 DEC", head: "APPLE AWARD OVERTURNED", cap: "SUPREME COURT OVERTURNS A $502M PATENT AWARD AGAINST APPLE.", ic: "gavel" },
  { region: "TECH", date: "5 DEC", head: "TSMC +$100BN", cap: "TSMC ADDS $100 BILLION TO ITS US INVESTMENT PLANS.", ic: "factory" },
  { region: "USA", date: "4 DEC", head: "EPSTEIN FILES BILL", cap: "CONGRESS PASSES A SECOND BILL TO FORCE RELEASE OF MORE EPSTEIN RECORDS.", ic: "doc" },
  { region: "UK - SPORT", date: "5 DEC", head: "UNITED BUS BLOCKED", cap: "MAN UNITED FANS BLOCK THE TEAM BUS, DELAYING THE COVENTRY MATCH.", ic: "ball" },
  { region: "TECH", date: "5 DEC", head: "FORTNITE NEXT ERA", cap: "FORTNITE LAUNCHES ITS NEXT ERA WITH A NEW WAY TO PLAY.", ic: "game" },
  { region: "MARKETS", date: "3 DEC", head: "BILLIONAIRES PASS 3,000", cap: "THE NUMBER OF BILLIONAIRES PASSES 3,000; WEALTH NEARS $20 TRILLION.", ic: "money" },
];
const GULF: string[] = [
  "HOUTHIS THREATEN RIYADH, INCLUDING ARAMCO HQ",
  "SAUDI-LED COALITION HITS BACK",
  "IRAN FM: CAN BOMB US BASES, NOT US SOIL",
  "UN CHIEF: HORMUZ COULD REOPEN",
  "US F-16 DOWN NEAR HORMUZ, PILOT SAFE",
];

// ---- layout ----
function dateTag(x: number, y: number, s: string): void {
  const w = textWidth(s, 1) + 8;
  rect(x, y, w, 11, INK, 1);
  drawText(x + 4, y + 2, s, 1, INK);
}
function drawCell(x: number, y: number, st: Story): void {
  rect(x, y, 158, 153, INK, 1);
  drawText(x + 6, y + 6, st.region, 1, RED);
  const tw = textWidth(st.date, 1) + 8;
  dateTag(x + 158 - 6 - tw, y + 5, st.date);
  const hl = wrap(st.head, 2, 146);
  drawLines(x + 6, y + 20, hl.slice(0, 3), 2, INK, 15);
  rect(x + 59, y + 68, 40, 40, RULE, 1);
  icon(st.ic, x + 79, y + 88, 16, BLUE);
  const cp = wrap(st.cap, 1, 146);
  drawLines(x + 6, y + 112, cp.slice(0, 4), 1, INK, 9);
}

function draw(): void {
  rect(6, 6, 1012, 1012, INK, 2);
  rect(12, 12, 1000, 1000, INK, 1);
  // masthead
  drawTextC(512, 24, "THE WORLD IN ONE DAY", 6, INK);
  fillRect(24, 76, 976, 3, RED);
  drawTextC(512, 86, "SUNDAY 6 DECEMBER 2026", 3, RED);
  drawTextC(512, 112, "THIRTY STORIES FROM AROUND THE WORLD, EACH ONE DATED", 2, INK);
  fillRect(24, 132, 976, 1, INK);
  drawTextC(
    512, 140,
    "USA 10 | MIDDLE EAST 7 | EUROPE 5 | ASIA 3 | LATIN AMERICA 2 | AFRICA 1 | MARKETS 2",
    2, GRAY
  );
  // lead panel: Fort Hood
  fillRect(18, 164, 478, 180, PANEL);
  rect(18, 164, 478, 180, INK, 1);
  drawText(28, 174, "USA - TEXAS", 1, RED);
  dateTag(459, 173, "5 DEC");
  const leadHead = wrap("FIRING SQUAD EXECUTES FORT HOOD KILLER", 3, 350);
  drawLines(28, 192, leadHead, 3, INK, 21);
  rect(392, 192, 84, 84, INK, 1);
  icon("target", 434, 234, 34, RED);
  const leadCap = wrap(
    "EX-ARMY MAJ. NIDAL HASAN, WHO KILLED 13 PEOPLE IN 2009, IS EXECUTED AT FORT HOOD AFTER THE SUPREME COURT DENIED A FINAL HALT.",
    2, 440
  );
  drawLines(28, 282, leadCap, 2, INK, 14);
  // Gulf cluster panel
  rect(508, 164, 498, 180, INK, 1);
  drawText(518, 174, "THE GULF", 1, RED);
  drawText(518, 190, "GULF ON EDGE", 3, INK);
  dateTag(959, 188, "5 DEC");
  let gy = 216;
  for (const b of GULF) {
    fillRect(518, gy + 3, 6, 6, RED);
    const bl = wrap(b, 2, 440);
    drawLines(532, gy, bl, 2, INK, 14);
    gy += bl.length * 14 + 2;
  }
  // 6x4 grid of 24 stories
  for (let r = 0; r < 4; r++)
    for (let cI = 0; cI < 6; cI++)
      drawCell(18 + cI * 166, 356 + r * 161, GRID[r * 6 + cI]);
  // footer
  drawTextC(512, 998, "SOURCES: REUTERS - AP - BBC - CNBC | DATE TAG = DAY FIRST REPORTED", 1, GRAY);
}

function main(): void {
  draw();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "entry.png");
  fs.writeFileSync(out, png);
  console.log(`wrote ${out} (${png.length} bytes, 1024x1024)`);
}
main();
