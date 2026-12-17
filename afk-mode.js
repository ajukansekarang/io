/* =========================================================
   afk-mode.js — Mode Istirahat / AFK Tersinkron + TTS Natural (v61)
   Suara: TTS bawaan perangkat (prioritas Google ID / Damayanti / Gadis)
   Sinkron: Dynamic Island · Stickman · Auto-Showcase · Banner speaking
   Default OFF · Tahan asisten (~750ms) untuk ON/OFF · Auto-mute saat mic
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-afk-pref-v2';
  var PRESETS = [
    'Istirahat sebentar · Klik link di bio untuk chat WA',
    'Kembali 5 menit lagi · Geser/komen motor yang dicari ya!',
    'Lagi cek stok unit dulu · Chat WA via link di bio'
  ];

  var pref = loadPref();
  var bannerEl = null;
  var speechCooldownAt = 0;
  var lastSpokenMotor = '';
  var lastPhraseIdx = -1;
  var micWatchTimer = null;
  var motorObs = null;
  var isSpeaking = false;
  var lastStatus = 'Siap';
  var speakQueueTimer = null;

  function emitStatus(msg) {
    lastStatus = msg;
    try { window.dispatchEvent(new CustomEvent('honda:afk-status', { detail: { status: msg } })); } catch (e) {}
  }

  function loadPref() {
    try {
      var raw = localStorage.getItem(PREF_KEY);
      if (!raw) return { enabled: false, tts: true, presetIdx: 0 };
      var p = JSON.parse(raw);
      return {
        enabled: false, // selalu mulai OFF saat halaman baru dibuka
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
      '  transition: opacity 0.24s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease;',
      '}',
      '#honda-afk-banner.is-on { opacity: 1; pointer-events: auto; transform: translateX(-50%) translateY(0) scale(1); }',
      '#honda-afk-banner.is-speaking { border-color: rgba(52, 199, 89, 0.65); box-shadow: 0 8px 24px rgba(0,0,0,0.24), 0 0 12px rgba(52,199,89,0.28); }',
      '[data-theme="light"] #honda-afk-banner {',
      '  background: rgba(255, 255, 255, 0.94); color: #111113;',
      '  border-color: rgba(0, 0, 0, 0.10); box-shadow: 0 8px 22px rgba(0,0,0,0.12);',
      '}',
      '#honda-afk-banner .afk-dot {',
      '  width: 7px; height: 7px; border-radius: 999px; flex-shrink: 0;',
      '  background: #FF9F0A; box-shadow: 0 0 8px rgba(255, 159, 10, 0.85);',
      '  animation: afkPulse 1.7s ease-in-out infinite;',
      '}',
      '#honda-afk-banner.is-speaking .afk-dot {',
      '  background: #34C759; box-shadow: 0 0 8px rgba(52, 199, 89, 0.9);',
      '  animation: afkSpeakPulse 0.65s ease-in-out infinite;',
      '}',
      '@keyframes afkPulse {',
      '  0%, 100% { transform: scale(1); opacity: 1; }',
      '  50%      { transform: scale(1.28); opacity: 0.55; }',
      '}',
      '@keyframes afkSpeakPulse {',
      '  0%, 100% { transform: scale(1); opacity: 1; }',
      '  50%      { transform: scale(1.42); opacity: 0.72; }',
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

  function setSpeakingUI(on) {
    isSpeaking = !!on;
    if (bannerEl) bannerEl.classList.toggle('is-speaking', isSpeaking);
    if (on && typeof window.triggerHondaAssistant === 'function') {
      try { window.triggerHondaAssistant('happy', 1800); } catch (e) {}
    }
  }

  // Ambil angka & nama motor langsung dari layar simulasi (akurat 100%)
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
    var isStylo = /stylo/i.test(motor);

    return { motor: motor, dp: dp, cicilan: cicilan, tenor: tenor, isStylo: isStylo };
  }

  // Ubah format Rupiah ke ucapan Indonesia yang hangat & natural
  function humanizeRp(str) {
    if (!str) return '';
    var digits = str.replace(/[^\d]/g, '');
    var num = parseInt(digits, 10);
    if (!num || !isFinite(num)) return str;
    if (num >= 1000000) {
      var jt = Math.round((num / 1000000) * 10) / 10; // bulatkan 1 desimal agar enak didengar
      var whole = Math.floor(jt);
      var frac = Math.round((jt - whole) * 10);
      if (frac === 0) return whole + ' juta';
      if (frac === 5 && whole >= 1) return whole + ' setengah juta';
      return whole + ' koma ' + frac + ' juta';
    }
    if (num >= 1000) {
      return Math.round(num / 1000) + ' ribu';
    }
    return String(num);
  }

  function buildNaturalScript(snap) {
    if (!snap.motor) return '';
    var dpText = humanizeRp(snap.dp);
    var cicilText = humanizeRp(snap.cicilan);
    var tenorText = snap.tenor ? (snap.tenor + ' bulan') : '';
    var stockTip = snap.isStylo
      ? ' Untuk seri Stylo inden sekitar 3 sampai 7 minggu ya.'
      : ' Area Bandung Raya sudah free ongkir.';

    var templates = [];
    if (dpText && cicilText && tenorText) {
      templates = [
        'Halo Kak, ini ' + snap.motor + ' ya. DP sekitar ' + dpText + ', angsurannya ' + cicilText + ' per bulan selama ' + tenorText + '.' + stockTip + ' Yang minat langsung klik link di bio aja.',
        'Yang lagi incar ' + snap.motor + ', bisa mulai uang muka ' + dpText + ', cicilan ' + cicilText + ' tenor ' + tenorText + '. Syarat cukup foto KTP dan KK, chat WhatsApp lewat link di bio ya.',
        'Sekilas info ' + snap.motor + ' nih Kak. DP ' + dpText + ', cicilan ' + cicilText + ' per bulan untuk ' + tenorText + '. Saya tinggal sebentar, boleh langsung klik link di bio kalau mau tanya promo.',
        'Yang lagi lewat, boleh komen motor yang diincar ya Kak. Sekarang tampil ' + snap.motor + ', cicilan ' + cicilText + ' per bulan tenor ' + tenorText + '. Malu komen? Langsung klik link di bio aja.'
      ];
    } else {
      templates = [
        'Sekarang lagi tampil ' + snap.motor + ' ya Kak. Untuk hitungan DP dan cicilan paling pas, langsung klik link di bio untuk chat WhatsApp.'
      ];
    }
    var idx = (lastPhraseIdx + 1) % templates.length;
    lastPhraseIdx = idx;
    return templates[idx];
  }

  // Skor suara Indonesia agar selalu memilih karakter paling natural yang tersedia di HP
  function scoreVoice(v) {
    var lang = (v.lang || '').toLowerCase();
    var name = (v.name || '').toLowerCase();
    if (lang.indexOf('id') !== 0 && name.indexOf('indonesia') === -1) return -1;
    var s = 10;
    if (lang === 'id-id' || lang === 'id_id') s += 10;
    if (/google/.test(name)) s += 15;
    if (/natural|neural|wavenet|enhanced|premium/.test(name)) s += 20;
    if (/damayanti|gadis|indonesian/.test(name)) s += 8;
    if (/ardi/.test(name)) s += 6;
    if (v.localService) s += 2;
    return s;
  }

  function pickIndonesianVoice() {
    if (typeof window.speechSynthesis === 'undefined') return null;
    var voices = window.speechSynthesis.getVoices() || [];
    var best = null, bestScore = -1;
    for (var i = 0; i < voices.length; i++) {
      var sc = scoreVoice(voices[i]);
      if (sc > bestScore) { bestScore = sc; best = voices[i]; }
    }
    return best;
  }

  function getActiveVoiceInfo() {
    var v = pickIndonesianVoice();
    return v ? { name: v.name, lang: v.lang, local: !!v.localService } : { name: 'Default Perangkat', lang: 'id-ID', local: true };
  }

  function stopSpeech() {
    if (speakQueueTimer) { clearTimeout(speakQueueTimer); speakQueueTimer = null; }
    try {
      if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
    } catch (e) {}
    setSpeakingUI(false);
    emitStatus('Berhenti');
  }

  function syncStickman(motor) {
    if (window.StickmanBuddy && typeof window.StickmanBuddy.react === 'function') {
      try {
        var msg = /stylo/i.test(motor) ? 'Inden 3–7 mgg!' : 'Cek link di bio!';
        window.StickmanBuddy.react('megaphone', msg, 'footer', false);
      } catch (e) {}
    }
  }

  var WELCOME_LINES = [
    'Halo Kak! Host-nya istirahat sebentar ya. Saya akan menemani Kakak selama live. Kalau mau tanya DP atau cicilan, langsung klik link di bio aja.',
    'Permisi Kak, sementara saya yang menemani ya. Silakan lihat simulasi di layar, atau langsung chat WhatsApp lewat link di bio.',
    'Halo yang lagi nonton! Host izin sebentar, saya bantu temani sambil putar pilihan motor Honda terbaru di layar ya.'
  ];
  var lastWelcomeIdx = -1;

  function speakText(text, opts) {
    var o = opts || {};
    if (typeof window.speechSynthesis === 'undefined' || typeof window.SpeechSynthesisUtterance === 'undefined') {
      emitStatus('Browser ini tidak mendukung TTS (buka di Chrome/Safari)');
      return false;
    }
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — TTS dijeda');
      return false;
    }
    if (!text) return false;

    var syn = window.speechSynthesis;
    var doSpeak = function () {
      try {
        try { if (syn.paused) syn.resume(); } catch (e) {}
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'id-ID';
        u.rate = o.rate || 0.96;
        u.pitch = o.pitch || 1.02;
        u.volume = 1.0;
        var v = pickIndonesianVoice();
        if (v) {
          u.voice = v;
          u.lang = v.lang || 'id-ID';
        }
        u.onstart = function () {
          setSpeakingUI(true);
          var count = (syn.getVoices() || []).length;
          emitStatus('Berbicara · ' + (v ? v.name : 'Default ID') + ' (voices:' + count + ')');
        };
        u.onend = function () {
          setSpeakingUI(false);
          emitStatus('Selesai · ' + (v ? v.name : 'Default ID'));
          if (typeof o.onDone === 'function') o.onDone();
        };
        u.onerror = function (ev) {
          setSpeakingUI(false);
          var vcE = (syn.getVoices() || []).length; emitStatus('Gagal TTS: ' + ((ev && ev.error) || 'tidak didukung') + ' (voices:' + vcE + ')');
        };
        window.__hondaAfkUtterance = u;
        syn.speak(u);
        try { if (syn.paused) syn.resume(); } catch (e) {}
        var vc = (syn.getVoices() || []).length; emitStatus('Memutar · ' + (v ? v.name : 'Default ID') + ' (voices:' + vc + ')');
      } catch (err) {
        setSpeakingUI(false);
        emitStatus('Error TTS: ' + (err && err.message ? err.message : 'unknown'));
      }
    };

    if (speakQueueTimer) { clearTimeout(speakQueueTimer); speakQueueTimer = null; }
    if (syn.speaking || syn.pending) {
      try { syn.cancel(); } catch (e) {}
      speakQueueTimer = setTimeout(doSpeak, 90);
    } else {
      doSpeak();
    }
    return true;
  }

  function speakWelcome(force) {
    if (!force && (!pref.enabled || !pref.tts)) return false;
    var idx = (lastWelcomeIdx + 1) % WELCOME_LINES.length;
    lastWelcomeIdx = idx;
    speechCooldownAt = Date.now() + 9000;
    var txtEl = document.getElementById('honda-afk-text');
    if (txtEl) {
      txtEl.textContent = 'Halo Kak! Saya menemani selama live · Klik bio';
      setTimeout(function () { if (pref.enabled) updateBannerText(); }, 6500);
    }
    return speakText(WELCOME_LINES[idx], { rate: 0.97, pitch: 1.04 });
  }

  function speakCurrent(force) {
    if (typeof window.speechSynthesis === 'undefined' || typeof window.SpeechSynthesisUtterance === 'undefined') {
      emitStatus('Browser ini tidak mendukung TTS (buka di Chrome/Safari)');
      return false;
    }
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — TTS dijeda');
      return false;
    }
    if (!force && (!pref.enabled || !pref.tts)) return false;
    if (!force && document.hidden) return false;
    if (!force && Date.now() < speechCooldownAt) return false;

    var snap = readLiveSnapshot();
    var script = buildNaturalScript(snap);
    if (!script) {
      emitStatus('Data motor belum terbaca');
      return false;
    }

    var syn = window.speechSynthesis;
    var doSpeak = function () {
      try {
        try { if (syn.paused) syn.resume(); } catch (e) {}
        var u = new SpeechSynthesisUtterance(script);
        u.lang = 'id-ID';
        u.rate = 0.95 + (lastPhraseIdx * 0.02);
        u.pitch = 1.00 + (lastPhraseIdx * 0.02);
        u.volume = 1.0;
        var v = pickIndonesianVoice();
        if (v) {
          u.voice = v;
          u.lang = v.lang || 'id-ID';
        }
        u.onstart = function () {
          setSpeakingUI(true);
          emitStatus('Berbicara · ' + (v ? v.name : 'Default ID'));
        };
        u.onend = function () {
          setSpeakingUI(false);
          emitStatus('Selesai · ' + (v ? v.name : 'Default ID'));
        };
        u.onerror = function (ev) {
          setSpeakingUI(false);
          emitStatus('Gagal TTS: ' + ((ev && ev.error) || 'cek volume/bahasa HP'));
        };
        // Simpan referensi global agar tidak di-GC oleh Chrome Android
        window.__hondaAfkUtterance = u;
        syn.speak(u);
        try { if (syn.paused) syn.resume(); } catch (e) {}
        speechCooldownAt = Date.now() + 18000;
        lastSpokenMotor = snap.motor;
        emitStatus('Memutar · ' + (v ? v.name : 'Default ID'));
      } catch (err) {
        setSpeakingUI(false);
        emitStatus('Error TTS: ' + (err && err.message ? err.message : 'unknown'));
      }
    };

    if (speakQueueTimer) { clearTimeout(speakQueueTimer); speakQueueTimer = null; }
    // Hindari bug Android Chrome: cancel() lalu speak() di tick yang sama membuat suara hilang
    if (syn.speaking || syn.pending) {
      try { syn.cancel(); } catch (e) {}
      speakQueueTimer = setTimeout(doSpeak, 90);
    } else {
      doSpeak();
    }
    return true;
  }

  function startWatchers() {
    if (micWatchTimer) clearInterval(micWatchTimer);
    micWatchTimer = setInterval(function () {
      if (window.__hondaVoiceListening && isSpeaking) stopSpeech();
    }, 280);

    var nameEl = document.getElementById('pickerName') || document.querySelector('.picker-name');
    if (nameEl && typeof MutationObserver === 'function' && !motorObs) {
      motorObs = new MutationObserver(function () {
        if (!pref.enabled) return;
        var snap = readLiveSnapshot();
        if (snap.motor && snap.motor !== lastSpokenMotor) {
          syncStickman(snap.motor);
          if (pref.tts) {
            setTimeout(function () { speakCurrent(false); }, 900);
          }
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
      if (typeof window.triggerHondaAssistant === 'function') {
        try { window.triggerHondaAssistant('happy', 1600); } catch (e) {}
      }
      if (window.HondaSoundFX && window.HondaSoundFX.play) {
        window.HondaSoundFX.play('toggleOn');
      }
      var snap = readLiveSnapshot();
      syncStickman(snap.motor);
      if (pref.tts) speakWelcome(true);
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
      if (Math.hypot((e.clientX || 0) - startX, (e.clientY || 0) - startY) > 10) clearHold();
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
    try {
      if (typeof window.speechSynthesis !== 'undefined') {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = function () {
          var v = getActiveVoiceInfo();
          emitStatus('Siap · ' + v.name);
        };
      }
    } catch (e) {}
  }

  window.HondaAfkMode = {
    isEnabled: function () { return !!pref.enabled; },
    setEnabled: setEnabled,
    toggle: function () { setEnabled(!pref.enabled); },
    isTtsEnabled: function () { return !!pref.tts; },
    setTtsEnabled: setTtsEnabled,
    isSpeaking: function () { return isSpeaking; },
    speakCurrent: speakCurrent,
    speakWelcome: speakWelcome,
    WELCOME_LINES: WELCOME_LINES,
    stopSpeech: stopSpeech,
    getPresetIdx: function () { return pref.presetIdx; },
    getPresets: function () { return PRESETS.slice(); },
    setPreset: setPreset,
    getActiveVoiceInfo: getActiveVoiceInfo,
    getStatus: function () { return lastStatus; },
    readLiveSnapshot: readLiveSnapshot,
    humanizeRp: humanizeRp,
    buildNaturalScript: buildNaturalScript
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
