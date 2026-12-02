// cars.js — the roster: four selectable stunt cars plus the rival pool.
// Stats are 0-10 and trade off against each other; no car is best at all three.
"use strict";
window.NV = window.NV || {};
NV.CARS = [
  { name: "SYRINGE", speed: 9, grip: 4, boost: 8, body: "#00F0FF", trim: "#062A33",
    blurb: "Glass cannon. Fastest hull, wildest slides." },
  { name: "CATHETER", speed: 6, grip: 9, boost: 5, body: "#FFD600", trim: "#3A2E00",
    blurb: "The tank. Holds any line, slow to charge." },
  { name: "STENT", speed: 7, grip: 6, boost: 9, body: "#FF2E63", trim: "#33000F",
    blurb: "Balanced frame, hungriest boost meter." },
  { name: "SHUNT", speed: 8, grip: 5, boost: 7, body: "#39FF14", trim: "#0B2E00",
    blurb: "Drift king. Tricks pay it 30% extra." },
];
// Rival drivers: name + which roster car they run (recolored).
NV.RIVALS = [
  { name: "VEX", car: 0, body: "#B388FF" },
  { name: "MURDOCH", car: 1, body: "#FF8A3C" },
  { name: "PIP", car: 2, body: "#4DD0E1" },
  { name: "HALLORAN", car: 3, body: "#F48FB1" },
  { name: "SABLE", car: 0, body: "#90A4AE" },
  { name: "OKONKWO", car: 1, body: "#AED581" },
  { name: "RUE", car: 2, body: "#FFF176" },
];
// Derived physics factors from a roster entry.
NV.carFactors = function (car) {
  return {
    top: 0.72 + car.speed * 0.036,        // 6 -> 0.94x, 9 -> 1.04x of MAX_SPEED
    steer: 1.6 + car.grip * 0.14,         // lateral speed factor
    gripF: 0.55 + car.grip * 0.06,        // centrifugal resistance
    meterMax: 70 + car.boost * 6,         // boost capacity
    fill: 0.8 + car.boost * 0.05,         // trick fill rate
    trickPay: car.name === "SHUNT" ? 1.3 : 1.0,
  };
};
