// scenes.js — the harbor paintings and their differences.
// One procedural harbor, three lights (dawn, noon, dusk).
// drawScene(ctx, level, applied) paints the original when
// `applied` is empty, and the copy when it holds difference
// ids: each id flips exactly one painted detail.

export const PANEL_W = 560;
export const PANEL_H = 420;

export const DIFFS = {
  sunRays:    { x: 472, y: 68,  r: 46, label: "the sun lost its rays" },
  extraCloud: { x: 262, y: 44,  r: 44, label: "an extra cloud drifted in" },
  extraBird:  { x: 348, y: 92,  r: 34, label: "one more gull in the sky" },
  lighthouse: { x: 74,  y: 168, r: 40, label: "the lighthouse stripes changed colour" },
  window:     { x: 238, y: 232, r: 30, label: "a cottage window went dark" },
  sail:       { x: 368, y: 262, r: 46, label: "the big sail turned striped" },
  flag:       { x: 368, y: 196, r: 30, label: "the mast flag changed colour" },
  cat:        { x: 446, y: 382, r: 36, label: "the dock cat vanished" },
  crate:      { x: 118, y: 382, r: 40, label: "an extra crate on the dock" },
  buoy:       { x: 298, y: 352, r: 32, label: "the buoy changed colour" },
  lantern:    { x: 524, y: 330, r: 36, label: "the dock lantern changed" },
  gull:       { x: 36,  y: 336, r: 34, label: "the gull left its post" },
  hullStripe: { x: 478, y: 330, r: 40, label: "the fishing boat lost its stripe" },
  moon:       { x: 472, y: 68,  r: 44, label: "the moon changed shape" },
  stars:      { x: 180, y: 60,  r: 52, label: "extra stars came out" },
};

export const LEVELS = [
  {
    name: "1 · Dawn", seconds: 120,
    diffs: ["sunRays", "sail", "cat", "window", "buoy"],
    sky: ["#f7c98b", "#f2a56b", "#e88ca0"], sea: ["#4d8fa8", "#2f6d8a"],
    sun: "#fff3b0", hill: "#7a6a8a", dock: "#8a5a34",
  },
  {
    name: "2 · Noon", seconds: 150,
    diffs: ["extraCloud", "lighthouse", "flag", "crate", "gull", "hullStripe", "extraBird"],
    sky: ["#8fd0f2", "#bfe6f7", "#e8f7fd"], sea: ["#3fa7c4", "#22708f"],
    sun: "#fff8c9", hill: "#5f8f6a", dock: "#96683c",
  },
  {
    name: "3 · Dusk", seconds: 180,
    diffs: ["moon", "stars", "lantern", "lighthouse", "sail", "cat", "window", "buoy", "extraBird"],
    sky: ["#2c3a6e", "#5a4a86", "#c96f7d"], sea: ["#2c5a7d", "#183a56"],
    sun: "#f4ead8", hill: "#3c3a5e", dock: "#6e4526",
  },
];

