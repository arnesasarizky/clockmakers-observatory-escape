// render.js — the whole room is drawn procedurally on one canvas:
// moonlit window, ticking clock, mobiles, orrery, and a door wearing
// its three locks where everyone can read them. No image assets at all.

var HUD_BUTTONS = [
  { id: 'journal', label: '📖 Journal (J)', x: 716, y: 8, w: 128, h: 36 },
  { id: 'hint',    label: '💡 Hint (H)',    x: 852, y: 8, w: 104, h: 36 },
  { id: 'pause',   label: '⏸ Pause',       x: 964, y: 8, w: 96,  h: 36 },
  { id: 'mute',    label: '🔊 Sound',       x: 1068, y: 8, w: 100, h: 36 },
  { id: 'restart', label: '↺ Restart',      x: 1176, y: 8, w: 96,  h: 36 }
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function seededRandom(seed) {
  var s = seed;
  return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

var STARS = (function () {
  var rnd = seededRandom(4186), out = [];
  for (var i = 0; i < 150; i++) out.push({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.7, p: rnd() * 6.28 });
  return out;
})();

var DUST = (function () {
  var rnd = seededRandom(777), out = [];
  for (var i = 0; i < 46; i++) out.push({ x: 300 + rnd() * 520, y: 90 + rnd() * 460, r: 0.8 + rnd() * 1.8, p: rnd() * 6.28, sp: 0.2 + rnd() * 0.5 });
  return out;
})();

function drawWallAndFloor(ctx, t) {
  var wall = ctx.createLinearGradient(0, 52, 0, 545);
  wall.addColorStop(0, '#123a44'); wall.addColorStop(0.6, '#0e3038'); wall.addColorStop(1, '#0a262e');
  ctx.fillStyle = wall; ctx.fillRect(0, 52, 1280, 493);
  // damask diamonds, barely there
  ctx.strokeStyle = 'rgba(201,164,92,0.07)'; ctx.lineWidth = 1;
  for (var x = -40; x < 1320; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 52); ctx.lineTo(x + 240, 545); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 240, 52); ctx.lineTo(x, 545); ctx.stroke();
  }
  // wainscot + skirting
  ctx.fillStyle = '#082028'; ctx.fillRect(0, 486, 1280, 59);
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(0, 484, 1280, 3);
  // floorboards in perspective
  var floor = ctx.createLinearGradient(0, 545, 0, 628);
  floor.addColorStop(0, '#4a3220'); floor.addColorStop(1, '#2c1c10');
  ctx.fillStyle = floor; ctx.fillRect(0, 545, 1280, 83);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (var i = 0; i <= 16; i++) {
    ctx.beginPath(); ctx.moveTo(i * 80, 545); ctx.lineTo(i * 80 - 46, 628); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 578); ctx.lineTo(1280, 578); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 604); ctx.lineTo(1280, 604); ctx.stroke();
  // rug
  ctx.save();
  ctx.translate(600, 590); ctx.scale(1, 0.32);
  var rug = ctx.createRadialGradient(0, 0, 30, 0, 0, 330);
  rug.addColorStop(0, '#6e2f35'); rug.addColorStop(0.75, '#54242c'); rug.addColorStop(1, '#3c1a22');
  ctx.fillStyle = rug;
  ctx.beginPath(); ctx.arc(0, 0, 330, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 308, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,164,92,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 240, 0, 6.29); ctx.stroke();
  ctx.restore();
}

function drawArchedWindow(ctx, t) {
  var x = 330, y = 66, w = 222, h = 292;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 90);
  ctx.lineTo(x + w, y + h); ctx.closePath();
  ctx.clip();
  var sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#04101f'); sky.addColorStop(0.7, '#0a2438'); sky.addColorStop(1, '#123650');
  ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);
  STARS.forEach(function (s) {
    var tw = 0.55 + 0.45 * Math.sin(t * 1.7 + s.p);
    ctx.fillStyle = 'rgba(230,242,255,' + (0.85 * tw).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x + s.x * w, y + s.y * h * 0.92, s.r, 0, 6.29); ctx.fill();
  });
  // the four bright stars — the clue, in plain sight
  var bright = [[0.18, 0.34], [0.42, 0.2], [0.64, 0.3], [0.86, 0.16]];
  ctx.strokeStyle = 'rgba(160,220,255,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  bright.forEach(function (b, i) {
    var bx = x + b[0] * w, by = y + b[1] * h;
    if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
  });
  ctx.stroke();
  bright.forEach(function (b) {
    var bx = x + b[0] * w, by = y + b[1] * h;
    var glow = ctx.createRadialGradient(bx, by, 1, bx, by, 17);
    glow.addColorStop(0, 'rgba(200,235,255,0.95)'); glow.addColorStop(1, 'rgba(200,235,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 3.1, 0, 6.29); ctx.fill();
  });
  // moon
  var mx = x + 168, my = y + 62;
  var halo = ctx.createRadialGradient(mx, my, 8, mx, my, 62);
  halo.addColorStop(0, 'rgba(240,246,220,0.5)'); halo.addColorStop(1, 'rgba(240,246,220,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 62, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2eed6'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(190,190,165,0.55)';
  [[-8, -6, 6], [9, 8, 4.5], [3, -13, 3.6], [-13, 10, 3.4]].forEach(function (c) {
    ctx.beginPath(); ctx.arc(mx + c[0], my + c[1], c[2], 0, 6.29); ctx.fill();
  });
  // rooftops silhouette
  ctx.fillStyle = '#06131d';
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + h - 34); ctx.lineTo(x + 52, y + h - 58);
  ctx.lineTo(x + 104, y + h - 34); ctx.lineTo(x + 150, y + h - 66); ctx.lineTo(x + w, y + h - 40);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,196,92,0.9)';
  [[38, -26], [126, -44], [188, -24]].forEach(function (win) {
    ctx.fillRect(x + win[0], y + h + win[1], 7, 9);
  });
  ctx.restore();
  // frame + mullions
  ctx.strokeStyle = '#5d4517'; ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 90);
  ctx.quadraticCurveTo(x, y, x + w / 2, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + 90);
  ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.strokeStyle = 'rgba(93,69,23,0.9)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 8); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 150); ctx.lineTo(x + w, y + 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + 238); ctx.lineTo(x + w, y + 238); ctx.stroke();
  // curtains
  [x - 6, x + w - 34].forEach(function (cx) {
    var curt = ctx.createLinearGradient(cx, 0, cx + 44, 0);
    curt.addColorStop(0, '#3d1f33'); curt.addColorStop(0.5, '#5c2c47'); curt.addColorStop(1, '#331a2b');
    ctx.fillStyle = curt;
    ctx.beginPath();
    ctx.moveTo(cx, y - 4); ctx.quadraticCurveTo(cx + 46, y + 60, cx + 30, y + h + 16);
    ctx.lineTo(cx - 4, y + h + 16); ctx.closePath(); ctx.fill();
  });
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(x - 14, y - 12, w + 28, 7);
}

