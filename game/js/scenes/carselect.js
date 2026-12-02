// carselect.js — pick one of the four machines before each race.
"use strict";
window.NV = window.NV || {};
NV.Scenes = NV.Scenes || {};
NV.Scenes.CarSelect = {
  enter: function () { NV.G.screen = NV.STATES.CARSELECT; },
  update: function () {
    if (NV.Input.hit("ArrowLeft") || NV.Input.hit("KeyA")) {
      NV.G.carIdx = (NV.G.carIdx + 3) % 4;
      NV.Audio.sfx("click");
    }
    if (NV.Input.hit("ArrowRight") || NV.Input.hit("KeyD")) {
      NV.G.carIdx = (NV.G.carIdx + 1) % 4;
      NV.Audio.sfx("click");
    }
    if (NV.Input.hit("Enter")) {
      NV.Audio.sfx("go");
      NV.Scenes.Race.enter(false);
    }
  },
  draw: function (ctx) { NV.Screens.carSelect(ctx); },
};
