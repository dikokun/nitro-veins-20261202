// road.js — the pseudo-3D renderer: skyline, projected segments, scenery,
// pickups, oil, rivals, the loop gate, and the player's car.
"use strict";
window.NV = window.NV || {};

function project(p, camX, camY, camZ) {
  const C = NV.C;
  p.camera.x = 0 - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = C.CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(C.W / 2 + p.screen.scale * p.camera.x * C.W / 2);
  p.screen.y = Math.round(C.H / 2 - p.screen.scale * p.camera.y * C.H / 2);
  p.screen.w = p.screen.scale * C.ROAD_W * C.W / 2;
}

function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function drawSegment(ctx, seg, fogA, pal) {
  const C = NV.C, P = NV.PAL;
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  // Ground band.
  ctx.fillStyle = seg.band ? pal.ground : pal.groundAlt;
  ctx.fillRect(0, p2.y, C.W, p1.y - p2.y);
  // Rumble strips, road, lanes.
  const r1 = p1.w * 1.24, r2 = p2.w * 1.24;
  poly(ctx, p1.x - r1, p1.y, p1.x + r1, p1.y, p2.x + r2, p2.y, p2.x - r2, p2.y, seg.band ? P.edgeA : P.edgeB);
  poly(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, seg.band ? P.roadA : P.roadB);
  if (seg.band === 0) {
    for (const laneX of [-1 / 3, 1 / 3]) {
      const lw1 = p1.w * 0.02, lw2 = p2.w * 0.02;
      poly(ctx, p1.x + laneX * p1.w - lw1, p1.y, p1.x + laneX * p1.w + lw1, p1.y,
           p2.x + laneX * p2.w + lw2, p2.y, p2.x + laneX * p2.w - lw2, p2.y, P.lane);
    }
  }
  // Shortcut band: toxic paint on the cut side.
  if (seg.feature === "cutL" || seg.feature === "cutR") {
    const s = seg.feature === "cutL" ? -1 : 1;
    ctx.globalAlpha = 0.5;
    poly(ctx, p1.x + s * p1.w * 0.55, p1.y, p1.x + s * p1.w * 1.02, p1.y,
         p2.x + s * p2.w * 1.02, p2.y, p2.x + s * p2.w * 0.55, p2.y, NV.PAL.toxic);
    ctx.globalAlpha = 1;
  }
  // Ramp lip: a magenta launch strip on the last ramp segment only.
  if (seg.feature === "ramp" && seg.lip) {
    ctx.fillStyle = NV.PAL.magenta;
    const mw = p1.w * 0.2;
    poly(ctx, p1.x - mw, p1.y, p1.x + mw, p1.y, p2.x + p2.w * 0.12, p2.y, p2.x - p2.w * 0.12, p2.y, NV.PAL.magenta);
  }
  if (fogA > 0) {
    ctx.globalAlpha = fogA;
    ctx.fillStyle = pal.sky[1];
    ctx.fillRect(0, p2.y, C.W, p1.y - p2.y);
    ctx.globalAlpha = 1;
  }
}