function drawMoonlightShaft(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  var shaft = ctx.createLinearGradient(360, 90, 760, 600);
  shaft.addColorStop(0, 'rgba(170,215,255,0.13)'); shaft.addColorStop(1, 'rgba(170,215,255,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(356, 96); ctx.lineTo(540, 80); ctx.lineTo(830, 600); ctx.lineTo(520, 612);
  ctx.closePath(); ctx.fill();
  DUST.forEach(function (d) {
    var dx = d.x + Math.sin(t * d.sp + d.p) * 14;
    var dy = d.y + ((t * 6 * d.sp + d.p * 30) % 70) - 35;
    ctx.fillStyle = 'rgba(220,238,255,0.35)';
    ctx.beginPath(); ctx.arc(dx, dy, d.r, 0, 6.29); ctx.fill();
  });
  ctx.restore();
}

function drawGrandfatherClock(ctx, t) {
  var x = 70, y = 112, w = 112;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 6, y + 10, w, 432, 12); ctx.fill();
  var wood = ctx.createLinearGradient(x, 0, x + w, 0);
  wood.addColorStop(0, '#3c2716'); wood.addColorStop(0.5, '#5a3b20'); wood.addColorStop(1, '#33200f');
  ctx.fillStyle = wood; rr(ctx, x, y, w, 432, 12); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2; rr(ctx, x + 5, y + 5, w - 10, 422, 9); ctx.stroke();
  // arched hood + face
  ctx.fillStyle = '#2c1c0e';
  ctx.beginPath(); ctx.arc(x + w / 2, y + 66, 48, Math.PI, 0); ctx.lineTo(x + w - 8, y + 118);
  ctx.lineTo(x + 8, y + 118); ctx.closePath(); ctx.fill();
  var face = ctx.createRadialGradient(x + w / 2, y + 66, 6, x + w / 2, y + 66, 46);
  face.addColorStop(0, '#f7ecc9'); face.addColorStop(1, '#ddc491');
  ctx.fillStyle = face; ctx.beginPath(); ctx.arc(x + w / 2, y + 66, 44, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 66, 44, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#3a2a10'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  var numerals = ['XII', 'III', 'VI', 'IX'];
  numerals.forEach(function (n, i) {
    var a = i * Math.PI / 2 - Math.PI / 2;
    ctx.fillText(n, x + w / 2 + Math.cos(a) * 31, y + 66 + Math.sin(a) * 31 + 4.5);
  });
  for (var i = 0; i < 12; i++) {
    var a2 = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + Math.cos(a2) * 38, y + 66 + Math.sin(a2) * 38);
    ctx.lineTo(x + w / 2 + Math.cos(a2) * 42, y + 66 + Math.sin(a2) * 42);
    ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2; ctx.stroke();
  }
  var elapsed = G.started ? G.timeSec : 0;
  var minuteAngle = -Math.PI / 2 + (elapsed % 3600) / 3600 * Math.PI * 2;
  var hourAngle = -Math.PI / 2 + (elapsed % 43200) / 43200 * Math.PI * 2;
  ctx.strokeStyle = '#241a05'; ctx.lineCap = 'round';
  ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 66);
  ctx.lineTo(x + w / 2 + Math.cos(hourAngle) * 24, y + 66 + Math.sin(hourAngle) * 24); ctx.stroke();
  ctx.lineWidth = 3.4; ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 66);
  ctx.lineTo(x + w / 2 + Math.cos(minuteAngle) * 36, y + 66 + Math.sin(minuteAngle) * 36); ctx.stroke();
  ctx.fillStyle = '#8a6a2f'; ctx.beginPath(); ctx.arc(x + w / 2, y + 66, 4.5, 0, 6.29); ctx.fill();
  // glass trunk + pendulum
  ctx.fillStyle = 'rgba(10,26,32,0.85)'; rr(ctx, x + 18, y + 140, w - 36, 196, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.65)'; ctx.lineWidth = 2; rr(ctx, x + 18, y + 140, w - 36, 196, 8); ctx.stroke();
  var swing = G.flags.clockWound ? Math.sin(t * 3.14) * 0.34 : 0.1;
  var px = x + w / 2, py = y + 150;
  var bx = px + Math.sin(swing) * 150, by = py + Math.cos(swing) * 150;
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
  var bob = ctx.createRadialGradient(bx - 5, by - 5, 3, bx, by, 21);
  bob.addColorStop(0, '#ffe9a8'); bob.addColorStop(1, '#a97f37');
  ctx.fillStyle = bob; ctx.beginPath(); ctx.arc(bx, by, 20, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.16)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x + 30, y + 330); ctx.lineTo(x + 58, y + 146); ctx.stroke();
  // base compartment (where the gear hid)
  ctx.fillStyle = G.flags.clockWound ? '#241708' : '#43301a';
  rr(ctx, x + 14, y + 356, w - 28, 56, 7); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.8; rr(ctx, x + 14, y + 356, w - 28, 56, 7); ctx.stroke();
  ctx.fillStyle = '#f6d98a'; ctx.beginPath(); ctx.arc(x + w / 2, y + 384, 5, 0, 6.29); ctx.fill();
  ctx.font = 'bold 12.5px Georgia'; ctx.fillStyle = G.flags.clockWound ? '#8ff5c8' : '#e8b4a0';
  ctx.fillText(G.flags.clockWound ? '♪ TICKING ♪' : 'RUN DOWN', x + w / 2, y + 350);
}

