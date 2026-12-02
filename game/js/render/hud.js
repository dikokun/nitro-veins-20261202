// hud.js — everything pinned to the screen edges during a race: the arcade
// furniture the criteria demand (score top, credits corner, round number)
// plus position, lap, boost meter, held weapon and the progress strip.
"use strict";
window.NV = window.NV || {};
function fmt(n) { return n.toLocaleString("en-US"); }
function fmtTime(s) {
  if (!s || s <= 0) return "0:00.0";
  const m = Math.floor(s / 60), ss = s - m * 60;
  return m + ":" + (ss < 10 ? "0" : "") + ss.toFixed(1);
}
NV.ord = function (n) { return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"); };

NV.HUD = {
  draw: function (ctx, race) {
    const C = NV.C, P = NV.PAL, G = NV.G;
    // Top bar.
    ctx.fillStyle = "rgba(6,9,15,0.82)";
    ctx.fillRect(0, 0, C.W, 56);
    ctx.fillStyle = P.cyan;
    ctx.fillRect(0, 56, C.W, 3);
    ctx.textBaseline = "middle";
    // Credits, top-left.
    ctx.font = "800 21px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = P.white;
    ctx.fillText("CREDITS", 22, 29);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(148 + i * 30, 29, 10, 0, Math.PI * 2);
      if (i < G.credits) { ctx.fillStyle = P.gold; ctx.fill(); }
      else { ctx.strokeStyle = "#5A6B8C"; ctx.lineWidth = 2; ctx.stroke(); }
    }
    // Score, top-center: trick points + championship points x100, live.
    ctx.textAlign = "center";
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("SCORE", C.W / 2, 15);
    ctx.font = "800 30px system-ui, sans-serif";
    ctx.fillStyle = P.gold;
    ctx.fillText(fmt(NV.finalScore()), C.W / 2, 40);
    // Round, top-right.
    ctx.textAlign = "right";
    ctx.font = "800 21px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText("RACE " + (G.raceIdx + 1) + "/3", C.W - 22, 29);
    // Position, big, left.
    ctx.textAlign = "left";
    ctx.font = "800 64px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText(NV.ord(race.position), 22, 108);
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("of 8", 24, 146);
    // Lap + times, right.
    ctx.textAlign = "right";
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText("LAP " + Math.min(race.lap, NV.C.LAPS) + "/" + NV.C.LAPS, C.W - 22, 92);
    ctx.font = "600 17px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("TIME " + fmtTime(race.time), C.W - 22, 122);
    ctx.fillText("BEST " + fmtTime(race.bestLap), C.W - 22, 146);
    // Track name tag, left under position.
    ctx.textAlign = "left";
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.fillStyle = NV.TRACK_PAL[race.trackIdx].accent;
    ctx.fillText(race.track.name + " — " + race.track.sub.toUpperCase(), 24, 176);
    // Speed, bottom-left.
    const kmh = Math.round(race.speed / NV.C.MAX_SPEED * 312);
    ctx.font = "800 44px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText(String(kmh), 22, C.H - 44);
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("KM/H", 24, C.H - 16);
    // Boost meter, bottom-center: 10 segments.
    const bx = C.W / 2 - 170, bw = 340;
    ctx.font = "800 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = race.boosting ? P.magenta : "#8FA3C8";
    ctx.fillText(race.boosting ? "BOOSTING!" : "BOOST — HOLD SHIFT", C.W / 2, C.H - 52);
    const lit = Math.round(10 * race.meter / race.f.meterMax);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i < lit ? (race.boosting ? P.magenta : P.cyan) : "rgba(255,255,255,0.14)";
      ctx.fillRect(bx + i * (bw / 10 + 2), C.H - 40, bw / 10 - 4, 16);
    }
    // Held power-up, bottom-right.
    if (race.held) {
      const pu = NV.POWERUPS[race.held];
      ctx.fillStyle = "rgba(6,9,15,0.82)";
      ctx.fillRect(C.W - 238, C.H - 96, 216, 74);
      ctx.strokeStyle = pu.color; ctx.lineWidth = 3;
      ctx.strokeRect(C.W - 238, C.H - 96, 216, 74);
      ctx.fillStyle = pu.color;
      ctx.font = "800 34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pu.glyph, C.W - 200, C.H - 58);
      ctx.font = "800 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(pu.name, C.W - 172, C.H - 70);
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillStyle = "#8FA3C8";
      ctx.fillText("SPACE to fire", C.W - 172, C.H - 46);
    } else {
      ctx.font = "600 14px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(143,163,200,0.8)";
      ctx.fillText("drive over a capsule to arm a weapon", C.W - 22, C.H - 30);
    }
    // Progress strip: one dot per driver along the lap.
    const sx = 190, sw = C.W - 380, sy = C.H - 78;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(sx, sy, sw, 4);
    const lapLen = race.track.length;
    for (let i = 0; i < 8; i++) {
      const tot = i === 0 ? race.total : race.rivals[i - 1].total;
      const p = (tot % lapLen) / lapLen;
      ctx.beginPath();
      ctx.arc(sx + p * sw, sy + 2, i === 0 ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? P.gold : "rgba(255,255,255,0.55)";
      ctx.fill();
    }
    // Countdown / GO.
    if (race.msg && race.msgT > 0 || race.countdown > 0) {
      ctx.font = "800 92px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = race.msg === "GO!" ? NV.PAL.toxic : P.white;
      ctx.fillText(race.msg, C.W / 2, C.H * 0.42);
    }
  },
};
