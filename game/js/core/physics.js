// physics.js — the race itself: player motion, airtime, collisions, laps,
// pickups, hazards and the power-up effects. Rivals live in ai.js.
"use strict";
window.NV = window.NV || {};

NV.findSegment = function (track, z) {
  const n = track.segments.length;
  let idx = Math.floor(z / NV.C.SEG_LEN) % n;
  if (idx < 0) idx += n;
  return track.segments[idx];
};
NV.wrapZ = function (track, z) {
  let r = z % track.length;
  return r < 0 ? r + track.length : r;
};

// A fresh race on a track for the player's chosen car.
NV.newRace = function (trackIdx, carIdx) {
  const track = NV.TRACKS[trackIdx];
  const car = NV.CARS[carIdx];
  const f = NV.carFactors(car);
  const race = {
    track: track, trackIdx: trackIdx, car: car, f: f,
    time: 0, countdown: 3.2, finished: false, finishT: 0,
    pos: 0,                 // player z inside the lap
    total: 0,               // absolute progress for ranking
    x: 0, speed: 0,
    y: 0, vy: 0, air: false, airTime: 0,
    rotX: 0, rotZ: 0,       // stunt rotation while airborne
    spin: 0,                // crash/spinout timer
    lap: 1, lapStart: 0, lastLap: 0, bestLap: 0,
    meter: 40, boosting: false,
    held: null,             // power-up id in hand
    fx: { nitro: 0, tornado: 0 },   // timed self effects
    hazards: [],            // oil slicks on the road {z, x, ttl}
    loopDone: false, corkDone: false, cutLap: 0,
    camRoll: 0,             // loop-de-loop camera roll, radians
    shake: 0,
    msg: "",                // big center announce (countdown, GO, FINAL LAP)
    msgT: 0,
    racePts: 0,             // trick points scored this race
    position: 8,
    overtakeMsgAt: 0,
  };
  race.rivals = NV.AI.makeRivals(track, carIdx);
  return race;
};

function roadYAt(track, z) {
  const seg = NV.findSegment(track, z);
  const p = (NV.wrapZ(track, z) % NV.C.SEG_LEN) / NV.C.SEG_LEN;
  return seg.p1.world.y + (seg.p2.world.y - seg.p1.world.y) * p;
}
NV.roadYAt = roadYAt;

function overlap(x1, w1, x2, w2) {
  const h1 = w1 / 2, h2 = w2 / 2;
  return !(x1 + h1 < x2 - h2 || x1 - h1 > x2 + h2);
}

// Fire the held power-up. Effects land on rivals through ai.js state.
NV.firePowerup = function (race) {
  const id = race.held;
  if (!id) return;
  race.held = null;
  const P = NV.POWERUPS[id];
  if (id === "nitro") { race.fx.nitro = P.secs; NV.Audio.sfx("nitro"); }
  if (id === "oil") {
    race.hazards.push({ z: NV.wrapZ(race.track, race.pos - 900), x: race.x, ttl: P.secs });
    NV.Audio.sfx("drop");
  }
  if (id === "bomb") {
    let best = null, bestD = 1e12;
    for (const r of race.rivals) {
      const d = r.total - race.total;
      if (d > 0 && d < bestD) { best = r; bestD = d; }
    }
    if (best && bestD < 26000) { best.stun = 1.5; best.spin = 1.5; NV.FX.boom(best); NV.Ann.say("BOMB AWAY! " + best.name + " SPINS!", "hot"); NV.Audio.sfx("boom"); }
    else NV.Ann.say("BOMB FIZZLES — NO TARGET AHEAD!", "hot");
  }
  if (id === "tornado") { race.fx.tornado = P.secs; NV.Audio.sfx("tornado"); NV.Ann.say("TORNADO OUT!", "cool"); }
  if (id === "freeze") {
    for (const r of race.rivals) {
      const d = r.total - race.total;
      if (d > 0 && d < 20000 && Math.abs(r.x - race.x) < 1.1) r.slow = Math.max(r.slow, 2.5);
    }
    NV.Audio.sfx("freeze"); NV.Ann.say("DEEP FREEZE!", "cool");
  }
  if (id === "shockwave") {
    for (const r of race.rivals) {
      const d = Math.abs(r.total - race.total);
      if (d < 6000) { r.stun = Math.max(r.stun, 1.0); r.spin = 1.0; }
    }
    NV.FX.pulse(race); NV.Audio.sfx("shock"); NV.Ann.say("SHOCKWAVE!", "hot");
  }
};

