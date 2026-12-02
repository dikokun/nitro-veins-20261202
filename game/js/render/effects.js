// effects.js — screen-space particles: boost flames, explosion sparks,
// shockwave rings, freeze motes. Spawned by the render layer, where screen
// positions are known; updated and drawn every frame.
"use strict";
window.NV = window.NV || {};
NV.FX = {
  parts: [], rings: [],
  reset: function () { NV.FX.parts = []; NV.FX.rings = []; },
  flame: function () { /* counter hook used by boost.js; render emits */ },
  boom: function () { /* flagged on the race; render emits at the rival */ },
  pulse: function (race) { race.pulseT = 0.55; },
  emit: function (x, y, n, color, spread, up) {
    for (let i = 0; i < n; i++) {
      NV.FX.parts.push({
        x: x, y: y, vx: (Math.random() - 0.5) * spread, vy: -Math.random() * (up || 60),
        life: 0.5 + Math.random() * 0.5, t: 0, color: color, r: 2 + Math.random() * 4,
      });
    }
  },
  update: function (dt) {
    const P = NV.FX.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.t += dt;
      if (p.t >= p.life) { P.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt;
    }
  },
  draw: function (ctx) {
    for (const p of NV.FX.parts) {
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
};