function circle(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function poly(ctx, points, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function cloud(ctx, x, y, s, fill) {
  ellipse(ctx, x, y, 42 * s, 17 * s, fill);
  ellipse(ctx, x - 26 * s, y + 6 * s, 28 * s, 13 * s, fill);
  ellipse(ctx, x + 28 * s, y + 6 * s, 30 * s, 14 * s, fill);
  ellipse(ctx, x + 2 * s, y - 12 * s, 26 * s, 15 * s, fill);
}

function bird(ctx, x, y, s, ink) {
  ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y);
  ctx.quadraticCurveTo(x - 5 * s, y - 8 * s, x, y);
  ctx.quadraticCurveTo(x + 5 * s, y - 8 * s, x + 13 * s, y);
  ctx.stroke();
}

function drawSky(ctx, level, applied, dusk) {
  const grad = ctx.createLinearGradient(0, 0, 0, 260);
  grad.addColorStop(0, level.sky[0]);
  grad.addColorStop(0.6, level.sky[1]);
  grad.addColorStop(1, level.sky[2]);
  rect(ctx, 0, 0, PANEL_W, 262, grad);
  if (dusk) {
    const stars = [[60, 40], [120, 78], [210, 34], [300, 66], [392, 30], [150, 110], [430, 120]];
    if (applied.has("stars")) stars.push([180, 60], [238, 92], [96, 140], [330, 118]);
    for (const [x, y] of stars) circle(ctx, x, y, 2.2, "#fff8dc");
  }
  // Sun (dawn/noon) or moon (dusk), top right.
  if (dusk) {
    circle(ctx, 472, 68, 30, level.sun);
    if (applied.has("moon")) circle(ctx, 488, 58, 26, level.sky[0]);
    else { circle(ctx, 462, 60, 5, "#d8cbb2"); circle(ctx, 482, 80, 4, "#d8cbb2"); }
  } else {
    if (!applied.has("sunRays")) {
      ctx.strokeStyle = "#ffe9a3"; ctx.lineWidth = 5; ctx.lineCap = "round";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(472 + Math.cos(a) * 40, 68 + Math.sin(a) * 40);
        ctx.lineTo(472 + Math.cos(a) * 54, 68 + Math.sin(a) * 54);
        ctx.stroke();
      }
    }
    circle(ctx, 472, 68, 32, level.sun);
    circle(ctx, 472, 68, 32, "rgba(255,190,90,0.25)");
  }
  const cloudFill = dusk ? "rgba(70,60,110,0.85)" : "rgba(255,252,246,0.92)";
  cloud(ctx, 104, 62, 1, cloudFill);
  cloud(ctx, 408, 118, 0.75, cloudFill);
  if (applied.has("extraCloud")) cloud(ctx, 262, 44, 0.9, cloudFill);
  const ink = dusk ? "#1d2440" : "#33566b";
  bird(ctx, 196, 104, 1, ink);
  bird(ctx, 238, 128, 0.8, ink);
  bird(ctx, 150, 140, 0.7, ink);
  if (applied.has("extraBird")) bird(ctx, 348, 92, 1.1, ink);
}

function drawShore(ctx, level, applied, dusk) {
  // Distant hills and the cottage row.
  poly(ctx, [[0, 262], [90, 196], [190, 238], [300, 204], [420, 244], [560, 214], [560, 262]], level.hill);
  const cottages = [
    { x: 150, w: 62, h: 52, wall: "#f2e3c2", roof: "#b5523f" },
    { x: 222, w: 56, h: 62, wall: "#e8d8f0", roof: "#5a6e9e" },
    { x: 288, w: 58, h: 48, wall: "#f7ecd4", roof: "#7d9b57" },
  ];
  for (const c of cottages) {
    rect(ctx, c.x, 262 - c.h, c.w, c.h, dusk ? shade(c.wall) : c.wall);
    poly(ctx, [[c.x - 6, 262 - c.h], [c.x + c.w / 2, 262 - c.h - 26], [c.x + c.w + 6, 262 - c.h]], c.roof);
    rect(ctx, c.x + c.w / 2 - 8, 262 - 26, 16, 26, "#6b4423");
  }
  // Windows; the middle cottage's left window is a difference.
  const lit = dusk || level.name.includes("Dawn");
  const win = (x, y, on) => rect(ctx, x, y, 13, 16, on ? "#ffd76e" : "#42566b");
  win(164, 226, lit); win(192, 226, false);
  win(232, 224, lit && !applied.has("window")); win(256, 224, lit);
  win(302, 230, false); win(324, 230, lit);
  // Lighthouse on its rock, left.
  poly(ctx, [[28, 300], [120, 300], [104, 262], [44, 262]], "#5d5a66");
  const stripe = applied.has("lighthouse") ? "#2e8b8b" : "#d84f3f";
  poly(ctx, [[56, 262], [92, 262], [88, 196], [60, 196]], "#f7f2e4");
  poly(ctx, [[58, 240], [90, 240], [89, 222], [59, 222]], stripe);
  poly(ctx, [[60, 208], [88, 208], [88, 196], [60, 196]], stripe);
  rect(ctx, 58, 182, 32, 16, "#33424f");
  circle(ctx, 74, 190, 6, dusk ? "#ffe9a3" : "#cfe3ec");
  poly(ctx, [[52, 182], [96, 182], [74, 160]], "#33424f");
  if (dusk) poly(ctx, [[80, 190], [300, 150], [300, 214]], "rgba(255,233,163,0.20)");
}

