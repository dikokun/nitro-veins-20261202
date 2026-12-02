// car.js — the procedural stunt car: one function draws any car at any size,
// rear three-quarter view, with spin, tilt and squash applied by the caller.
// Layered flat shapes: shadow, wheels, two-tone body, glass, spoiler, lights.
"use strict";
window.NV = window.NV || {};
NV.drawCar = function (ctx, cx, groundY, w, body, trim, opts) {
  opts = opts || {};
  const h = w * 0.54;
  ctx.save();
  ctx.translate(cx, groundY);
  if (opts.spin) ctx.rotate(Math.sin(opts.spin * 6) * 0.4);
  if (opts.roll) ctx.rotate(opts.roll);
  ctx.scale(1, opts.squash || 1);
  if (opts.ghost) ctx.globalAlpha = 0.55;
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.02, w * 0.52, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  const y0 = -h;
  // Wheels with hubcaps.
  const ww = w * 0.17, wh = h * 0.36;
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#0B0E14";
    ctx.fillRect(s * w * 0.5 - (s > 0 ? ww : 0) - (s < 0 ? 0 : 0), -wh, ww, wh);
    ctx.fillStyle = "#5A6B8C";
    ctx.beginPath();
    ctx.arc(s * w * 0.5 - (s > 0 ? ww / 2 : -ww / 2), -wh / 2, ww * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lower body band (darker shade of the paint).
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-w * 0.47, 0);
  ctx.lineTo(-w * 0.45, y0 + h * 0.62);
  ctx.lineTo(w * 0.45, y0 + h * 0.62);
  ctx.lineTo(w * 0.47, 0);
  ctx.closePath();
  ctx.fill();
  // Main body.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, y0 + h * 0.64);
  ctx.lineTo(-w * 0.41, y0 + h * 0.4);
  ctx.lineTo(-w * 0.25, y0 + h * 0.3);
  ctx.lineTo(w * 0.25, y0 + h * 0.3);
  ctx.lineTo(w * 0.41, y0 + h * 0.4);
  ctx.lineTo(w * 0.45, y0 + h * 0.64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.stroke();
  // Racing stripe over the rear deck.
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(-w * 0.07, y0 + h * 0.3, w * 0.14, h * 0.34);
  // Cabin + glass.
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-w * 0.24, y0 + h * 0.32);
  ctx.lineTo(-w * 0.155, y0 + h * 0.03);
  ctx.lineTo(w * 0.155, y0 + h * 0.03);
  ctx.lineTo(w * 0.24, y0 + h * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(190,240,255,0.9)";
  ctx.beginPath();
  ctx.moveTo(-w * 0.145, y0 + h * 0.09);
  ctx.lineTo(w * 0.02, y0 + h * 0.09);
  ctx.lineTo(w * 0.1, y0 + h * 0.28);
  ctx.lineTo(-w * 0.19, y0 + h * 0.28);
  ctx.closePath();
  ctx.fill();
  // Spoiler with endplates.
  ctx.fillStyle = trim;
  ctx.fillRect(-w * 0.46, y0 + h * 0.26, w * 0.92, h * 0.08);
  ctx.fillRect(-w * 0.46, y0 + h * 0.26, w * 0.045, h * 0.2);
  ctx.fillRect(w * 0.415, y0 + h * 0.26, w * 0.045, h * 0.2);
  ctx.fillRect(-w * 0.38, y0 + h * 0.34, w * 0.05, h * 0.12);
  ctx.fillRect(w * 0.33, y0 + h * 0.34, w * 0.05, h * 0.12);
  // Full-width tail light bar.
  ctx.fillStyle = "#FF2244";
  ctx.fillRect(-w * 0.42, -h * 0.24, w * 0.84, h * 0.075);
  ctx.fillStyle = "#FFD600";
  ctx.fillRect(-w * 0.05, -h * 0.24, w * 0.1, h * 0.075);
  // Diffuser slats + exhausts.
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * w * 0.09 - w * 0.015, -h * 0.13, w * 0.03, h * 0.12);
  ctx.fillStyle = "#1A2233";
  ctx.fillRect(-w * 0.3, -h * 0.12, w * 0.1, h * 0.1);
  ctx.fillRect(w * 0.2, -h * 0.12, w * 0.1, h * 0.1);
  // Number roundel.
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.arc(0, -h * 0.47, w * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};