function drawDeskAndLamp(ctx, t) {
  var x = 232, y = 452, w = 212;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
  ctx.ellipse(x + w / 2, 562, 128, 13, 0, 0, 6.29); ctx.fill();
  var wood = ctx.createLinearGradient(0, y, 0, 556);
  wood.addColorStop(0, '#5a3b20'); wood.addColorStop(1, '#38240f');
  ctx.fillStyle = wood; rr(ctx, x, y, w, 104, 8); ctx.fill();
  ctx.fillStyle = '#6e4a28'; rr(ctx, x - 8, y - 12, w + 16, 18, 6); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.6; rr(ctx, x - 8, y - 12, w + 16, 18, 6); ctx.stroke();
  // drawer front — the first thing to search
  var open = G.flags.drawerOpen;
  ctx.fillStyle = open ? '#1d1206' : '#4a3018';
  rr(ctx, x + 26, y + 22 + (open ? 10 : 0), w - 52, 52, 6); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2;
  rr(ctx, x + 26, y + 22 + (open ? 10 : 0), w - 52, 52, 6); ctx.stroke();
  ctx.fillStyle = '#f6d98a';
  ctx.beginPath(); ctx.arc(x + w / 2, y + 48 + (open ? 10 : 0), 6, 0, 6.29); ctx.fill();
  ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#f3e5c3';
  ctx.fillText(open ? 'DRAWER · SEARCHED' : 'DESK DRAWER', x + w / 2, y + 94);
  // papers, ink, quill
  ctx.save(); ctx.translate(x + 52, y - 20); ctx.rotate(-0.1);
  ctx.fillStyle = '#e9dcba'; ctx.fillRect(-34, -12, 68, 26);
  ctx.strokeStyle = 'rgba(90,70,40,0.6)'; ctx.lineWidth = 1;
  for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-28, -5 + i * 7); ctx.lineTo(26, -5 + i * 7); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#141c2e'; ctx.beginPath(); ctx.arc(x + 116, y - 18, 8, 0, 6.29); ctx.fill();
  // lamp with flickering flame
  var lx = x + 172, ly = y - 14;
  var flick = 0.86 + 0.14 * Math.sin(t * 11) * Math.sin(t * 5.3 + 1.7);
  var glow = ctx.createRadialGradient(lx, ly - 46, 4, lx, ly - 46, 150 * flick);
  glow.addColorStop(0, 'rgba(255,190,90,0.5)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly - 46, 150 * flick, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 40); ctx.stroke();
  ctx.fillStyle = '#8a6a2f'; ctx.beginPath(); ctx.ellipse(lx, ly + 2, 22, 6, 0, 0, 6.29); ctx.fill();
  var shade = ctx.createLinearGradient(lx - 34, 0, lx + 34, 0);
  shade.addColorStop(0, '#7a4a1e'); shade.addColorStop(0.5, '#c9862f'); shade.addColorStop(1, '#6e421a');
  ctx.fillStyle = shade;
  ctx.beginPath(); ctx.moveTo(lx - 36, ly - 38); ctx.lineTo(lx - 16, ly - 76);
  ctx.lineTo(lx + 16, ly - 76); ctx.lineTo(lx + 36, ly - 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,140,' + (0.85 * flick).toFixed(3) + ')';
  ctx.beginPath(); ctx.ellipse(lx, ly - 38, 30, 6, 0, 0, 6.29); ctx.fill();
}

