// screens.js — the non-race screens: title, car select, race results with
// the cup standings table, and the game over board with the final score.
"use strict";
window.NV = window.NV || {};
function fmt(n) { return n.toLocaleString("en-US"); }
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(6,9,15,0.86)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(0,240,255,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}
// Word-wrap into lines of at most maxW pixels, drawn from (x, y) downward.
function wrapLines(ctx, text, x, y, maxW, lh) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (line && ctx.measureText(t).width > maxW) { ctx.fillText(line, x, yy); yy += lh; line = w; }
    else line = t;
  }
  if (line) ctx.fillText(line, x, yy);
}

function statBar(ctx, x, y, w, label, v, color) {
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#8FA3C8";
  ctx.fillText(label, x, y + 9);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i < v ? color : "rgba(255,255,255,0.13)";
    ctx.fillRect(x + 74 + i * (w / 10), y, w / 10 - 4, 18);
  }
}

NV.Screens = {
  title: function (ctx) {
    const C = NV.C, P = NV.PAL;
    ctx.fillStyle = "rgba(6,9,15,0.45)";
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.fillStyle = P.cyan;
    ctx.fillText("S T U N T   C U P   R A C I N G", C.W / 2, 120);
    ctx.font = "800 118px system-ui, sans-serif";
    ctx.fillStyle = P.magenta;
    ctx.fillText("NITRO", C.W / 2 + 4, 204);
    ctx.fillStyle = P.white;
    ctx.fillText("NITRO", C.W / 2, 200);
    ctx.fillStyle = P.gold;
    ctx.fillText("VEINS", C.W / 2, 318);
    ctx.font = "600 21px system-ui, sans-serif";
    ctx.fillStyle = "#C7D3EC";
    ctx.fillText("Flip for boost. Grab the capsules. Take the shortcut. Break the pack.", C.W / 2, 402);
    if (Math.floor(NV.G.t * 1.6) % 2 === 0) {
      ctx.font = "800 30px system-ui, sans-serif";
      ctx.fillStyle = P.toxic;
      ctx.fillText("PRESS ENTER TO RACE", C.W / 2, 486);
    }
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("ARROWS drive — in the air they pitch and roll your stunts", C.W / 2, 566);
    ctx.fillText("SHIFT boost · SPACE weapon · P pause · M mute", C.W / 2, 594);
    ctx.fillText("3 races · 8 drivers · 3 credits. The cup pays points, the air pays tricks.", C.W / 2, 640);
  },

  carSelect: function (ctx) {
    const C = NV.C, P = NV.PAL, car = NV.CARS[NV.G.carIdx];
    ctx.fillStyle = NV.PAL.void;
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 44px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText("CHOOSE YOUR MACHINE", C.W / 2, 74);
    ctx.font = "700 19px system-ui, sans-serif";
    ctx.fillStyle = P.cyan;
    ctx.fillText("RACE " + (NV.G.raceIdx + 1) + " OF 3 — " + NV.TRACKS[NV.G.raceIdx].name + ", " + NV.TRACKS[NV.G.raceIdx].sub, C.W / 2, 116);
    // The four cars in a row; the chosen one large and lit.
    for (let i = 0; i < 4; i++) {
      const c = NV.CARS[i], cx = 190 + i * 300, sel = i === NV.G.carIdx;
      if (sel) {
        ctx.fillStyle = "rgba(0,240,255,0.08)";
        ctx.fillRect(cx - 140, 170, 280, 240);
        ctx.strokeStyle = P.cyan; ctx.lineWidth = 3;
        ctx.strokeRect(cx - 140, 170, 280, 240);
      }
      NV.drawCar(ctx, cx, 356, sel ? 250 : 190, c.body, c.trim, { num: i + 1 });
      ctx.font = "800 " + (sel ? 30 : 23) + "px system-ui, sans-serif";
      ctx.fillStyle = sel ? P.gold : "#8FA3C8";
      ctx.fillText(c.name, cx, 448);
    }
    // Chosen car's stats + blurb.
    panel(ctx, 290, 492, 700, 128);
    ctx.textAlign = "left";
    statBar(ctx, 330, 512, 300, "SPEED", car.speed, P.cyan);
    statBar(ctx, 330, 544, 300, "GRIP", car.grip, P.toxic);
    statBar(ctx, 330, 576, 300, "BOOST", car.boost, P.magenta);
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.fillStyle = "#C7D3EC";
    wrapLines(ctx, car.blurb, 730, 524, 240, 26);
    ctx.fillStyle = "#8FA3C8";
    wrapLines(ctx, "7 rivals are already talking trash.", 730, 582, 240, 24);
    ctx.textAlign = "center";
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText("◀ ▶ choose · ENTER to grid up", C.W / 2, 668);
  },

  // Race results: finishing order of this race + the cup standings table.
  results: function (ctx, race) {
    const C = NV.C, P = NV.PAL, G = NV.G;
    ctx.fillStyle = NV.PAL.void;
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 46px system-ui, sans-serif";
    ctx.fillStyle = P.white;
    ctx.fillText("RACE " + (G.raceIdx + 1) + " — " + NV.TRACKS[G.raceIdx].name + " RESULTS", C.W / 2, 62);
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillStyle = P.gold;
    const lr = G.lastRace;
    ctx.fillText("You finished " + NV.ord(lr.playerPos) + " · trick points this race " + fmt(lr.trickPts) + " · best lap " + (lr.bestLap ? lr.bestLap.toFixed(1) + "s" : "—"), C.W / 2, 104);
    // Standings table.
    panel(ctx, 240, 140, 800, 420);
    const rows = [];
    for (let i = 0; i < 8; i++) rows.push({ driver: i, pts: G.cupPoints[i] });
    rows.sort((a, b) => b.pts - a.pts);
    ctx.font = "800 19px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.textAlign = "left";
    ctx.fillText("POS", 290, 176); ctx.fillText("DRIVER", 380, 176);
    ctx.textAlign = "right";
    ctx.fillText("RACE PTS", 800, 176); ctx.fillText("CUP PTS", 990, 176);
    rows.forEach((row, k) => {
      const y = 224 + k * 44, me = row.driver === 0;
      if (me) { ctx.fillStyle = "rgba(255,214,0,0.12)"; ctx.fillRect(258, y - 19, 764, 38); }
      ctx.font = "800 22px system-ui, sans-serif";
      ctx.fillStyle = me ? P.gold : P.white;
      ctx.textAlign = "left";
      ctx.fillText(String(k + 1), 290, y);
      ctx.fillStyle = NV.driverColor(row.driver, G.carIdx);
      ctx.fillRect(336, y - 10, 22, 20);
      ctx.fillStyle = me ? P.gold : P.white;
      ctx.fillText(NV.driverName(row.driver) + (me ? " — " + NV.CARS[G.carIdx].name : ""), 380, y);
      ctx.textAlign = "right";
      ctx.fillText("+" + (lr.racePtsByDriver[row.driver] || 0), 800, y);
      ctx.fillText(String(row.pts), 990, y);
    });
    ctx.textAlign = "center";
    ctx.font = "800 23px system-ui, sans-serif";
    ctx.fillStyle = P.toxic;
    const last = G.raceIdx >= 2;
    ctx.fillText(last ? "ENTER — FINAL RESULTS" : "ENTER — RACE " + (G.raceIdx + 2) + " AWAITS", C.W / 2, 612);
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("SCORE so far " + fmt(NV.finalScore()) + " · CREDITS " + G.credits + (lr.creditLost ? " · the sponsors took a credit for that finish" : ""), C.W / 2, 652);
    ctx.fillText("R — retry this race for 1 credit (points revoked)", C.W / 2, 682);
  },

  gameOver: function (ctx) {
    const C = NV.C, P = NV.PAL, G = NV.G;
    ctx.fillStyle = NV.PAL.void;
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const champ = G.champion;
    ctx.font = "800 84px system-ui, sans-serif";
    ctx.fillStyle = champ ? P.gold : P.magenta;
    ctx.fillText(champ ? "CUP CHAMPION!" : "GAME OVER", C.W / 2, 150);
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillStyle = "#C7D3EC";
    ctx.fillText(champ ? "Three races. Eight drivers. One vein of pure nitro." :
      (G.raceIdx >= 2 ? "The cup is decided — and it is not your name on it." : "Out of credits. The tow truck is coming."), C.W / 2, 216);
    panel(ctx, 340, 268, 600, 190);
    ctx.font = "800 20px system-ui, sans-serif";
    ctx.fillStyle = "#8FA3C8";
    ctx.fillText("FINAL SCORE", C.W / 2, 306);
    ctx.font = "800 76px system-ui, sans-serif";
    ctx.fillStyle = P.gold;
    ctx.fillText(fmt(NV.finalScore()), C.W / 2, 372);
    ctx.font = "600 18px system-ui, sans-serif";
    ctx.fillStyle = "#C7D3EC";
    ctx.fillText("championship points " + (G.cupPoints ? G.cupPoints[0] : 0) + " x100 · trick points " + fmt(G.trickTotal), C.W / 2, 428);
    // Final standings mini-table.
    if (G.cupPoints) {
      const rows = [];
      for (let i = 0; i < 8; i++) rows.push({ driver: i, pts: G.cupPoints[i] });
      rows.sort((a, b) => b.pts - a.pts);
      ctx.font = "700 19px system-ui, sans-serif";
      rows.slice(0, 3).forEach((row, k) => {
        ctx.fillStyle = row.driver === 0 ? P.gold : "#8FA3C8";
        ctx.fillText((k + 1) + ". " + NV.driverName(row.driver) + " — " + row.pts + " pts", C.W / 2, 506 + k * 30);
      });
    }
    if (Math.floor(NV.G.t * 1.6) % 2 === 0) {
      ctx.font = "800 26px system-ui, sans-serif";
      ctx.fillStyle = P.toxic;
      ctx.fillText("PRESS ENTER FOR A NEW CUP", C.W / 2, 640);
    }
  },
};
