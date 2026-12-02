// keyboard.js — held keys for driving, edge hits for menus and weapons.
"use strict";
window.NV = window.NV || {};
NV.Input = {
  left: false, right: false, up: false, down: false, boost: false,
  _hits: new Set(),
  init: function () {
    const down = (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
      NV.Audio.unlock();
      if (!e.repeat) NV.Input._hits.add(e.code);
      NV.Input._set(e.code, true);
    };
    const up = (e) => NV.Input._set(e.code, false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
  },
  _set: function (code, v) {
    if (code === "ArrowLeft" || code === "KeyA") NV.Input.left = v;
    if (code === "ArrowRight" || code === "KeyD") NV.Input.right = v;
    if (code === "ArrowUp" || code === "KeyW") NV.Input.up = v;
    if (code === "ArrowDown" || code === "KeyS") NV.Input.down = v;
    if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyX") NV.Input.boost = v;
  },
  // Edge-triggered: true once per physical press.
  hit: function (code) {
    if (NV.Input._hits.has(code)) { NV.Input._hits.delete(code); return true; }
    return false;
  },
  clearHits: function () { NV.Input._hits.clear(); },
  drive: function () {
    return {
      left: NV.Input.left, right: NV.Input.right,
      up: NV.Input.up, down: NV.Input.down, boost: NV.Input.boost,
    };
  },
};
