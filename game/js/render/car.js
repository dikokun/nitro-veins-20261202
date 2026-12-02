// car.js — the stunt car, painted once per paint scheme onto an offscreen
// sprite (gradients, glass, rims, light clusters, diffuser) and blitted each
// frame with the caller's spin / roll / squash applied.
"use strict";
window.NV = window.NV || {};

const spriteCache = {};
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * f)));
  g = Math.max(0, Math.min(255, Math.round(g * f)));
  b = Math.max(0, Math.min(255, Math.round(b * f)));
  return "rgb(" + r + "," + g + "," + b + ")";
}

function paintCar(body, trim, num) {
  const key = body + "|" + trim + "|" + num;
  if (spriteCache[key]) return spriteCache[key];
  const cv = document.createElement("canvas");
  cv.width = 480; cv.height = 300;
  const g = cv.getContext("2d");
  const dark = shade(body, 0.55), darker = shade(body, 0.32), light = shade(body, 1.25);

  // Underglow in the paint color.
  const glow = g.createRadialGradient(240, 282, 20, 240, 282, 225);
  glow.addColorStop(0, body); glow.addColorStop(1, "rgba(0,0,0,0)");
  g.globalAlpha = 0.4;
  g.fillStyle = glow;
  g.fillRect(0, 200, 480, 100);
  g.globalAlpha = 1;

  // Rear tires: tread block, sidewall, spoked rim.
  for (const tx of [52, 358]) {
    g.fillStyle = "#0A0C11";
    g.beginPath(); g.roundRect(tx, 168, 70, 118, 16); g.fill();
    g.fillStyle = "#151A26";
    g.beginPath(); g.roundRect(tx + 7, 178, 56, 100, 12); g.fill();
    g.fillStyle = "#39445E";
    g.beginPath(); g.arc(tx + 35, 232, 21, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#8FA3C8";
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      g.save(); g.translate(tx + 35, 232); g.rotate(a); g.fillRect(-3, -19, 6, 19); g.restore();
    }
    g.fillStyle = "#0A0C11";
    g.beginPath(); g.arc(tx + 35, 232, 6, 0, Math.PI * 2); g.fill();
  }

  // Main rear body: a wide rounded mass with a lit top edge.
  const bodyGrad = g.createLinearGradient(0, 108, 0, 252);
  bodyGrad.addColorStop(0, light); bodyGrad.addColorStop(0.45, body); bodyGrad.addColorStop(1, dark);
  g.fillStyle = bodyGrad;
  g.beginPath(); g.roundRect(58, 112, 364, 140, 26); g.fill();
  // Curvature shading at the flanks.
  const flank = g.createLinearGradient(58, 0, 422, 0);
  flank.addColorStop(0, "rgba(0,0,0,0.4)"); flank.addColorStop(0.18, "rgba(0,0,0,0)");
  flank.addColorStop(0.82, "rgba(0,0,0,0)"); flank.addColorStop(1, "rgba(0,0,0,0.4)");
  g.fillStyle = flank;
  g.beginPath(); g.roundRect(58, 112, 364, 140, 26); g.fill();
  // Shoulder highlight line.
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(84, 124); g.lineTo(396, 124); g.stroke();

  // Cabin: pillars in paint, glass with a diagonal shine.
  g.fillStyle = dark;
  g.beginPath();
  g.moveTo(128, 116); g.lineTo(160, 44); g.lineTo(320, 44); g.lineTo(352, 116);
  g.closePath(); g.fill();
  const glass = g.createLinearGradient(150, 50, 330, 116);
  glass.addColorStop(0, "#0E2233"); glass.addColorStop(0.5, "#3E7EA6"); glass.addColorStop(0.52, "#BDEFFF"); glass.addColorStop(0.56, "#2A5A7A"); glass.addColorStop(1, "#0A1826");
  g.fillStyle = glass;
  g.beginPath();
  g.moveTo(146, 110); g.lineTo(170, 56); g.lineTo(310, 56); g.lineTo(334, 110);
  g.closePath(); g.fill();
  // Roof + racing stripe.
  g.fillStyle = body;
  g.beginPath(); g.roundRect(158, 34, 164, 16, 7); g.fill();
  g.fillStyle = trim;
  g.fillRect(224, 34, 32, 82);

  // Spoiler: struts, blade, endplates.
  g.fillStyle = darker;
  g.fillRect(120, 84, 12, 34); g.fillRect(348, 84, 12, 34);
  const blade = g.createLinearGradient(0, 62, 0, 88);
  blade.addColorStop(0, light); blade.addColorStop(1, dark);
  g.fillStyle = blade;
  g.beginPath(); g.roundRect(36, 62, 408, 24, 9); g.fill();
  g.fillStyle = trim;
  g.fillRect(36, 62, 16, 30); g.fillRect(428, 62, 16, 30);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(40, 65, 400, 4);

  // Tail light cluster: segmented bar, indicators, reverse lamp.
  g.fillStyle = "#1A0505";
  g.beginPath(); g.roundRect(76, 138, 328, 30, 8); g.fill();
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 3 === 2 ? "#FF9A3C" : "#FF2244";
    g.beginPath(); g.roundRect(86 + i * 46, 144, 38, 18, 5); g.fill();
  }
  g.fillStyle = "#EAF6FF";
  g.beginPath(); g.roundRect(218, 144, 44, 18, 5); g.fill();
  // Plate with the car number.
  g.fillStyle = "#E8ECF4";
  g.beginPath(); g.roundRect(206, 182, 68, 34, 5); g.fill();
  g.fillStyle = "#101623";
  g.font = "800 24px system-ui, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("NV-" + num, 240, 200);

  // Bumper + diffuser fins + twin exhausts.
  g.fillStyle = darker;
  g.beginPath(); g.roundRect(66, 226, 348, 34, 10); g.fill();
  g.fillStyle = "rgba(0,0,0,0.55)";
  for (let i = 0; i < 7; i++) g.fillRect(120 + i * 36, 232, 7, 24);
  for (const ex of [92, 356]) {
    const metal = g.createLinearGradient(ex, 0, ex + 32, 0);
    metal.addColorStop(0, "#5A6B8C"); metal.addColorStop(0.5, "#D7E3F4"); metal.addColorStop(1, "#39445E");
    g.fillStyle = metal;
    g.beginPath(); g.roundRect(ex, 234, 32, 20, 8); g.fill();
    g.fillStyle = "#05070B";
    g.beginPath(); g.roundRect(ex + 5, 238, 22, 12, 5); g.fill();
  }
  spriteCache[key] = cv;
  return cv;
}

// Draw centered at (cx, groundY) with width w. opts: body, trim, num,
// roll (rad), squash (vertical scale for flips), spin (rad), ghost (alpha).
NV.drawCar = function (ctx, cx, groundY, w, body, trim, opts) {
  opts = opts || {};
  const img = paintCar(body, trim, opts.num || 1);
  const h = w * (300 / 480);
  ctx.save();
  ctx.translate(cx, groundY);
  if (opts.spin) ctx.rotate(Math.sin(opts.spin * 6) * 0.4);
  if (opts.roll) ctx.rotate(opts.roll);
  ctx.scale(1, opts.squash || 1);
  if (opts.ghost) ctx.globalAlpha = 0.55;
  // Contact shadow (the sprite's own glow rides along).
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.015, w * 0.5, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(img, -w / 2, -h, w, h);
  ctx.restore();
};
