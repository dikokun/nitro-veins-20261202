// announcer.js — the voice of the cup: brash center-screen calls that fade.
"use strict";
window.NV = window.NV || {};
NV.Ann = {
  cur: null, t: 0, queue: [],
  say: function (text, kind) {
    const item = { text: text, kind: kind || "gold" };
    if (!NV.Ann.cur) { NV.Ann.cur = item; NV.Ann.t = 0; }
    else NV.Ann.queue.push(item);
  },
  clear: function () { NV.Ann.cur = null; NV.Ann.queue = []; NV.Ann.t = 0; },
  update: function (dt) {
    if (!NV.Ann.cur) return;
    NV.Ann.t += dt;
    if (NV.Ann.t > 1.5) {
      NV.Ann.cur = NV.Ann.queue.shift() || null;
      NV.Ann.t = 0;
    }
  },
  draw: function (ctx) {
    if (!NV.Ann.cur) return;
    const C = NV.C, t = NV.Ann.t;
    const a = t < 0.15 ? t / 0.15 : t > 1.25 ? Math.max(0, (1.5 - t) / 0.25) : 1;
    const colors = { gold: NV.PAL.gold, hot: NV.PAL.magenta, cool: NV.PAL.cyan };
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = "800 40px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText(NV.Ann.cur.text).width + 44;
    ctx.fillStyle = "rgba(6,9,15,0.72)";
    ctx.fillRect(C.W / 2 - w / 2, 128, w, 58);
    ctx.fillStyle = colors[NV.Ann.cur.kind] || NV.PAL.gold;
    ctx.fillText(NV.Ann.cur.text, C.W / 2, 158);
    ctx.restore();
  },
};
