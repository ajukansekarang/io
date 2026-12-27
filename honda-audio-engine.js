/* honda-audio-engine.js (v462)
 * Unified Zero-Dependency Web Audio Engine for Honda Live Simulator
 * Works offline on Android WebAPK, iOS Safari/PWA, Chrome, and inside iframes.
 * - Single shared AudioContext (prevents iOS 6-context crash)
 * - Silent 1-sample buffer unlock on first user gesture
 * - Built-in procedural BGM loops: 'race', 'quiz', 'garage'
 * - Phone-speaker-tuned SFX presets with persistent localStorage prefs
 */
(function (win) {
  'use strict';

  var PREF_KEY = 'honda_audio_prefs_v462';
  var prefs = { bgmOn: true, sfxOn: true, bgmVol: 0.24, sfxVol: 0.72 };
  try {
    var saved = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.bgmOn === 'boolean') prefs.bgmOn = saved.bgmOn;
      if (typeof saved.sfxOn === 'boolean') prefs.sfxOn = saved.sfxOn;
      if (typeof saved.bgmVol === 'number') prefs.bgmVol = Math.max(0, Math.min(1, saved.bgmVol));
      if (typeof saved.sfxVol === 'number') prefs.sfxVol = Math.max(0, Math.min(1, saved.sfxVol));
    }
  } catch (e) {}

  function savePrefs() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) {}
  }

  var ctx = null;
  var master = null;
  var bgmBus = null;
  var sfxBus = null;
  var unlocked = false;
  var activeBgmMode = null;
  var bgmTimer = null;
  var bgmStep = 0;
  var bgmPausedByExternal = false;
  var ducked = false;
  var listeners = [];

  function emitState() {
    var st = {
      unlocked: unlocked && ctx && ctx.state === 'running',
      bgmOn: prefs.bgmOn,
      sfxOn: prefs.sfxOn,
      bgmVol: prefs.bgmVol,
      sfxVol: prefs.sfxVol,
      mode: activeBgmMode
    };
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](st); } catch (e) {}
    }
  }

  function ensureCtx() {
    if (!ctx) {
      var AC = win.AudioContext || win.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createDynamicsCompressor();
        master.threshold.setValueAtTime(-12, ctx.currentTime);
        master.knee.setValueAtTime(12, ctx.currentTime);
        master.ratio.setValueAtTime(4, ctx.currentTime);
        master.attack.setValueAtTime(0.004, ctx.currentTime);
        master.release.setValueAtTime(0.14, ctx.currentTime);
        master.connect(ctx.destination);

        bgmBus = ctx.createGain();
        bgmBus.gain.setValueAtTime(prefs.bgmOn && !bgmPausedByExternal ? prefs.bgmVol : 0, ctx.currentTime);
        bgmBus.connect(master);

        sfxBus = ctx.createGain();
        sfxBus.gain.setValueAtTime(prefs.sfxOn ? prefs.sfxVol : 0, ctx.currentTime);
        sfxBus.connect(master);
      } catch (e) {
        return null;
      }
    }
    return ctx;
  }

  function applyGains() {
    if (!ctx) return;
    var t = ctx.currentTime;
    var bv = (prefs.bgmOn && !bgmPausedByExternal) ? (prefs.bgmVol * (ducked ? 0.25 : 1)) : 0;
    var sv = prefs.sfxOn ? (prefs.sfxVol * (ducked ? 0.55 : 1)) : 0;
    try {
      if (bgmBus) bgmBus.gain.setTargetAtTime(bv, t, 0.06);
      if (sfxBus) sfxBus.gain.setTargetAtTime(sv, t, 0.03);
    } catch (e) {}
  }

  function unlock() {
    var c = ensureCtx();
    if (!c) return false;
    try {
      if (c.state === 'suspended') {
        c.resume().then(function () {
          unlocked = true;
          applyGains();
          emitState();
        }).catch(function () {});
      }
      // iOS WebKit silent 1-sample buffer unlock
      var buf = c.createBuffer(1, 1, 22050);
      var src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start(0);
      unlocked = (c.state === 'running');
      applyGains();
      emitState();
    } catch (e) {}
    return unlocked;
  }

  // Bind global unlock gestures cleanly
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (evName) {
    win.addEventListener(evName, function () {
      if (!unlocked || !ctx || ctx.state !== 'running') {
        unlock();
      }
    }, { passive: true, capture: true });
  });

  function playNote(bus, freq, endFreq, startOffset, dur, vol, wave) {
    var c = ensureCtx();
    if (!c || !bus) return;
    var t0 = c.currentTime + (startOffset || 0);
    var d = Math.max(0.025, dur || 0.14);
    try {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = wave || 'triangle';
      o.frequency.setValueAtTime(Math.max(25, freq), t0);
      if (endFreq && endFreq !== freq) {
        o.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), t0 + d);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.22, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g);
      g.connect(bus);
      o.start(t0);
      o.stop(t0 + d + 0.02);
    } catch (e) {}
  }

  function playNoise(bus, startOffset, dur, vol, filterFreq, filterType) {
    var c = ensureCtx();
    if (!c || !bus) return;
    var t0 = c.currentTime + (startOffset || 0);
    var d = Math.max(0.03, dur || 0.15);
    try {
      var len = Math.floor(c.sampleRate * d);
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource();
      src.buffer = buf;
      var flt = c.createBiquadFilter();
      flt.type = filterType || 'bandpass';
      flt.frequency.setValueAtTime(filterFreq || 1800, t0);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.16, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      src.connect(flt);
      flt.connect(g);
      g.connect(bus);
      src.start(t0);
      src.stop(t0 + d + 0.02);
    } catch (e) {}
  }

  // --- SFX Library (tuned for phone speakers) ---
  var sfx = {
    click: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNote(sfxBus, 680, 920, 0, 0.06, 0.18, 'triangle');
    },
    countdown: function (isGo) {
      if (!prefs.sfxOn) return;
      unlock();
      if (isGo) {
        playNote(sfxBus, 880, 1175, 0, 0.28, 0.30, 'sawtooth');
        playNote(sfxBus, 587, 880, 0.02, 0.24, 0.20, 'triangle');
      } else {
        playNote(sfxBus, 523, 523, 0, 0.13, 0.24, 'triangle');
      }
    },
    tick: function (urgent) {
      if (!prefs.sfxOn) return;
      if (!ctx || ctx.state !== 'running') return;
      playNote(sfxBus, urgent ? 980 : 720, urgent ? 660 : 540, 0, 0.055, urgent ? 0.22 : 0.14, 'square');
    },
    correct: function () {
      if (!prefs.sfxOn) return;
      unlock();
      [523, 659, 784, 1046].forEach(function (f, i) {
        playNote(sfxBus, f, f, i * 0.075, 0.22, 0.26, 'triangle');
      });
    },
    wrong: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNote(sfxBus, 310, 240, 0, 0.18, 0.24, 'sawtooth');
      playNote(sfxBus, 230, 165, 0.16, 0.26, 0.24, 'sawtooth');
    },
    boost: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNote(sfxBus, 280, 760, 0, 0.16, 0.24, 'sawtooth');
      playNoise(sfxBus, 0, 0.14, 0.14, 2200, 'highpass');
    },
    attack: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNote(sfxBus, 210, 58, 0, 0.22, 0.30, 'sawtooth');
      playNoise(sfxBus, 0, 0.16, 0.22, 900, 'lowpass');
    },
    gift: function (big) {
      if (!prefs.sfxOn) return;
      unlock();
      var notes = big ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
      notes.forEach(function (f, i) {
        playNote(sfxBus, f, f, i * 0.06, 0.20, 0.24, 'triangle');
      });
    },
    finish: function () {
      if (!prefs.sfxOn) return;
      unlock();
      [523, 659, 784, 1046, 987, 1046, 1318].forEach(function (f, i) {
        playNote(sfxBus, f, f, i * 0.095, 0.30, 0.28, 'triangle');
      });
    },
    weld: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNoise(sfxBus, 0, 0.12, 0.18, 3400, 'bandpass');
      playNote(sfxBus, 1400, 900, 0.02, 0.08, 0.10, 'square');
    },
    spray: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNoise(sfxBus, 0, 0.28, 0.18, 4200, 'highpass');
    },
    done: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNote(sfxBus, 587, 880, 0, 0.12, 0.24, 'triangle');
      playNote(sfxBus, 880, 1175, 0.11, 0.24, 0.28, 'triangle');
    },
    reset: function () {
      if (!prefs.sfxOn) return;
      unlock();
      playNote(sfxBus, 640, 240, 0, 0.20, 0.22, 'triangle');
    }
  };

  // --- Built-in Procedural BGM Sequencer ---
  var BGM_PATTERNS = {
    race: {
      stepMs: 225, // ~133 BPM eighth notes
      bass: [110, 0, 110, 130.8, 146.8, 0, 146.8, 130.8, 98, 0, 98, 110, 130.8, 0, 164.8, 0],
      lead: [440, 0, 523.3, 0, 659.3, 587.3, 523.3, 0, 392, 0, 440, 0, 523.3, 493.9, 440, 0],
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      hat:  [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      leadWave: 'square', leadVol: 0.08, bassVol: 0.20
    },
    quiz: {
      stepMs: 265, // ~113 BPM cheerful game-show groove
      bass: [130.8, 0, 164.8, 0, 196, 0, 164.8, 0, 146.8, 0, 174.6, 0, 196, 0, 130.8, 0],
      lead: [523.3, 659.3, 784, 0, 659.3, 523.3, 587.3, 0, 493.9, 587.3, 659.3, 0, 523.3, 0, 392, 0],
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      hat:  [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0],
      leadWave: 'triangle', leadVol: 0.14, bassVol: 0.18
    },
    garage: {
      stepMs: 300, // ~100 BPM chill workshop groove
      bass: [98, 0, 0, 98, 123.5, 0, 130.8, 0, 110, 0, 0, 110, 146.8, 0, 130.8, 0],
      lead: [392, 0, 493.9, 0, 587.3, 0, 493.9, 0, 440, 0, 523.3, 0, 493.9, 0, 392, 0],
      kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      hat:  [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1],
      leadWave: 'triangle', leadVol: 0.12, bassVol: 0.20
    }
  };

  function tickBgm() {
    if (!activeBgmMode || !prefs.bgmOn || bgmPausedByExternal) return;
    if (!ctx || ctx.state !== 'running') return;
    var pat = BGM_PATTERNS[activeBgmMode];
    if (!pat) return;
    var i = bgmStep % pat.bass.length;
    if (pat.kick[i]) {
      playNote(bgmBus, 135, 42, 0, 0.12, 0.34, 'sine');
    }
    if (pat.hat[i]) {
      playNoise(bgmBus, 0, 0.045, 0.07, 6200, 'highpass');
    }
    var bf = pat.bass[i];
    if (bf) {
      playNote(bgmBus, bf, bf, 0, (pat.stepMs * 0.001) * 0.9, pat.bassVol, 'triangle');
    }
    var lf = pat.lead[i];
    if (lf) {
      playNote(bgmBus, lf, lf, 0, (pat.stepMs * 0.001) * 0.72, pat.leadVol, pat.leadWave);
    }
    bgmStep++;
  }

  function startBgm(mode) {
    activeBgmMode = BGM_PATTERNS[mode] ? mode : 'quiz';
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    var pat = BGM_PATTERNS[activeBgmMode];
    bgmStep = 0;
    bgmTimer = setInterval(tickBgm, pat.stepMs);
    emitState();
  }

  function stopBgm() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    activeBgmMode = null;
    emitState();
  }

  function setExternalBgmActive(on) {
    bgmPausedByExternal = !!on;
    applyGains();
    emitState();
  }

  function setDucked(on) {
    ducked = !!on;
    applyGains();
  }

  function toggleBgm() {
    prefs.bgmOn = !prefs.bgmOn;
    savePrefs();
    unlock();
    applyGains();
    if (prefs.bgmOn && activeBgmMode && !bgmTimer) startBgm(activeBgmMode);
    emitState();
    return prefs.bgmOn;
  }

  function toggleSfx() {
    prefs.sfxOn = !prefs.sfxOn;
    savePrefs();
    if (prefs.sfxOn) { unlock(); sfx.click(); }
    applyGains();
    emitState();
    return prefs.sfxOn;
  }

  function toggleAll() {
    var next = !(prefs.bgmOn || prefs.sfxOn);
    prefs.bgmOn = next;
    prefs.sfxOn = next;
    savePrefs();
    if (next) { unlock(); sfx.click(); }
    applyGains();
    emitState();
    return next;
  }

  function setBgmVol(v) {
    prefs.bgmVol = Math.max(0, Math.min(1, Number(v) || 0));
    savePrefs();
    applyGains();
  }

  function isReady() {
    return !!(ctx && ctx.state === 'running');
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  win.HondaAudio = {
    version: 'v462',
    unlock: unlock,
    isReady: isReady,
    getPrefs: function () { return Object.assign({}, prefs); },
    startBgm: startBgm,
    stopBgm: stopBgm,
    setExternalBgmActive: setExternalBgmActive,
    setDucked: setDucked,
    toggleBgm: toggleBgm,
    toggleSfx: toggleSfx,
    toggleAll: toggleAll,
    setBgmVol: setBgmVol,
    onChange: onChange,
    sfx: sfx
  };
})(window);
