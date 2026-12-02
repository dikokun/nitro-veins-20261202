// race.js — the RACE scene: steps physics and AI, watches the finish, and
// settles the championship points when the player crosses the line.
"use strict";
window.NV = window.NV || {};
NV.Scenes = NV.Scenes || {};
NV.Scenes.Race = {
  race: null, auto: false, frozen: false, settled: false, settleT: 0, lastPos: 8,
  enter: function (auto) {
    NV.Scenes.Race.race = NV.newRace(NV.G.raceIdx, NV.G.carIdx);
    NV.Scenes.Race.auto = !!auto;
    NV.Scenes.Race.settled = false;
    NV.Scenes.Race.settleT = 0;
    NV.Scenes.Race.lastPos = 8;
    NV.FX.reset();
    NV.Ann.clear();
    NV.G.screen = NV.STATES.RACE;
  },
  autoInput: function (race) {
    const seg = NV.findSegment(race.track, race.pos + 2400);
    const inp = { left: false, right: false, up: true, down: false, boost: race.meter > 70 };
    if (race.air) { inp.right = true; return inp; }
    const want = -seg.curve * 0.14;
    if (race.x < want - 0.08) inp.right = true;
    else if (race.x > want + 0.08) inp.left = true;
    return inp;
  },
  settle: function () {
    const race = NV.Scenes.Race.race, G = NV.G;
    const drivers = [{ idx: 0, finished: true, finishT: race.finishT, total: race.total }];
    for (const r of race.rivals) drivers.push({ idx: r.idx, finished: r.finished, finishT: r.finishT, total: r.total });
    drivers.sort((a, b) => {
      if (a.finished && b.finished) return a.finishT - b.finishT;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.total - a.total;
    });
    const pts = {};
    let playerPos = 8;
    drivers.forEach((d, k) => {
      pts[d.idx] = NV.POS_POINTS[k];
      G.cupPoints[d.idx] += pts[d.idx];
      if (d.idx === 0) playerPos = k + 1;
    });
    let creditLost = false;
    if (playerPos >= 7 && G.credits > 0) { G.credits--; creditLost = true; }
    G.lastRace = {
      playerPos: playerPos, trickPts: race.racePts, bestLap: race.bestLap,
      racePtsByDriver: pts, creditLost: creditLost,
    };
    if (G.raceIdx >= 2) {
      let best = -1, champ = false;
      for (let i = 0; i < 8; i++) if (G.cupPoints[i] > best) { best = G.cupPoints[i]; champ = i === 0; }
      G.champion = champ;
    }
    NV.Audio.engineOff();
    NV.Scenes.RaceEnd.enter();
  },
  update: function (dt) {
    const S = NV.Scenes.Race, race = S.race;
    if (!race) return;
    if (S.frozen) { NV.FX.update(dt); return; } // shot presets pin the announcer call
    const input = S.auto ? S.autoInput(race) : NV.Input.drive();
    if (!S.auto && (NV.Input.hit("Space") || NV.Input.hit("KeyC"))) NV.firePowerup(race);
    if (S.auto && race.held && Math.random() < dt * 0.25) NV.firePowerup(race);
    NV.stepPlayer(race, dt, input);
    NV.AI.update(race, dt);
    const pos = NV.computePosition(race);
    if (!S.auto && pos < S.lastPos && race.countdown <= 0 && race.time - race.overtakeMsgAt > 2.5) {
      race.overtakeMsgAt = race.time;
      NV.Ann.say("UP TO " + NV.ord(pos) + "!", "cool");
    }
    S.lastPos = pos;
    NV.Ann.update(dt);
    NV.FX.update(dt);
    NV.Audio.setEngine(race.speed / NV.C.MAX_SPEED, race.boosting);
    if (race.finished && !S.settled) {
      S.settleT += dt;
      if (S.settleT > 1.4) { S.settled = true; S.settle(); }
    }
    if (S.auto && race.finished) S.enter(true); // attract loop restarts itself
  },
  draw: function (ctx) {
    const race = NV.Scenes.Race.race;
    if (!race) return;
    NV.Render.race(ctx, race, 1 / 60);
    if (!NV.Scenes.Race.auto) NV.HUD.draw(ctx, race);
    NV.Ann.draw(ctx);
  },
};