function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) * 0.62, g = ((n >> 8) & 255) * 0.62, b = (n & 255) * 0.7;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function drawSea(ctx, level, applied, dusk) {
  const grad = ctx.createLinearGradient(0, 262, 0, 372);
  grad.addColorStop(0, level.sea[0]);
  grad.addColorStop(1, level.sea[1]);
  rect(ctx, 0, 262, PANEL_W, 110, grad);
  // Sun/moon glitter path and wavelets, fixed pseudo-random.
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 540 + 8, y = 272 + rnd() * 92, w = 12 + rnd() * 22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  }
  ctx.strokeStyle = dusk ? "rgba(244,234,216,0.5)" : "rgba(255,220,140,0.55)";
  for (let i = 0; i < 12; i++) {
    const y = 270 + i * 8, w = 14 + rnd() * 30;
    ctx.beginPath(); ctx.moveTo(472 - w / 2, y); ctx.lineTo(472 + w / 2, y); ctx.stroke();
  }
  // Buoy.
  const buoy = applied.has("buoy") ? "#f2c230" : "#d84f3f";
  poly(ctx, [[286, 362], [310, 362], [304, 340], [292, 340]], buoy);
  rect(ctx, 288, 348, 20, 6, "#f7f2e4");
  circle(ctx, 298, 336, 5, buoy);
  ellipse(ctx, 298, 366, 22, 5, "rgba(255,255,255,0.35)");
}

function drawBoats(ctx, level, applied, dusk) {
  // Big sailboat, centre.
  ellipse(ctx, 368, 332, 74, 8, "rgba(255,255,255,0.3)");
  poly(ctx, [[312, 306], [428, 306], [406, 332], [332, 332]], "#7a4a2a");
  rect(ctx, 312, 300, 116, 9, "#96683c");
  rect(ctx, 365, 196, 6, 108, "#5d3a1e");
  const flag = applied.has("flag") ? "#2e8b8b" : "#d84f3f";
  poly(ctx, [[371, 196], [398, 204], [371, 214]], flag);
  if (applied.has("sail")) {
    poly(ctx, [[374, 214], [374, 298], [424, 298]], "#f7f2e4");
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(374, 214); ctx.lineTo(374, 298); ctx.lineTo(424, 298);
    ctx.closePath(); ctx.clip();
    for (let i = 0; i < 4; i++) rect(ctx, 374, 226 + i * 20, 56, 10, "#d84f3f");
    ctx.restore();
  } else {
    poly(ctx, [[374, 214], [374, 298], [424, 298]], "#fdfaf0");
  }
  poly(ctx, [[362, 224], [362, 298], [322, 298]], dusk ? "#e8dcc4" : "#f3e5c8");
  circle(ctx, 368, 316, 6, "#ffd76e");
  // Rowboat, left.
  ellipse(ctx, 168, 352, 52, 6, "rgba(255,255,255,0.3)");
  poly(ctx, [[124, 334], [214, 334], [196, 354], [142, 354]], "#4f7d5a");
  rect(ctx, 124, 328, 90, 8, "#679a73");
  ctx.strokeStyle = "#5d3a1e"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(196, 330); ctx.lineTo(232, 356); ctx.stroke();
  // Fishing boat, right, with its stripe.
  ellipse(ctx, 478, 348, 58, 7, "rgba(255,255,255,0.3)");
  poly(ctx, [[430, 322], [528, 322], [508, 348], [448, 348]], "#3f5e7d");
  if (!applied.has("hullStripe")) rect(ctx, 434, 330, 90, 7, "#f2c230");
  rect(ctx, 462, 292, 40, 32, "#f2e3c2");
  rect(ctx, 470, 300, 14, 14, dusk ? "#ffd76e" : "#42566b");
  poly(ctx, [[458, 292], [506, 292], [482, 276]], "#b5523f");
  rect(ctx, 514, 282, 5, 42, "#5d3a1e");
  circle(ctx, 516, 278, 5, "#ffd76e");
}

