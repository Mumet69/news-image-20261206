// The World in One Day - Fifteen Stories, All 6 December
// Draws a newspaper front page (1024x1024 PNG) summing up Sunday 6 December 2026.
// Every story on the page happened, or was first reported, on 6 December 2026.
// Node 22, standard library only. No network, no Date, no randomness.
// Writes entry.png to MAKEFUN_OUTPUT_DIR (default /output). Deterministic.

const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER = [246, 241, 229];
const INK = [20, 20, 20];
const RED = [168, 35, 26];
const GREY = [107, 101, 90];
const WHITE = [255, 255, 255];
const PANEL = [238, 231, 214];

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, "#" = on, "." = off. Uppercase + digits only.
const GLYPHS = {
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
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
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "•": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
};

// ---------------------------------------------------------------- canvas
const px = Buffer.alloc(W * H * 3);
function setPix(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) setPix(i, j, c);
}
function hline(x, y, w, c, t) {
  for (let k = 0; k < (t || 1); k++) fillRect(x, y + k, w, 1, c);
}
function vline(x, y, h, c, t) {
  for (let k = 0; k < (t || 1); k++) fillRect(x + k, y, 1, h, c);
}
function border(x, y, w, h, c, t) {
  const th = t || 1;
  fillRect(x, y, w, th, c);
  fillRect(x, y + h - th, w, th, c);
  fillRect(x, y, th, h, c);
  fillRect(x + w - th, y, th, h, c);
}
function line(x0, y0, x1, y1, c) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    setPix(x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function thickLine(x0, y0, x1, y1, c, t) {
  for (let k = 0; k < t; k++) line(x0, y0 + k, x1, y1 + k, c);
}
function fillCircle(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) {
    const dx = Math.floor(Math.sqrt(r * r - y * y));
    fillRect(cx - dx, cy + y, dx * 2 + 1, 1, c);
  }
}
function drawCircle(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (Math.abs(d - r) < 0.8) setPix(cx + x, cy + y, c);
    }
  }
}
function fillEllipse(cx, cy, rx, ry, c) {
  for (let y = -ry; y <= ry; y++) {
    const dx = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
    fillRect(cx - dx, cy + y, dx * 2 + 1, 1, c);
  }
}

