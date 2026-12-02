// synth.js — all sound from oscillators and one noise buffer: engine, a
// two-voice race groove, and a named sfx for every game event.
"use strict";
window.NV = window.NV || {};
NV.Audio = {
  ctx: null, master: null, eng: null, engGain: null, noiseBuf: null,
  musicOn: false, step: 0, nextNote: 0,
  unlock: function () {
    if (NV.Audio.ctx) { if (NV.Audio.ctx.state === "suspended") NV.Audio.ctx.resume(); return; }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      NV.Audio.ctx = ctx;
      NV.Audio.master = ctx.createGain();
      NV.Audio.master.gain.value = NV.G.muted ? 0 : 0.9;
      NV.Audio.master.connect(ctx.destination);
      // Engine: sawtooth through a lowpass, pitch follows speed.
      const osc = ctx.createOscillator(); osc.type = "sawtooth"; osc.frequency.value = 55;
      const sub = ctx.createOscillator(); sub.type = "square"; sub.frequency.value = 28;
      const flt = ctx.createBiquadFilter(); flt.type = "lowpass"; flt.frequency.value = 500;
      const g = ctx.createGain(); g.gain.value = 0.0;
      osc.connect(flt); sub.connect(flt); flt.connect(g); g.connect(NV.Audio.master);
      osc.start(); sub.start();
      NV.Audio.eng = { osc: osc, sub: sub, flt: flt };
      NV.Audio.engGain = g;
      const len = ctx.sampleRate * 0.6;
      NV.Audio.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = NV.Audio.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      NV.Audio.musicOn = true;
      NV.Audio.nextNote = ctx.currentTime + 0.1;
    } catch (e) { /* no audio, no problem */ }
  },
  setEngine: function (pct, boosting) {
    const A = NV.Audio;
    if (!A.ctx || !A.eng) return;
    const f = 55 + pct * 165 + (boosting ? 30 : 0);
    A.eng.osc.frequency.setTargetAtTime(f, A.ctx.currentTime, 0.06);
    A.eng.sub.frequency.setTargetAtTime(f / 2, A.ctx.currentTime, 0.06);
    A.eng.flt.frequency.setTargetAtTime(400 + pct * 1600, A.ctx.currentTime, 0.08);
    A.engGain.gain.setTargetAtTime(0.028 + pct * 0.03, A.ctx.currentTime, 0.09);
  },
  engineOff: function () {
    const A = NV.Audio;
    if (A.ctx && A.engGain) A.engGain.gain.setTargetAtTime(0, A.ctx.currentTime, 0.05);
  },
  tone: function (type, f0, f1, secs, vol, when) {
    const A = NV.Audio;
    if (!A.ctx) return;
    const t = A.ctx.currentTime + (when || 0);
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + secs);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + secs);
    o.connect(g); g.connect(A.master);
    o.start(t); o.stop(t + secs + 0.02);
  },
  noise: function (secs, vol, fFrom, fTo, type) {
    const A = NV.Audio;
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const src = A.ctx.createBufferSource(); src.buffer = A.noiseBuf; src.loop = true;
    const flt = A.ctx.createBiquadFilter(); flt.type = type || "lowpass";
    flt.frequency.setValueAtTime(fFrom, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(30, fTo), t + secs);
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + secs);
    src.connect(flt); flt.connect(g); g.connect(A.master);
    src.start(t); src.stop(t + secs + 0.02);
  },
  sfx: function (name) {
    const A = NV.Audio;
    if (!A.ctx) return;
    if (name === "pickup") { A.tone("square", 660, 990, 0.09, 0.12); A.tone("square", 990, 1320, 0.08, 0.1, 0.07); }
    else if (name === "trick") { A.tone("sine", 520, 1240, 0.16, 0.14); }
    else if (name === "crash") { A.noise(0.32, 0.3, 3000, 200); A.tone("sine", 160, 40, 0.3, 0.2); }
    else if (name === "spin") { A.tone("sawtooth", 320, 70, 0.4, 0.12); }
    else if (name === "bump") { A.noise(0.1, 0.18, 1200, 300); }
    else if (name === "boom") { A.tone("sine", 130, 28, 0.5, 0.3); A.noise(0.4, 0.22, 2400, 120); }
    else if (name === "freeze") { A.tone("triangle", 1700, 2500, 0.3, 0.12); A.tone("triangle", 2100, 2900, 0.24, 0.08, 0.05); }
    else if (name === "shock") { A.tone("square", 920, 90, 0.18, 0.16); }
    else if (name === "tornado") { A.noise(0.8, 0.1, 300, 2400, "bandpass"); }
    else if (name === "drop") { A.tone("sine", 300, 90, 0.12, 0.14); }
    else if (name === "launch") { A.tone("sawtooth", 190, 720, 0.26, 0.1); }
    else if (name === "bell") { A.tone("sine", 880, 880, 0.3, 0.12); A.tone("sine", 1318, 1318, 0.3, 0.08, 0.02); }
    else if (name === "go") { A.tone("square", 880, 880, 0.22, 0.14); }
    else if (name === "nitro") { A.noise(0.42, 0.14, 500, 4200, "highpass"); }
    else if (name === "finish") { [523, 659, 784, 1046].forEach((f, i) => A.tone("square", f, f, 0.16, 0.11, i * 0.09)); }
    else if (name === "click") { A.tone("square", 1050, 1050, 0.04, 0.08); }
  },
  // The groove: bass pulse + sparse arp, scheduled from the main loop.
  musicTick: function () {
    const A = NV.Audio;
    if (!A.ctx || !A.musicOn || NV.G.muted) return;
    const BASS = [110, 0, 110, 0, 130.8, 0, 110, 0, 98, 0, 98, 0, 146.8, 0, 164.8, 0];
    const ARP = [440, 0, 523, 0, 659, 0, 523, 0, 587, 0, 440, 0, 392, 0, 523, 0];
    while (A.nextNote < A.ctx.currentTime + 0.14) {
      const s = A.step % 16, when = A.nextNote - A.ctx.currentTime;
      if (BASS[s]) A.tone("triangle", BASS[s], BASS[s], 0.16, 0.16, when);
      if (ARP[s] && (NV.G.screen === NV.STATES.RACE)) A.tone("square", ARP[s], ARP[s], 0.09, 0.028, when);
      A.nextNote += 60 / 138 / 2;
      A.step++;
    }
  },
  toggleMute: function () {
    NV.G.muted = !NV.G.muted;
    if (NV.Audio.master) NV.Audio.master.gain.value = NV.G.muted ? 0 : 0.9;
  },
};
