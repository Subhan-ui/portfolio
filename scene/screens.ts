"use client";

/**
 * Hand-drawn product screens for the 3D gallery. They are illustrations of what each product does,
 * drawn with the canvas API so the site ships no screenshots and nothing private.
 */

const INK = "#16181d";
const MUTED = "#8b8f88";
const LINE = "#e8e9e4";
const EMERALD = "#0e6b57";
const AMBER = "#c4a062";
const MINT = "#2f9e7a";
const PINK = "#d0675f";
const FONTF = '"Mona Sans Variable", "Helvetica Neue", Arial, sans-serif';

type G = CanvasRenderingContext2D;

function font(g: G, size: number, weight = 600) {
  g.font = `${weight} ${size}px ${FONTF}`;
}
function rr(g: G, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}
function bar(g: G, x: number, y: number, w: number, color = LINE, h = 12) {
  rr(g, x, y, w, h, h / 2, color);
}

function chrome(g: G, w: number, h: number, title: string, accent: string) {
  g.fillStyle = "#f6f6f3";
  g.fillRect(0, 0, w, h);
  // sidebar
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 210, h);
  g.fillStyle = LINE;
  g.fillRect(210, 0, 2, h);
  rr(g, 28, 30, 36, 36, 10, accent);
  font(g, 26, 700);
  g.fillStyle = INK;
  g.fillText(title, 76, 58);
  [0, 1, 2, 3, 4].forEach((i) => {
    rr(g, 28, 112 + i * 52, 154, 36, 10, i === 0 ? `${accent}22` : "transparent");
    rr(g, 42, 124 + i * 52, 14, 14, 4, i === 0 ? accent : "#d3d5ce");
    bar(g, 68, 125 + i * 52, 80 - (i % 3) * 14, i === 0 ? accent : "#dfe1da");
  });
}

export function drawInMind(g: G, w: number, h: number) {
  chrome(g, w, h, "InMind", EMERALD);
  font(g, 34, 700);
  g.fillStyle = INK;
  g.fillText("Orders", 248, 70);
  rr(g, w - 196, 38, 160, 44, 22, EMERALD);
  bar(g, w - 168, 54, 104, "#ffffff");

  const kpis = [
    ["30+", "Shopify stores", EMERALD],
    ["14", "Courier platforms", AMBER],
    ["Live", "Webhook sync", MINT],
  ];
  kpis.forEach(([v, l, c], i) => {
    const x = 248 + i * 252;
    rr(g, x, 104, 232, 108, 18, "#ffffff");
    rr(g, x + 20, 124, 10, 10, 5, c);
    font(g, 18, 600);
    g.fillStyle = MUTED;
    g.fillText(l, x + 40, 134);
    font(g, 40, 700);
    g.fillStyle = INK;
    g.fillText(v, x + 20, 188);
  });

  // routing flow: stores → InMind → couriers
  rr(g, 248, 232, w - 284, 160, 18, "#ffffff");
  const cy = 312;
  for (let i = 0; i < 4; i++) {
    const y = 262 + i * 34;
    rr(g, 276, y - 12, 92, 24, 12, "#e7f1ed");
    g.strokeStyle = "#a9cfc2";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(368, y);
    g.bezierCurveTo(450, y, 450, cy, 520, cy);
    g.stroke();
    const yy = 262 + i * 34;
    rr(g, w - 160, yy - 12, 92, 24, 6, "#fff4e0");
    g.beginPath();
    g.moveTo(w - 290, cy);
    g.bezierCurveTo(w - 220, cy, w - 230, yy, w - 160, yy);
    g.stroke();
  }
  rr(g, 520, cy - 34, w - 810, 68, 16, EMERALD);
  font(g, 24, 700);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.fillText("InMind", 520 + (w - 810) / 2, cy + 8);
  g.textAlign = "left";

  // order rows
  rr(g, 248, 412, w - 284, h - 440, 18, "#ffffff");
  const status: [string, string][] = [
    [EMERALD, "#e2efe9"],
    [AMBER, "#f5eddc"],
    [MINT, "#e2f6ee"],
    [EMERALD, "#e2efe9"],
  ];
  for (let i = 0; i < 4; i++) {
    const y = 440 + i * 44;
    if (y > h - 40) break;
    bar(g, 276, y, 90, "#d9dbd4");
    bar(g, 400, y, 160, LINE);
    bar(g, 600, y, 120, LINE);
    rr(g, w - 200, y - 6, 120, 24, 12, status[i][1]);
    bar(g, w - 180, y, 80, status[i][0], 12);
  }
}

