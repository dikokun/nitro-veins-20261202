// stunt.js — airtime judgement: rotations become named tricks, trick points
// and boost meter; a sloppy landing becomes a wreck.
"use strict";
window.NV = window.NV || {};
NV.Stunt = {
  award: function (race, name, pts) {
    const pay = Math.round(pts * race.f.trickPay);
    race.racePts += pay;
    NV.G.trickTotal += pay;
    race.meter = Math.min(race.f.meterMax, race.meter + pts * 0.055 * race.f.fill);
    NV.Ann.say(name + " +" + pay, "gold");
    NV.Audio.sfx("trick");
  },
  land: function (race) {
    const TAU = Math.PI * 2;
    const flips = Math.round(race.rotX / TAU);
    const rolls = Math.round(race.rotZ / TAU);
    const errX = Math.abs(race.rotX - flips * TAU);
    const errZ = Math.abs(race.rotZ - rolls * TAU);
    const air = race.airTime;
    race.rotX = 0; race.rotZ = 0;
    if (errX + errZ > 1.15 && (Math.abs(flips) + Math.abs(rolls)) >= 0) {
      // Came down sideways: wreck.
      if (air > 0.45) {
        race.spin = 1.15; race.speed *= 0.42; race.shake = 1;
        NV.Ann.say("WRECKED! THAT IS GOTTA HURT!", "hot");
        NV.Audio.sfx("crash");
        return;
      }
    }
    const count = Math.abs(flips) + Math.abs(rolls);
    if (count === 0) {
      if (air > 1.1) NV.Stunt.award(race, "BIG AIR", 60);
      return;
    }
    const combo = Math.min(3, 1 + (count - 1) * 0.5);
    let name;
    if (Math.abs(flips) >= 1 && Math.abs(rolls) >= 1) name = "VEIN POP";
    else if (Math.abs(flips) >= 2) name = flips > 0 ? "DOUBLE FRONTFLIP" : "DOUBLE BACKFLIP";
    else if (Math.abs(rolls) >= 2) name = "DOUBLE BARREL ROLL";
    else if (flips !== 0) name = flips > 0 ? "FRONTFLIP" : "BACKFLIP";
    else name = "BARREL ROLL";
    const base = Math.abs(flips) * 150 + Math.abs(rolls) * 120 + Math.round(air * 30);
    NV.Stunt.award(race, name + (combo > 1 ? " x" + combo.toFixed(1) : ""), Math.round(base * combo));
    if (air > 0.9) race.meter = Math.min(race.f.meterMax, race.meter + air * 9 * race.f.fill);
  },
};