// ---------------------------------------------------------------- text
function textWidth(s, scale) {
  return s.length * 6 * scale - scale;
}
function drawText(s, x, y, scale, c) {
  let cx = x;
  for (const ch of s) {
    const g = GLYPHS[ch];
    if (!g) throw new Error("missing glyph for " + JSON.stringify(ch));
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCenter(s, cx, y, scale, c) {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}
function wrapText(s, maxW, scale) {
  const words = s.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur === "" ? w : cur + " " + w;
    if (textWidth(test, scale) <= maxW) cur = test;
    else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------------------------------------------------------------- pictograms
// Each draws inside a box (x, y, s) where s is the box size in px.
function pictogram(kind, x, y, s, c) {
  const cx = x + Math.floor(s / 2);
  const cy = y + Math.floor(s / 2);
  const u = Math.max(2, Math.floor(s / 28)); // unit
  if (kind === "cricket") {
    // bat: upright blade + handle; ball: red circle, clearly separate
    thickLine(x + 18 * u, y + 4 * u, x + 16 * u, y + 17 * u, c, 5 * u);
    thickLine(x + 18 * u, y + 4 * u, x + 20 * u, y + 2 * u, c, 2 * u);
    fillCircle(x + 8 * u, y + 21 * u, 4 * u, RED);
    line(x + 5 * u, y + 19 * u, x + 11 * u, y + 23 * u, WHITE);
  } else if (kind === "soccer") {
    drawCircle(cx, cy, 11 * u, c);
    fillRect(cx - 2 * u, cy - 2 * u, 4 * u, 4 * u, c);
    fillRect(cx - 8 * u, cy - 5 * u, 2 * u, 2 * u, c);
    fillRect(cx + 6 * u, cy - 5 * u, 2 * u, 2 * u, c);
    fillRect(cx - 8 * u, cy + 5 * u, 2 * u, 2 * u, c);
    fillRect(cx + 6 * u, cy + 5 * u, 2 * u, 2 * u, c);
  } else if (kind === "nfl") {
    fillEllipse(cx, cy, 12 * u, 8 * u, c);
    hline(cx - 5 * u, cy, 10 * u, WHITE, u);
    for (let k = -2; k <= 2; k++) vline(cx + k * 2 * u, cy - 2 * u, 4 * u, WHITE, u);
  } else if (kind === "f1") {
    fillRect(x + 4 * u, y + 12 * u, 20 * u, 5 * u, c); // body
    fillRect(x + 8 * u, y + 8 * u, 8 * u, 4 * u, c); // cockpit
    fillRect(x + 2 * u, y + 9 * u, 3 * u, 8 * u, RED); // wing
    fillCircle(x + 8 * u, y + 19 * u, 4 * u, c);
    fillCircle(x + 20 * u, y + 19 * u, 4 * u, c);
    fillCircle(x + 8 * u, y + 19 * u, 2 * u, PAPER);
    fillCircle(x + 20 * u, y + 19 * u, 2 * u, PAPER);
  } else if (kind === "trophy") {
    fillRect(cx - 6 * u, y + 4 * u, 12 * u, 8 * u, c); // cup
    fillRect(cx - 9 * u, y + 5 * u, 3 * u, 5 * u, c); // handle L
    fillRect(cx + 6 * u, y + 5 * u, 3 * u, 5 * u, c); // handle R
    fillRect(cx - u, y + 12 * u, 2 * u, 6 * u, c); // stem
    fillRect(cx - 6 * u, y + 18 * u, 12 * u, 3 * u, c); // base
    fillRect(cx - 4 * u, y + 6 * u, 8 * u, 2 * u, RED); // band
  } else if (kind === "atom") {
    fillCircle(cx, cy, 2 * u, RED);
    drawCircle(cx, cy, 10 * u, c);
    drawCircle(cx, cy, 6 * u, c);
    fillCircle(cx + 10 * u, cy, 2 * u, c);
    fillCircle(cx - 6 * u, cy, 2 * u, c);
  } else if (kind === "horse") {
    // horseshoe: open circle + nails
    for (let a = 0; a < 300; a += 6) {
      const rad = (a * Math.PI) / 180;
      const px2 = Math.round(cx + 9 * u * Math.cos(rad));
      const py2 = Math.round(cy + 9 * u * Math.sin(rad) - 2 * u);
      fillRect(px2, py2, 2 * u, 2 * u, c);
    }
    fillRect(cx - 9 * u, cy + 7 * u, 3 * u, 3 * u, c);
    fillRect(cx + 6 * u, cy + 7 * u, 3 * u, 3 * u, c);
    fillCircle(cx, cy - 2 * u, 2 * u, RED);
  } else if (kind === "art") {
    drawCircle(cx, cy, 11 * u, c);
    fillCircle(cx - 5 * u, cy - 4 * u, 2 * u, RED);
    fillCircle(cx + 4 * u, cy - 5 * u, 2 * u, c);
    fillCircle(cx + 6 * u, cy + 3 * u, 2 * u, RED);
    fillCircle(cx - 4 * u, cy + 5 * u, 2 * u, c);
  } else if (kind === "cross") {
    fillRect(cx - 2 * u, y + 4 * u, 4 * u, 16 * u, c);
    fillRect(cx - 7 * u, y + 8 * u, 14 * u, 4 * u, c);
    fillRect(cx - 9 * u, y + 21 * u, 18 * u, 2 * u, RED);
  } else if (kind === "chart") {
    hline(x + 3 * u, y + 21 * u, 22 * u, c, u);
    vline(x + 3 * u, y + 4 * u, 18 * u, c, u);
    line(x + 4 * u, y + 18 * u, x + 10 * u, y + 12 * u, RED);
    line(x + 10 * u, y + 12 * u, x + 15 * u, y + 14 * u, RED);
    line(x + 15 * u, y + 14 * u, x + 22 * u, y + 5 * u, RED);
    fillCircle(x + 22 * u, y + 5 * u, 2 * u, RED);
  } else if (kind === "ballot") {
    fillRect(x + 5 * u, y + 10 * u, 18 * u, 13 * u, c);
    fillRect(x + 8 * u, y + 6 * u, 12 * u, 3 * u, PAPER);
    fillRect(x + 8 * u, y + 6 * u, 12 * u, 3 * u, c);
    fillRect(x + 9 * u, y + 7 * u, 10 * u, 1 * u, PAPER);
    line(x + 9 * u, y + 18 * u, x + 12 * u, y + 21 * u, WHITE);
    line(x + 12 * u, y + 21 * u, x + 19 * u, y + 13 * u, WHITE);
  } else if (kind === "govt") {
    line(cx - 11 * u, y + 9 * u, cx, y + 3 * u, c);
    line(cx, y + 3 * u, cx + 11 * u, y + 9 * u, c);
    fillRect(x + 3 * u, y + 10 * u, 22 * u, 2 * u, c);
    vline(x + 6 * u, y + 12 * u, 8 * u, c, 2 * u);
    vline(cx - u, y + 12 * u, 8 * u, c, 2 * u);
    vline(x + 20 * u, y + 12 * u, 8 * u, c, 2 * u);
    fillRect(x + 3 * u, y + 20 * u, 22 * u, 2 * u, RED);
  } else if (kind === "flask") {
    fillRect(cx - 2 * u, y + 3 * u, 4 * u, 5 * u, c); // neck
    line(cx - 2 * u, y + 8 * u, cx - 9 * u, y + 20 * u, c);
    line(cx + 2 * u, y + 8 * u, cx + 9 * u, y + 20 * u, c);
    hline(cx - 9 * u, y + 20 * u, 18 * u, c, 2 * u);
    fillRect(cx - 5 * u, y + 15 * u, 10 * u, 4 * u, RED);
    fillCircle(cx - 3 * u, y + 12 * u, u, c);
    fillCircle(cx + 4 * u, y + 13 * u, u, c);
  } else if (kind === "bag") {
    fillRect(x + 6 * u, y + 9 * u, 16 * u, 14 * u, c);
    line(cx - 5 * u, y + 9 * u, cx - 5 * u, y + 5 * u, c);
    line(cx + 5 * u, y + 9 * u, cx + 5 * u, y + 5 * u, c);
    line(cx - 5 * u, y + 5 * u, cx + 5 * u, y + 5 * u, c);
    fillCircle(cx, cy + 2 * u, 2 * u, RED);
  } else if (kind === "bitcoin") {
    drawCircle(cx, cy, 11 * u, c);
    drawText("B", cx - 5 * u, cy - 7 * u, 2, RED);
  }
}

// ---------------------------------------------------------------- data
// All 15 stories happened, or were first reported, on Sunday 6 December 2026.
const LEAD = {
  tag: "CRICKET - BRISBANE",
  head: "STARC 77 AS AUSTRALIA PILE UP 511",
  sub: "ENGLAND 134-6 IN REPLY ON DAY THREE AT BRISBANE",
  cap: "ALL ELEVEN AUSTRALIAN BATTERS REACH DOUBLE FIGURES IN THE SECOND ASHES TEST; MITCHELL STARC TOP-SCORES WITH 77.",
  pic: "cricket",
};

const SPORT = [
  { tag: "FOOTBALL", head: "DERBY DAY IN ENGLAND", cap: "NEWCASTLE HOST SUNDERLAND, THEN TOTTENHAM HOST LEADERS ARSENAL.", pic: "soccer" },
  { tag: "AMERICAN FOOTBALL", head: "TWELVE NFL GAMES", cap: "BUFFALO AT NEW ENGLAND AND SAN FRANCISCO AT THE GIANTS LEAD THE SLATE.", pic: "nfl" },
  { tag: "FORMULA 1", head: "FINALE AT YAS MARINA", cap: "HADJAR ON A MAIDEN POLE; ANTONELLI ALREADY CHAMPION.", pic: "f1" },
  { tag: "FOOTBALL", head: "EURO 2028 DRAW TONIGHT", cap: "54 NATIONS LEARN THEIR GROUPS IN BELFAST AT 6PM CET.", pic: "trophy" },
];

const GRID = [
  { tag: "UK", head: "UK HANDS QUANTINUUM A QUANTUM CONTRACT", cap: "LONDON AWARDS A DEAL TO BUILD A QUANTUM COMPUTING PLATFORM WITH NU QUANTUM AND RIVERLANE.", pic: "atom" },
  { tag: "EQUESTRIAN", head: "IBANEZ ELECTED FEI PRESIDENT", cap: "SABRINA IBANEZ OF EL SALVADOR WINS 79 OF 114 VOTES AT THE GENERAL ASSEMBLY IN JIANGYIN, CHINA.", pic: "horse" },
  { tag: "ARTS", head: "BUKHARA BIENNIAL SET FOR 2027", cap: "THE SECOND BUKHARA BIENNIAL OF CONTEMPORARY ART WILL RUN 3 SEPTEMBER TO 21 NOVEMBER 2027.", pic: "art" },
  { tag: "VATICAN", head: "POPE LEADS ADVENT SUNDAY IN ROME", cap: "POPE LEO XIV LEADS THE MIDDAY ANGELUS AND AN EVENING MASS ON THE SECOND SUNDAY OF ADVENT.", pic: "cross" },
  { tag: "USA", head: "WALL ST TO TRADE 23 HOURS A DAY", cap: "US EXCHANGES OPEN 23-HOUR WEEKDAY TRADING; THE FIRST OVERNIGHT SESSION STARTS 9PM ET.", pic: "chart" },
  { tag: "CYPRUS", head: "NORTHERN CYPRUS GOES TO THE POLLS", cap: "VOTERS ELECT A 50-SEAT PARLIAMENT AND LOCAL COUNCILS; 227,642 REGISTERED, POLLS 08:00-18:00.", pic: "ballot" },
  { tag: "ISRAEL", head: "EISENKOT FACES GOVERNMENT DEADLINE", cap: "THE OPPOSITION LEADER HAS UNTIL TODAY TO TELL ISRAELS PRESIDENT HE CAN FORM A GOVERNMENT.", pic: "govt" },
  { tag: "CHINA", head: "NEW FEED CENTRE OPENS IN ZHUHAI", cap: "VTR BIOTECH LAUNCHES A FEED-NUTRITION INNOVATION CENTRE AS IT MARKS 35 YEARS.", pic: "flask" },
  { tag: "RETAIL", head: "GLOW RECIPE LANDS IN 1,000 STORES", cap: "THE SKINCARE BRAND GOES ON SALE AT ULTA BEAUTY ACROSS THE US TODAY.", pic: "bag" },
  { tag: "MARKETS", head: "BITCOIN NEAR $43,500 AFTER A BRUTAL WEEK", cap: "THE COIN TRADES NEAR $43,500 ON SUNDAY, DOWN ABOUT 24% IN FIVE SESSIONS.", pic: "bitcoin" },
];

// ---------------------------------------------------------------- helpers
function dateTag(x, y) {
  // small black "6 DEC" tag, white text, scale 1
  const w = textWidth("6 DEC", 1) + 10;
  const h = 15;
  fillRect(x, y, w, h, INK);
  drawText("6 DEC", x + 5, y + 4, 1, WHITE);
  return w;
}
function drawStoryCell(x, y, w, h, st, picSize) {
  const pad = 12;
  // pictogram on the left
  pictogram(st.pic, x + pad, y + Math.floor((h - picSize) / 2), picSize, INK);
  const tx = x + pad + picSize + 10;
  const tw = x + w - pad - tx;
  // tag line: region in red, 6 DEC tag at right
  drawText(st.tag, tx, y + 10, 1, RED);
  const twd = textWidth("6 DEC", 1) + 10;
  dateTag(x + w - pad - twd, y + 8);
  // headline, scale 2, up to 2 lines
  const hlines = wrapText(st.head, tw, 2);
  let hy = y + 30;
  for (const ln of hlines.slice(0, 2)) {
    drawText(ln, tx, hy, 2, INK);
    hy += 17;
  }
  // caption, scale 1, up to 2 lines
  const clines = wrapText(st.cap, tw, 1);
  let cy2 = hy + 2;
  for (const ln of clines.slice(0, 2)) {
    drawText(ln, tx, cy2, 1, GREY);
    cy2 += 9;
  }
}

// ---------------------------------------------------------------- draw page
function draw() {
  fillRect(0, 0, W, H, PAPER);
  const MX = 24;
  const CW = W - 2 * MX; // 976

  // masthead rules
  hline(MX, 12, CW, INK, 3);
  hline(MX, 18, CW, INK, 1);
  drawTextCenter("THE WORLD IN ONE DAY", Math.floor(W / 2), 30, 7, INK);
  drawTextCenter("SUNDAY 6 DECEMBER 2026", Math.floor(W / 2), 88, 2, INK);
  drawTextCenter("FIFTEEN STORIES FROM SUNDAY 6 DECEMBER - EVERY ONE DATED 6 DEC", Math.floor(W / 2), 112, 1, RED);
  hline(MX, 126, CW, INK, 1);
  hline(MX, 130, CW, INK, 3);

  // ---- lead panel: Ashes
  const ly = 140, lh = 158;
  border(MX, ly, CW, lh, INK, 2);
  fillRect(MX + 2, ly + 2, CW - 4, 24, INK);
  drawText("LEAD", MX + 14, ly + 10, 1, WHITE);
  drawText(LEAD.tag, MX + 14 + textWidth("LEAD", 1) + 24, ly + 10, 1, WHITE);
  const ltw = textWidth("6 DEC", 1) + 10;
  dateTag(MX + CW - 14 - ltw, ly + 7);
  drawText(LEAD.head, MX + 14, ly + 44, 3, INK);
  drawText(LEAD.sub, MX + 14, ly + 76, 2, RED);
  const capW = CW - 28 - 120;
  const capLines = wrapText(LEAD.cap, capW, 1);
  let cy3 = ly + 106;
  for (const ln of capLines.slice(0, 3)) {
    drawText(ln, MX + 14, cy3, 1, INK);
    cy3 += 11;
  }
  pictogram(LEAD.pic, MX + CW - 14 - 96, ly + 56, 96, INK);

  // ---- sport cluster
  const sy = 310, sh = 152;
  border(MX, sy, CW, sh, INK, 2);
  fillRect(MX + 2, sy + 2, CW - 4, 26, INK);
  drawText("SPORT SUNDAY", MX + 14, sy + 10, 2, WHITE);
  drawText("FOUR FIXTURES, ONE DAY", MX + CW - 14 - textWidth("FOUR FIXTURES, ONE DAY", 1), sy + 12, 1, WHITE);
  const cellW = Math.floor((CW - 4) / 2);
  const cellH = Math.floor((sh - 30) / 2);
  for (let i = 0; i < 4; i++) {
    const cx0 = MX + 2 + (i % 2) * cellW;
    const cy0 = sy + 30 + Math.floor(i / 2) * cellH;
    if (i % 2 === 1) vline(cx0, cy0 + 4, cellH - 8, GREY, 1);
    if (i >= 2) hline(cx0 + 4, cy0, cellW - 8, GREY, 1);
    const st = SPORT[i];
    const pad = 12;
    drawText(st.tag, cx0 + pad, cy0 + 8, 1, RED);
    const stw = textWidth("6 DEC", 1) + 10;
    dateTag(cx0 + cellW - pad - stw, cy0 + 6);
    drawText(st.head, cx0 + pad, cy0 + 26, 2, INK);
    const slines = wrapText(st.cap, cellW - 2 * pad - 52, 1);
    let scy = cy0 + 44;
    for (const ln of slines.slice(0, 2)) {
      drawText(ln, cx0 + pad, scy, 1, GREY);
      scy += 9;
    }
    pictogram(st.pic, cx0 + cellW - pad - 44, cy0 + cellH - 48, 44, INK);
  }

  // ---- grid: 10 stories, 2 cols x 5 rows
  const gy = 474;
  const gh = 512;
  const gw = Math.floor(CW / 2);
  const ghRow = Math.floor(gh / 5);
  for (let i = 0; i < 10; i++) {
    const gx = MX + (i % 2) * gw;
    const gy0 = gy + Math.floor(i / 2) * ghRow;
    const lastRow = i >= 8;
    const lastCol = i % 2 === 1;
    // cell separators (outer border drawn once around the whole grid)
    if (!lastCol) vline(gx + gw, gy0 + 4, ghRow - 8, GREY, 1);
    if (!lastRow) hline(gx + 4, gy0 + ghRow, gw - 8, GREY, 1);
    drawStoryCell(gx, gy0, gw, ghRow, GRID[i], 52);
  }
  border(MX, gy, CW, gh, INK, 2);

  // ---- footer
  const fy = 996;
  hline(MX, fy, CW, INK, 1);
  drawTextCenter("EVERY STORY ON THIS PAGE HAPPENED OR WAS FIRST REPORTED ON SUNDAY 6 DECEMBER 2026.", Math.floor(W / 2), fy + 8, 1, INK);
  drawTextCenter("SOURCES: PRNEWSWIRE - UEFA - AP - PREMIER LEAGUE - NFL - FORMULA 1 - FINNHUB", Math.floor(W / 2), fy + 20, 1, GREY);
}

// ---------------------------------------------------------------- main
function main() {
  draw();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, encodePNG());
}

main();