function drawTelescope(ctx, t) {
  var bx = 478, by = 540;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
  ctx.ellipse(bx, by + 8, 92, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  [[-58, 0], [0, 6], [58, 0]].forEach(function (leg) {
    ctx.beginPath(); ctx.moveTo(bx, by - 118); ctx.lineTo(bx + leg[0], by + leg[1]); ctx.stroke();
  });
  ctx.fillStyle = '#8a6a2f'; ctx.beginPath(); ctx.arc(bx, by - 122, 13, 0, 6.29); ctx.fill();
  // tube angled up through the window
  ctx.save(); ctx.translate(bx, by - 128); ctx.rotate(-0.62);
  var tube = ctx.createLinearGradient(0, -17, 0, 17);
  tube.addColorStop(0, '#e8c877'); tube.addColorStop(0.45, '#b98f3e'); tube.addColorStop(1, '#7a5a22');
  ctx.fillStyle = tube; rr(ctx, -96, -16, 196, 32, 14); ctx.fill();
  ctx.fillStyle = '#5d4517';
  [-70, -18, 40, 84].forEach(function (rx) { ctx.fillRect(rx, -18, 9, 36); });
  ctx.fillStyle = '#2c1c0e'; rr(ctx, -118, -9, 26, 18, 6); ctx.fill();
  // objective lens: dark hole until fitted, then glass that catches moonlight
  ctx.beginPath(); ctx.ellipse(102, 0, 9, 16, 0, 0, 6.29);
  if (G.flags.lensFit) {
    var glass = ctx.createRadialGradient(99, -6, 2, 102, 0, 17);
    glass.addColorStop(0, '#dff4ff'); glass.addColorStop(0.6, '#6fb6d8'); glass.addColorStop(1, '#1d4a63');
    ctx.fillStyle = glass;
  } else ctx.fillStyle = '#05090d';
  ctx.fill();
  ctx.strokeStyle = '#f0d48c'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  ctx.fillStyle = G.flags.lensFit ? '#8ff5c8' : '#e8b4a0';
  ctx.fillText(G.flags.lensFit ? 'TELESCOPE · LENS FITTED' : 'TELESCOPE · NO LENS', bx, by + 30);
}

function drawMobiles(ctx, t) {
  var mobiles = [
    { x: 502, kind: 'comet', label: 'COMET' },
    { x: 614, kind: 'moon', label: 'MOON' },
    { x: 726, kind: 'star', label: 'STAR' }
  ];
  ctx.textAlign = 'center';
  mobiles.forEach(function (m, i) {
    var sway = Math.sin(t * 0.7 + i * 2.1) * 7;
    var topY = 96, cy = 176 + Math.sin(t * 0.9 + i) * 3;
    ctx.strokeStyle = 'rgba(243,229,195,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(m.x, topY); ctx.lineTo(m.x + sway, cy - 26); ctx.stroke();
    ctx.save(); ctx.translate(m.x + sway, cy);
    var glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
    glow.addColorStop(0, 'rgba(246,217,138,0.4)'); glow.addColorStop(1, 'rgba(246,217,138,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 42, 0, 6.29); ctx.fill();
    if (m.kind === 'comet') {
      ctx.strokeStyle = 'rgba(160,220,255,0.85)'; ctx.lineCap = 'round';
      for (var k = -2; k <= 2; k++) {
        ctx.lineWidth = 3.4 - Math.abs(k) * 0.7;
        ctx.beginPath(); ctx.moveTo(-6, k * 4);
        ctx.quadraticCurveTo(-30, k * 8 - 8, -52, k * 11 - 20); ctx.stroke();
      }
      ctx.fillStyle = '#dff4ff'; ctx.beginPath(); ctx.arc(4, 0, 13, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#9fd0ea'; ctx.beginPath(); ctx.arc(0, -4, 4, 0, 6.29); ctx.fill();
    } else if (m.kind === 'moon') {
      ctx.fillStyle = '#f2eed6';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#0e3038';
      ctx.beginPath(); ctx.arc(10, -6, 18, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = '#f6d98a';
      ctx.beginPath();
      for (var s = 0; s < 10; s++) {
        var a = s * Math.PI / 5 - Math.PI / 2;
        var rad = s % 2 === 0 ? 25 : 10.5;
        var sx = Math.cos(a) * rad, sy = Math.sin(a) * rad;
        if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a97f37'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
    ctx.font = 'bold 13px Georgia';
    var labelW = ctx.measureText(m.label).width + 18;
    ctx.fillStyle = 'rgba(6,24,30,0.82)';
    rr(ctx, m.x + sway - labelW / 2, cy + 34, labelW, 21, 10); ctx.fill();
    ctx.fillStyle = '#f3e5c3';
    ctx.fillText(m.label, m.x + sway, cy + 49);
  });
  ctx.font = 'italic 14px Georgia'; ctx.fillStyle = 'rgba(191,224,216,0.95)';
  ctx.fillText('the mobiles, in her order →', 614, 252);
}

function drawBookshelf(ctx) {
  var x = 604, y = 150, w = 126, h = 392;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 6, y + 8, w, h, 8); ctx.fill();
  ctx.fillStyle = '#38240f'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.8; rr(ctx, x + 4, y + 4, w - 8, h - 8, 6); ctx.stroke();
  var palette = ['#6e2f35', '#24505c', '#7a5a22', '#3c5a3a', '#4a3060', '#8a4a2a', '#2c4a6e'];
  var rnd = seededRandom(1234);
  for (var shelf = 0; shelf < 4; shelf++) {
    var sy = y + 18 + shelf * 94;
    var bx = x + 12;
    while (bx < x + w - 24) {
      var bw = 11 + rnd() * 9, bh = 58 + rnd() * 18;
      if (rnd() < 0.12) { bx += 14; continue; }
      ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
      ctx.fillRect(bx, sy + 74 - bh, bw, bh);
      ctx.fillStyle = 'rgba(246,217,138,0.75)';
      ctx.fillRect(bx + 2, sy + 74 - bh + 7, bw - 4, 2.4);
      ctx.fillRect(bx + 2, sy + 74 - bh + 14, bw - 4, 2.4);
      bx += bw + 2.5;
    }
    ctx.fillStyle = '#5a3b20'; ctx.fillRect(x + 8, sy + 74, w - 16, 7);
  }
  // little globe on top shelf
  ctx.fillStyle = '#2c6e8a'; ctx.beginPath(); ctx.arc(x + w - 30, y + 52, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7ab87a';
  ctx.beginPath(); ctx.ellipse(x + w - 36, y + 47, 8, 5, 0.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w - 22, y + 59, 6, 4, -0.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + w - 30, y + 52, 20, 0.4, 2.6); ctx.stroke();
}

function drawPainting(ctx, t) {
  var x = 764, y = 112, w = 160, h = 134;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, x + 5, y + 7, w, h, 6); ctx.fill();
  var frame = ctx.createLinearGradient(x, y, x + w, y + h);
  frame.addColorStop(0, '#c9a45c'); frame.addColorStop(0.5, '#8a6a2f'); frame.addColorStop(1, '#c9a45c');
  ctx.fillStyle = frame; rr(ctx, x, y, w, h, 6); ctx.fill();
  var sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#07182b'); sky.addColorStop(1, '#123650');
  ctx.fillStyle = sky; ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
  var rnd = seededRandom(99);
  ctx.fillStyle = 'rgba(230,242,255,0.8)';
  for (var i = 0; i < 42; i++) {
    ctx.beginPath();
    ctx.arc(x + 14 + rnd() * (w - 28), y + 14 + rnd() * (h - 40), 0.9 + rnd(), 0, 6.29);
    ctx.fill();
  }
  // four ringed stars — rings countable even in the painting
  var digits = [4, 1, 8, 6];
  var pts = [[0.16, 0.52], [0.4, 0.3], [0.63, 0.46], [0.86, 0.24]];
  ctx.strokeStyle = 'rgba(160,220,255,0.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  pts.forEach(function (p, i) {
    var px = x + 10 + p[0] * (w - 20), py = y + 10 + p[1] * (h - 34);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  pts.forEach(function (p, i) {
    var px = x + 10 + p[0] * (w - 20), py = y + 10 + p[1] * (h - 34);
    ctx.strokeStyle = 'rgba(246,217,138,0.8)'; ctx.lineWidth = 1.1;
    for (var r = 0; r < Math.min(digits[i], 4); r++) {
      ctx.beginPath(); ctx.arc(px, py, 5 + r * 3.4, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, 2.8, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = '#0a1c28';
  ctx.beginPath(); ctx.moveTo(x + 10, y + h - 10);
  ctx.quadraticCurveTo(x + w / 2, y + h - 44, x + w - 10, y + h - 10);
  ctx.closePath(); ctx.fill();
  ctx.font = 'italic 13px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#f3e5c3';
  ctx.fillText('“Four stars, ringed”', x + w / 2, y + h + 20);
}

function drawPlant(ctx, t) {
  var x = 794, baseY = 560;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath();
  ctx.ellipse(x, baseY + 4, 52, 9, 0, 0, 6.29); ctx.fill();
  var pot = ctx.createLinearGradient(x - 36, 0, x + 36, 0);
  pot.addColorStop(0, '#7a3c26'); pot.addColorStop(0.5, '#a3552f'); pot.addColorStop(1, '#6e3520');
  ctx.fillStyle = pot;
  ctx.beginPath(); ctx.moveTo(x - 38, baseY - 62); ctx.lineTo(x + 38, baseY - 62);
  ctx.lineTo(x + 27, baseY); ctx.lineTo(x - 27, baseY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a452a'; rr(ctx, x - 43, baseY - 76, 86, 18, 5); ctx.fill();
  ctx.fillStyle = '#2c1c10'; ctx.beginPath(); ctx.ellipse(x, baseY - 74, 38, 7, 0, 0, 6.29); ctx.fill();
  if (!G.flags.lensTaken) {
    // a glint of buried glass in the soil
    var glint = 0.5 + 0.5 * Math.sin(t * 3.2);
    ctx.fillStyle = 'rgba(190,235,255,' + (0.35 + 0.55 * glint).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x + 17, baseY - 76, 4.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(190,235,255,' + (0.7 * glint).toFixed(3) + ')'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 17, baseY - 88); ctx.lineTo(x + 17, baseY - 64);
    ctx.moveTo(x + 6, baseY - 76); ctx.lineTo(x + 28, baseY - 76); ctx.stroke();
  }
  for (var i = 0; i < 11; i++) {
    var a = -Math.PI / 2 + (i - 5) * 0.3 + Math.sin(t * 0.8 + i) * 0.02;
    var len = 74 + (i % 4) * 17;
    var tipX = x + Math.cos(a) * len, tipY = baseY - 76 + Math.sin(a) * len + 26;
    ctx.strokeStyle = i % 2 ? '#2e6e42' : '#3c8a52'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, baseY - 76);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.55, baseY - 76 + Math.sin(a) * len * 0.72, tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#35794a' : '#46a05e';
    ctx.beginPath(); ctx.ellipse(tipX, tipY, 13, 5.5, a + 0.7, 0, 6.29); ctx.fill();
  }
  ctx.font = 'bold 12.5px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#bfe0d8';
  ctx.fillText('FERN', x, baseY + 24);
}

function drawFireplace(ctx, t) {
  var x = 852, y = 318, w = 140, h = 222;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, x + 6, y + 8, w, h, 8); ctx.fill();
  var stone = ctx.createLinearGradient(x, 0, x + w, 0);
  stone.addColorStop(0, '#3d4448'); stone.addColorStop(0.5, '#525c60'); stone.addColorStop(1, '#333a3e');
  ctx.fillStyle = stone; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.6;
  for (var row = 0; row < 6; row++) {
    ctx.beginPath(); ctx.moveTo(x + 4, y + 30 + row * 34); ctx.lineTo(x + w - 4, y + 30 + row * 34); ctx.stroke();
  }
  ctx.fillStyle = '#5a3b20'; rr(ctx, x - 10, y - 14, w + 20, 18, 5); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.6; rr(ctx, x - 10, y - 14, w + 20, 18, 5); ctx.stroke();
  // mantel treasures: candlesticks + tiny clock
  [x + 22, x + w - 22].forEach(function (cx) {
    ctx.fillStyle = '#c9a45c'; ctx.fillRect(cx - 3, y - 44, 6, 30);
    ctx.fillStyle = '#f3e5c3'; ctx.fillRect(cx - 4, y - 62, 8, 20);
    var fl = 0.8 + 0.2 * Math.sin(t * 12 + cx);
    ctx.fillStyle = 'rgba(255,205,110,' + fl.toFixed(3) + ')';
    ctx.beginPath(); ctx.ellipse(cx, y - 68, 4.4, 8, 0, 0, 6.29); ctx.fill();
  });
  // firebox — cold, with the crank's shadow until taken
  ctx.fillStyle = '#0d0a08';
  ctx.beginPath();
  ctx.moveTo(x + 26, y + h - 8); ctx.lineTo(x + 26, y + 96);
  ctx.quadraticCurveTo(x + w / 2, y + 58, x + w - 26, y + 96);
  ctx.lineTo(x + w - 26, y + h - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,120,130,0.5)';
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + h - 18, 40, 9, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#2c1c10'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 38, y + h - 26); ctx.lineTo(x + w - 42, y + h - 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 44, y + h - 44); ctx.lineTo(x + w - 36, y + h - 24); ctx.stroke();
  // tools stand
  ctx.strokeStyle = '#1c1c20'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + w + 12, y + h - 4); ctx.lineTo(x + w + 12, y + 92); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w + 2, y + h - 4); ctx.lineTo(x + w + 8, y + 108); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w + 22, y + h - 4); ctx.lineTo(x + w + 17, y + 108); ctx.stroke();
  if (!G.flags.crankTaken) {
    var glint = 0.5 + 0.5 * Math.sin(t * 2.6 + 2);
    ctx.strokeStyle = 'rgba(220,230,240,' + (0.4 + 0.5 * glint).toFixed(3) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + w + 30, y + h - 6); ctx.lineTo(x + w + 30, y + h - 44);
    ctx.lineTo(x + w + 44, y + h - 44); ctx.stroke();
  }
}

function drawOrrery(ctx, t) {
  var cx = 936, tableY = 512;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath();
  ctx.ellipse(cx, 566, 112, 12, 0, 0, 6.29); ctx.fill();
  var wood = ctx.createLinearGradient(0, tableY, 0, 562);
  wood.addColorStop(0, '#5a3b20'); wood.addColorStop(1, '#33200f');
  ctx.fillStyle = wood; rr(ctx, cx - 98, tableY, 196, 50, 8); ctx.fill();
  ctx.fillStyle = '#6e4a28'; rr(ctx, cx - 106, tableY - 12, 212, 18, 6); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.6; rr(ctx, cx - 106, tableY - 12, 212, 18, 6); ctx.stroke();
  // drawer that sighs open
  var open = G.flags.orreryDone;
  ctx.fillStyle = open ? '#160d04' : '#43301a';
  rr(ctx, cx - 62, tableY + 12 + (open ? 9 : 0), 124, 30, 5); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.8;
  rr(ctx, cx - 62, tableY + 12 + (open ? 9 : 0), 124, 30, 5); ctx.stroke();
  ctx.fillStyle = '#f6d98a'; ctx.beginPath(); ctx.arc(cx, tableY + 27 + (open ? 9 : 0), 5, 0, 6.29); ctx.fill();
  if (open && !G.flags.keyTaken) {
    var glint = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.save(); ctx.translate(cx, tableY + 16); ctx.scale(0.62, 0.62);
    ctx.globalAlpha = glint; drawItemIcon(ctx, 'doorKey', 0, 0, 30); ctx.restore();
  }
  // the machine itself
  var baseY = tableY - 12;
  ctx.fillStyle = '#8a6a2f'; ctx.beginPath(); ctx.ellipse(cx, baseY, 74, 13, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c9a45c'; ctx.beginPath(); ctx.ellipse(cx, baseY - 5, 66, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(60,44,14,0.7)'; ctx.lineWidth = 1.4;
  [26, 44, 60].forEach(function (r) {
    ctx.beginPath(); ctx.ellipse(cx, baseY - 5, r, r * 0.17, 0, 0, 6.29); ctx.stroke();
  });
  ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, baseY - 6); ctx.lineTo(cx, baseY - 66); ctx.stroke();
  // sun
  var sunGlow = ctx.createRadialGradient(cx, baseY - 76, 3, cx, baseY - 76, 40);
  sunGlow.addColorStop(0, 'rgba(255,214,110,0.85)'); sunGlow.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = sunGlow; ctx.beginPath(); ctx.arc(cx, baseY - 76, 40, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f6c95c'; ctx.beginPath(); ctx.arc(cx, baseY - 76, 15, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#a97f37'; ctx.lineWidth = 2; ctx.stroke();
  // planets: scattered until aligned, then one proud line
  var turns = Math.min(G.flags.orreryTurns, 5);
  var align = G.flags.orreryDone ? 1 : turns / 5;
  var planets = [
    { r: 30, size: 6, color: '#b8c4cc', rest: 2.4 },
    { r: 48, size: 8.5, color: '#d88a4a', rest: 5.1 },
    { r: 66, size: 7.5, color: '#5a9ec9', rest: 0.7 },
    { r: 84, size: 10, color: '#c9b458', rest: 3.8 }
  ];
  planets.forEach(function (p, i) {
    var spin = G.flags.orreryDone ? t * 0.12 * (i + 1) : 0;
    var restAngle = p.rest + turns * 0.55 * (i + 1);
    var lineAngle = -0.32 + spin;
    var a = restAngle * (1 - align) + lineAngle * align;
    var px = cx + Math.cos(a) * p.r;
    var py = baseY - 40 + Math.sin(a) * p.r * 0.34 - (p.r - 30) * 0.22;
    ctx.strokeStyle = 'rgba(201,164,92,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, baseY - 62); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(px, py, p.size, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    if (i === 3) {
      ctx.strokeStyle = 'rgba(246,217,138,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(px, py, p.size + 7, (p.size + 7) * 0.36, -0.3, 0, 6.29); ctx.stroke();
    }
  });
  // gear + crank, present or conspicuously absent
  if (G.flags.gearPlaced) {
    ctx.save(); ctx.translate(cx - 56, baseY - 26);
    ctx.rotate(G.flags.orreryDone ? t * 0.8 : turns * 0.7);
    drawGearShape(ctx, 0, 0, 17, '#cfd8de', '#8a97a0');
    ctx.restore();
  } else {
    ctx.strokeStyle = 'rgba(232,180,160,0.75)'; ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(cx - 56, baseY - 26, 16, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8b4a0';
    ctx.fillText('GEAR?', cx - 56, baseY - 2);
  }
  if (G.flags.crankFit) {
    var ca = turns * 1.25 + (G.flags.orreryDone ? t * 1.4 : 0);
    ctx.strokeStyle = '#3a3f44'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
    var hx = cx + 88, hy = baseY - 30;
    ctx.beginPath(); ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(ca) * 20, hy + Math.sin(ca) * 20); ctx.stroke();
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(ca) * 20, hy + Math.sin(ca) * 20);
    ctx.lineTo(hx + Math.cos(ca) * 20 + 15, hy + Math.sin(ca) * 20); ctx.stroke();
  } else {
    ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8b4a0';
    ctx.fillText('CRANK?', cx + 88, baseY - 12);
  }
  ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
  ctx.fillStyle = G.flags.orreryDone ? '#8ff5c8' : '#f3e5c3';
  ctx.fillText(G.flags.orreryDone ? 'ORRERY · ALIGNED ✓' : 'ORRERY TABLE', cx, 584);
}

function drawGearShape(ctx, cx, cy, r, fill, edge) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (var i = 0; i < 12; i++) {
    var a = i * Math.PI / 6;
    var a2 = a + Math.PI / 12;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    ctx.lineTo(cx + Math.cos(a + 0.14) * r, cy + Math.sin(a + 0.14) * r);
    ctx.lineTo(cx + Math.cos(a2) * r * 0.78, cy + Math.sin(a2) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a2 + 0.14) * r * 0.78, cy + Math.sin(a2 + 0.14) * r * 0.78);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#0d262e'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.34, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f6c95c'; ctx.beginPath();
  ctx.arc(cx + Math.cos(-0.6) * r * 0.9, cy + Math.sin(-0.6) * r * 0.9, r * 0.14, 0, 6.29); ctx.fill();
}

function drawDoorWithThreeLocks(ctx, t) {
  var x = 1060, y = 92, w = 176, h = 468;
  var f = G.flags;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x + 8, y + 10, w, h, 10); ctx.fill();
  if (f.lock3Open) {
    // dawn spilling through the open door
    var dawn = ctx.createLinearGradient(x, y, x + w, y + h);
    dawn.addColorStop(0, '#ffe9b0'); dawn.addColorStop(0.55, '#ffb36b'); dawn.addColorStop(1, '#e88a5a');
    ctx.fillStyle = dawn; rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,225,0.9)';
    ctx.beginPath(); ctx.arc(x + w / 2, y + h - 96, 42, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(120,60,40,0.55)';
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + h - 70); ctx.quadraticCurveTo(x + w / 2, y + h - 130, x + w, y + h - 66);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var spill = ctx.createLinearGradient(x, 0, x - 330, 0);
    spill.addColorStop(0, 'rgba(255,190,110,0.4)'); spill.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = spill;
    ctx.beginPath(); ctx.moveTo(x, y + 60); ctx.lineTo(x, y + h);
    ctx.lineTo(x - 330, y + h + 40); ctx.lineTo(x - 200, y + 170); ctx.closePath(); ctx.fill();
    ctx.restore();
    // the door itself, swung toward the viewer
    ctx.fillStyle = '#3c2716';
    ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + 34, y + 34);
    ctx.lineTo(x + w + 34, y + h - 20); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  } else {
    var wood = ctx.createLinearGradient(x, 0, x + w, 0);
    wood.addColorStop(0, '#4a3018'); wood.addColorStop(0.5, '#63421f'); wood.addColorStop(1, '#3c2716');
    ctx.fillStyle = wood; rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
    for (var i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * w / 5, y + 8); ctx.lineTo(x + i * w / 5, y + h - 8); ctx.stroke();
    }
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 3; rr(ctx, x + 7, y + 7, w - 14, h - 14, 8); ctx.stroke();
    // arched window in the door, night outside
    ctx.fillStyle = '#0a2438';
    ctx.beginPath(); ctx.moveTo(x + 52, y + 108); ctx.lineTo(x + 52, y + 58);
    ctx.quadraticCurveTo(x + w / 2, y + 22, x + w - 52, y + 58);
    ctx.lineTo(x + w - 52, y + 108); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#f2eed6'; ctx.beginPath(); ctx.arc(x + w - 74, y + 56, 11, 0, 6.29); ctx.fill();
  }
  // three lock plates — the whole game, readable at a thumbnail
  var locks = [
    { n: 1, name: 'KEYPAD', glyph: '⌨', open: f.lock1Open, hint: '4 digits' },
    { n: 2, name: 'DIALS', glyph: '☄☾★', open: f.lock2Open, hint: 'mobiles' },
    { n: 3, name: 'BRASS KEY', glyph: '🔑', open: f.lock3Open, hint: 'find key' }
  ];
  locks.forEach(function (lock, i) {
    var ly = y + 140 + i * 108;
    var plate = ctx.createLinearGradient(x + 16, ly, x + w - 16, ly + 88);
    if (lock.open) { plate.addColorStop(0, '#1e4a34'); plate.addColorStop(1, '#123324'); }
    else { plate.addColorStop(0, '#5a3b20'); plate.addColorStop(1, '#3c2716'); }
    ctx.fillStyle = plate; rr(ctx, x + 16, ly, w - 32, 88, 10); ctx.fill();
    ctx.strokeStyle = lock.open ? '#8ff5c8' : '#c9a45c'; ctx.lineWidth = 2.6;
    rr(ctx, x + 16, ly, w - 32, 88, 10); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px Georgia'; ctx.fillStyle = '#f8e2a0';
    ctx.fillText('LOCK ' + lock.n + ' · ' + lock.name, x + w / 2, ly + 30);
    ctx.font = 'bold 27px Georgia';
    ctx.fillStyle = lock.open ? '#8ff5c8' : '#f3e5c3';
    ctx.fillText(lock.open ? '✓' : lock.glyph, x + w / 2, ly + 63);
    ctx.font = 'bold 14.5px Georgia';
    ctx.fillStyle = lock.open ? '#8ff5c8' : '#ffb59a';
    ctx.fillText(lock.open ? '✓ OPEN' : '🔒 LOCKED · ' + lock.hint, x + w / 2, ly + 82);
  });
  ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#f3e5c3';
  ctx.fillText(f.lock3Open ? 'THE DOOR STANDS OPEN' : 'THE WAY OUT — 3 LOCKS', x + w / 2, y + h + 24);
}

