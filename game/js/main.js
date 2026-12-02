// main.js — boot, the frame loop, pause/mute, and the ?shot= presets the
// screenshots are taken from (frozen race states with a coherent cup story).
"use strict";
window.NV = window.NV || {};

const SCENE_BY_STATE = {};
function sceneFor(state) { return SCENE_BY_STATE[state]; }

function setupShot(name) {
  const G = NV.G;
  NV.newCup();
  if (name === "cover" || name === "rush") {
    const isCover = name === "cover";
    G.raceIdx = isCover ? 1 : 2;
    G.carIdx = isCover ? 0 : 2;
    G.cupPoints = isCover ? [10, 5, 7, 3, 2, 1, 0, 0] : [17, 19, 12, 10, 7, 5, 2, 0];
    G.trickTotal = isCover ? 3150 : 6900;
    G.credits = isCover ? 3 : 2;
    const race = NV.newRace(G.raceIdx, G.carIdx);
    race.countdown = 0;
    if (isCover) {
      let rampIdx = 0;
      race.track.segments.forEach((s, i) => { if (s.feature === "ramp" && !rampIdx) rampIdx = i; });
      race.pos = (rampIdx + 3) * NV.C.SEG_LEN;
      race.total = race.track.length + race.pos;
      race.lap = 2;
      race.speed = NV.C.MAX_SPEED * 0.82;
      race.air = true;
      race.y = NV.roadYAt(race.track, race.pos) + 430;
      race.vy = 240; race.rotZ = 2.3; race.airTime = 0.85;
      race.meter = race.f.meterMax * 0.72;
      race.held = "nitro";
      race.time = 83.4; race.bestLap = 71.2; race.lastLap = 71.2; race.lapStart = 12.2;
      race.rotZ = 1.9;
      race.rivals[0].total = race.total + 1900; race.rivals[0].x = 0.3;
      race.rivals[1].total = race.total + 7600; race.rivals[1].x = -0.4;
      race.rivals[2].total = race.total - 2800; race.rivals[2].x = 0.2;
      for (const r of race.rivals) r.z = NV.wrapZ(race.track, r.total);
      NV.Ann.cur = { text: "BARREL ROLL x2.0", kind: "gold" };
      NV.Ann.t = 0.45;
    } else {
      race.pos = Math.floor(race.track.length * 0.45);
      race.total = race.track.length + race.pos;
      race.lap = 2;
      race.speed = NV.C.MAX_SPEED * 0.8;
      race.x = -0.25;
      race.fx.tornado = 2.4;
      race.boosting = true;
      race.meter = race.f.meterMax * 0.45;
      race.held = "freeze";
      race.time = 96.2; race.bestLap = 88.5; race.lastLap = 88.5; race.lapStart = 7.7;
      race.rivals[0].total = race.total + 950; race.rivals[0].x = 0.35; race.rivals[0].spin = 0.8;
      race.rivals[1].total = race.total + 1500; race.rivals[1].x = -0.45;
      race.rivals[2].total = race.total - 800; race.rivals[2].x = 0.25;
      race.rivals[3].total = race.total + 5200; race.rivals[3].x = 0.1;
      for (const r of race.rivals) r.z = NV.wrapZ(race.track, r.total);
      NV.Ann.cur = { text: "TORNADO OUT!", kind: "cool" };
      NV.Ann.t = 0.4;
    }
    NV.computePosition(race);
    NV.Scenes.Race.race = race;
    NV.Scenes.Race.frozen = true;
    G.screen = NV.STATES.RACE;
    return;
  }
  if (name === "standings" || name === "gameover") {
    G.raceIdx = 2;
    G.carIdx = 0;
    G.cupPoints = [24, 21, 16, 12, 9, 6, 3, 0];
    G.trickTotal = 8450;
    G.credits = 2;
    G.champion = true;
    G.lastRace = {
      playerPos: 1, trickPts: 2860, bestLap: 68.4,
      racePtsByDriver: [10, 7, 5, 3, 2, 1, 0, 0], creditLost: false,
    };
    NV.Scenes.Race.race = NV.newRace(2, 0);
    G.screen = name === "standings" ? NV.STATES.RESULTS : NV.STATES.GAMEOVER;
    return;
  }
  NV.Scenes.Menu.enter();
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  NV.Input.init();
  window.addEventListener("pointerdown", () => NV.Audio.unlock());
  SCENE_BY_STATE[NV.STATES.ATTRACT] = NV.Scenes.Menu;
  SCENE_BY_STATE[NV.STATES.CARSELECT] = NV.Scenes.CarSelect;
  SCENE_BY_STATE[NV.STATES.RACE] = NV.Scenes.Race;
  SCENE_BY_STATE[NV.STATES.RESULTS] = NV.Scenes.RaceEnd;
  SCENE_BY_STATE[NV.STATES.GAMEOVER] = NV.Scenes.GameOver;

  const shot = new URLSearchParams(location.search).get("shot");
  if (shot) setupShot(shot);
  else NV.Scenes.Menu.enter();
  window.__nv = { G: NV.G, NV: NV };

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    NV.G.t += dt;
    if (NV.Input.hit("KeyM")) NV.Audio.toggleMute();
    const scene = sceneFor(NV.G.screen);
    if (NV.G.screen === NV.STATES.RACE && !NV.Scenes.Race.auto && NV.Input.hit("KeyP"))
      NV.G.paused = !NV.G.paused;
    if (scene) {
      if (!NV.G.paused) scene.update(dt);
      scene.draw(ctx);
      if (NV.G.paused) {
        ctx.fillStyle = "rgba(6,9,15,0.6)";
        ctx.fillRect(0, 0, NV.C.W, NV.C.H);
        ctx.font = "800 54px system-ui, sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillStyle = NV.PAL.white;
        ctx.fillText("PAUSED", NV.C.W / 2, NV.C.H / 2);
      }
    }
    NV.Audio.musicTick();
    NV.Input.clearHits();
  }
  requestAnimationFrame(frame);
});
