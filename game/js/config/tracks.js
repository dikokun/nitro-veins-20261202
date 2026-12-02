// tracks.js — circuit data and the segment builder. Each track is a list of
// runs: [enter, hold, leave, curve, hill, feature]. Features: ramp (a jump
// face), loop (the loop-de-loop zone), cork (corkscrew banking), cutL/cutR
// (a signed shortcut band on that side that cancels the curve's drag).
"use strict";
window.NV = window.NV || {};

function lastY(segs) { return segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y; }

function addSegment(segs, curve, y, feature) {
  const n = segs.length;
  segs.push({
    index: n, curve: curve || 0, feature: feature || null,
    p1: { world: { y: lastY(segs), z: n * NV.C.SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y: y, z: (n + 1) * NV.C.SEG_LEN }, camera: {}, screen: {} },
    band: Math.floor(n / NV.C.RUMBLE) % 2,
    sprites: [], pickups: [], cars: [],
  });
}

function easeIn(a, b, p) { return a + (b - a) * p * p; }
function easeInOut(a, b, p) { return a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5); }

function addRoad(segs, enter, hold, leave, curve, dy, feature) {
  const startY = lastY(segs), endY = startY + dy * NV.C.SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segs, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total), feature);
  for (let n = 0; n < hold; n++)
    addSegment(segs, curve, easeInOut(startY, endY, (enter + n) / total), feature);
  for (let n = 0; n < leave; n++)
    addSegment(segs, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total), feature);
}

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SCENERY = [
  ["lamp", "sign", "arch", "lamp", "pillar"],       // ARTERY: neon city
  ["rock", "pipe", "rock", "vent", "pillar"],       // VALVE: magma works
  ["pod", "rib", "pod", "vine", "arch"],            // ANEURYSM: bioship
];

function buildTrack(def, seed) {
  const segs = [];
  addRoad(segs, 25, 25, 25, 0, 0, null); // start/finish straight
  for (const run of def.runs) addRoad(segs, run[0], run[1], run[2], run[3], run[4], run[5]);
  addRoad(segs, 20, 20, 20, 0, 0, null);
  // Flatten the seam: force the last segments back to y=0 so the lap wraps.
  const tail = 30;
  for (let i = 0; i < tail; i++) {
    const s = segs[segs.length - tail + i], p = i / tail;
    const y = s.p2.world.y * (1 - p * p);
    s.p2.world.y = y;
    if (i > 0) segs[segs.length - tail + i].p1.world.y = segs[segs.length - tail + i - 1].p2.world.y;
  }
  segs[0].p1.world.y = 0;
  // Scenery + pickups, seeded so every lap looks the same.
  const rng = mulberry(seed);
  const kinds = SCENERY[def.scenery];
  for (let i = 6; i < segs.length - 4; i++) {
    const s = segs[i];
    if (i % 5 === 0) s.sprites.push({ type: kinds[Math.floor(rng() * kinds.length)], side: -1, off: 1.7 + rng() * 0.9 });
    if (i % 6 === 0) s.sprites.push({ type: kinds[Math.floor(rng() * kinds.length)], side: 1, off: 1.7 + rng() * 0.9 });
    if (i % 47 === 23 && !s.feature) {
      const offs = [-0.5, 0, 0.5];
      s.pickups.push({ type: NV.rollPickup(rng), off: offs[Math.floor(rng() * 3)], taken: false });
    }
    if (s.feature === "ramp") s.rampTop = true;
  }
  // The lip of each ramp run: the last ramp segment before the road falls.
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i], next = segs[(i + 1) % segs.length];
    if (s.feature === "ramp" && next.feature !== "ramp") s.lip = true;
  }
  // Zone progress: each feature segment learns its 0..1 place inside its run,
  // so loop rolls and corkscrew banking phase to the run, not the raw index.
  for (let i = 0; i < segs.length;) {
    const f = segs[i].feature;
    if (!f) { i++; continue; }
    let j = i;
    while (j < segs.length && segs[j].feature === f) j++;
    for (let k = i; k < j; k++) segs[k].zoneP = (k - i) / (j - i);
    i = j;
  }
  return { name: def.name, sub: def.sub, segments: segs, length: segs.length * NV.C.SEG_LEN, pal: def.scenery };
}

NV.TRACKS = [
  buildTrack({
    name: "ARTERY", sub: "Neon City Canopy", scenery: 0, runs: [
      [30, 30, 30, 2, 6, null], [25, 25, 25, 0, 10, null], [10, 8, 10, 0, 0, "ramp"],
      [20, 20, 20, -3, -14, null], [30, 40, 30, 4, 0, "cutR"], [25, 25, 25, -2, 8, null],
      [35, 35, 35, 0, 0, null], [25, 30, 25, 5, -6, null], [20, 25, 20, -4, 0, null],
      [30, 30, 30, 2, 12, null], [15, 15, 15, 0, 0, "ramp"], [25, 25, 25, -3, -10, null],
    ],
  }, 1101),
  buildTrack({
    name: "VALVE", sub: "Magma Works", scenery: 1, runs: [
      [25, 25, 25, -3, 4, null], [20, 30, 20, 3, 0, null], [40, 40, 40, 1, 0, "loop"],
      [25, 25, 25, -4, 10, null], [12, 10, 12, 0, 0, "ramp"], [25, 35, 25, 5, -8, "cutL"],
      [30, 30, 30, -2, 0, null], [20, 20, 20, 4, 14, null], [25, 25, 25, 0, -12, null],
      [30, 40, 30, -5, 0, null], [20, 20, 20, 2, 6, null],
    ],
  }, 2202),
  buildTrack({
    name: "ANEURYSM", sub: "Bioship Gut", scenery: 2, runs: [
      [25, 30, 25, 3, 0, null], [35, 35, 35, -2, 0, "cork"], [20, 20, 20, 4, 8, null],
      [12, 10, 12, 0, 0, "ramp"], [30, 30, 30, -5, -6, null], [25, 35, 25, 4, 0, "cutR"],
      [25, 25, 25, -3, 12, null], [15, 12, 15, 0, 0, "ramp"], [30, 30, 30, 5, -10, null],
      [25, 25, 25, -2, 0, null], [20, 25, 20, 3, 4, null],
    ],
  }, 3303),
];
NV.buildTrack = buildTrack;