export function drawKhazra(g: G, w: number, h: number) {
  chrome(g, w, h, "Khazra.ai", MINT);
  font(g, 34, 700);
  g.fillStyle = INK;
  g.fillText("Emissions overview", 248, 70);

  rr(g, 248, 100, w - 284, 280, 18, "#ffffff");
  // gridlines
  g.strokeStyle = LINE;
  g.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(276, 140 + i * 50);
    g.lineTo(w - 60, 140 + i * 50);
    g.stroke();
  }
  // area chart trending down
  const pts = [0.35, 0.42, 0.4, 0.52, 0.5, 0.6, 0.66, 0.64, 0.72, 0.78, 0.8];
  const x0 = 276;
  const x1 = w - 60;
  const step = (x1 - x0) / (pts.length - 1);
  const grad = g.createLinearGradient(0, 140, 0, 340);
  grad.addColorStop(0, "rgba(47,158,122,0.35)");
  grad.addColorStop(1, "rgba(47,158,122,0)");
  g.beginPath();
  g.moveTo(x0, 340);
  pts.forEach((p, i) => g.lineTo(x0 + i * step, 140 + p * 200));
  g.lineTo(x1, 340);
  g.closePath();
  g.fillStyle = grad;
  g.fill();
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(x0 + i * step, 140 + p * 200) : g.moveTo(x0, 140 + p * 200)));
  g.strokeStyle = MINT;
  g.lineWidth = 5;
  g.stroke();

  // departments
  rr(g, 248, 400, w - 284, h - 428, 18, "#ffffff");
  font(g, 20, 700);
  g.fillStyle = INK;
  g.fillText("By department", 276, 440);
  [0.82, 0.64, 0.5, 0.36].forEach((v, i) => {
    const y = 466 + i * 34;
    if (y > h - 40) return;
    bar(g, 276, y, 130, "#d9dbd4");
    bar(g, 440, y, (w - 520) * 1, LINE);
    bar(g, 440, y, (w - 520) * v, i === 0 ? AMBER : MINT);
  });
}

export function drawLoza(g: G, w: number, h: number) {
  chrome(g, w, h, "Loza", "#a6823f");
  font(g, 34, 700);
  g.fillStyle = INK;
  g.fillText("My tools", 248, 70);
  rr(g, w - 196, 38, 160, 44, 22, "#a6823f");
  font(g, 20, 700);
  g.fillStyle = "#ffffff";
  g.fillText("+ New tool", w - 168, 67);

  const colors = ["#a6823f", EMERALD, AMBER, MINT, PINK, "#a6823f"];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cw = (w - 284 - 40) / 3;
    const x = 248 + col * (cw + 20);
    const y = 104 + row * 150;
    rr(g, x, y, cw, 130, 18, "#ffffff");
    rr(g, x + 20, y + 20, 44, 44, 12, `${colors[i]}22`);
    rr(g, x + 32, y + 32, 20, 20, 6, colors[i]);
    bar(g, x + 20, y + 82, cw * 0.55, "#d6d8d1", 14);
    bar(g, x + 20, y + 104, cw * 0.75, LINE, 10);
  }
  // prompt bar
  const y = 420;
  rr(g, 248, y, w - 284, 84, 22, "#ffffff");
  bar(g, 280, y + 36, (w - 284) * 0.5, "#d6d8d1", 14);
  rr(g, w - 170, y + 18, 110, 48, 24, INK);
  font(g, 20, 700);
  g.fillStyle = "#ffffff";
  g.fillText("Run", w - 134, y + 49);
  bar(g, 248, y + 110, (w - 284) * 0.7, LINE, 12);
  bar(g, 248, y + 134, (w - 284) * 0.5, LINE, 12);
}