function drawItemIcon(ctx, icon, cx, cy, size) {
  ctx.save(); ctx.translate(cx, cy);
  var s = size / 30;
  ctx.scale(s, s); ctx.lineCap = 'round';
  if (icon === 'windingKey' || icon === 'doorKey') {
    ctx.strokeStyle = icon === 'doorKey' ? '#f6c95c' : '#c9a45c'; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.arc(-11, -8, 8, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(15, 13); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(9, 7); ctx.lineTo(15, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 12); ctx.lineTo(20, 7); ctx.stroke();
    if (icon === 'windingKey') {
      ctx.strokeRect(10, 8, 9, 9);
    }
  } else if (icon === 'note') {
    ctx.rotate(-0.12);
    ctx.fillStyle = '#e9dcba'; ctx.fillRect(-15, -17, 30, 34);
    ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 1.6; ctx.strokeRect(-15, -17, 30, 34);
    ctx.strokeStyle = 'rgba(90,70,40,0.8)'; ctx.lineWidth = 1.8;
    [-9, -2, 5, 12].forEach(function (ly, i) {
      ctx.beginPath(); ctx.moveTo(-10, ly); ctx.lineTo(i === 3 ? 2 : 10, ly); ctx.stroke();
    });
    ctx.fillStyle = '#6e2f35'; ctx.beginPath(); ctx.arc(9, 12, 4.6, 0, 6.29); ctx.fill();
  } else if (icon === 'gear' || icon === 'crankedGear') {
    drawGearShape(ctx, icon === 'crankedGear' ? -5 : 0, icon === 'crankedGear' ? -4 : 0, 16, '#cfd8de', '#8a97a0');
    if (icon === 'crankedGear') {
      ctx.strokeStyle = '#3a3f44'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(9, 9); ctx.lineTo(18, 9); ctx.stroke();
      ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(13, 9); ctx.lineTo(20, 9); ctx.stroke();
    }
  } else if (icon === 'lens') {
    var glass = ctx.createRadialGradient(-5, -6, 2, 0, 0, 17);
    glass.addColorStop(0, '#eaf7ff'); glass.addColorStop(0.6, '#7cc0e0'); glass.addColorStop(1, '#2c6e8a');
    ctx.fillStyle = glass; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 16.5, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, 10, -2.4, -1.2); ctx.stroke();
  } else if (icon === 'crank') {
    ctx.strokeStyle = '#4a5054'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14, 12); ctx.lineTo(-2, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 7.4;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(19, 0); ctx.stroke();
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2.6;
    ctx.strokeRect(-19, 7, 10, 10);
  } else if (icon === 'chart') {
    ctx.fillStyle = '#12283e'; ctx.fillRect(-16, -15, 32, 30);
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.8; ctx.strokeRect(-16, -15, 32, 30);
    ctx.strokeStyle = 'rgba(160,220,255,0.7)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-4, -5); ctx.lineTo(3, 2); ctx.lineTo(11, -8); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    [[-11, 6], [-4, -5], [3, 2], [11, -8]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], 2.1, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = '#f6d98a'; ctx.font = '11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('★', 9, 12);
  }
  ctx.restore();
}

