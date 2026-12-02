// state.js — the cup-level state: which screen, which car, credits, points.
"use strict";
window.NV = window.NV || {};
NV.G = {
  screen: NV.STATES.ATTRACT,
  carIdx: 0,
  credits: 3,
  raceIdx: 0,              // 0..2 — the ROUND number the HUD shows
  cupPoints: null,         // per-driver championship points [8]
  trickTotal: 0,           // trick points across the whole cup
  lastRace: null,          // result record of the race just finished
  champion: false,
  muted: false,
  t: 0,
};
NV.POS_POINTS = [10, 7, 5, 3, 2, 1, 0, 0];
NV.newCup = function () {
  NV.G.credits = 3;
  NV.G.raceIdx = 0;
  NV.G.cupPoints = [0, 0, 0, 0, 0, 0, 0, 0];
  NV.G.trickTotal = 0;
  NV.G.lastRace = null;
  NV.G.champion = false;
};
// Final score = trick points + championship points x100 (player is index 0).
NV.finalScore = function () {
  return NV.G.trickTotal + (NV.G.cupPoints ? NV.G.cupPoints[0] * 100 : 0);
};
NV.driverName = function (i) {
  if (i === 0) return "YOU";
  return NV.RIVALS[i - 1].name;
};
NV.driverColor = function (i, playerCarIdx) {
  if (i === 0) return NV.CARS[playerCarIdx].body;
  const r = NV.RIVALS[i - 1];
  return r.body;
};
