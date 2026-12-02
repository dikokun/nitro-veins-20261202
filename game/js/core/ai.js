// ai.js — the seven rival drivers: racing lines, rubber-banding, weapon
// states (stun / spin / freeze-slow) and the occasional oil drop.
"use strict";
window.NV = window.NV || {};
NV.AI = {
  makeRivals: function (track, playerCarIdx) {
    void playerCarIdx;
    const out = [];
    for (let i = 0; i < NV.RIVALS.length; i++) {
      const def = NV.RIVALS[i];
      const car = NV.CARS[def.car];
      const f = NV.carFactors(car);
      out.push({
        idx: i + 1, name: def.name, car: car, body: def.body, f: f,
        total: (i - 3) * 850,           // staggered grid around the player
        z: 0, x: [-0.55, 0.4, -0.2, 0.6, -0.45, 0.15, -0.6][i],
        lane: [-0.5, 0.45, -0.15, 0.55, -0.4, 0.2, -0.55][i],
        speed: 0, skill: 0.88 + (i % 4) * 0.02,
        stun: 0, spin: 0, slow: 0, finished: false, finishT: 0,
        wob: Math.random() * 10,
      });
      out[i].z = NV.wrapZ(track, out[i].total);
    }
    return out;
  },
  update: function (race, dt) {
    const C = NV.C, track = race.track;
    if (race.countdown > 0) return;
    for (const r of race.rivals) {
      if (r.stun > 0) r.stun -= dt;
      if (r.spin > 0) r.spin -= dt;
      if (r.slow > 0) r.slow -= dt;
      // Rubber-band: keep the pack honest, never hopeless.
      const gap = r.total - race.total;
      let band = 1;
      if (gap < -26000) band = 1.05; else if (gap > 26000) band = 0.95;
      let target = C.MAX_SPEED * r.f.top * r.skill * band;
      if (r.stun > 0) target = 0;
      else if (r.slow > 0) target *= 0.3;
      if (race.fx.tornado > 0 && Math.abs(gap) < 3200) target *= 0.5;
      const rate = target > r.speed ? C.ACCEL * 0.82 : C.BRAKE * 1.4;
      r.speed = Math.max(0, Math.min(C.MAX_SPEED * 1.05, r.speed + rate * dt * (r.spin > 0 ? 0.4 : 1)));
      r.total += r.speed * dt;
      r.z = NV.wrapZ(track, r.total);
      // Steering: hold a lane, lean out of curves, dodge the player.
      const seg = NV.findSegment(track, r.z + 2600);
      let want = r.lane - seg.curve * 0.06;
      if (Math.abs(r.total - race.total) < 1500 && Math.abs(r.x - race.x) < 0.5)
        want = race.x + (r.x < race.x ? -0.55 : 0.55);
      if (race.fx.tornado > 0 && Math.abs(gap) < 3200) want = race.x;
      r.wob += dt * 3;
      const wobble = r.spin > 0 ? Math.sin(r.wob * 9) * 0.5 : Math.sin(r.wob) * 0.05;
      r.x += (want - r.x) * Math.min(1, dt * 1.7) + wobble * dt;
      r.x = Math.max(-0.92, Math.min(0.92, r.x));
      // Finish line.
      if (!r.finished && r.total >= NV.C.LAPS * track.length) {
        r.finished = true; r.finishT = race.time;
        race.finishOrder = race.finishOrder || [];
        race.finishOrder.push(r.idx);
      }
      // Occasionally a rival ahead drops oil for the player to find.
      if (gap > 1200 && gap < 5200 && race.hazards.length < 5 && Math.random() < dt * 0.05) {
        race.hazards.push({ z: r.z, x: r.x, ttl: 8 });
      }
    }
  },
};