function formatClock(totalSec) {
  var m = Math.floor(totalSec / 60), s = totalSec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function drawHud(ctx) {
  var bar = ctx.createLinearGradient(0, 0, 0, 52);
  bar.addColorStop(0, '#14333c'); bar.addColorStop(1, '#0a2229');
  ctx.fillStyle = bar; ctx.fillRect(0, 0, 1280, 52);
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(0, 50, 1280, 2.4);
  ctx.textAlign = 'left';
  ctx.font = 'small-caps bold 20px Georgia'; ctx.fillStyle = '#f8e2a0';
  ctx.fillText("The Clockmaker's Observatory", 16, 33);
  ctx.font = 'bold 17px Georgia'; ctx.fillStyle = '#bfe0d8';
  var locksOpen = (G.flags.lock1Open ? 1 : 0) + (G.flags.lock2Open ? 1 : 0) + (G.flags.lock3Open ? 1 : 0);
  ctx.fillText('⏱ ' + formatClock(G.timeSec) + '   👣 ' + G.moves + ' moves   ★ ' + G.score +
    '   🔒 ' + locksOpen + '/3 locks', 338, 33);
  HUD_BUTTONS.forEach(function (b) {
    var label = b.label;
    if (b.id === 'pause') label = G.paused ? '▶ Resume' : '⏸ Pause';
    if (b.id === 'mute') label = G.muted ? '🔇 Muted' : '🔊 Sound';
    if (b.id === 'hint' && G.started && !hintUnlocked()) label = '💡 Hint 🔒';
    ctx.fillStyle = 'rgba(243,229,195,0.08)';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(201,164,92,0.75)'; ctx.lineWidth = 1.4;
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.stroke();
    ctx.font = 'bold 14.5px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#f3e5c3';
    ctx.fillText(label, b.x + b.w / 2, b.y + 23);
  });
  ctx.textAlign = 'left';
}

function drawObjectiveBanner(ctx) {
  if (!G.started) return;
  var text = '🎯 ' + G.objective;
  ctx.font = 'bold 16.5px Georgia';
  var w = Math.min(920, ctx.measureText(text).width + 44);
  var x = (1280 - w) / 2, y = 58;
  ctx.fillStyle = 'rgba(6,24,30,0.86)';
  rr(ctx, x, y, w, 34, 17); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, 34, 17); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#f6e7bd';
  ctx.fillText(text, 640, y + 22.5);
}

