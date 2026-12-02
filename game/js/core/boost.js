// boost.js — the meter: tricks fill it, holding BOOST spends it.
// While boosting: +50% top speed, extra grip, oil and freeze cannot touch you.
"use strict";
window.NV = window.NV || {};
NV.Boost = {
  update: function (race, dt, want) {
    if (want && race.meter > 0.5) {
      race.boosting = true;
      race.meter = Math.max(0, race.meter - NV.C.BOOST_DRAIN * dt);
      if (Math.random() < dt * 20) NV.FX.flame(race);
    } else {
      race.boosting = false;
    }
  },
};
