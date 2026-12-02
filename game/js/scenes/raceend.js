// raceend.js — RESULTS: the standings table. ENTER advances the cup,
// R retries this race for one credit (points and trick score revoked).
"use strict";
window.NV = window.NV || {};
NV.Scenes = NV.Scenes || {};
NV.Scenes.RaceEnd = {
  enter: function () { NV.G.screen = NV.STATES.RESULTS; },
  update: function () {
    const G = NV.G;
    if (NV.Input.hit("KeyR") && G.credits > 0 && G.lastRace) {
      G.credits--;
      for (let i = 0; i < 8; i++) G.cupPoints[i] -= (G.lastRace.racePtsByDriver[i] || 0);
      G.trickTotal -= G.lastRace.trickPts;
      if (G.lastRace.creditLost) G.credits++; // the 7th-place toll is not charged twice
      G.champion = false;
      NV.Audio.sfx("click");
      NV.Scenes.Race.enter(false);
      return;
    }
    if (NV.Input.hit("Enter")) {
      NV.Audio.sfx("click");
      if (G.credits <= 0 || G.raceIdx >= 2) { NV.Scenes.GameOver.enter(); return; }
      G.raceIdx++;
      NV.Scenes.CarSelect.enter();
    }
  },
  draw: function (ctx) { NV.Screens.results(ctx, NV.Scenes.Race.race); },
};