function wrapText(ctx, text, maxWidth) {
  var words = text.split(' '), lines = [], line = '';
  words.forEach(function (word) {
    var trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  });
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function drawMessageToast(ctx) {
  if (!G.message || !G.started) return;
  ctx.font = '16px Georgia';
  var lines = wrapText(ctx, G.message, 860);
  var w = 0;
  lines.forEach(function (l) { w = Math.max(w, ctx.measureText(l).width); });
  w += 48;
  var h = lines.length * 21 + 18;
  var x = (1280 - w) / 2, y = 626 - h;
  ctx.fillStyle = 'rgba(8,26,32,0.92)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(201,164,92,0.9)'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#f3e5c3';
  lines.forEach(function (l, i) { ctx.fillText(l, 640, y + 27 + i * 21); });
}

function drawInventoryBar(ctx) {
  var bar = ctx.createLinearGradient(0, 628, 0, 720);
  bar.addColorStop(0, '#102c34'); bar.addColorStop(1, '#071a20');
  ctx.fillStyle = bar; ctx.fillRect(0, 628, 1280, 92);
  ctx.fillStyle = '#c9a45c'; ctx.fillRect(0, 628, 1280, 2.4);
  ctx.save();
  ctx.translate(24, 674); ctx.rotate(-Math.PI / 2);
  ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#c9a45c';
  ctx.fillText('I N V E N T O R Y', 0, 5);
  ctx.restore();
  for (var i = 0; i < INVENTORY_SLOTS; i++) {
    var r = inventorySlotRect(i);
    var id = G.inventory[i];
    var selected = id && G.selectedItem === id;
    ctx.fillStyle = selected ? 'rgba(120,88,28,0.55)' : 'rgba(243,229,195,0.06)';
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = selected ? '#ffe9a8' : 'rgba(201,164,92,0.55)';
    ctx.lineWidth = selected ? 3 : 1.5;
    if (!id) ctx.setLineDash([5, 5]);
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    ctx.setLineDash([]);
    if (id) {
      drawItemIcon(ctx, ITEMS[id].icon, r.x + r.w / 2, r.y + 27, 34);
      ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
      ctx.fillStyle = selected ? '#ffe9a8' : '#f3e5c3';
      var name = ITEMS[id].name.replace('Brass ', '').replace('Telescope ', '').replace('Iron ', '');
      ctx.fillText(name, r.x + r.w / 2, r.y + 63);
      if (selected) {
        ctx.font = 'bold 11px Georgia'; ctx.fillStyle = '#8ff5c8';
        ctx.fillText('IN HAND — click where it belongs', r.x + r.w / 2, r.y - 6);
      }
    } else {
      ctx.font = '15px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(191,224,216,0.4)';
      ctx.fillText('·', r.x + r.w / 2, r.y + 42);
    }
  }
}

function drawHotspotHighlight(ctx, t) {
  var focus = (G.focusVisible && G.focusHotspot) ? hotspotById(G.focusHotspot) : null;
  var hover = G.hoverHotspot ? hotspotById(G.hoverHotspot) : null;
  [focus, hover].forEach(function (h, idx) {
    if (!h || !G.started || G.panel) return;
    var pulse = 0.55 + 0.3 * Math.sin(t * 4);
    ctx.strokeStyle = idx === 1
      ? 'rgba(255,233,168,' + pulse.toFixed(3) + ')'
      : 'rgba(143,245,200,0.8)';
    ctx.lineWidth = 2.6;
    if (idx === 0) ctx.setLineDash([8, 6]);
    rr(ctx, h.x + 3, h.y + 3, h.w - 6, h.h - 6, 14); ctx.stroke();
    ctx.setLineDash([]);
  });
  var h = hover || focus;
  if (h && G.started && !G.panel) {
    var label = hotspotLabel(h);
    ctx.font = 'bold 16px Georgia';
    var w = ctx.measureText(label).width + 34;
    var x = Math.max(10, Math.min(1280 - w - 10, h.x + h.w / 2 - w / 2));
    var y = Math.max(98, h.y - 40);
    if (h.id === 'door') y = 98;
    ctx.fillStyle = 'rgba(6,24,30,0.93)';
    rr(ctx, x, y, w, 32, 16); ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, 32, 16); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, x + w / 2, y + 21.5);
  }
}

