/* =========================================================
   sound-fx.js — Efek Suara Karakter iOS (Web Audio API)
   Ringan tanpa file MP3 · Lengkap untuk semua interaksi UI
   Auto-mute otomatis saat mic tombol Suara aktif
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-sfx-pref-v1';
  var ctx = null;
  var masterGain = null;
  var unlocked = false;
  var lastPlayed = {};
  var micEndedAt = 0;

  function loadPref() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      if (!raw) return { enabled: true, volume: 0.45 };
      var p = JSON.parse(raw);
      return {
        enabled: p.enabled !== false,
        volume: typeof p.volume === 'number' ? Math.max(0, Math.min(1, p.volume)) : 0.45
      };
    } catch (e) {
      return { enabled: true, volume: 0.45 };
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
      masterGain.connect(ctx.destination);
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

  // Nada iOS lembut: sine murni, attack cepat 5ms & decay eksponensial halus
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

    var peak = Math.max(0.0002, (peakGain || 0.18));
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(tEnd + 0.02);
  }

  // Overtone kaca tipis ala Apple UI chime
  function iosGlassNote(freq, delaySec, durSec, gain) {
    iosTone(freq, delaySec, durSec, gain, null, 'sine');
    iosTone(freq * 2, delaySec, durSec * 0.62, gain * 0.16, null, 'sine');
  }

  var SFX = {
    // 1. Tap ringan ala iOS keyboard / haptic tap
    tap: function () {
      if (!canPlay('tap', 65)) return;
      iosTone(520, 0, 0.032, 0.085, 280, 'sine');
    },

    // 2. Tick sangat halus saat geser slider DP / Cicilan (Apple picker wheel)
    tick: function () {
      if (!canPlay('tick', 58)) return;
      iosTone(980, 0, 0.022, 0.04, 620, 'sine');
    },

    // 3. Chip tenor dipilih (pluk hangat)
    chip: function () {
      if (!canPlay('chip', 80)) return;
      iosTone(640, 0, 0.068, 0.1, 740, 'sine');
    },

    // 4. Toggle ON (naik halus) & OFF (turun halus)
    toggleOn: function () {
      if (!canPlay('toggle', 90)) return;
      iosTone(523.25, 0, 0.055, 0.085, 659.25, 'sine');
      iosTone(783.99, 0.03, 0.09, 0.065, null, 'sine');
    },
    toggleOff: function () {
      if (!canPlay('toggle', 90)) return;
      iosTone(659.25, 0, 0.055, 0.075, 493.88, 'sine');
    },

    // 5. Buka sheet / modal (glass lift)
    modal: function () {
      if (!canPlay('modal', 120)) return;
      iosGlassNote(523.25, 0, 0.15, 0.09);
      iosTone(783.99, 0.035, 0.18, 0.06, null, 'sine');
    },

    // 6. Tutup sheet / modal / reset (descending soft pop)
    dismiss: function () {
      if (!canPlay('dismiss', 110)) return;
      iosTone(587.33, 0, 0.09, 0.075, 392.0, 'sine');
    },

    // 7. Aksi konfirmasi: WA / Dealer Strip / Download JSON (clean Apple confirm chime)
    confirm: function () {
      if (!canPlay('confirm', 180)) return;
      iosGlassNote(783.99, 0, 0.18, 0.1);     // G5
      iosGlassNote(1046.5, 0.065, 0.28, 0.09); // C6
    },

    // 8. Komentar / simulasi baru masuk (hangat ala iMessage received)
    chat: function () {
      if (!canPlay('chat', 220)) return;
      iosTone(587.33, 0, 0.13, 0.13, 659.25, 'sine');
      iosTone(880.0, 0.045, 0.22, 0.11, null, 'sine');
      iosTone(1760.0, 0.045, 0.11, 0.022, null, 'sine');
    },

    // 9. Balasan info / hot prospek (tri-tone lembut naik ala iOS)
    info: function () {
      if (!canPlay('info', 260)) return;
      iosGlassNote(587.33, 0.0, 0.24, 0.12);   // D5
      iosGlassNote(783.99, 0.065, 0.28, 0.11); // G5
      iosGlassNote(987.77, 0.13, 0.36, 0.1);   // B5
    },

    // 10. Ganti motor / varian / Cash <-> Kredit (swoosh-pop lembut)
    flip: function () {
      if (!canPlay('flip', 160)) return;
      iosTone(440, 0, 0.09, 0.09, 587.33, 'sine');
      iosGlassNote(783.99, 0.05, 0.2, 0.08);
    },

    // 11. Follow / Gift / Share (sparkle arpeggio kaca tipis ala Apple Pay subtle)
    liveEvent: function () {
      if (!canPlay('event', 320)) return;
      iosGlassNote(659.25, 0.0, 0.28, 0.1);    // E5
      iosGlassNote(830.61, 0.07, 0.3, 0.09);   // G#5
      iosGlassNote(987.77, 0.14, 0.34, 0.09);  // B5
      iosGlassNote(1318.51, 0.21, 0.42, 0.08); // E6
    },

    // 12. Perubahan angka cicilan selesai (glass blip lembut, 1x per perubahan)
    priceChange: function () {
      if (!canPlay('price', 420)) return;
      iosGlassNote(698.46, 0, 0.14, 0.068);    // F5
      iosTone(1046.5, 0.035, 0.18, 0.048, null, 'sine'); // C6
    },

    // 13. Stickman SFX super halus berkarakter iOS
    stickScooter: function () {
      if (!canPlay('stick_scooter', 1800)) return;
      iosTone(340, 0, 0.11, 0.055, 520, 'sine');
      iosTone(520, 0.08, 0.09, 0.04, 620, 'sine');
    },
    stickCrash: function () {
      if (!canPlay('stick_crash', 2000)) return;
      iosTone(240, 0, 0.12, 0.08, 92, 'sine');
      iosTone(180, 0.09, 0.14, 0.05, 130, 'sine');
    },
    stickPortal: function () {
      if (!canPlay('stick_portal', 1800)) return;
      iosGlassNote(659.25, 0, 0.22, 0.05);
      iosGlassNote(987.77, 0.055, 0.26, 0.045);
      iosTone(1479.98, 0.11, 0.3, 0.03, null, 'sine');
    },
    stickShoot: function () {
      if (!canPlay('stick_shoot', 900)) return;
      iosTone(760, 0, 0.055, 0.05, 320, 'sine');
    },
    stickDog: function () {
      if (!canPlay('stick_dog', 2200)) return;
      iosTone(290, 0, 0.06, 0.055, 390, 'sine');
      iosTone(270, 0.09, 0.07, 0.05, 360, 'sine');
    },
    stickSelfie: function () {
      if (!canPlay('stick_selfie', 1800)) return;
      iosTone(1420, 0, 0.028, 0.048, 420, 'sine');
      iosTone(1040, 0.022, 0.02, 0.03, 380, 'sine');
    },

    // 14. Status koneksi TikTok Live WebSocket & buka panel tersembunyi
    wsConnected: function () {
      if (!canPlay('ws', 800)) return;
      iosGlassNote(783.99, 0, 0.16, 0.075);
      iosGlassNote(987.77, 0.06, 0.24, 0.065);
    },
    wsDisconnected: function () {
      if (!canPlay('ws', 800)) return;
      iosTone(659.25, 0, 0.12, 0.06, 493.88, 'sine');
    },
    peek: function () {
      if (!canPlay('peek', 250)) return;
      iosGlassNote(880.0, 0, 0.12, 0.065);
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

    // Stickman mini-SFX halus
    window.addEventListener('honda:stickman-sfx', function (ev) {
      var act = ev && ev.detail && ev.detail.action;
      if (act === 'scooter') SFX.stickScooter();
      else if (act === 'crash') SFX.stickCrash();
      else if (act === 'portal') SFX.stickPortal();
      else if (act === 'shoot') SFX.stickShoot();
      else if (act === 'dog') SFX.stickDog();
      else if (act === 'selfie') SFX.stickSelfie();
    });

    window.addEventListener('honda:ws-sfx', function (ev) {
      var st = ev && ev.detail && ev.detail.state;
      if (st === 'connected') SFX.wsConnected();
      else if (st === 'closed') SFX.wsDisconnected();
    });

    // Deteksi perubahan angka cicilan selesai (debounced agar hanya bunyi 1x halus saat angka final)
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

    // Interaksi menyeluruh seluruh layout & item (tanpa menyentuh tombol Suara agar mic bersih)
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#voice-btn-float') || t.closest('[data-voice-btn="1"]')) return;

      // Pilih motor & chip tenor
      if (t.closest('.motor-item')) { SFX.flip(); return; }
      if (t.closest('.tenor-chip')) { SFX.chip(); return; }

      // Buka modal / sheet
      if (t.closest('#openPicker') || t.closest('[data-promo-btn="1"]') || t.closest('[data-live-rincian="1"]') || t.closest('#hdbgInsight')) {
        SFX.modal();
        return;
      }

      // Tutup modal / sheet
      if (t.closest('#closePicker') || t.closest('#backdrop') || t.closest('.popup-close') || t.closest('#hdbgClose') || t.closest('#hinsClose')) {
        SFX.dismiss();
        return;
      }

      // Aksi WA / Dealer strip / Download laporan
      if (t.closest('#waBtn') || t.closest('.live-ios-dealer-strip') || t.closest('#hdbgDownload') || t.closest('#hinsDownload')) {
        SFX.confirm();
        return;
      }

      // Tombol reset log
      if (t.closest('#hdbgClear')) { SFX.dismiss(); return; }

      // Filter pill di panel log
      if (t.closest('.hdbg-pill')) { SFX.tap(); return; }

      // Toggle Tema (Dark / Light)
      if (t.closest('#themeToggle')) {
        setTimeout(function () {
          var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
          if (isDark) SFX.toggleOff();
          else SFX.toggleOn();
        }, 0);
        return;
      }

      // Toggle Auto-Sim ON/OFF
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