function drawDock(ctx, level, applied, dusk) {
  rect(ctx, 0, 372, PANEL_W, 48, level.dock);
  ctx.strokeStyle = "rgba(60,36,16,0.55)"; ctx.lineWidth = 2;
  for (let x = 24; x < PANEL_W; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, 372); ctx.lineTo(x - 10, 420); ctx.stroke();
  }
  rect(ctx, 0, 372, PANEL_W, 6, "rgba(255,230,190,0.35)");
  // Crates and a barrel, left.
  const crate = (x, y, s) => {
    rect(ctx, x, y, s, s, "#b5834d");
    ctx.strokeStyle = "#7a5527"; ctx.lineWidth = 3;
    ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y); ctx.lineTo(x, y + s);
    ctx.stroke();
  };
  crate(84, 376, 42);
  crate(130, 386, 34);
  if (applied.has("crate")) crate(102, 338, 38);
  ellipse(ctx, 196, 400, 20, 24, "#8a5a34");
  rect(ctx, 176, 388, 40, 5, "#5d3a1e");
  rect(ctx, 176, 406, 40, 5, "#5d3a1e");
  // Gull on its post, far left.
  rect(ctx, 30, 344, 10, 34, "#5d3a1e");
  if (!applied.has("gull")) {
    ellipse(ctx, 36, 334, 17, 11, "#fdfaf0");
    circle(ctx, 50, 326, 8, "#fdfaf0");
    poly(ctx, [[57, 326], [68, 329], [57, 332]], "#f2a03d");
    circle(ctx, 52, 324, 2, "#26313c");
    poly(ctx, [[22, 332], [8, 324], [24, 340]], "#c9d6e2");
  }
  // Lantern post, right.
  rect(ctx, 520, 330, 8, 48, "#33424f");
  const litLantern = dusk ? !applied.has("lantern") : applied.has("lantern");
  if (litLantern) circle(ctx, 524, 322, 26, "rgba(255,215,110,0.35)");
  rect(ctx, 512, 308, 24, 28, "#33424f");
  rect(ctx, 516, 312, 16, 20, litLantern ? "#ffd76e" : "#9fb6c4");
  poly(ctx, [[508, 308], [540, 308], [524, 294]], "#33424f");
  // The dock cat, sitting proud, unless it vanished.
  if (!applied.has("cat")) {
    ellipse(ctx, 446, 392, 24, 20, "#e08a3c");
    circle(ctx, 446, 364, 16, "#e89a4c");
    poly(ctx, [[434, 354], [436, 338], [446, 350]], "#e08a3c");
    poly(ctx, [[458, 354], [456, 338], [446, 350]], "#e08a3c");
    circle(ctx, 440, 362, 2.4, "#26313c");
    circle(ctx, 452, 362, 2.4, "#26313c");
    ctx.strokeStyle = "#c96f2a"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(466, 404); ctx.quadraticCurveTo(492, 400, 488, 378); ctx.stroke();
    ellipse(ctx, 434, 410, 10, 5, "#f7d9ae");
    ellipse(ctx, 458, 410, 10, 5, "#f7d9ae");
  }
}

export function drawScene(ctx, level, applied) {
  const dusk = level.name.includes("Dusk");
  drawSky(ctx, level, applied, dusk);
  drawShore(ctx, level, applied, dusk);
  drawSea(ctx, level, applied, dusk);
  drawBoats(ctx, level, applied, dusk);
  drawDock(ctx, level, applied, dusk);
  // Soft vignette so both panels read as paintings.
  const v = ctx.createRadialGradient(280, 210, 240, 280, 210, 430);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(20,16,40,0.22)");
  rect(ctx, 0, 0, PANEL_W, PANEL_H, v);
}
