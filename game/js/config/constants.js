// constants.js — every magic number of the physics and the camera.
"use strict";
window.NV = window.NV || {};
NV.C = {
  W: 1280, H: 720,
  SEG_LEN: 200,          // world units per road segment
  RUMBLE: 3,             // segments per light/dark band
  DRAW_DIST: 180,        // segments drawn ahead
  CAM_H: 1050,           // camera height above the road
  CAM_DEPTH: 0.84,       // projection depth (1 / tan(fov/2))
  PLAYER_Z: 1050 * 0.84, // camera-to-player distance in world units
  ROAD_W: 2100,          // half-width of the road in world units
  LANES: 3,
  MAX_SPEED: 200 * 62,   // SEG_LEN per step at full throttle
  ACCEL: 200 * 62 / 3.2,
  BRAKE: -200 * 62 * 1.1,
  DECEL: -200 * 62 / 6,
  OFFROAD_DECEL: -200 * 62 / 1.4,
  OFFROAD_LIMIT: 200 * 62 / 4.5,
  CENTRIFUGAL: 0.31,
  GRAVITY: 3000,         // airborne fall, world units / s^2 (floaty on purpose)
  DT: 1 / 60,
  TOTAL_CARS: 8,
  LAPS: 3,
  BOOST_DRAIN: 30,       // meter per second while boosting
  BOOST_GAIN: 1.5,       // speed multiplier while boosting
};