// Procedural roadside scenery, one small drawing per kind.
function drawScenery(ctx, kind, x, y, w, pal, seedN) {
  const h = w * 1.9, P = NV.PAL;
  ctx.save();
  ctx.translate(x, y);
  if (kind === "lamp") {
    ctx.fillStyle = "#1C2740"; ctx.fillRect(-w * 0.03, -h, w * 0.06, h);
    ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.arc(0, -h, w * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "sign") {
    ctx.fillStyle = "#141C2E"; ctx.fillRect(-w * 0.04, -h * 0.7, w * 0.08, h * 0.7);
    ctx.fillStyle = pal.glow; ctx.fillRect(-w * 0.42, -h * 0.95, w * 0.84, h * 0.3);
    ctx.fillStyle = P.ink; ctx.fillRect(-w * 0.3, -h * 0.86, w * 0.6, h * 0.05);
    ctx.fillRect(-w * 0.3, -h * 0.78, w * 0.42, h * 0.05);
  } else if (kind === "arch") {
    ctx.fillStyle = "#141C2E"; ctx.fillRect(-w * 0.06, -h * 1.1, w * 0.12, h * 1.1);
    ctx.fillStyle = pal.accent; ctx.fillRect(-w * 0.06, -h * 1.14, w * 1.1, h * 0.07);
  } else if (kind === "pillar") {
    ctx.fillStyle = "#182238"; ctx.fillRect(-w * 0.16, -h * 1.25, w * 0.32, h * 1.25);
    ctx.fillStyle = pal.accent; ctx.fillRect(-w * 0.16, -h * 1.25, w * 0.32, h * 0.05);
  } else if (kind === "rock") {
    ctx.fillStyle = "#241611";
    ctx.beginPath(); ctx.moveTo(-w * 0.5, 0); ctx.lineTo(-w * 0.2, -h * 0.5); ctx.lineTo(w * 0.15, -h * 0.75); ctx.lineTo(w * 0.5, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#FF6A2A"; ctx.lineWidth = Math.max(1, w * 0.03);
    ctx.beginPath(); ctx.moveTo(-w * 0.2, -h * 0.18); ctx.lineTo(w * 0.05, -h * 0.4); ctx.lineTo(w * 0.3, -h * 0.12); ctx.stroke();
  } else if (kind === "pipe") {
    ctx.fillStyle = "#2A2A33"; ctx.fillRect(-w * 0.3, -h * 0.8, w * 0.6, h * 0.8);
    ctx.fillStyle = "#FF8A3C"; ctx.fillRect(-w * 0.3, -h * 0.8, w * 0.6, h * 0.08);
  } else if (kind === "vent") {
    ctx.fillStyle = "#201612"; ctx.fillRect(-w * 0.4, -h * 0.4, w * 0.8, h * 0.4);
    ctx.fillStyle = "#FFD600"; ctx.fillRect(-w * 0.3, -h * 0.34, w * 0.6, h * 0.06);
  } else if (kind === "pod") {
    ctx.fillStyle = "#123524"; ctx.beginPath(); ctx.ellipse(0, -h * 0.35, w * 0.34, h * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.ellipse(0, -h * 0.42, w * 0.14, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "rib") {
    ctx.strokeStyle = "#1D4030"; ctx.lineWidth = Math.max(2, w * 0.09);
    ctx.beginPath(); ctx.arc(0, 0, w * 0.55, Math.PI, Math.PI * 2); ctx.stroke();
  } else if (kind === "vine") {
    ctx.strokeStyle = "#1D4030"; ctx.lineWidth = Math.max(1, w * 0.05);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * w * 0.2, -h); ctx.quadraticCurveTo(i * w * 0.3, -h * 0.5, i * w * 0.16, -h * 0.2 - (seedN % 3) * 4); ctx.stroke();
    }
  }
  ctx.restore();
}

// Pre-rendered skyline silhouette per track palette.
const skyCache = {};
function skyline(ctx, palIdx, offset) {
  const C = NV.C;
  if (!skyCache[palIdx]) {
    const cv = document.createElement("canvas");
    cv.width = C.W; cv.height = 300;
    const g = cv.getContext("2d");
    let seed = 777 + palIdx * 131;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    g.fillStyle = "rgba(6,9,17,0.88)";
    let x = 0;
    while (x < C.W) {
      const w = 40 + rnd() * 130, h = 60 + rnd() * 210;
      if (palIdx === 0) { g.fillRect(x, 300 - h, w, h); }
      else if (palIdx === 1) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x + w / 2, 300 - h); g.lineTo(x + w, 300); g.closePath(); g.fill(); }
      else { g.beginPath(); g.ellipse(x + w / 2, 300, w / 2, h * 0.6, 0, Math.PI, Math.PI * 2); g.fill(); }
      x += w + rnd() * 26;
    }
    skyCache[palIdx] = cv;
  }
  const img = skyCache[palIdx];
  const off = -((offset % NV.C.W) + NV.C.W) % NV.C.W;
  ctx.drawImage(img, off, 118);
  ctx.drawImage(img, off + NV.C.W, 118);
}

