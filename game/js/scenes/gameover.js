// gameover.js — GAMEOVER: the final score board. ENTER starts over.
"use strict";
window.NV = window.NV || {};
NV.Scenes = NV.Scenes || {};
NV.Scenes.GameOver = {
  enter: function () {
    NV.G.screen = NV.STATES.GAMEOVER;
    NV.Audio.engineOff();
  },
  update: function () {
    if (NV.Input.hit("Enter")) {
      NV.Audio.sfx("click");
      NV.Scenes.Menu.enter();
    }
  },
  draw: function (ctx) { NV.Screens.gameOver(ctx); },
};