export function drawSkinSync(g: G, w: number, h: number) {
  g.fillStyle = "#fbf7f4";
  g.fillRect(0, 0, w, h);
  font(g, 30, 700);
  g.fillStyle = INK;
  g.fillText("SkinSync", 34, 74);
  bar(g, 34, 92, 150, "#e6ddd6");
  // face card
  rr(g, 24, 124, w - 48, 420, 28, "#ffffff");
  const cx = w / 2;
  const cy = 330;
  g.fillStyle = "#f4dccd";
  g.beginPath();
  g.ellipse(cx, cy, 108, 140, 0, 0, Math.PI * 2);
  g.fill();
  // face mesh points
  g.fillStyle = EMERALD;
  for (let i = 0; i < 70; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const r = Math.sqrt((i + 0.5) / 70);
    const x = cx + Math.cos(a) * r * 100;
    const y = cy + Math.sin(a) * r * 130;
    g.beginPath();
    g.arc(x, y, 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgba(14,107,87,0.35)";
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(cx, cy, 108, 140, 0, 0, Math.PI * 2);
  g.stroke();
  // scan line
  g.fillStyle = "rgba(47,158,122,0.85)";
  g.fillRect(48, cy - 30, w - 96, 4);
  // results
  font(g, 22, 700);
  g.fillStyle = INK;
  g.fillText("Your results", 34, 600);
  [
    [0.78, MINT],
    [0.52, AMBER],
    [0.66, EMERALD],
  ].forEach(([v, c], i) => {
    const y = 630 + i * 50;
    bar(g, 34, y, 120, "#e3dbd5", 12);
    bar(g, 34, y + 22, w - 68, "#efe9e4", 12);
    bar(g, 34, y + 22, (w - 68) * (v as number), c as string, 12);
  });
}

export function drawStreamVerse(g: G, w: number, h: number) {
  g.fillStyle = "#1b1e24";
  g.fillRect(0, 0, w, h);
  font(g, 30, 700);
  g.fillStyle = "#ffffff";
  g.fillText("StreamVerse", 34, 74);
  // preview
  const grad = g.createLinearGradient(0, 110, w, 420);
  grad.addColorStop(0, "#0e6b57");
  grad.addColorStop(1, "#c4a062");
  rr(g, 24, 110, w - 48, 300, 26, "#000");
  g.fillStyle = grad;
  g.beginPath();
  g.roundRect(24, 110, w - 48, 300, 26);
  g.fill();
  rr(g, 44, 130, 84, 34, 17, "#d0675f");
  font(g, 18, 700);
  g.fillStyle = "#ffffff";
  g.fillText("LIVE", 64, 153);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.beginPath();
  g.moveTo(w / 2 - 22, 230);
  g.lineTo(w / 2 + 30, 260);
  g.lineTo(w / 2 - 22, 290);
  g.closePath();
  g.fill();
  // destinations
  font(g, 22, 700);
  g.fillStyle = "#ffffff";
  g.fillText("Streaming to", 34, 462);
  const dest = ["#d0675f", "#a6823f", "#2f9e7a", "#c4a062"];
  dest.forEach((c, i) => {
    const y = 490 + i * 66;
    rr(g, 24, y, w - 48, 54, 16, "#262a32");
    rr(g, 44, y + 13, 28, 28, 14, c);
    bar(g, 88, y + 21, 120 + (i % 2) * 40, "#3b404a", 12);
    rr(g, w - 98, y + 14, 50, 26, 13, "#0e6b57");
    rr(g, w - 72, y + 17, 20, 20, 10, "#ffffff");
  });
}

export const drawers = {
  inmind: drawInMind,
  khazra: drawKhazra,
  loza: drawLoza,
  skinsync: drawSkinSync,
  streamverse: drawStreamVerse,
} as const;