NV.Render = {
  race: function (ctx, race, dt) {
    const C = NV.C, P = NV.PAL, track = race.track, pal = NV.TRACK_PAL[track.pal];
    ctx.save();
    if (race.camRoll) { ctx.translate(C.W / 2, C.H / 2); ctx.rotate(race.camRoll * 0.55); ctx.translate(-C.W / 2, -C.H / 2); }
    if (race.corkBank) { ctx.translate(C.W / 2, C.H / 2); ctx.rotate(race.corkBank * 0.3); ctx.translate(-C.W / 2, -C.H / 2); }
    if (race.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * race.shake, (Math.random() - 0.5) * 8 * race.shake);

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, C.H * 0.62);
    sky.addColorStop(0, pal.sky[0]); sky.addColorStop(0.7, pal.sky[1]); sky.addColorStop(1, pal.sky[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(-40, -40, C.W + 80, C.H + 80);
    ctx.fillStyle = "rgba(240,246,255,0.92)";
    ctx.beginPath(); ctx.arc(C.W * 0.78, 92, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(C.W * 0.78, 92, 38, 0, Math.PI * 2); ctx.stroke();
    skyline(ctx, track.pal, race.total * 0.012);

    // Camera.
    const camZ = NV.wrapZ(track, race.pos - C.PLAYER_Z);
    const baseSeg = NV.findSegment(track, camZ);
    const basePct = (camZ % C.SEG_LEN) / C.SEG_LEN;
    const camX = race.x * C.ROAD_W;
    const camY = race.y + C.CAM_H;

    const drawn = [];
    let maxY = C.H, xAcc = 0, dx = -(baseSeg.curve * basePct);
    for (let n = 0; n < C.DRAW_DIST; n++) {
      const seg = track.segments[(baseSeg.index + n) % track.segments.length];
      const looped = seg.index < baseSeg.index;
      const effCamZ = camZ - (looped ? track.length : 0);
      project(seg.p1, camX - xAcc, camY, effCamZ);
      project(seg.p2, camX - xAcc - dx, camY, effCamZ);
      xAcc += dx; dx += seg.curve;
      seg.clip = maxY;
      drawn.push(seg);
      if (seg.p1.camera.z <= C.CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
      const fogA = n > C.DRAW_DIST * 0.6 ? Math.min(0.75, (n - C.DRAW_DIST * 0.6) / (C.DRAW_DIST * 0.4)) * 0.75 : 0;
      drawSegment(ctx, seg, fogA, pal);
      maxY = seg.p1.screen.y;
    }

    // Which drawn segment each rival sits on (exact by relative z).
    const rivalSeg = new Map();
    for (const r of race.rivals) {
      const rel = NV.wrapZ(track, r.z - camZ);
      const n = Math.floor(rel / C.SEG_LEN);
      if (n >= 0 && n < C.DRAW_DIST) rivalSeg.set(n, r);
    }
    const hazardSeg = new Map();
    for (const hz of race.hazards) {
      const rel = NV.wrapZ(track, hz.z - camZ);
      const n = Math.floor(rel / C.SEG_LEN);
      if (n >= 0 && n < C.DRAW_DIST) hazardSeg.set(n, hz);
    }

    // Entities, far to near.
    for (let n = drawn.length - 1; n >= 0; n--) {
      const seg = drawn[n];
      if (seg.p2.screen.y >= seg.clip && seg.p1.camera.z <= C.CAM_DEPTH) { /* still may hold sprites above clip */ }
      const s1 = seg.p1.screen;
      // Loop gate: one big ring where the loop zone begins.
      if (seg.feature === "loop" && seg.zoneP === 0 && s1.w > 4) {
        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = Math.max(2, s1.w * 0.09);
        ctx.beginPath();
        ctx.arc(s1.x, s1.y - s1.w * 1.02, s1.w * 1.02, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const sp of seg.sprites) {
        if (n < 2) continue; // at the camera plane a sprite's scale explodes
        const sx = s1.x + s1.scale * sp.side * sp.off * C.ROAD_W * C.W / 2;
        const sw = Math.min(150, s1.scale * 1050 * C.W / 2 * 0.32);
        if (sw <= 3) continue;
        if (sp.type === "arch" && s1.w > 10 && s1.w <= 560) {
          // A gate spanning the road: two pillars and a lit beam.
          const gy = Math.min(s1.y, seg.clip), gh = s1.w * 1.05, gw = Math.max(3, s1.w * 0.09);
          ctx.fillStyle = "#141C2E";
          ctx.fillRect(s1.x - s1.w * 1.2, gy - gh, gw, gh);
          ctx.fillRect(s1.x + s1.w * 1.2 - gw, gy - gh, gw, gh);
          ctx.fillStyle = pal.accent;
          ctx.fillRect(s1.x - s1.w * 1.2, gy - gh, s1.w * 2.4, Math.max(2, s1.w * 0.07));
        } else if (s1.y < seg.clip + sw) {
          drawScenery(ctx, sp.type, sx, Math.min(s1.y, seg.clip), sw, pal, seg.index);
        }
      }
      const hz = hazardSeg.get(n);
      if (hz && n >= 2 && s1.w > 6) {
        const hx = s1.x + s1.scale * hz.x * C.ROAD_W * C.W / 2;
        ctx.fillStyle = "rgba(24,16,40,0.85)";
        ctx.beginPath(); ctx.ellipse(hx, s1.y, s1.w * 0.34, s1.w * 0.07, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(179,136,255,0.5)";
        ctx.beginPath(); ctx.ellipse(hx, s1.y, s1.w * 0.2, s1.w * 0.04, 0, 0, Math.PI * 2); ctx.fill();
      }
      for (const pk of seg.pickups) {
        if (pk.taken || n < 2 || s1.w < 6) continue;
        const px = s1.x + s1.scale * pk.off * C.ROAD_W * C.W / 2;
        const bob = Math.sin(NV.G.t * 4 + seg.index) * s1.w * 0.05;
        const pw = Math.min(150, s1.w * 0.3), pu = NV.POWERUPS[pk.type];
        ctx.fillStyle = pu.color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath(); ctx.arc(px, s1.y - pw * 0.6 + bob, pw * 0.75, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#0A0F1A";
        ctx.fillRect(px - pw / 2, s1.y - pw * 1.05 + bob, pw, pw * 0.9);
        ctx.strokeStyle = pu.color; ctx.lineWidth = Math.max(1, pw * 0.07);
        ctx.strokeRect(px - pw / 2, s1.y - pw * 1.05 + bob, pw, pw * 0.9);
        ctx.fillStyle = pu.color;
        ctx.font = "700 " + Math.round(pw * 0.62) + "px system-ui, sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(pu.glyph, px, s1.y - pw * 0.6 + bob);
      }
      const r = rivalSeg.get(n);
      if (r && s1.w > 5) {
        const rx = s1.x + s1.scale * r.x * C.ROAD_W * C.W / 2;
        const rw = Math.min(C.W * 0.8, 430 * s1.scale * C.W / 2);
        NV.drawCar(ctx, rx, Math.min(s1.y, seg.clip), rw, r.body, "#101623", {
          spin: r.spin > 0 ? r.spin : 0, ghost: r.stun > 0, num: r.idx + 1,
        });
        if (r.stun > 0) NV.FX.emit(rx, s1.y - rw * 0.6, 1, "#FFD600", 60, 30);
        // Name tag on near rivals.
        if (rw > 60) {
          ctx.font = "700 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(6,9,15,0.7)";
          const tw = ctx.measureText(r.name).width + 12;
          ctx.fillRect(rx - tw / 2, s1.y - rw * 0.62 - 24, tw, 18);
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText(r.name, rx, s1.y - rw * 0.62 - 14);
        }
      }
    }

    // Player car.
    const pScale = C.CAM_DEPTH / C.PLAYER_Z;
    const pw = 430 * pScale * C.W / 2;
    const groundAtPlayer = NV.roadYAt(track, race.pos);
    // Clamp the on-screen climb: past a ramp lip the road can fall thousands
    // of units, and the raw offset would throw the car off the top of the
    // screen for the whole flight. The car stays framed; the shadow tells
    // the true height.
    const airPx = Math.min(C.H * 0.52, Math.max(0, (race.y - groundAtPlayer)) * pScale * C.H / 2);
    const steerLean = ((NV.Input && NV.Input.right ? 1 : 0) - (NV.Input && NV.Input.left ? 1 : 0)) * 0.05;
    const px = C.W / 2 + steerLean * 160;
    const py = C.H - 26 - airPx + (race.air ? 0 : Math.sin(NV.G.t * 31) * (race.speed / C.MAX_SPEED) * 1.6);
    // Ground shadow shrinks as the car climbs.
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(px, C.H - 22, pw * 0.52 * (1 - Math.min(0.5, airPx / 320)), pw * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
    if (race.boosting) {
      NV.FX.emit(px - pw * 0.1, py - pw * 0.05, 2, "#00F0FF", 40, -30);
      NV.FX.emit(px + pw * 0.1, py - pw * 0.05, 2, "#FF2E63", 40, -30);
      ctx.fillStyle = "rgba(0,240,255,0.75)";
      ctx.beginPath();
      ctx.moveTo(px - pw * 0.16, py - pw * 0.02); ctx.lineTo(px - pw * 0.1, py + pw * 0.16); ctx.lineTo(px - pw * 0.04, py - pw * 0.02); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + pw * 0.04, py - pw * 0.02); ctx.lineTo(px + pw * 0.1, py + pw * 0.16); ctx.lineTo(px + pw * 0.16, py - pw * 0.02); ctx.closePath(); ctx.fill();
    }
    if (race.fx.tornado > 0) {
      ctx.strokeStyle = "rgba(0,240,255,0.45)";
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(px, py - pw * 0.3, pw * (0.38 + i * 0.11), NV.G.t * 9 + i * 2.1, NV.G.t * 9 + i * 2.1 + 4.2);
        ctx.stroke();
      }
    }
    const squash = race.air ? 0.35 + 0.65 * Math.abs(Math.cos(race.rotX)) : 1;
    NV.drawCar(ctx, px, py, pw, race.car.body, race.car.trim, {
      roll: race.air ? Math.sin(race.rotZ) * 0.85 : (race.corkBank || 0) * 0.7 + steerLean * 1.4,
      squash: squash,
      spin: race.spin > 0 ? race.spin : 0,
      num: NV.G.carIdx + 1,
    });
    if (race.pulseT > 0) {
      race.pulseT -= dt;
      const pr = (0.55 - race.pulseT) / 0.55;
      ctx.strokeStyle = "rgba(57,255,20," + (1 - pr) * 0.8 + ")";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(px, py - pw * 0.25, pr * 330, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    NV.FX.draw(ctx);
  },
};
