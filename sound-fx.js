/* =========================================================
   sound-fx.js — Efek Suara Berkarakter iOS (Web Audio API)
   Berisi, hangat, harmonik halus · Anti-ulang (round-robin)
   Pasangan suara Masuk ≠ Kembali · Auto-mute saat mic aktif
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-sfx-pref-v2';
  var ctx = null;
  var masterGain = null;
  var warmthFilter = null;
  var compressor = null;
  var unlocked = false;
  var lastPlayed = {};
  var lastVariant = {};
  var lastRichEventAt = 0;
  var micEndedAt = 0;

  function loadPref() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      if (!raw) return { enabled: true, volume: 0.85 };
      var p = JSON.parse(raw);
      return {
        enabled: p.enabled !== false,
        volume: typeof p.volume === 'number' ? Math.max(0, Math.min(1, p.volume)) : 0.85
      };
    } catch (e) {
      return { enabled: true, volume: 0.85 };
    }
  }

  var pref = loadPref();

  function savePref() {
    try { localStorage.setItem(PREF_KEY, JSON.stringify(pref)); } catch (e) {}
  }

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = pref.volume;

      // Filter kehangatan global agar suara terasa bulat & tidak cempreng di speaker HP
      if (typeof ctx.createBiquadFilter === 'function') {
        warmthFilter = ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(5200, ctx.currentTime);
        warmthFilter.Q.setValueAtTime(0.55, ctx.currentTime);
      }

      if (typeof ctx.createDynamicsCompressor === 'function') {
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, ctx.currentTime);
        compressor.knee.setValueAtTime(20, ctx.currentTime);
        compressor.ratio.setValueAtTime(3.5, ctx.currentTime);
        compressor.attack.setValueAtTime(0.005, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);
      }

      var node = masterGain;
      if (warmthFilter) {
        node.connect(warmthFilter);
        node = warmthFilter;
      }
      if (compressor) {
        node.connect(compressor);
        node = compressor;
      }
      node.connect(ctx.destination);
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function unlock() {
    if (unlocked) return;
    var c = ensureContext();
    if (!c) return;
    try {
      var buf = c.createBuffer(1, 1, 22050);
      var src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      if (src.start) src.start(0);
      unlocked = true;
    } catch (e) {}
  }

  function isVoiceActive() {
    if (window.__hondaVoiceListening) return true;
    if (Date.now() - micEndedAt < 340) return true;
    return false;
  }

  function canPlay(key, cooldownMs) {
    if (!pref.enabled || pref.volume <= 0.005) return false;
    if (isVoiceActive()) return false;
    var now = Date.now();
    if (lastPlayed[key] && (now - lastPlayed[key]) < (cooldownMs || 120)) return false;
    lastPlayed[key] = now;
    return true;
  }

  // Anti-repeat: tidak pernah mengulang variasi yang sama dua kali berturut-turut
  function pickVariant(group, count) {
    if (count <= 1) return 0;
    var prev = lastVariant[group];
    var next = (typeof prev === 'number') ? (prev + 1 + Math.floor(Math.random() * (count - 1))) % count : Math.floor(Math.random() * count);
    lastVariant[group] = next;
    return next;
  }

  function markRichEvent() {
    lastRichEventAt = Date.now();
  }

  // Oscillator dasar dengan envelope halus
  function iosTone(freq, delaySec, durSec, peakGain, endFreq, type, attackSec) {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var t0 = c.currentTime + (delaySec || 0);
    var atk = attackSec || 0.006;
    var tEnd = t0 + Math.max(atk + 0.015, durSec || 0.16);

    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), tEnd);
    }

    var peak = Math.max(0.0005, peakGain || 0.2);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(tEnd + 0.03);
  }

  // Nada berlapis berisi: fundamental sine + body triangle hangat + overtone kaca lembut + opsional sub-cushion
  function iosRichNote(freq, delaySec, durSec, gain, opts) {
    var o = opts || {};
    var body = typeof o.body === 'number' ? o.body : 0.22;
    var shimmer = typeof o.shimmer === 'number' ? o.shimmer : 0.16;
    var sub = typeof o.sub === 'number' ? o.sub : 0;
    var endFreq = o.endFreq || null;
    var atk = o.attack || 0.006;

    // Fundamental utama
    iosTone(freq, delaySec, durSec, gain, endFreq, 'sine', atk);
    // Body triangle hangat agar terasa berisi di speaker HP
    if (body > 0) {
      iosTone(freq, delaySec, durSec * 0.85, gain * body, endFreq, 'triangle', atk * 1.1);
    }
    // Overtone kaca tipis ala Apple chime
    if (shimmer > 0) {
      iosTone(freq * 2, delaySec + 0.003, durSec * 0.58, gain * shimmer, endFreq ? endFreq * 2 : null, 'sine', atk);
    }
    // Bantalan sub-oktaf sangat lembut untuk efek mewah/berisi
    if (sub > 0) {
      iosTone(freq * 0.5, delaySec, durSec * 0.92, gain * sub, endFreq ? endFreq * 0.5 : null, 'sine', atk * 1.5);
    }
  }

  // Tick pendek terfilter ala haptic picker wheel iPhone
  function iosHapticTick(freq, gain, durSec) {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var t0 = c.currentTime;
    var tEnd = t0 + (durSec || 0.034);
    var osc = c.createOscillator();
    var osc2 = c.createOscillator();
    var g = c.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.52), tEnd);
    osc2.frequency.setValueAtTime(freq * 0.5, t0);
    osc2.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.32), tEnd);

    var g2 = c.createGain();
    g2.gain.value = 0.25;

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc2.start(t0);
    osc.stop(tEnd + 0.02);
    osc2.stop(tEnd + 0.02);
  }

  var SFX = {
    // 1. Tap halus bervariasi (3 nada mikro, tidak monoton)
    tap: function () {
      if (!canPlay('tap', 65)) return;
      var freqs = [510, 565, 620];
      var f = freqs[pickVariant('tap', freqs.length)];
      iosHapticTick(f, 0.2, 0.042);
    },

    // 2. Geser slider DP / Cicilan (4 variasi roda picker iPhone)
    tick: function () {
      if (!canPlay('tick', 58)) return;
      var freqs = [960, 1020, 1090, 990];
      var f = freqs[pickVariant('tick', freqs.length)];
      iosHapticTick(f, 0.145, 0.03);
    },

    // 3. Chip tenor dipilih (nada mengikuti tenor 11→35, lebih musikal)
    chip: function (tenorVal) {
      if (!canPlay('chip', 80)) return;
      var map = { 11: 783.99, 17: 698.46, 23: 622.25, 29: 554.37, 35: 493.88 };
      var base = map[tenorVal] || [587.33, 659.25, 523.25][pickVariant('chip', 3)];
      iosRichNote(base, 0, 0.14, 0.21, { body: 0.28, shimmer: 0.16, endFreq: base * 1.06 });
    },

    // 4. Toggle ON / OFF (naik hangat vs turun halus)
    toggleOn: function () {
      if (!canPlay('toggle', 90)) return;
      iosRichNote(493.88, 0, 0.13, 0.2, { body: 0.24, shimmer: 0.12, endFreq: 587.33 });
      iosRichNote(739.99, 0.045, 0.18, 0.21, { body: 0.2, shimmer: 0.2, sub: 0.1 });
    },
    toggleOff: function () {
      if (!canPlay('toggle', 90)) return;
      iosRichNote(659.25, 0, 0.11, 0.18, { body: 0.22, shimmer: 0.08, endFreq: 493.88 });
      iosTone(369.99, 0.04, 0.13, 0.11, 329.63, 'sine');
    },

    // 5. PASANGAN MASUK ≠ KEMBALI (setiap sheet/popup punya pasangan unik)
    // Pilih Motor — buka vs tutup
    pickerOpen: function () {
      if (!canPlay('pickerOpen', 130)) return;
      iosRichNote(392.0, 0, 0.16, 0.2, { body: 0.28, shimmer: 0.12, sub: 0.1 });
      iosRichNote(523.25, 0.048, 0.2, 0.22, { body: 0.22, shimmer: 0.16 });
      iosTone(659.25, 0.092, 0.22, 0.14, null, 'sine');
    },
    pickerClose: function () {
      if (!canPlay('pickerClose', 130)) return;
      iosRichNote(587.33, 0, 0.12, 0.16, { body: 0.2, shimmer: 0.06, endFreq: 440 });
      iosTone(349.23, 0.045, 0.15, 0.13, 293.66, 'sine');
    },

    // Promo — buka ceria vs tutup lembut
    promoOpen: function () {
      if (!canPlay('promoOpen', 130)) return;
      iosRichNote(493.88, 0, 0.16, 0.2, { body: 0.24, shimmer: 0.18 });
      iosRichNote(659.25, 0.05, 0.2, 0.21, { body: 0.22, shimmer: 0.22 });
      iosRichNote(783.99, 0.1, 0.26, 0.18, { body: 0.14, shimmer: 0.26 });
    },

    // Rincian — buka rapi seperti buku/kartu terbuka
    rincianOpen: function () {
      if (!canPlay('rincianOpen', 130)) return;
      iosRichNote(440.0, 0, 0.14, 0.2, { body: 0.3, shimmer: 0.1 });
      iosRichNote(659.25, 0.055, 0.22, 0.2, { body: 0.22, shimmer: 0.18, sub: 0.08 });
    },

    // Tutup popup Promo / Rincian (distinct dari pickerClose)
    popupClose: function () {
      if (!canPlay('popupClose', 130)) return;
      iosRichNote(523.25, 0, 0.11, 0.16, { body: 0.2, shimmer: 0.05, endFreq: 392.0 });
      iosTone(329.63, 0.04, 0.14, 0.12, null, 'triangle');
    },

    // Panel tersembunyi (Log / Insight) — buka vs tutup bernuansa tenang
    panelOpen: function () {
      if (!canPlay('panelOpen', 160)) return;
      iosRichNote(329.63, 0, 0.16, 0.18, { body: 0.28, shimmer: 0.1, sub: 0.12 });
      iosRichNote(493.88, 0.055, 0.22, 0.18, { body: 0.2, shimmer: 0.14 });
    },
    panelClose: function () {
      if (!canPlay('panelClose', 160)) return;
      iosTone(440.0, 0, 0.1, 0.14, 329.63, 'sine');
      iosTone(293.66, 0.045, 0.14, 0.11, 246.94, 'sine');
    },

    // Reset / Hapus log (berbeda jelas dari tombol kembali)
    reset: function () {
      if (!canPlay('reset', 160)) return;
      iosTone(493.88, 0, 0.075, 0.16, 392.0, 'triangle');
      iosTone(349.23, 0.06, 0.11, 0.15, 246.94, 'sine');
    },

    // Alias lama untuk kompatibilitas
    modal: function () { SFX.pickerOpen(); },
    dismiss: function () { SFX.pickerClose(); },

    // 6. Aksi konfirmasi: WA / Dealer Strip / Download JSON (hangat & meyakinkan)
    confirm: function () {
      if (!canPlay('confirm', 180)) return;
      var v = pickVariant('confirm', 2);
      if (v === 0) {
        iosRichNote(523.25, 0, 0.2, 0.21, { body: 0.24, shimmer: 0.18, sub: 0.1 });
        iosRichNote(783.99, 0.06, 0.28, 0.22, { body: 0.2, shimmer: 0.22, sub: 0.08 });
      } else {
        iosRichNote(587.33, 0, 0.2, 0.21, { body: 0.24, shimmer: 0.18, sub: 0.1 });
        iosRichNote(880.0, 0.06, 0.28, 0.22, { body: 0.2, shimmer: 0.22, sub: 0.08 });
      }
    },

    // 7. Komentar baru masuk (3 frasa iMessage hangat bergantian)
    chat: function () {
      if (!canPlay('chat', 220)) return;
      markRichEvent();
      var v = pickVariant('chat', 3);
      if (v === 0) {
        iosRichNote(523.25, 0, 0.16, 0.24, { body: 0.26, shimmer: 0.12, endFreq: 587.33 });
        iosRichNote(783.99, 0.052, 0.26, 0.24, { body: 0.2, shimmer: 0.2, sub: 0.08 });
      } else if (v === 1) {
        iosRichNote(587.33, 0, 0.15, 0.23, { body: 0.25, shimmer: 0.12, endFreq: 659.25 });
        iosRichNote(880.0, 0.052, 0.26, 0.23, { body: 0.18, shimmer: 0.22, sub: 0.07 });
      } else {
        iosRichNote(493.88, 0, 0.15, 0.23, { body: 0.26, shimmer: 0.12, endFreq: 587.33 });
        iosRichNote(739.99, 0.055, 0.26, 0.23, { body: 0.18, shimmer: 0.2, sub: 0.08 });
      }
    },

    // 8. Sapaan halo/assalamualaikum (ramah, berbeda dari komentar simulasi)
    greet: function () {
      if (!canPlay('greet', 260)) return;
      markRichEvent();
      iosRichNote(440.0, 0, 0.16, 0.21, { body: 0.28, shimmer: 0.12 });
      iosRichNote(554.37, 0.055, 0.22, 0.2, { body: 0.22, shimmer: 0.16 });
      iosTone(659.25, 0.11, 0.26, 0.16, null, 'sine');
    },

    // 9. Balasan info / hot prospek (2 akor tri-tone kaya & berisi)
    info: function () {
      if (!canPlay('info', 260)) return;
      markRichEvent();
      var v = pickVariant('info', 2);
      if (v === 0) {
        iosRichNote(523.25, 0.0, 0.28, 0.23, { body: 0.24, shimmer: 0.18, sub: 0.1 });
        iosRichNote(659.25, 0.068, 0.32, 0.22, { body: 0.22, shimmer: 0.2 });
        iosRichNote(783.99, 0.136, 0.4, 0.21, { body: 0.16, shimmer: 0.24, sub: 0.08 });
      } else {
        iosRichNote(587.33, 0.0, 0.28, 0.23, { body: 0.24, shimmer: 0.18, sub: 0.1 });
        iosRichNote(739.99, 0.068, 0.32, 0.22, { body: 0.22, shimmer: 0.2 });
        iosRichNote(880.0, 0.136, 0.4, 0.21, { body: 0.16, shimmer: 0.24, sub: 0.08 });
      }
    },

    // 10. Pilih motor baru (mantap & berisi, beda dari flip Cash↔Kredit)
    motorSelect: function () {
      if (!canPlay('motorSelect', 160)) return;
      markRichEvent();
      var v = pickVariant('motorSelect', 2);
      if (v === 0) {
        iosRichNote(392.0, 0, 0.15, 0.22, { body: 0.3, shimmer: 0.1, endFreq: 493.88 });
        iosRichNote(587.33, 0.055, 0.25, 0.23, { body: 0.22, shimmer: 0.2, sub: 0.12 });
      } else {
        iosRichNote(440.0, 0, 0.15, 0.22, { body: 0.3, shimmer: 0.1, endFreq: 523.25 });
        iosRichNote(659.25, 0.055, 0.25, 0.23, { body: 0.22, shimmer: 0.2, sub: 0.12 });
      }
    },

    // 11. Ganti mode Cash↔Kredit / Auto-showcase flip (lincah & ringan)
    flip: function () {
      if (!canPlay('flip', 160)) return;
      markRichEvent();
      var v = pickVariant('flip', 2);
      if (v === 0) {
        iosRichNote(493.88, 0, 0.12, 0.2, { body: 0.24, shimmer: 0.14, endFreq: 659.25 });
        iosRichNote(783.99, 0.05, 0.2, 0.17, { body: 0.14, shimmer: 0.2 });
      } else {
        iosRichNote(523.25, 0, 0.12, 0.2, { body: 0.24, shimmer: 0.14, endFreq: 698.46 });
        iosRichNote(880.0, 0.05, 0.2, 0.17, { body: 0.14, shimmer: 0.2 });
      }
    },

    // 12. Follow / Gift / Share (2 variasi arpeggio kaca hangat)
    liveEvent: function (evDetail) {
      var rawType = String((evDetail && (evDetail.eventType || evDetail.event || evDetail.action || evDetail.kind)) || 'join').toLowerCase();
      var isJoin = rawType.indexOf('follow') === -1 && rawType.indexOf('share') === -1 && rawType.indexOf('like') === -1 && !(evDetail && evDetail.text);
      if (isJoin) {
        // v199: Super soft, calm single warm tick with 10s cooldown (never noisy or dizzying!)
        if (!canPlay('event_join', 10000)) return;
        iosRichNote(392.0, 0.0, 0.22, 0.045, { body: 0.04, shimmer: 0.0, sub: 0.0 });
        return;
      }
      if (rawType.indexOf('like') !== -1) {
        if (!canPlay('event_like', 6000)) return;
        iosRichNote(440.0, 0.0, 0.18, 0.05, { body: 0.04, shimmer: 0.0, sub: 0.0 });
        return;
      }
      // Follow / Share: gentle 2-note soft chime (4s cooldown)
      if (!canPlay('event', 4000)) return;
      markRichEvent();
      iosRichNote(523.25, 0.0, 0.26, 0.08, { body: 0.08, shimmer: 0.05, sub: 0.0 });
      iosRichNote(659.25, 0.09, 0.34, 0.075, { body: 0.06, shimmer: 0.06, sub: 0.0 });
    },

    // 13. Perubahan angka cicilan selesai (diredam jika baru saja ada bunyi chat/motor)
    priceChange: function () {
      if (Date.now() - lastRichEventAt < 700) return;
      if (!canPlay('price', 420)) return;
      var v = pickVariant('price', 2);
      var f1 = v === 0 ? 622.25 : 659.25;
      var f2 = v === 0 ? 932.33 : 987.77;
      iosRichNote(f1, 0, 0.16, 0.18, { body: 0.2, shimmer: 0.16 });
      iosTone(f2, 0.042, 0.22, 0.13, null, 'sine');
    },

    // 14. Stickman SFX — lebih berisi, ekspresif, tapi tetap rapi berkarakter iOS
    stickScooter: function () {
      if (!canPlay('stick_scooter', 1100)) return;
      iosRichNote(290, 0, 0.16, 0.22, { body: 0.34, shimmer: 0.08, endFreq: 480 });
      iosRichNote(460, 0.09, 0.15, 0.19, { body: 0.28, shimmer: 0.1, endFreq: 560 });
    },
    stickCrash: function () {
      if (!canPlay('stick_crash', 1400)) return;
      iosRichNote(240, 0, 0.18, 0.25, { body: 0.4, shimmer: 0.04, endFreq: 86, sub: 0.18 });
      iosTone(185, 0.09, 0.18, 0.2, 118, 'triangle');
    },
    stickPortal: function () {
      if (!canPlay('stick_portal', 1100)) return;
      iosRichNote(523.25, 0, 0.24, 0.2, { body: 0.2, shimmer: 0.24, sub: 0.1 });
      iosRichNote(783.99, 0.06, 0.28, 0.19, { body: 0.16, shimmer: 0.26 });
      iosTone(1174.66, 0.12, 0.36, 0.14, null, 'sine');
    },
    stickShoot: function () {
      if (!canPlay('stick_shoot', 700)) return;
      iosRichNote(740, 0, 0.095, 0.2, { body: 0.26, shimmer: 0.1, endFreq: 260 });
    },
    stickDog: function () {
      if (!canPlay('stick_dog', 1400)) return;
      iosRichNote(285, 0, 0.09, 0.22, { body: 0.35, shimmer: 0.04, endFreq: 395 });
      iosRichNote(265, 0.11, 0.095, 0.2, { body: 0.32, shimmer: 0.04, endFreq: 365 });
    },
    stickSelfie: function () {
      if (!canPlay('stick_selfie', 1100)) return;
      iosHapticTick(1460, 0.22, 0.04);
      iosTone(1040, 0.032, 0.034, 0.15, 360, 'triangle');
    },
    stickWhoosh: function () {
      if (!canPlay('stick_whoosh', 900)) return;
      iosRichNote(280, 0, 0.18, 0.18, { body: 0.3, shimmer: 0.06, endFreq: 680 });
    },
    stickBounce: function () {
      if (!canPlay('stick_bounce', 900)) return;
      iosRichNote(220, 0, 0.11, 0.22, { body: 0.34, shimmer: 0.06, endFreq: 360, sub: 0.12 });
      iosRichNote(340, 0.09, 0.12, 0.16, { body: 0.24, shimmer: 0.06, endFreq: 205 });
    },
    stickMagic: function () {
      if (!canPlay('stick_magic', 1000)) return;
      iosRichNote(659.25, 0, 0.2, 0.18, { body: 0.18, shimmer: 0.24 });
      iosRichNote(880.0, 0.055, 0.24, 0.18, { body: 0.16, shimmer: 0.26 });
      iosTone(1318.51, 0.11, 0.3, 0.13, null, 'sine');
    },
    stickPop: function () {
      if (!canPlay('stick_pop', 900)) return;
      var f = [460, 520, 580][pickVariant('stickPop', 3)];
      iosRichNote(f, 0, 0.08, 0.19, { body: 0.26, shimmer: 0.1, endFreq: f * 1.42 });
    },

    // 15. Koneksi TikTok Live WebSocket & buka panel tersembunyi (long-press H)
    wsConnected: function () {
      if (!canPlay('ws', 800)) return;
      iosRichNote(523.25, 0, 0.18, 0.2, { body: 0.24, shimmer: 0.16, sub: 0.1 });
      iosRichNote(783.99, 0.065, 0.28, 0.2, { body: 0.18, shimmer: 0.22 });
    },
    wsDisconnected: function () {
      if (!canPlay('ws', 800)) return;
      iosRichNote(587.33, 0, 0.14, 0.18, { body: 0.22, shimmer: 0.06, endFreq: 415.3 });
      iosTone(329.63, 0.055, 0.16, 0.12, 261.63, 'sine');
    },
    peek: function () {
      if (!canPlay('peek', 220)) return;
      iosRichNote(659.25, 0, 0.14, 0.19, { body: 0.22, shimmer: 0.18 });
      iosTone(987.77, 0.045, 0.18, 0.12, null, 'sine');
    }
  };

  function setEnabled(val) {
    pref.enabled = !!val;
    savePref();
  }

  function setVolume(val) {
    var v = Number(val);
    if (!isFinite(v)) return;
    pref.volume = Math.max(0, Math.min(1, v));
    if (masterGain) masterGain.gain.value = pref.volume;
    savePref();
  }

  function onVoiceStateChange(listening) {
    if (!listening) micEndedAt = Date.now();
  }

  function bindEvents() {
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (evName) {
      window.addEventListener(evName, unlock, { passive: true, capture: true });
    });

    window.addEventListener('honda:live-chat', function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.intent && (d.intent.contextCarryover || d.intent.isCash)) SFX.flip();
      else SFX.chat();
    });

    window.addEventListener('honda:live-info', function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.topic === 'greet') SFX.greet();
      else SFX.info();
    });

    window.addEventListener('honda:live-event', function (ev) {
      SFX.liveEvent(ev && ev.detail);
    });

    window.addEventListener('honda:stickman-sfx', function (ev) {
      var act = ev && ev.detail && ev.detail.action;
      if (act === 'scooter') SFX.stickScooter();
      else if (act === 'crash') SFX.stickCrash();
      else if (act === 'portal') SFX.stickPortal();
      else if (act === 'shoot') SFX.stickShoot();
      else if (act === 'dog') SFX.stickDog();
      else if (act === 'selfie') SFX.stickSelfie();
      else if (act === 'whoosh') SFX.stickWhoosh();
      else if (act === 'bounce') SFX.stickBounce();
      else if (act === 'magic') SFX.stickMagic();
      else SFX.stickPop();
    });

    window.addEventListener('honda:ws-sfx', function (ev) {
      var st = ev && ev.detail && ev.detail.state;
      if (st === 'connected') SFX.wsConnected();
      else if (st === 'closed') SFX.wsDisconnected();
    });

    // Deteksi perubahan angka cicilan selesai (diredam jika baru saja bunyi event live/motor)
    (function () {
      var resEl = document.getElementById('resultValue');
      if (!resEl || typeof MutationObserver !== 'function') return;
      var lastSettled = (resEl.textContent || '').trim();
      var settleTimer = null;
      var obs = new MutationObserver(function () {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(function () {
          var nowText = (resEl.textContent || '').trim();
          if (nowText && nowText !== lastSettled) {
            lastSettled = nowText;
            SFX.priceChange();
          }
        }, 420);
      });
      obs.observe(resEl, { childList: true, characterData: true, subtree: true });
    })();

    // Interaksi slider DP & cicilan
    document.addEventListener('input', function (e) {
      var id = e.target && e.target.id;
      if (id === 'dpSlider' || id === 'cicilanSlider') {
        SFX.tick();
      }
    }, { passive: true });

    // Interaksi UI: setiap aksi masuk & kembali punya pasangan suara berbeda
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#voice-btn-float') || t.closest('[data-voice-btn="1"]')) return;

      if (t.closest('.motor-item')) { SFX.motorSelect(); return; }
      var chip = t.closest('.tenor-chip');
      if (chip) {
        var m = (chip.textContent || '').match(/\d+/);
        SFX.chip(m ? parseInt(m[0], 10) : null);
        return;
      }
      if (t.closest('#openPicker')) { SFX.pickerOpen(); return; }
      if (t.closest('[data-promo-btn="1"]')) { SFX.promoOpen(); return; }
      if (t.closest('[data-live-rincian="1"]')) { SFX.rincianOpen(); return; }
      if (t.closest('#hdbgInsight')) { SFX.panelOpen(); return; }

      if (t.closest('#closePicker') || t.closest('#backdrop')) { SFX.pickerClose(); return; }
      if (t.closest('.popup-close')) { SFX.popupClose(); return; }
      if (t.closest('#hdbgClose') || t.closest('#hinsClose')) { SFX.panelClose(); return; }
      if (t.closest('#hdbgClear')) { SFX.reset(); return; }

      if (t.closest('#waBtn') || t.closest('.live-ios-dealer-strip') || t.closest('#hdbgDownload') || t.closest('#hinsDownload')) {
        SFX.confirm();
        return;
      }
      if (t.closest('.hdbg-pill')) { SFX.tap(); return; }
      if (t.closest('#themeToggle')) {
        setTimeout(function () {
          var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
          if (isDark) SFX.toggleOff();
          else SFX.toggleOn();
        }, 0);
        return;
      }
      var simBtn = t.closest('#honda-auto-sim-btn');
      if (simBtn) {
        setTimeout(function () {
          if (simBtn.textContent.trim() === 'ON') SFX.toggleOn();
          else SFX.toggleOff();
        }, 0);
        return;
      }
    }, { passive: true });
  }

  window.HondaSoundFX = {
    play: function (name, arg) { if (SFX[name]) SFX[name](arg); },
    isEnabled: function () { return !!pref.enabled; },
    getVolume: function () { return pref.volume; },
    setEnabled: setEnabled,
    setVolume: setVolume,
    onVoiceStateChange: onVoiceStateChange,
    unlock: unlock,
    isVoiceActive: isVoiceActive
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindEvents);
  else bindEvents();
})();
