// GOBBLE DASH — synthesized sounds (WebAudio only, no audio files).
// Every sound is generated here, so the game plays fully offline.
'use strict';

const AudioFX = (() => {
  let ctx = null;
  let enabled = true;

  function ac() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!enabled) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, delay) {
    if (!enabled) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  // The turkey's gobble: a burst of quick descending blips.
  function gobble() {
    for (let i = 0; i < 5; i++) {
      tone(520 - i * 70, 0.09, 'square', 0.08, i * 0.07, 320 - i * 40);
    }
  }

  function jump() {
    tone(280, 0.16, 'sine', 0.14, 0, 620);
  }

  function coin() {
    tone(880, 0.09, 'sine', 0.12, 0);
    tone(1320, 0.14, 'sine', 0.12, 0.08);
  }

  function feather() {
    tone(660, 0.1, 'triangle', 0.12, 0);
    tone(990, 0.1, 'triangle', 0.12, 0.09);
    tone(1320, 0.18, 'triangle', 0.12, 0.18);
  }

  function hit() {
    noise(0.18, 0.25, 0);
    tone(140, 0.25, 'sawtooth', 0.16, 0, 60);
  }

  function fanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.14, i * 0.12));
    tone(1319, 0.5, 'triangle', 0.14, 0.5);
  }

  function caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((n, i) => tone(n, 0.3, 'sawtooth', 0.1, i * 0.16));
  }

  function click() {
    tone(700, 0.05, 'square', 0.07, 0);
  }

  return {
    gobble,
    jump,
    coin,
    feather,
    hit,
    fanfare,
    caught,
    click,
    unlock: ac,
    setEnabled(v) {
      enabled = !!v;
    },
  };
})();
