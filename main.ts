// The World in One Day — 6 December 2026 (round 2)
// A hand-drawn newspaper front page summing up Sunday 6 December 2026's
// world news in twelve stories. Node 22, standard library only.
// Own 5x7 bitmap font, own PNG encoder (node:zlib + CRC32). No network,
// no Date.now, no Math.random: two runs are byte-identical.
// Writes entry.png into MAKEFUN_OUTPUT_DIR (default ./out).

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------- palette
const PAPER: number[] = [247, 242, 231]; // newsprint cream
const PANEL: number[] = [255, 253, 246]; // slightly lighter panel
const INK: number[] = [26, 26, 26]; // black ink
const RED: number[] = [176, 32, 32]; // accent red
const BLUE: number[] = [31, 78, 121]; // accent blue
const GREY: number[] = [120, 112, 96]; // hairline grey

// ------------------------------------------------------------- framebuffer
const W = 1024;
const H = 1024;
const img = Buffer.alloc(W * H * 3);

function px(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function rect(x: number, y: number, w: number, h: number, c: number[]): void {
  fillRect(x, y, w, 1, c);
  fillRect(x, y + h - 1, w, 1, c);
  fillRect(x, y, 1, h, c);
  fillRect(x + w - 1, y, 1, h, c);
}
function hline(x: number, y: number, w: number, c: number[]): void {
  fillRect(x, y, w, 1, c);
}
function vline(x: number, y: number, h: number, c: number[]): void {
  fillRect(x, y, 1, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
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
function circle(cx: number, cy: number, r: number, c: number[]): void {
  let x = r;
  let y = 0;
  let err = 0;
  while (x >= y) {
    px(cx + x, cy + y, c);
    px(cx + y, cy + x, c);
    px(cx - y, cy + x, c);
    px(cx - x, cy + y, c);
    px(cx - x, cy - y, c);
    px(cx - y, cy - x, c);
    px(cx + y, cy - x, c);
    px(cx + x, cy - y, c);
    y += 1;
    err += 1 + 2 * y;
    if (2 * (err - x) + 1 > 0) {
      x -= 1;
      err += 1 - 2 * x;
    }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: number[]): void {
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    fillRect(cx - w, cy + dy, 2 * w + 1, 1, c);
  }
}
function fillTri(
  x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[],
): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const edges = [
    [x0, y0, x1, y1],
    [x1, y1, x2, y2],
    [x2, y2, x0, y0],
  ];
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.round(Math.min(...xs));
      const b = Math.round(Math.max(...xs));
      fillRect(a, y, b - a + 1, 1, c);
    }
  }
}
// Points on the upper half of a circle (for arches and domes).
function arcTop(cx: number, cy: number, r: number, c: number[]): void {
  for (let a = 0; a <= 180; a += 4) {
    const rad = (a * Math.PI) / 180;
    px(Math.round(cx + r * Math.cos(rad)), Math.round(cy - r * Math.sin(rad)), c);
  }
}

// ------------------------------------------------------------------- font
// Hand-set 5x7 bitmap glyphs, uppercase + digits + punctuation.
const GLYPHS: Record<string, string[]> = {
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
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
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
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
};