// One fixed step of the player. input = {left,right,up,down,boost,use}.
NV.stepPlayer = function (race, dt, input) {
  const C = NV.C, track = race.track;
  const seg = NV.findSegment(track, race.pos);
  const speedPct = race.speed / C.MAX_SPEED;
  const startPos = race.pos;
  const startTotal = race.total;

  if (race.countdown > 0) {
    race.countdown -= dt;
    race.msg = race.countdown > 0.4 ? String(Math.ceil(race.countdown - 0.2)) : "GO!";
    race.msgT = 0.2;
    if (race.countdown <= 0) NV.Audio.sfx("go");
    race.speed = 0;
    return;
  }
  race.time += dt;
  if (race.msgT > 0) race.msgT -= dt;
  if (race.fx.nitro > 0) race.fx.nitro -= dt;
  if (race.fx.tornado > 0) race.fx.tornado -= dt;
  if (race.spin > 0) race.spin -= dt;
  if (race.shake > 0) race.shake -= dt * 2;

  // Steering: on the ground it moves the car; in the air it rotates it.
  // With no stunt input on an axis, that axis gently levels itself toward
  // the nearest full turn — holding the gas never wrecks a landing.
  const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const pitch = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (race.air) {
    const TAU = Math.PI * 2;
    if (steer !== 0) race.rotZ += steer * 4.4 * dt;
    else {
      const d = Math.round(race.rotZ / TAU) * TAU - race.rotZ;
      race.rotZ += Math.max(-1.4 * dt, Math.min(1.4 * dt, d));
    }
    if (pitch !== 0) race.rotX += pitch * 4.0 * dt;
    else {
      const d = Math.round(race.rotX / TAU) * TAU - race.rotX;
      race.rotX += Math.max(-1.4 * dt, Math.min(1.4 * dt, d));
    }
    race.airTime += dt;
  } else {
    race.x += steer * dt * 2.1 * speedPct * race.f.steer * (race.spin > 0 ? 0.25 : 1);
  }

  // Curve drag vs grip — unless the player rides the shortcut band.
  const onCut = (seg.feature === "cutL" && race.x < -0.55) || (seg.feature === "cutR" && race.x > 0.55);
  if (!race.air && race.spin <= 0) {
    const drag = seg.curve * speedPct * C.CENTRIFUGAL * (2.05 - race.f.gripF);
    race.x -= drag * dt * (onCut ? 0 : 1);
    if (onCut && race.cutLap !== race.lap) {
      race.cutLap = race.lap;
      race.meter = Math.min(race.f.meterMax, race.meter + 18);
      NV.Ann.say("SHORTCUT! THE CROWD GOES WILD!", "cool");
      NV.Audio.sfx("pickup");
    }
  }

  // Throttle.
  const topNow = C.MAX_SPEED * race.f.top * (race.fx.nitro > 0 ? 1.4 : 1) * (race.boosting ? NV.C.BOOST_GAIN : 1);
  if (input.up && race.spin <= 0) race.speed += C.ACCEL * dt * (race.speed < topNow ? 1 : 0);
  else if (input.down) race.speed += C.BRAKE * dt;
  else race.speed += C.DECEL * dt;
  if (race.boosting) race.speed += C.ACCEL * 0.9 * dt;
  race.speed = Math.max(0, Math.min(race.speed, Math.max(topNow, race.speed - C.BRAKE * -dt)));

  // Off-road.
  const offRoad = Math.abs(race.x) > 1 && !onCut;
  if (offRoad && !race.air && race.speed > C.OFFROAD_LIMIT) race.speed += C.OFFROAD_DECEL * dt;

  // Boost drain (boost.js owns the meter rules; this applies them).
  NV.Boost.update(race, dt, input.boost && race.spin <= 0 && !race.air);

  // Advance.
  race.pos = NV.wrapZ(track, race.pos + race.speed * dt);
  race.total += race.speed * dt;

  // Airborne physics: ramps launch, gravity lands.
  const groundY = roadYAt(track, race.pos);
  if (!race.air && seg.feature === "ramp" && race.speed > C.MAX_SPEED * 0.42) {
    race.air = true; race.airTime = 0; race.rotX = 0; race.rotZ = 0;
    race.vy = 1700 + race.speed * 0.06;
    race.y = groundY;
    NV.Audio.sfx("launch");
  }
  if (race.air) {
    race.vy -= C.GRAVITY * dt;
    race.y += race.vy * dt;
    // Landing assist: in the last stretch of the fall the car snaps toward
    // the nearest full turn, so a rotation either completes or flattens —
    // it takes a deliberately late stunt to land sideways.
    if (race.vy < 0 && race.y - groundY < 1600) {
      const TAU = Math.PI * 2, snap = 9 * dt;
      for (const axis of ["rotX", "rotZ"]) {
        const d = Math.round(race[axis] / TAU) * TAU - race[axis];
        race[axis] += Math.max(-snap, Math.min(snap, d));
      }
    }
    if (race.y <= groundY && race.vy < 0) {
      race.y = groundY; race.air = false;
      NV.Stunt.land(race);
    }
  } else {
    race.y = groundY;
  }

  // Loop-de-loop zone: the camera rolls once per pass, tricks pay out.
  if (seg.feature === "loop") {
    const p = seg.zoneP || 0;
    race.camRoll = p * Math.PI * 2;
    if (!race.loopDone && p > 0.85) {
      race.loopDone = true;
      NV.Stunt.award(race, "LOOP SURGE", 260);
    }
  } else if (race.camRoll !== 0) {
    race.camRoll = 0; race.loopDone = false;
  }
  // Corkscrew zone: bank the car hard; a clean pass pays a trick.
  if (seg.feature === "cork") {
    race.corkBank = Math.sin((seg.zoneP || 0) * Math.PI) * 0.5;
    if (!race.corkDone && (seg.zoneP || 0) > 0.85) {
      race.corkDone = true;
      NV.Stunt.award(race, "CORKSCREW", 190);
    }
  } else { race.corkBank = 0; race.corkDone = false; }

  // Pickups: drive through a capsule to collect (only with empty hands).
  // Every segment crossed this step is tested: at full speed a slow frame
  // jumps two or three segments, and the capsule must still count.
  if (!race.held && !race.air) {
    const nSeg = track.segments.length;
    const startIdx = Math.floor(startPos / C.SEG_LEN);
    const crossed = Math.floor((race.total - startTotal) / C.SEG_LEN) + 1;
    for (let k = 0; k <= crossed && !race.held; k++) {
      const s = track.segments[(((startIdx + k) % nSeg) + nSeg) % nSeg];
      for (const pk of s.pickups) {
        if (!pk.taken && Math.abs(race.x - pk.off) < 0.42) {
          pk.taken = true;
          race.held = pk.type;
          race.meter = Math.min(race.f.meterMax, race.meter + 8);
          NV.Ann.say("GOT " + NV.POWERUPS[pk.type].name + "!", "cool");
          NV.Audio.sfx("pickup");
          break;
        }
      }
    }
  }
  // Respawn capsules a lap later.
  if (Math.floor(race.total / track.length) > Math.floor((race.total - race.speed * dt) / track.length)) {
    for (const s of track.segments) for (const pk of s.pickups) pk.taken = false;
  }

  // Oil hazards.
  for (const hz of race.hazards) {
    hz.ttl -= dt;
    if (!race.air && race.spin <= 0 && race.fx.nitro <= 0 && !race.boosting &&
        Math.abs(NV.wrapZ(track, race.pos - hz.z + track.length / 2) - track.length / 2) < 260 &&
        Math.abs(race.x - hz.x) < 0.4) {
      race.spin = 0.9; race.speed *= 0.45; race.shake = 1;
      NV.Ann.say("OIL! YOU ARE SIDEWAYS!", "hot");
      NV.Audio.sfx("spin");
    }
  }
  race.hazards = race.hazards.filter(h => h.ttl > 0);

  // Rival collisions: a bump trades paint and speed (never mid-flight).
  for (const r of race.rivals) {
    if (!race.air && Math.abs(r.total - race.total) < 420 && overlap(race.x, 0.42, r.x, 0.42)) {
      if (race.fx.tornado > 0) { r.stun = Math.max(r.stun, 0.8); r.spin = 0.8; }
      else if (race.spin <= 0) {
        race.speed = Math.min(race.speed, r.speed * 0.92);
        race.x += (race.x < r.x ? -0.06 : 0.06);
        race.shake = Math.max(race.shake, 0.5);
        NV.Audio.sfx("bump");
      }
    }
  }

  // The world ends at the scenery: soft wall, then a hard clamp.
  if (race.x > 1.9) race.x -= (race.x - 1.9) * Math.min(1, dt * 2.2);
  if (race.x < -1.9) race.x -= (race.x + 1.9) * Math.min(1, dt * 2.2);
  race.x = Math.max(-2.6, Math.min(2.6, race.x));

  // Lap + finish bookkeeping.
  const lapNow = Math.floor(race.total / track.length) + 1;
  if (lapNow > race.lap) {
    race.lastLap = race.time - race.lapStart;
    race.lapStart = race.time;
    if (!race.bestLap || race.lastLap < race.bestLap) race.bestLap = race.lastLap;
    race.lap = lapNow;
    if (race.lap === NV.C.LAPS) { NV.Ann.say("FINAL LAP!", "hot"); NV.Audio.sfx("bell"); }
    if (race.lap > NV.C.LAPS && !race.finished) {
      race.finished = true; race.finishT = race.time;
      NV.Audio.sfx("finish");
    }
  }
  void startPos;
};

// Ranking: player position among the eight by absolute progress.
NV.computePosition = function (race) {
  let pos = 1;
  for (const r of race.rivals) if (r.total > race.total) pos++;
  race.position = pos;
  return pos;
};
