/* =========================================================
   afk-mode.js — Mode Istirahat / AFK + TTS Opsional (v59)
   Default OFF · Tanpa ganggu hosting normal · Nilai live akurat
   Banner iOS ringkas di ruang kosong · Auto-stop saat mic aktif
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-afk-pref-v1';
  var PRESETS = [
    'Istirahat sebentar · Klik link di bio untuk chat WA',
    'Kembali 5 menit lagi · Geser/komen motor yang dicari ya!',
    'Lagi cek stok unit dulu · Chat WA via link di bio'
  ];

  var pref = loadPref();
  var bannerEl = null;
  var msgTimer = null;
  var speechCooldownAt = 0;
  var lastSpokenMotor = '';
  var lastPhraseIdx = -1;
  var micWatchTimer = null;
  var motorObs = null;

  function loadPref() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      if (!raw) return { enabled: false, tts: false, presetIdx: 0 };
      var p = JSON.parse(raw);
      return {
        enabled: false, // selalu mulai OFF agar tidak kaget saat buka live
        tts: !!p.tts,
        presetIdx: typeof p.presetIdx === 'number' ? Math.max(0, Math.min(PRESETS.length - 1, p.presetIdx)) : 0
      };
    } catch (e) {
      return { enabled: false, tts: false, presetIdx: 0 };
    }
  }

  function savePref() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({
        tts: !!pref.tts,
        presetIdx: pref.presetIdx
      }));
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('honda-afk-style')) return;
    var st = document.createElement('style');
    st.id = 'honda-afk-style';
    st.textContent = [
      '#honda-afk-banner {',
      '  position: fixed; left: 50%; transform: translateX(-50%) translateY(6px) scale(0.96);',
      '  z-index: 2147483000; display: inline-flex; align-items: center; gap: 7px;',
      '  max-width: calc(100vw - 24px); padding: 6px 13px; border-radius: 999px;',
      '  background: rgba(28, 28, 30, 0.90); color: #FFFFFF;',
      '  border: 0.5px solid rgba(255, 255, 255, 0.16);',
      '  box-shadow: 0 8px 24px rgba(0,0,0,0.22);',
      '  backdrop-filter: blur(18px) saturate(160%); -webkit-backdrop-filter: blur(18px) saturate(160%);',
      '  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;',
      '  font-size: 11px; font-weight: 700; letter-spacing: -0.01em; line-height: 1.2;',
      '  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
      '  cursor: pointer; opacity: 0; pointer-events: none;',
      '  transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#honda-afk-banner.is-on { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0) scale(1); }',
      '[data-theme="light"] #honda-afk-banner {',
      '  background: rgba(255, 255, 255, 0.94); color: #111113;',
      '  border-color: rgba(0, 0, 0, 0.10); box-shadow: 0 8px 22px rgba(0,0,0,0.12);',
      '}',
      '#honda-afk-banner .afk-dot {',
      '  width: 7px; height: 7px; border-radius: 999px; flex-shrink: 0;',
      '  background: #FF9F0A; box-shadow: 0 0 8px rgba(255, 159, 10, 0.85);',
      '  animation: afkPulse 1.7s ease-in-out infinite;',
      '}',
      '@keyframes afkPulse {',
      '  0%, 100% { transform: scale(1); opacity: 1; }',
      '  50%      { transform: scale(1.28); opacity: 0.55; }',
      '}',
      '#honda-afk-banner .afk-text { overflow: hidden; text-overflow: ellipsis; }',
      '#honda-afk-banner .afk-tap { font-size: 9.5px; opacity: 0.65; font-weight: 600; flex-shrink: 0; }',
      'body.has-picker-open #honda-afk-banner { display: none !important; }',
      '#honda-dynamic-island-host.afk-di-pressing { transform: scale(0.90) !important; border-color: rgba(255,159,10,0.85) !important; box-shadow: 0 0 14px rgba(255,159,10,0.55) !important; }',
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  #honda-afk-banner { top: calc(clamp(52px, 7.6dvh, 74px) - 34px + env(safe-area-inset-top)); font-size: 10.5px; padding: 5px 11px; }',
      '}',
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  #honda-afk-banner { top: 6px; font-size: 10.5px; padding: 4px 12px; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureBanner() {
    if (bannerEl) return bannerEl;
    injectStyles();
    bannerEl = document.createElement('div');
    bannerEl.id = 'honda-afk-banner';
    bannerEl.setAttribute('role', 'status');
    bannerEl.title = 'Ketuk untuk kembali dari Mode AFK';
    bannerEl.innerHTML =
      '<span class="afk-dot"></span>' +
      '<span class="afk-text" id="honda-afk-text"></span>' +
      '<span class="afk-tap">· Ketuk</span>';
    bannerEl.addEventListener('click', function () {
      setEnabled(false);
    });
    document.body.appendChild(bannerEl);
    return bannerEl;
  }

  function updateBannerText() {
    var txtEl = document.getElementById('honda-afk-text');
    if (txtEl) txtEl.textContent = PRESETS[pref.presetIdx] || PRESETS[0];
  }

  // Ambil angka & nama motor langsung dari DOM simulasi (akurat 100%)
  function readLiveSnapshot() {
    var nameEl = document.getElementById('pickerName') || document.querySelector('.picker-name');
    var dpEl = document.getElementById('dpValue');
    var resEl = document.getElementById('resultValue');
    var activeChip = document.querySelector('.tenor-chip.is-active');

    var motor = nameEl ? (nameEl.textContent || '').trim() : '';
    var dp = dpEl ? (dpEl.textContent || '').trim() : '';
    var cicilanRaw = resEl ? (resEl.textContent || '').trim() : '';
    var cicilan = cicilanRaw.replace(/\s*\/bln/i, '').trim();
    var tenorMatch = activeChip ? (activeChip.textContent || '').match(/\d+/) : null;
    var tenor = tenorMatch ? tenorMatch[0] : '';

    return { motor: motor, dp: dp, cicilan: cicilan, tenor: tenor };
  }

  // Ubah format "Rp 893.000" -> "893 ribu" / "1,5 juta" supaya enak dibaca TTS Indonesia
  function humanizeRp(str) {
    if (!str) return '';
    var digits = str.replace(/[^\d]/g, '');
    var num = parseInt(digits, 10);
    if (!num || !isFinite(num)) return str;
    if (num >= 1000000) {
      var jt = (num / 1000000);
      var jtStr = (Math.round(jt * 100) / 100).toString().replace('.', ' koma ');
      if (jt % 1 === 0) jtStr = String(jt);
      return jtStr + ' juta rupiah';
    }
    if (num >= 1000) {
      return Math.round(num / 1000) + ' ribu rupiah';
    }
    return num + ' rupiah';
  }

  function buildNaturalScript(snap) {
    if (!snap.motor) return '';
    var dpText = humanizeRp(snap.dp);
    var cicilText = humanizeRp(snap.cicilan);
    var tenorText = snap.tenor ? (snap.tenor + ' bulan') : '';

    var templates = [];
    if (dpText && cicilText && tenorText) {
      templates = [
        'Untuk ' + snap.motor + ', DP ' + dpText + ', cicilan ' + cicilText + ' per bulan selama ' + tenorText + '. Syarat cukup foto KTP dan KK, klik link di bio untuk chat WhatsApp ya.',
        'Yang lagi lihat ' + snap.motor + ', bisa mulai DP ' + dpText + ' dengan angsuran ' + cicilText + ' tenor ' + tenorText + '. Proses cepat, langsung klik link di bio.',
        'Info singkat ' + snap.motor + '. Uang muka ' + dpText + ', cicilan ' + cicilText + ' per bulan untuk ' + tenorText + '. Saya istirahat sebentar, silakan langsung chat lewat link di bio.'
      ];
    } else {
      templates = [
        'Sekarang sedang tampil ' + snap.motor + '. Untuk info DP dan cicilan lengkap, silakan klik link di bio untuk chat WhatsApp ya.'
      ];
    }
    var idx = (lastPhraseIdx + 1) % templates.length;
    lastPhraseIdx = idx;
    return templates[idx];
  }

  function pickIndonesianVoice() {
    if (typeof window.speechSynthesis === 'undefined') return null;
    var voices = window.speechSynthesis.getVoices() || [];
    for (var i = 0; i < voices.length; i++) {
      if (/^id(-|_)?/i.test(voices[i].lang)) return voices[i];
    }
    for (var j = 0; j < voices.length; j++) {
      if (/indonesia|damayanti|gadis|ardi/i.test(voices[j].name || '')) return voices[j];
    }
    return null;
  }

  function stopSpeech() {
    try {
      if (typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.cancel();
      }
    } catch (e) {}
  }

  function speakCurrent(force) {
    if (typeof window.speechSynthesis === 'undefined') return false;
    if (window.__hondaVoiceListening) return false;
    if (!force && (!pref.enabled || !pref.tts)) return false;
    if (!force && document.hidden) return false;
    if (!force && Date.now() < speechCooldownAt) return false;

    var snap = readLiveSnapshot();
    var script = buildNaturalScript(snap);
    if (!script) return false;

    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(script);
      u.lang = 'id-ID';
      u.rate = 0.96;
      u.pitch = 1.02;
      u.volume = 0.92;
      var v = pickIndonesianVoice();
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
      speechCooldownAt = Date.now() + 18000;
      lastSpokenMotor = snap.motor;
      return true;
    } catch (e) {
      return false;
    }
  }

  function startWatchers() {
    if (micWatchTimer) clearInterval(micWatchTimer);
    micWatchTimer = setInterval(function () {
      if (window.__hondaVoiceListening) stopSpeech();
    }, 300);

    var nameEl = document.getElementById('pickerName') || document.querySelector('.picker-name');
    if (nameEl && typeof MutationObserver === 'function' && !motorObs) {
      motorObs = new MutationObserver(function () {
        if (!pref.enabled || !pref.tts) return;
        var snap = readLiveSnapshot();
        if (snap.motor && snap.motor !== lastSpokenMotor) {
          setTimeout(function () { speakCurrent(false); }, 950);
        }
      });
      motorObs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function stopWatchers() {
    if (micWatchTimer) { clearInterval(micWatchTimer); micWatchTimer = null; }
    stopSpeech();
  }

  function setEnabled(val) {
    var next = !!val;
    if (pref.enabled === next) return;
    pref.enabled = next;
    ensureBanner();
    updateBannerText();
    bannerEl.classList.toggle('is-on', next);

    if (next) {
      startWatchers();
      if (window.HondaLiveBoost && window.HondaLiveBoost.setShowcaseEnabled) {
        window.HondaLiveBoost.setShowcaseEnabled(true);
      }
      if (window.HondaSoundFX && window.HondaSoundFX.play) {
        window.HondaSoundFX.play('toggleOn');
      }
      if (pref.tts) setTimeout(function () { speakCurrent(false); }, 700);
    } else {
      stopWatchers();
      if (window.HondaSoundFX && window.HondaSoundFX.play) {
        window.HondaSoundFX.play('toggleOff');
      }
    }
    try { window.dispatchEvent(new CustomEvent('honda:afk-change', { detail: { enabled: next, tts: pref.tts } })); } catch (e) {}
  }

  function setTtsEnabled(val) {
    pref.tts = !!val;
    savePref();
    if (!pref.tts) stopSpeech();
    else if (pref.enabled) speakCurrent(false);
    try { window.dispatchEvent(new CustomEvent('honda:afk-change', { detail: { enabled: pref.enabled, tts: pref.tts } })); } catch (e) {}
  }

  function setPreset(idx) {
    var n = Number(idx);
    if (!isFinite(n)) return;
    pref.presetIdx = ((Math.floor(n) % PRESETS.length) + PRESETS.length) % PRESETS.length;
    savePref();
    updateBannerText();
  }

  // Tahan lama asisten (Dynamic Island ~750ms) untuk ON/OFF Mode AFK
  function bindAssistantLongPress() {
    var timer = null;
    var fired = false;
    var startX = 0, startY = 0;

    function getDI(target) {
      return (target && target.closest) ? target.closest('#honda-dynamic-island-host') : null;
    }
    function clearHold(di) {
      if (timer) { clearTimeout(timer); timer = null; }
      if (di) di.classList.remove('afk-di-pressing');
      var any = document.getElementById('honda-dynamic-island-host');
      if (any) any.classList.remove('afk-di-pressing');
    }

    document.addEventListener('pointerdown', function (e) {
      var di = getDI(e.target);
      if (!di) return;
      fired = false;
      startX = e.clientX || 0;
      startY = e.clientY || 0;
      di.classList.add('afk-di-pressing');
      clearTimeout(timer);
      timer = setTimeout(function () {
        fired = true;
        clearHold(di);
        try { if (navigator.vibrate) navigator.vibrate(28); } catch (err) {}
        setEnabled(!pref.enabled);
      }, 750);
    }, { passive: true, capture: true });

    document.addEventListener('pointermove', function (e) {
      if (!timer) return;
      if (Math.hypot((e.clientX || 0) - startX, (e.clientY || 0) - startY) > 10) {
        clearHold();
      }
    }, { passive: true, capture: true });

    ['pointerup', 'pointercancel'].forEach(function (ev) {
      document.addEventListener(ev, function () { clearHold(); }, { passive: true, capture: true });
    });

    document.addEventListener('click', function (e) {
      if (fired && getDI(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        fired = false;
      }
    }, true);

    document.addEventListener('contextmenu', function (e) {
      if (getDI(e.target)) e.preventDefault();
    });
  }

  function init() {
    ensureBanner();
    updateBannerText();
    bindAssistantLongPress();
    try { if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.getVoices(); } catch (e) {}
  }

  window.HondaAfkMode = {
    isEnabled: function () { return !!pref.enabled; },
    setEnabled: setEnabled,
    toggle: function () { setEnabled(!pref.enabled); },
    isTtsEnabled: function () { return !!pref.tts; },
    setTtsEnabled: setTtsEnabled,
    speakCurrent: speakCurrent,
    stopSpeech: stopSpeech,
    getPresetIdx: function () { return pref.presetIdx; },
    getPresets: function () { return PRESETS.slice(); },
    setPreset: setPreset,
    readLiveSnapshot: readLiveSnapshot,
    humanizeRp: humanizeRp
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
