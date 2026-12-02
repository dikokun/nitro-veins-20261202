// menu.js — ATTRACT: a demo race runs itself behind the title.
"use strict";
window.NV = window.NV || {};
NV.Scenes = NV.Scenes || {};
NV.Scenes.Menu = {
  enter: function () {
    NV.G.screen = NV.STATES.ATTRACT;
    NV.Scenes.Race.enter(true);
    NV.G.screen = NV.STATES.ATTRACT;
  },
  update: function (dt) {
    NV.Scenes.Race.update(dt);
    if (NV.Input.hit("Enter")) {
      NV.Audio.unlock();
      NV.Audio.sfx("click");
      NV.newCup();
      NV.Scenes.CarSelect.enter();
    }
  },
  draw: function (ctx) {
    NV.Scenes.Race.draw(ctx);
    NV.Screens.title(ctx);
  },
};
