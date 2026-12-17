/* =========================================================
   sound-fx.js — Efek Suara Karakter iOS (Web Audio API)
   Ringan tanpa MP3 · Compressor halus anti-pecah speaker HP
   Auto-mute otomatis saat mic tombol Suara aktif
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-sfx-pref-v2';
  var ctx = null;
  var masterGain = null;
  var compressor = null;
  var unlocked = false;
  var lastPlayed = {};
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
      if (typeof ctx.createDynamicsCompressor === 'function') {
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.14, ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }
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
    if (Date.now() - micEndedAt < 320) return true;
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

  // Nada iOS hangat & bersih: sine murni + attack cepat + decay lembut
  function iosTone(freq, delaySec, durSec, peakGain, endFreq, type) {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var t0 = c.currentTime + (delaySec || 0);
    var tEnd = t0 + (durSec || 0.14);

    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), tEnd);
    }

    var peak = Math.max(0.0005, (peakGain || 0.25));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(tEnd + 0.02);
  }

  // Overtone kaca tipis ala Apple UI chime (jelas di speaker HP)
  function iosGlassNote(freq, delaySec, durSec, gain) {
    iosTone(freq, delaySec, durSec, gain, null, 'sine');
    iosTone(freq * 2, delaySec, durSec * 0.65, gain * 0.22, null, 'sine');
  }

  var SFX = {
    // 1. Tap ringan ala iOS keyboard / haptic tap
    tap: function () {
      if (!canPlay('tap', 60)) return;
      iosTone(560, 0, 0.04, 0.2, 300, 'sine');
    },

    // 2. Tick jelas & lembut saat geser slider DP / Cicilan (Apple picker wheel)
    tick: function () {
      if (!canPlay('tick', 56)) return;
      iosTone(1040, 0, 0.028, 0.14, 620, 'sine');
    },

    // 3. Chip tenor dipilih (pluk hangat)
    chip: function () {
      if (!canPlay('chip', 80)) return;
      iosTone(640, 0, 0.08, 0.22, 780, 'sine');
    },

    // 4. Toggle ON / OFF
    toggleOn: function () {
      if (!canPlay('toggle', 90)) return;
      iosTone(523.25, 0, 0.07, 0.22, 659.25, 'sine');
      iosTone(783.99, 0.035, 0.11, 0.18, null, 'sine');
    },
    toggleOff: function () {
      if (!canPlay('toggle', 90)) return;
      iosTone(659.25, 0, 0.075, 0.2, 493.88, 'sine');
    },

    // 5. Buka sheet / modal (glass lift)
    modal: function () {
      if (!canPlay('modal', 110)) return;
      iosGlassNote(523.25, 0, 0.17, 0.22);
      iosTone(783.99, 0.04, 0.2, 0.16, null, 'sine');
    },

    // 6. Tutup sheet / modal / reset (descending soft pop)
    dismiss: function () {
      if (!canPlay('dismiss', 110)) return;
      iosTone(587.33, 0, 0.11, 0.19, 392.0, 'sine');
    },

    // 7. Aksi konfirmasi: WA / Dealer Strip / Download JSON
    confirm: function () {
      if (!canPlay('confirm', 160)) return;
      iosGlassNote(783.99, 0, 0.2, 0.24);
      iosGlassNote(1046.5, 0.065, 0.3, 0.22);
    },

    // 8. Komentar / simulasi baru masuk (hangat ala iMessage received)
    chat: function () {
      if (!canPlay('chat', 200)) return;
      iosTone(587.33, 0, 0.15, 0.28, 659.25, 'sine');
      iosTone(880.0, 0.048, 0.25, 0.25, null, 'sine');
      iosTone(1760.0, 0.048, 0.12, 0.055, null, 'sine');
    },

    // 9. Balasan info / hot prospek (tri-tone kaca ala iOS)
    info: function () {
      if (!canPlay('info', 240)) return;
      iosGlassNote(587.33, 0.0, 0.26, 0.27);
      iosGlassNote(783.99, 0.065, 0.3, 0.25);
      iosGlassNote(987.77, 0.13, 0.38, 0.23);
    },

    // 10. Ganti motor / varian / Cash <-> Kredit
    flip: function () {
      if (!canPlay('flip', 150)) return;
      iosTone(440, 0, 0.11, 0.22, 587.33, 'sine');
      iosGlassNote(783.99, 0.05, 0.22, 0.2);
    },

    // 11. Follow / Gift / Share (sparkle arpeggio kaca tipis)
    liveEvent: function () {
      if (!canPlay('event', 300)) return;
      iosGlassNote(659.25, 0.0, 0.28, 0.24);
      iosGlassNote(830.61, 0.065, 0.3, 0.22);
      iosGlassNote(987.77, 0.13, 0.34, 0.21);
      iosGlassNote(1318.51, 0.2, 0.42, 0.2);
    },

    // 12. Perubahan angka cicilan selesai (glass blip jelas, 1x per perubahan)
    priceChange: function () {
      if (!canPlay('price', 380)) return;
      iosGlassNote(698.46, 0, 0.16, 0.22);
      iosTone(1046.5, 0.038, 0.22, 0.16, null, 'sine');
    },

    // 13. Stickman SFX jelas di speaker HP namun tetap berkarakter iOS halus
    stickScooter: function () {
      if (!canPlay('stick_scooter', 1100)) return;
      iosTone(360, 0, 0.13, 0.24, 580, 'sine');
      iosTone(580, 0.08, 0.12, 0.2, 680, 'sine');
    },
    stickCrash: function () {
      if (!canPlay('stick_crash', 1400)) return;
      iosTone(260, 0, 0.14, 0.28, 92, 'sine');
      iosTone(200, 0.09, 0.16, 0.22, 130, 'sine');
    },
    stickPortal: function () {
      if (!canPlay('stick_portal', 1100)) return;
      iosGlassNote(659.25, 0, 0.24, 0.22);
      iosGlassNote(987.77, 0.06, 0.28, 0.2);
      iosTone(1479.98, 0.12, 0.34, 0.14, null, 'sine');
    },
    stickShoot: function () {
      if (!canPlay('stick_shoot', 700)) return;
      iosTone(820, 0, 0.075, 0.22, 310, 'sine');
    },
    stickDog: function () {
      if (!canPlay('stick_dog', 1400)) return;
      iosTone(310, 0, 0.075, 0.24, 420, 'sine');
      iosTone(290, 0.1, 0.085, 0.22, 390, 'sine');
    },
    stickSelfie: function () {
      if (!canPlay('stick_selfie', 1100)) return;
      iosTone(1520, 0, 0.036, 0.22, 420, 'sine');
      iosTone(1120, 0.028, 0.028, 0.15, 380, 'sine');
    },
    stickWhoosh: function () {
      if (!canPlay('stick_whoosh', 900)) return;
      iosTone(320, 0, 0.15, 0.2, 740, 'sine');
    },
    stickBounce: function () {
      if (!canPlay('stick_bounce', 900)) return;
      iosTone(240, 0, 0.09, 0.24, 380, 'sine');
      iosTone(380, 0.08, 0.1, 0.16, 220, 'sine');
    },
    stickMagic: function () {
      if (!canPlay('stick_magic', 1000)) return;
      iosGlassNote(783.99, 0, 0.18, 0.2);
      iosGlassNote(1046.5, 0.055, 0.22, 0.18);
      iosTone(1318.51, 0.11, 0.26, 0.14, null, 'sine');
    },
    stickPop: function () {
      if (!canPlay('stick_pop', 900)) return;
      iosTone(520, 0, 0.065, 0.2, 760, 'sine');
    },

    // 14. Status koneksi TikTok Live WebSocket & buka panel tersembunyi
    wsConnected: function () {
      if (!canPlay('ws', 800)) return;
      iosGlassNote(783.99, 0, 0.18, 0.22);
      iosGlassNote(987.77, 0.065, 0.26, 0.2);
    },
    wsDisconnected: function () {
      if (!canPlay('ws', 800)) return;
      iosTone(659.25, 0, 0.14, 0.2, 493.88, 'sine');
    },
    peek: function () {
      if (!canPlay('peek', 220)) return;
      iosGlassNote(880.0, 0, 0.14, 0.22);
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
    // Unlock audio on first gesture (iOS Safari & Android Chrome)
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (evName) {
      window.addEventListener(evName, unlock, { passive: true, capture: true });
    });

    // Event simulasi & komentar live
    window.addEventListener('honda:live-chat', function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.intent && (d.intent.contextCarryover || d.intent.isCash)) SFX.flip();
      else SFX.chat();
    });

    window.addEventListener('honda:live-info', function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.topic === 'greet') SFX.chat();
      else SFX.info();
    });

    window.addEventListener('honda:live-event', function () {
      SFX.liveEvent();
    });

    // Stickman SFX untuk seluruh aktivitas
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

    // Deteksi perubahan angka cicilan selesai (1x chime lembut)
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

    // Interaksi UI menyeluruh (tanpa membunyikan tombol Suara agar mic bersih)
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#voice-btn-float') || t.closest('[data-voice-btn="1"]')) return;

      if (t.closest('.motor-item')) { SFX.flip(); return; }
      if (t.closest('.tenor-chip')) { SFX.chip(); return; }
      if (t.closest('#openPicker') || t.closest('[data-promo-btn="1"]') || t.closest('[data-live-rincian="1"]') || t.closest('#hdbgInsight')) {
        SFX.modal();
        return;
      }
      if (t.closest('#closePicker') || t.closest('#backdrop') || t.closest('.popup-close') || t.closest('#hdbgClose') || t.closest('#hinsClose')) {
        SFX.dismiss();
        return;
      }
      if (t.closest('#waBtn') || t.closest('.live-ios-dealer-strip') || t.closest('#hdbgDownload') || t.closest('#hinsDownload')) {
        SFX.confirm();
        return;
      }
      if (t.closest('#hdbgClear')) { SFX.dismiss(); return; }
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
    play: function (name) { if (SFX[name]) SFX[name](); },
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
