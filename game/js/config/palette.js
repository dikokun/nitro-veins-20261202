// palette.js — every color NITRO VEINS draws with, in one place.
"use strict";
window.NV = window.NV || {};
NV.PAL = {
  void: "#0A0F1A",      // night void behind everything
  deep: "#101A30",      // panel blue
  roadA: "#232C40",     // asphalt, light band
  roadB: "#1B2334",     // asphalt, dark band
  edgeA: "#FF2E63",     // rumble strip magenta
  edgeB: "#F4F6FF",     // rumble strip white
  lane: "#8FA3C8",      // lane paint
  cyan: "#00F0FF",      // boost, UI highlight
  magenta: "#FF2E63",   // danger, announcer hot lines
  gold: "#FFD600",      // score, trick text
  toxic: "#39FF14",     // pickups, shortcut paint
  white: "#FFFFFF",
  ink: "#06090F",       // near-black for text on bright fills
  sky1: "#0A0F1A", sky2: "#1A2A4A", sky3: "#3B1D4E",
};
// Per-track scenery palettes: [sky top, sky horizon, ground, ground alt, accent].
NV.TRACK_PAL = [
  { sky: ["#070B16", "#1A2A4A", "#5A2350"], ground: "#0D1524", groundAlt: "#0A111E", accent: "#00F0FF", glow: "#FF2E63" },
  { sky: ["#120607", "#33120C", "#7A2E12"], ground: "#170D0A", groundAlt: "#120906", accent: "#FF8A3C", glow: "#FFD600" },
  { sky: ["#04120C", "#0C2E1E", "#14532D"], ground: "#08130C", groundAlt: "#060E08", accent: "#39FF14", glow: "#00F0FF" },
];