function textWidth(s: string, scale: number): number {
  if (s.length === 0) return 0;
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: number[]): void {
  let cx = x;
  for (const ch of s) {
    const g = GLYPHS[ch] ?? GLYPHS["?"];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCentered(y: number, s: string, scale: number, c: number[]): void {
  drawText(Math.round((W - textWidth(s, scale)) / 2), y, s, scale, c);
}
// Greedy word wrap: no word is ever split.
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += " " + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawLines(
  x: number, y: number, lines: string[], scale: number, lineH: number, c: number[],
): void {
  lines.forEach((ln, i) => drawText(x, y + i * lineH, ln, scale, c));
}

// -------------------------------------------------------------- pictograms
// Each draws a small line-art icon inside a 64x64 box at (x, y).
function pictoTarget(x: number, y: number, r = 26): void {
  const cx = x + 32;
  const cy = y + 32;
  circle(cx, cy, r, INK);
  circle(cx, cy, Math.round(r * 0.7), INK);
  circle(cx, cy, Math.round(r * 0.38), RED);
  fillCircle(cx, cy, Math.max(3, Math.round(r * 0.15)), RED);
  hline(cx - r - 4, cy, 2 * r + 9, INK);
  vline(cx, cy - r - 4, 2 * r + 9, INK);
}
function pictoTunnel(x: number, y: number): void {
  const cx = x + 32;
  arcTop(cx, y + 40, 20, INK);
  vline(x + 12, y + 40, 16, INK);
  vline(x + 52, y + 40, 16, INK);
  hline(x + 8, y + 56, 48, INK);
  hline(x + 16, y + 50, 32, GREY);
  fillTri(cx - 8, y + 46, cx, y + 26, cx + 8, y + 46, RED);
  fillTri(cx - 3, y + 46, cx, y + 36, cx + 3, y + 46, [240, 180, 60]);
}
function pictoMine(x: number, y: number): void {
  line(x + 8, y + 54, x + 30, y + 14, INK);
  line(x + 30, y + 14, x + 56, y + 54, INK);
  hline(x + 6, y + 54, 52, INK);
  fillTri(x + 24, y + 30, x + 30, y + 20, x + 36, y + 30, GREY);
  line(x + 40, y + 18, x + 52, y + 34, INK);
  line(x + 52, y + 18, x + 40, y + 34, INK);
  fillCircle(x + 20, y + 46, 2, RED);
  fillCircle(x + 44, y + 46, 2, RED);
}
function pictoBurst(x: number, y: number): void {
  const cx = x + 32;
  const cy = y + 32;
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180;
    const r1 = 8;
    const r2 = a % 60 === 0 ? 26 : 19;
    line(
      Math.round(cx + r1 * Math.cos(rad)), Math.round(cy + r1 * Math.sin(rad)),
      Math.round(cx + r2 * Math.cos(rad)), Math.round(cy + r2 * Math.sin(rad)),
      INK,
    );
  }
  fillCircle(cx, cy, 6, RED);
}
function pictoPodium(x: number, y: number): void {
  fillRect(x + 18, y + 30, 28, 26, BLUE);
  fillRect(x + 12, y + 56, 40, 4, INK);
  vline(x + 32, y + 18, 12, INK);
  fillCircle(x + 32, y + 14, 4, INK);
  fillRect(x + 22, y + 38, 20, 2, PAPER);
  fillRect(x + 22, y + 44, 20, 2, PAPER);
}
function pictoPlane(x: number, y: number): void {
  line(x + 10, y + 28, x + 52, y + 28, INK);
  line(x + 28, y + 28, x + 38, y + 42, INK);
  line(x + 14, y + 28, x + 10, y + 18, INK);
  fillTri(x + 52, y + 24, x + 58, y + 28, x + 52, y + 32, RED);
  fillRect(x + 20, y + 42, 4, 5, BLUE);
  fillRect(x + 30, y + 48, 4, 5, BLUE);
  fillRect(x + 40, y + 43, 4, 5, BLUE);
}
function pictoMonitor(x: number, y: number): void {
  rect(x + 10, y + 14, 44, 30, INK);
  fillRect(x + 28, y + 44, 8, 8, INK);
  fillRect(x + 20, y + 52, 24, 4, INK);
  line(x + 36, y + 18, x + 28, y + 30, RED);
  line(x + 28, y + 30, x + 34, y + 30, RED);
  line(x + 34, y + 30, x + 26, y + 42, RED);
  line(x + 35, y + 18, x + 27, y + 30, RED);
  line(x + 27, y + 30, x + 33, y + 30, RED);
  line(x + 33, y + 30, x + 25, y + 42, RED);
}
function pictoChart(x: number, y: number): void {
  vline(x + 12, y + 10, 42, INK);
  hline(x + 12, y + 52, 44, INK);
  line(x + 16, y + 18, x + 28, y + 28, RED);
  line(x + 28, y + 28, x + 40, y + 34, RED);
  line(x + 40, y + 34, x + 52, y + 48, RED);
  line(x + 52, y + 48, x + 46, y + 46, RED);
  line(x + 52, y + 48, x + 50, y + 40, RED);
  fillCircle(x + 16, y + 18, 2, RED);
}
function pictoMegaphone(x: number, y: number): void {
  line(x + 16, y + 26, x + 48, y + 16, INK);
  line(x + 16, y + 38, x + 48, y + 48, INK);
  vline(x + 48, y + 16, 33, INK);
  vline(x + 16, y + 26, 13, INK);
  fillRect(x + 18, y + 38, 8, 14, INK);
  line(x + 52, y + 24, x + 56, y + 28, RED);
  line(x + 52, y + 32, x + 58, y + 32, RED);
  line(x + 52, y + 40, x + 56, y + 36, RED);
}
function pictoChurch(x: number, y: number): void {
  arcTop(x + 32, y + 38, 18, INK);
  vline(x + 14, y + 38, 18, INK);
  vline(x + 50, y + 38, 18, INK);
  hline(x + 12, y + 56, 40, INK);
  vline(x + 32, y + 8, 12, INK);
  hline(x + 26, y + 12, 12, INK);
  fillRect(x + 28, y + 44, 8, 12, BLUE);
}
function pictoScales(x: number, y: number): void {
  vline(x + 32, y + 12, 38, INK);
  hline(x + 14, y + 18, 36, INK);
  hline(x + 24, y + 50, 16, INK);
  line(x + 14, y + 18, x + 8, y + 32, INK);
  line(x + 14, y + 18, x + 20, y + 32, INK);
  hline(x + 8, y + 32, 12, INK);
  line(x + 50, y + 18, x + 44, y + 32, INK);
  line(x + 50, y + 18, x + 56, y + 32, INK);
  hline(x + 44, y + 32, 12, INK);
  fillCircle(x + 32, y + 12, 3, RED);
}
const PICTOS: Record<string, (x: number, y: number) => void> = {
  target: pictoTarget,
  tunnel: pictoTunnel,
  mine: pictoMine,
  burst: pictoBurst,
  podium: pictoPodium,
  plane: pictoPlane,
  monitor: pictoMonitor,
  chart: pictoChart,
  megaphone: pictoMegaphone,
  church: pictoChurch,
  scales: pictoScales,
};

// ------------------------------------------------------------------- layout
interface Cell {
  tag: string;
  headline: string;
  caption: string;
  picto: string;
}

const GRID: Cell[] = [
  {
    tag: "CHINA",
    headline: "TUNNEL FIRE KILLS 26",
    caption: "LORRY FIRE IN A GUANGDONG EXPRESSWAY TUNNEL KILLS 26 PEOPLE.",
    picto: "tunnel",
  },
  {
    tag: "PAKISTAN",
    headline: "MINE ATTACK 8 KILLED",
    caption: "MILITANTS HIT THE REKO DIQ MINE: 8 KILLED, ABOUT 30 STAFF HELD HOSTAGE.",
    picto: "mine",
  },
  {
    tag: "UKRAINE",
    headline: "600,000 KILLED",
    caption: "UK SPY CHIEF: OVER 600,000 RUSSIAN TROOPS HAVE BEEN KILLED.",
    picto: "burst",
  },
  {
    tag: "USA - POLITICS",
    headline: "WALTZ NAMED",
    caption: "TRUMP NAMES MIKE WALTZ PRESS SECRETARY; EX-ADVISER BOLTON JAILED 6 MONTHS.",
    picto: "podium",
  },
  {
    tag: "CUBA",
    headline: "LEAFLETS IN HAVANA",
    caption: "SMALL PLANE DROPS LEAFLETS URGING FREE ELECTIONS; CUBA CONDEMNS THE AIRSPACE VIOLATION.",
    picto: "plane",
  },
  {
    tag: "GREECE",
    headline: "TAX SITE HACKED",
    caption: "CYBER-ATTACK TAKES GREECE'S TAX PORTAL OFFLINE FOR HOURS.",
    picto: "monitor",
  },
  {
    tag: "MARKETS",
    headline: "BITCOIN UNDER 41K",
    caption: "BITCOIN FALLS BELOW $41,000, ROUGHLY HALF ITS VALUE IN A MONTH.",
    picto: "chart",
  },
  {
    tag: "LEBANON",
    headline: "HEZBOLLAH MOBILISES",
    caption: "QASSEM LAUNCHES A CAMPAIGN TO DEFEND THE GROUP'S EXISTENCE.",
    picto: "megaphone",
  },
  {
    tag: "VATICAN",
    headline: "ABUSE IN ORDERS",
    caption: "VATICAN REPORT: MANY NUNS AND FRIARS ABUSED BY SUPERIORS.",
    picto: "church",
  },
  {
    tag: "USA - COURTS",
    headline: "MANGIONE 25 YEARS",
    caption: "LAWYERS SEEK A 25-YEAR MAXIMUM; PROSECUTORS WANT LIFE.",
    picto: "scales",
  },
];

const GULF_BULLETS: string[] = [
  "HOUTHIS THREATEN RIYADH, INCLUDING ARAMCO HQ",
  "SAUDI-LED COALITION HITS BACK",
  "IRAN FM: CAN BOMB US BASES, NOT US SOIL",
  "UN CHIEF: HORMUZ COULD REOPEN",
  "US F-16 DOWN NEAR HORMUZ, PILOT SAFE",
];

function drawCell(x: number, y: number, w: number, h: number, cell: Cell): void {
  fillRect(x, y, w, h, PANEL);
  rect(x, y, w, h, INK);
  drawText(x + 8, y + 9, cell.tag, 1, RED);
  const headLines = wrap(cell.headline, 9);
  drawLines(x + 8, y + 25, headLines, 3, 24, INK);
  const picY = y + 25 + headLines.length * 24 + 12;
  const picX = x + Math.round((w - 64) / 2);
  rect(picX - 3, picY - 3, 70, 70, GREY);
  PICTOS[cell.picto](picX, picY);
  const capLines = wrap(cell.caption, 28);
  drawLines(x + 8, picY + 76, capLines.slice(0, 4), 1, 9, INK);
}

function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);
  rect(14, 14, W - 28, H - 28, INK);

  // Masthead.
  drawTextCentered(30, "THE WORLD IN ONE DAY", 6, INK);
  fillRect(24, 84, W - 48, 3, RED);
  drawTextCentered(96, "SUNDAY 6 DECEMBER 2026", 3, RED);
  drawTextCentered(124, "TWELVE STORIES FROM AROUND THE WORLD", 2, INK);
  hline(24, 148, W - 48, INK);
  hline(24, 152, W - 48, INK);

  // Lead panel: Fort Hood execution.
  const lx = 24;
  const ly = 162;
  const lw = 580;
  const lh = 272;
  fillRect(lx, ly, lw, lh, PANEL);
  rect(lx, ly, lw, lh, INK);
  drawText(lx + 16, ly + 14, "USA - TEXAS", 2, RED);
  drawText(lx + 16, ly + 40, "FIRING SQUAD EXECUTES", 3, INK);
  drawText(lx + 16, ly + 66, "FORT HOOD KILLER", 3, INK);
  const tpx = lx + lw - 140;
  const tpy = ly + 34;
  rect(tpx - 4, tpy - 4, 128, 128, GREY);
  pictoTarget(tpx + 32, tpy + 32, 44);
  drawLines(
    lx + 16, ly + 106,
    wrap("EX-ARMY MAJ. NIDAL HASAN, WHO KILLED 13 PEOPLE IN 2009, IS EXECUTED AT FORT HOOD AFTER THE SUPREME COURT DENIED A FINAL HALT.", 35),
    2, 16, INK,
  );
  hline(lx + 16, ly + 224, lw - 32, GREY);
  drawText(lx + 16, ly + 236, "13 KILLED IN 2009 - SUPREME COURT DENIED A FINAL HALT", 1, RED);

  // Gulf cluster panel.
  const gx = 616;
  const gy = 162;
  const gw = 384;
  const gh = 272;
  fillRect(gx, gy, gw, gh, PANEL);
  rect(gx, gy, gw, gh, INK);
  drawText(gx + 16, gy + 14, "THE GULF", 2, RED);
  drawText(gx + 16, gy + 40, "GULF ON EDGE", 3, INK);
  let by = gy + 78;
  for (const b of GULF_BULLETS) {
    const lines = wrap(b, 28);
    fillRect(gx + 16, by + 5, 6, 6, RED);
    drawLines(gx + 30, by, lines, 2, 15, INK);
    by += lines.length * 15 + 7;
  }

  // Grid of ten stories: 5 columns x 2 rows.
  const cellW = 185;
  const cellH = 248;
  const gapX = 12;
  const gapY = 12;
  const gridY = 466;
  GRID.forEach((cell, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    drawCell(24 + col * (cellW + gapX), gridY + row * (cellH + gapY), cellW, cellH, cell);
  });

  // Footer.
  drawTextCentered(986, "SOURCES: REUTERS - AP - BBC - CNBC", 1, GREY);
}

// -------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crcBuf = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcBuf), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    img.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// --------------------------------------------------------------------- main
function main(): void {
  drawPage();
  const png = encodePNG();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? path.join(process.cwd(), "out");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes, ${W}x${H})`);
}

main();
