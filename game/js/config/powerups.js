// powerups.js — the six track weapons. One held at a time; drive over a
// glowing capsule to collect, fire with SPACE (or tap the capsule on HUD).
"use strict";
window.NV = window.NV || {};
NV.POWERUPS = {
  nitro:     { name: "NITRO",     color: "#FF2E63", glyph: "N", secs: 4.0,
               blurb: "+40% speed, shrugs off oil and ice" },
  oil:       { name: "OIL SLICK", color: "#B388FF", glyph: "O", secs: 8.0,
               blurb: "Drop a slick: rivals on it lose their grip" },
  bomb:      { name: "BOMB",      color: "#FFD600", glyph: "B", secs: 2.0,
               blurb: "Locks the rival ahead: spinout and a stun" },
  tornado:   { name: "TORNADO",   color: "#00F0FF", glyph: "T", secs: 3.0,
               blurb: "A vortex rides with you, dragging rivals in" },
  freeze:    { name: "FREEZE",    color: "#AEE9FF", glyph: "F", secs: 2.5,
               blurb: "Cone ahead: rivals crawl, frozen stiff" },
  shockwave: { name: "SHOCKWAVE", color: "#39FF14", glyph: "S", secs: 0.0,
               blurb: "Instant pulse: every nearby rival spins" },
};
// Spawn weights when a capsule is placed on the road.
NV.PICKUP_TABLE = [
  ["nitro", 30], ["oil", 20], ["bomb", 15],
  ["tornado", 15], ["freeze", 10], ["shockwave", 10],
];
NV.rollPickup = function (rng) {
  let total = 0;
  for (const [, w] of NV.PICKUP_TABLE) total += w;
  let r = rng() * total;
  for (const [id, w] of NV.PICKUP_TABLE) { r -= w; if (r <= 0) return id; }
  return "nitro";
};
