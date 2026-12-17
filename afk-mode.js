/* =========================================================
   afk-mode.js — Mode Istirahat / AFK Tersinkron + Suara Studio (v67)
   Suara: Web Audio API (decodeAudioData) dari afk-audio-pack.js (6 klip MP3 base64)
          + fallback HTML5 Audio (data URI / audio/afk_*.mp3)
   Kompatibel: Brave Android · Chrome Android · iOS Safari · TikTok WebView
   Sinkron: Dynamic Island · Stickman · Auto-Showcase · Banner speaking
   Default OFF · Tahan asisten (~750ms) untuk ON/OFF · Auto-mute saat mic
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-afk-pref-v2';
  var AUDIO_VER = 'v=67';
  var PRESETS = [
    'Istirahat sebentar · Klik link di bio untuk chat WA',
    'Kembali 5 menit lagi · Geser/komen motor yang dicari ya!',
    'Lagi cek stok unit dulu · Chat WA via link di bio'
  ];

  var CLIPS = {
    welcome_1: {
      id: 'welcome_1',
      label: 'Sambutan 1',
      src: 'audio/afk_welcome_1.mp3',
      text: 'Halo Kak! Host-nya istirahat sebentar ya. Selama live ini saya yang temani, kalau mau tanya DP atau cicilan paling pas, langsung klik link di bio aja!'
    },
    welcome_2: {
      id: 'welcome_2',
      label: 'Sambutan 2',
      src: 'audio/afk_welcome_2.mp3',
      text: 'Permisi Kak, sementara saya bantu temani dulu ya. Boleh banget lihat simulasi di layar, atau langsung chat WhatsApp lewat link di bio!'
    },
    idle_1: {
      id: 'idle_1',
      label: 'Sapaan Live',
      src: 'audio/afk_idle_1.mp3',
      text: 'Yang baru gabung, selamat datang! Boleh komen motor Honda yang lagi diincar, nanti langsung dihitungin DP sama cicilannya di layar ya!'
    },
    idle_2: {
      id: 'idle_2',
      label: 'Syarat & Ongkir',
      src: 'audio/afk_idle_2.mp3',
      text: 'Info cepat nih Kak, syarat kredit cukup foto KTP dan Kartu Keluarga aja. Area Bandung Raya sudah free ongkir, proses cuma satu sampai dua hari!'
    },
    stylo: {
      id: 'stylo',
      label: 'Info Stylo 160',
      src: 'audio/afk_stylo.mp3',
      text: 'Buat yang lagi lirik New Stylo 160, unitnya inden sekitar 3 sampai 7 minggu ya Kak. Biar kebagian antrean lebih cepat, langsung klik link di bio buat cek estimasi!'
    },
    closing: {
      id: 'closing',
      label: 'Tukar Tambah & Bonus',
      src: 'audio/afk_closing.mp3',
      text: 'Mau tukar tambah motor lama juga bisa banget Kak! Bonusnya lengkap, ada helm, jas hujan, toolkit, cairan ban, sama cover plat. Langsung chat WhatsApp di link bio ya!'
    }
  };

  var WELCOME_ORDER = ['welcome_1', 'welcome_2'];
  var IDLE_ORDER = ['idle_1', 'idle_2', 'closing'];
  var WELCOME_LINES = [CLIPS.welcome_1.text, CLIPS.welcome_2.text];

  var pref = loadPref();
  var bannerEl = null;
  var speechCooldownAt = 0;
  var lastSpokenMotor = '';
  var lastStyloSpokenAt = 0;
  var lastWelcomeIdx = -1;
  var lastIdleIdx = -1;
  var lastClipId = '';
  var micWatchTimer = null;
  var motorObs = null;
  var bannerRestoreTimer = null;
  var isSpeaking = false;
  var lastStatus = 'Siap · Suara Studio (6 klip)';

  // Web Audio API (sama seperti sound-fx.js yang sudah jalan mulus di Brave Android & iOS Safari)
  var audioCtx = null;
  var activeSource = null;
  var decodedCache = {};
  var htmlPlayer = null;
  var currentClip = null;
  var playToken = 0;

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
        enabled: false,
        tts: p.tts !== false,
        presetIdx: typeof p.presetIdx === 'number' ? Math.max(0, Math.min(PRESETS.length - 1, p.presetIdx)) : 0
      };
    } catch (e) {
      return { enabled: false, tts: true, presetIdx: 0 };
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

  function getAudioCtx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      try { audioCtx = new AC(); } catch (e) { return null; }
    }
    if (audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (e) {}
    }
    return audioCtx;
  }

  function base64ToArrayBuffer(b64) {
    var binary = window.atob(b64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function getHtmlPlayer() {
    if (htmlPlayer) return htmlPlayer;
    if (typeof window.Audio === 'undefined') return null;
    htmlPlayer = new Audio();
    htmlPlayer.preload = 'auto';
    htmlPlayer.volume = 1.0;
    try { htmlPlayer.setAttribute('playsinline', ''); } catch (e) {}
    htmlPlayer.addEventListener('playing', function () {
      setSpeakingUI(true);
      emitStatus('Berbicara · ' + (currentClip ? currentClip.label : 'Suara Studio'));
    });
    htmlPlayer.addEventListener('ended', function () {
      setSpeakingUI(false);
      emitStatus('Selesai · ' + (currentClip ? currentClip.label : 'Suara Studio'));
    });
    htmlPlayer.addEventListener('error', function () {
      setSpeakingUI(false);
      emitStatus('Gagal memutar · ' + (currentClip ? currentClip.label : 'audio'));
    });
    return htmlPlayer;
  }

  function stopCurrentPlayback() {
    playToken++;
    if (activeSource) {
      try {
        activeSource.onended = null;
        activeSource.stop(0);
      } catch (e) {}
      activeSource = null;
    }
    if (htmlPlayer) {
      try {
        htmlPlayer.pause();
        htmlPlayer.currentTime = 0;
      } catch (e) {}
    }
  }

  function playViaHtmlFallback(clip, b64, token) {
    var p = getHtmlPlayer();
    if (!p) {
      setSpeakingUI(false);
      emitStatus('Browser tidak mendukung Audio');
      return;
    }
    var src = b64 ? ('data:audio/mpeg;base64,' + b64) : (clip.src + '?' + AUDIO_VER);
    try {
      p.pause();
      p.setAttribute('src', src);
      p.load();
      var pr = p.play();
      if (pr && typeof pr.then === 'function') {
        pr.catch(function (err) {
          if (token !== playToken) return;
          if (err && err.name === 'AbortError') return;
          setSpeakingUI(false);
          var msg = (err && err.name === 'NotAllowedError')
            ? 'Autoplay diblokir — ketuk Tes Suara / tahan asisten'
            : 'Gagal memutar · ' + clip.label + ' (' + ((err && err.name) || 'error') + ')';
          emitStatus(msg);
        });
      }
    } catch (err) {
      setSpeakingUI(false);
      emitStatus('Error Audio: ' + (err && err.message ? err.message : 'unknown'));
    }
  }

  function startDecodedBuffer(buf, clip, token) {
    if (token !== playToken) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      activeSource = src;
      src.onended = function () {
        if (activeSource === src) activeSource = null;
        if (token === playToken) {
          setSpeakingUI(false);
          emitStatus('Selesai · ' + clip.label);
        }
      };
      src.start(0);
      setSpeakingUI(true);
      emitStatus('Berbicara · ' + clip.label);
    } catch (err) {
      setSpeakingUI(false);
      emitStatus('Gagal memutar · ' + clip.label + ' (' + ((err && err.name) || 'error') + ')');
    }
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

  function flashBannerText(msg, durationMs) {
    var txtEl = document.getElementById('honda-afk-text');
    if (!txtEl) return;
    if (bannerRestoreTimer) { clearTimeout(bannerRestoreTimer); bannerRestoreTimer = null; }
    txtEl.textContent = msg;
    bannerRestoreTimer = setTimeout(function () {
      bannerRestoreTimer = null;
      if (pref.enabled) updateBannerText();
    }, durationMs || 6500);
  }

  function setSpeakingUI(on) {
    isSpeaking = !!on;
    if (bannerEl) bannerEl.classList.toggle('is-speaking', isSpeaking);
    if (on && typeof window.triggerHondaAssistant === 'function') {
      try { window.triggerHondaAssistant('happy', 1800); } catch (e) {}
    }
  }

  function readLiveSnapshot() {
    var nameEl = document.getElementById('motorName') || document.querySelector('.picker-name');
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

  function humanizeRp(str) {
    if (!str) return '';
    var digits = str.replace(/[^\d]/g, '');
    var num = parseInt(digits, 10);
    if (!num || !isFinite(num)) return str;
    if (num >= 1000000) {
      var jt = Math.round((num / 1000000) * 10) / 10;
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
    if (!snap || !snap.motor) return '';
    var dpText = humanizeRp(snap.dp);
    var cicilText = humanizeRp(snap.cicilan);
    var tenorText = snap.tenor ? (snap.tenor + ' bulan') : '';
    if (snap.isStylo) return CLIPS.stylo.text;
    if (dpText && cicilText && tenorText) {
      return 'Info ' + snap.motor + ': DP sekitar ' + dpText + ', cicilan ' + cicilText + ' per bulan selama ' + tenorText + '. Area Bandung Raya free ongkir, klik link di bio ya!';
    }
    return CLIPS.idle_1.text;
  }

  function getActiveVoiceInfo() {
    var hasPack = !!(window.HONDA_AFK_AUDIO_PACK && Object.keys(window.HONDA_AFK_AUDIO_PACK).length);
    return {
      name: hasPack ? 'Suara Studio ID (Web Audio Pack)' : 'Suara Studio ID (file audio/)',
      lang: 'id-ID',
      local: true,
      mode: hasPack ? 'webaudio-pack' : 'audio-file'
    };
  }

  function getClips() {
    return Object.keys(CLIPS).map(function (k) { return CLIPS[k]; });
  }

  function stopSpeech() {
    stopCurrentPlayback();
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

  function playClip(clipId, opts) {
    var o = opts || {};
    var clip = CLIPS[clipId];
    if (!clip) {
      emitStatus('Klip tidak ditemukan: ' + clipId);
      return false;
    }
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — Suara dijeda');
      return false;
    }

    stopCurrentPlayback();
    var token = playToken;
    currentClip = clip;
    lastClipId = clip.id;
    emitStatus('Memutar · ' + clip.label);

    var b64 = (window.HONDA_AFK_AUDIO_PACK && window.HONDA_AFK_AUDIO_PACK[clip.id]) || '';
    var ctx = b64 ? getAudioCtx() : null;

    if (b64 && ctx && typeof ctx.decodeAudioData === 'function') {
      if (decodedCache[clip.id]) {
        startDecodedBuffer(decodedCache[clip.id], clip, token);
      } else {
        try {
          var arrBuf = base64ToArrayBuffer(b64);
          ctx.decodeAudioData(arrBuf, function (decoded) {
            decodedCache[clip.id] = decoded;
            startDecodedBuffer(decoded, clip, token);
          }, function () {
            if (token === playToken) playViaHtmlFallback(clip, b64, token);
          });
        } catch (err) {
          playViaHtmlFallback(clip, b64, token);
        }
      }
    } else {
      playViaHtmlFallback(clip, b64, token);
    }

    if (typeof o.onPick === 'function') o.onPick(clip);
    return true;
  }

  function speakWelcome(force) {
    if (!force && (!pref.enabled || !pref.tts)) return false;
    var idx = (lastWelcomeIdx + 1) % WELCOME_ORDER.length;
    lastWelcomeIdx = idx;
    var clipId = WELCOME_ORDER[idx];
    speechCooldownAt = Date.now() + 11000;
    flashBannerText('Halo Kak! Saya menemani selama live · Klik bio', 7000);
    return playClip(clipId);
  }

  function speakCurrent(force) {
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — Suara dijeda');
      return false;
    }
    if (!force && (!pref.enabled || !pref.tts)) return false;
    if (!force && document.hidden) return false;
    if (!force && Date.now() < speechCooldownAt) return false;

    var snap = readLiveSnapshot();
    var clipId = '';
    if (snap.isStylo && (force || Date.now() - lastStyloSpokenAt > 45000)) {
      clipId = 'stylo';
      lastStyloSpokenAt = Date.now();
    } else {
      var idx = (lastIdleIdx + 1) % IDLE_ORDER.length;
      lastIdleIdx = idx;
      clipId = IDLE_ORDER[idx];
    }

    lastSpokenMotor = snap.motor;
    speechCooldownAt = Date.now() + 18000;
    return playClip(clipId);
  }

  function startWatchers() {
    if (micWatchTimer) clearInterval(micWatchTimer);
    micWatchTimer = setInterval(function () {
      if (window.__hondaVoiceListening && isSpeaking) stopSpeech();
    }, 280);

    var nameEl = document.getElementById('motorName') || document.querySelector('.picker-name');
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
    if (bannerRestoreTimer) { clearTimeout(bannerRestoreTimer); bannerRestoreTimer = null; }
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
    var hasPack = !!(window.HONDA_AFK_AUDIO_PACK && Object.keys(window.HONDA_AFK_AUDIO_PACK).length);
    emitStatus(hasPack ? 'Siap · Suara Studio (6 klip bawaan)' : 'Siap · Suara Studio (file audio/)');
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
    speakClip: playClip,
    WELCOME_LINES: WELCOME_LINES,
    stopSpeech: stopSpeech,
    getPresetIdx: function () { return pref.presetIdx; },
    getPresets: function () { return PRESETS.slice(); },
    setPreset: setPreset,
    getActiveVoiceInfo: getActiveVoiceInfo,
    getClips: getClips,
    getLastClipId: function () { return lastClipId; },
    getStatus: function () { return lastStatus; },
    readLiveSnapshot: readLiveSnapshot,
    humanizeRp: humanizeRp,
    buildNaturalScript: buildNaturalScript
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