function drawPausedVeil(ctx) {
  if (!G.paused) return;
  ctx.fillStyle = 'rgba(4,16,22,0.72)'; ctx.fillRect(0, 52, 1280, 576);
  ctx.textAlign = 'center';
  ctx.font = 'small-caps bold 46px Georgia'; ctx.fillStyle = '#f8e2a0';
  ctx.fillText('Paused — the clock holds its breath', 640, 348);
  ctx.font = '18px Georgia'; ctx.fillStyle = '#bfe0d8';
  ctx.fillText('Press P or the Resume button to keep escaping.', 640, 386);
}

function drawRoom(ctx, t) {
  drawWallAndFloor(ctx, t);
  drawArchedWindow(ctx, t);
  drawPainting(ctx, t);
  drawBookshelf(ctx);
  drawFireplace(ctx, t);
  drawGrandfatherClock(ctx, t);
  drawMoonlightShaft(ctx, t);
  drawDeskAndLamp(ctx, t);
  drawPlant(ctx, t);
  drawTelescope(ctx, t);
  drawOrrery(ctx, t);
  drawDoorWithThreeLocks(ctx, t);
  drawMobiles(ctx, t);
  // vignette for the uneasy corners
  var vig = ctx.createRadialGradient(640, 360, 380, 640, 360, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig; ctx.fillRect(0, 52, 1280, 576);
  drawHotspotHighlight(ctx, t);
  drawHud(ctx);
  drawObjectiveBanner(ctx);
  drawMessageToast(ctx);
  drawInventoryBar(ctx);
  drawPausedVeil(ctx);
}

// The telescope view: four bright stars, rings countable left to right.
function drawTelescopeView() {
  var canvas = document.getElementById('scopeCanvas');
  var ctx = canvas.getContext('2d');
  var sky = ctx.createRadialGradient(215, 215, 30, 215, 215, 230);
  sky.addColorStop(0, '#0d2c46'); sky.addColorStop(0.7, '#06182c'); sky.addColorStop(1, '#020a14');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 430, 430);
  var rnd = seededRandom(2026);
  for (var i = 0; i < 260; i++) {
    ctx.fillStyle = 'rgba(230,242,255,' + (0.35 + rnd() * 0.65).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(rnd() * 430, rnd() * 430, 0.6 + rnd() * 1.5, 0, 6.29); ctx.fill();
  }
  var digits = [4, 1, 8, 6];
  var pts = [[78, 252], [168, 158], [262, 218], [352, 128]];
  ctx.strokeStyle = 'rgba(160,220,255,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
  ctx.stroke();
  pts.forEach(function (p, i) {
    var glow = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], 46);
    glow.addColorStop(0, 'rgba(210,240,255,0.9)'); glow.addColorStop(1, 'rgba(210,240,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p[0], p[1], 46, 0, 6.29); ctx.fill();
    // concentric rings: count them — that count is the digit
    for (var r = 0; r < digits[i]; r++) {
      ctx.strokeStyle = 'rgba(246,217,138,' + (0.95 - r * 0.09).toFixed(3) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(p[0], p[1], 11 + r * 6.4, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p[0] - 15, p[1]); ctx.lineTo(p[0] + 15, p[1]);
    ctx.moveTo(p[0], p[1] - 15); ctx.lineTo(p[0], p[1] + 15);
    ctx.stroke();
  });
  ctx.font = 'italic 16px Georgia'; ctx.textAlign = 'center'; ctx.fillStyle = '#bfe0d8';
  ctx.fillText('four bright stars — count each star\'s rings, left to right', 215, 402);
}
