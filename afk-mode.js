/* =========================================================
   afk-mode.js — Mode Istirahat / AFK Pintar Pengganti Sales (v71)
   Suara: 24 klip Zephyr Bandung–Sunda (Web Audio API dari afk-audio-pack.js)
   Fix iOS Safari: unlock AudioContext sinkron di touchstart/pointerdown/click
                   + silent buffer prime SEBELUM timer long-press 750ms
   Fitur:
     • Loop interaksi otonom tanpa hening (~7.5 menit unik/putaran)
     • Respon komentar TikTok Live kontekstual (honda:live-info & honda:live-chat)
     • Deck-shuffle 20 klip anti-pengulangan + cooldown per topik
     • Efek suara (sound-fx.js) tetap aktif & selaras
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-afk-pref-v2';
  var AUDIO_VER = 'v=71';
  var PRESETS = [
    'Istirahat sebentar · Klik link di bio untuk chat WA',
    'Kembali 5 menit lagi · Geser/komen motor yang dicari ya!',
    'Lagi cek stok unit dulu · Chat WA via link di bio'
  ];

  var CLIPS = {
    welcome_1: { id: 'welcome_1', label: 'Sambutan 1', group: 'welcome', src: 'audio/afk_welcome_1.mp3' },
    welcome_2: { id: 'welcome_2', label: 'Sambutan 2', group: 'welcome', src: 'audio/afk_welcome_2.mp3' },
    idle_1: { id: 'idle_1', label: 'Sapaan Live', group: 'engage', src: 'audio/afk_idle_1.mp3' },
    engage_shy: { id: 'engage_shy', label: 'Ajak Chat WA', group: 'engage', src: 'audio/afk_engage_shy.mp3' },
    engage_harian: { id: 'engage_harian', label: 'Tanya Kebutuhan', group: 'engage', src: 'audio/afk_engage_harian.mp3' },
    keep_watching: { id: 'keep_watching', label: 'Jangan Scroll Dulu', group: 'engage', src: 'audio/afk_keep_watching.mp3' },
    idle_2: { id: 'idle_2', label: 'Syarat & Proses', group: 'faq', src: 'audio/afk_idle_2.mp3' },
    faq_slik: { id: 'faq_slik', label: 'Info SLIK & Survei', group: 'faq', src: 'audio/afk_faq_slik.mp3' },
    faq_area: { id: 'faq_area', label: 'Area & Free Ongkir', group: 'faq', src: 'audio/afk_faq_area.mp3' },
    stnk_bpkb: { id: 'stnk_bpkb', label: 'Surat STNK & BPKB', group: 'faq', src: 'audio/afk_stnk_bpkb.mp3' },
    garansi_servis: { id: 'garansi_servis', label: 'Garansi & AHASS', group: 'faq', src: 'audio/afk_garansi_servis.mp3' },
    cash_credit: { id: 'cash_credit', label: 'Cash vs Kredit', group: 'faq', src: 'audio/afk_cash_credit.mp3' },
    promo_dp: { id: 'promo_dp', label: 'Promo & DP Ringan', group: 'sales', src: 'audio/afk_promo_dp.mp3' },
    objection_mahal: { id: 'objection_mahal', label: 'Atur Budget Cicilan', group: 'sales', src: 'audio/afk_objection_mahal.mp3' },
    indent_why: { id: 'indent_why', label: 'Kenapa Stylo Inden', group: 'spot', src: 'audio/afk_indent_why.mp3' },
    stylo: { id: 'stylo', label: 'Info Stylo 160', group: 'spot', src: 'audio/afk_stylo.mp3' },
    spot_beat_scoopy: { id: 'spot_beat_scoopy', label: 'Info BeAT & Scoopy', group: 'spot', src: 'audio/afk_spot_beat_scoopy.mp3' },
    spot_genio_vario125: { id: 'spot_genio_vario125', label: 'Info Genio & Vario 125', group: 'spot', src: 'audio/afk_spot_genio_vario125.mp3' },
    spot_pcx_vario: { id: 'spot_pcx_vario', label: 'Info Vario 160 & PCX', group: 'spot', src: 'audio/afk_spot_pcx_vario.mp3' },
    spot_adv_sport: { id: 'spot_adv_sport', label: 'Info ADV & Sport', group: 'spot', src: 'audio/afk_spot_adv_sport.mp3' },
    closing: { id: 'closing', label: 'Tukar Tambah & Bonus', group: 'closing', src: 'audio/afk_closing.mp3' },
    dealer_trust: { id: 'dealer_trust', label: 'Daya Motor Cibiru', group: 'closing', src: 'audio/afk_dealer_trust.mp3' },
    reply_greet: { id: 'reply_greet', label: 'Balas Sapaan', group: 'reply', src: 'audio/afk_reply_greet.mp3' },
    reply_sim: { id: 'reply_sim', label: 'Balas Simulasi', group: 'reply', src: 'audio/afk_reply_sim.mp3' }
  };

  var WELCOME_ORDER = ['welcome_1', 'welcome_2'];
  var IDLE_POOL = [
    'idle_1', 'engage_shy', 'engage_harian', 'keep_watching',
    'idle_2', 'faq_slik', 'faq_area', 'stnk_bpkb', 'garansi_servis', 'cash_credit',
    'promo_dp', 'objection_mahal', 'indent_why', 'stylo',
    'spot_beat_scoopy', 'spot_genio_vario125', 'spot_pcx_vario', 'spot_adv_sport',
    'closing', 'dealer_trust'
  ];

  var ALT_MAP = {
    stylo: ['indent_why', 'promo_dp'],
    indent_why: ['stylo', 'dealer_trust'],
    faq_slik: ['idle_2', 'objection_mahal'],
    faq_area: ['dealer_trust', 'idle_2'],
    closing: ['dealer_trust', 'promo_dp'],
    idle_2: ['faq_slik', 'cash_credit'],
    stnk_bpkb: ['garansi_servis', 'dealer_trust'],
    garansi_servis: ['stnk_bpkb', 'dealer_trust'],
    cash_credit: ['promo_dp', 'objection_mahal'],
    promo_dp: ['objection_mahal', 'cash_credit'],
    objection_mahal: ['promo_dp', 'engage_shy'],
    dealer_trust: ['engage_shy', 'keep_watching'],
    reply_greet: ['idle_1', 'keep_watching'],
    reply_sim: ['objection_mahal', 'promo_dp'],
    spot_beat_scoopy: ['spot_genio_vario125', 'engage_harian'],
    spot_genio_vario125: ['spot_beat_scoopy', 'promo_dp'],
    spot_pcx_vario: ['spot_adv_sport', 'reply_sim'],
    spot_adv_sport: ['spot_pcx_vario', 'keep_watching']
  };

  var pref = loadPref();
  var bannerEl = null;
  var lastWelcomeIdx = -1;
  var lastClipId = '';
  var lastSpokenAt = {};
  var deck = [];
  var pendingReplyClip = null;
  var nextLoopTimer = null;
  var micWatchTimer = null;
  var bannerRestoreTimer = null;
  var isSpeaking = false;
  var lastStatus = 'Siap · Zephyr Bandung (24 klip)';

  var audioCtx = null;
  var audioUnlocked = false;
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

  // Kunci iOS Safari: unlock + mainkan buffer hening 1-sample DI DALAM user gesture asli
  // sehingga setTimeout (long-press 750ms) dan loop otomatis tetap diizinkan bersuara!
  function unlockAudioFromGesture() {
    var ctx = getAudioCtx();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        var r = ctx.resume();
        if (r && typeof r.catch === 'function') r.catch(function () {});
      }
      if (!audioUnlocked || ctx.state !== 'running') {
        var buf = ctx.createBuffer(1, 1, 22050);
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        audioUnlocked = true;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function bindGlobalUnlock() {
    function onGesture() {
      unlockAudioFromGesture();
      if (audioCtx && audioCtx.state === 'running' && audioUnlocked) {
        document.removeEventListener('touchstart', onGesture, true);
        document.removeEventListener('pointerdown', onGesture, true);
        document.removeEventListener('click', onGesture, true);
      }
    }
    document.addEventListener('touchstart', onGesture, { passive: true, capture: true });
    document.addEventListener('pointerdown', onGesture, { passive: true, capture: true });
    document.addEventListener('click', onGesture, { passive: true, capture: true });
  }

  function base64ToArrayBuffer(b64) {
    var binary = window.atob(b64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  function shuffleDeck() {
    var arr = IDLE_POOL.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    if (arr.length > 1 && arr[0] === lastClipId) {
      var swap = arr[0]; arr[0] = arr[arr.length - 1]; arr[arr.length - 1] = swap;
    }
    deck = arr;
  }

  function pickNextIdleClip() {
    if (!deck.length) shuffleDeck();
    var snap = readLiveSnapshot();
    var now = Date.now();
    if (snap.isStylo && (!lastSpokenAt.stylo || now - lastSpokenAt.stylo > 90000)) {
      var sIdx = deck.indexOf('stylo');
      if (sIdx !== -1) deck.splice(sIdx, 1);
      return 'stylo';
    }
    return deck.shift();
  }

  function chooseWithCooldown(preferredId) {
    var now = Date.now();
    var cooldownMs = 50000;
    if (!lastSpokenAt[preferredId] || now - lastSpokenAt[preferredId] > cooldownMs) {
      return preferredId;
    }
    var alts = ALT_MAP[preferredId] || [];
    for (var i = 0; i < alts.length; i++) {
      var alt = alts[i];
      if (!lastSpokenAt[alt] || now - lastSpokenAt[alt] > cooldownMs) {
        return alt;
      }
    }
    return pickNextIdleClip();
  }

  function clearNextLoopTimer() {
    if (nextLoopTimer) {
      clearTimeout(nextLoopTimer);
      nextLoopTimer = null;
    }
  }

  function scheduleNextInteraction(delayMs) {
    clearNextLoopTimer();
    if (!pref.enabled || !pref.tts) return;
    if (window.__hondaVoiceListening) {
      nextLoopTimer = setTimeout(function () { scheduleNextInteraction(1500); }, 1500);
      return;
    }
    var wait = typeof delayMs === 'number'
      ? delayMs
      : (pendingReplyClip ? 900 : (3000 + Math.floor(Math.random() * 1500)));

    nextLoopTimer = setTimeout(function () {
      nextLoopTimer = null;
      if (!pref.enabled || !pref.tts || isSpeaking) return;
      if (window.__hondaVoiceListening) {
        scheduleNextInteraction(1500);
        return;
      }
      if (document.hidden) {
        scheduleNextInteraction(3000);
        return;
      }
      if (pendingReplyClip) {
        var rId = pendingReplyClip;
        pendingReplyClip = null;
        if (window.HondaSoundFX && window.HondaSoundFX.play) {
          try { window.HondaSoundFX.play('info'); } catch (e) {}
        }
        playClip(rId);
      } else {
        playClip(pickNextIdleClip());
      }
    }, wait);
  }

  function onClipFinished(clip) {
    setSpeakingUI(false);
    emitStatus('Selesai · ' + (clip ? clip.label : 'Zephyr Bandung'));
    if (pref.enabled && pref.tts) scheduleNextInteraction();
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
      emitStatus('Berbicara · ' + (currentClip ? currentClip.label : 'Zephyr Bandung'));
    });
    htmlPlayer.addEventListener('ended', function () {
      onClipFinished(currentClip);
    });
    htmlPlayer.addEventListener('error', function () {
      setSpeakingUI(false);
      emitStatus('Gagal memutar · ' + (currentClip ? currentClip.label : 'audio'));
      if (pref.enabled && pref.tts) scheduleNextInteraction(5000);
    });
    return htmlPlayer;
  }

  function stopCurrentPlayback() {
    playToken++;
    clearNextLoopTimer();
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
            ? 'Autoplay diblokir — ketuk layar / tahan asisten lagi'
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
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {}
      }
      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      activeSource = src;
      src.onended = function () {
        if (activeSource === src) activeSource = null;
        if (token === playToken) onClipFinished(clip);
      };
      src.start(0);
      setSpeakingUI(true);
      emitStatus('Berbicara · ' + clip.label + (ctx.state === 'running' ? '' : ' (ketuk layar)'));
    } catch (err) {
      setSpeakingUI(false);
      emitStatus('Gagal memutar · ' + clip.label + ' (' + ((err && err.name) || 'error') + ')');
    }
  }

  function playClip(clipId) {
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
    lastSpokenAt[clip.id] = Date.now();
    syncStickman(clip);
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
    return true;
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

  function syncStickman(clip) {
    if (!window.StickmanBuddy || typeof window.StickmanBuddy.react !== 'function') return;
    var msg = 'Cek link di bio!';
    var action = 'megaphone';
    if (clip && (clip.id === 'stylo' || clip.id === 'indent_why')) msg = 'Inden 3–7 mgg!';
    else if (clip && clip.id === 'closing') { msg = 'Bonus lengkap!'; action = 'cheer'; }
    else if (clip && clip.id === 'faq_area') { msg = 'Free ongkir BDG!'; action = 'salute'; }
    else if (clip && clip.id === 'reply_greet') { msg = 'Wilujeng sumping!'; action = 'clap'; }
    else if (clip && clip.id === 'reply_sim') { msg = 'Sudah dihitung!'; action = 'clap'; }
    else if (clip && clip.id === 'idle_2') msg = 'Cukup KTP & KK!';
    else if (clip && clip.id === 'dealer_trust') { msg = 'Daya Motor Cibiru'; action = 'salute'; }
    try { window.StickmanBuddy.react(action, msg, 'footer', false); } catch (e) {}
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

  function queueContextualReply(preferredId, reasonLabel) {
    if (!pref.enabled || !pref.tts) return;
    var chosen = chooseWithCooldown(preferredId);
    if (reasonLabel) flashBannerText('Respon komentar: ' + reasonLabel, 4500);
    if (isSpeaking) {
      pendingReplyClip = chosen;
    } else {
      pendingReplyClip = chosen;
      scheduleNextInteraction(600);
    }
  }

  function mapInfoEventToClip(detail) {
    var text = ((detail && detail.topic) || '') + ' ' + ((detail && detail.comment) || '');
    var t = text.toLowerCase();
    if (/stylo|inden|indent/.test(t)) return { id: /kenapa|lama|kok/.test(t) ? 'indent_why' : 'stylo', label: 'Info Stylo 160' };
    if (/stnk|bpkb|surat|faktur|plat/.test(t)) return { id: 'stnk_bpkb', label: 'Surat & BPKB' };
    if (/garansi|servis|service|ahass|oli/.test(t)) return { id: 'garansi_servis', label: 'Garansi & AHASS' };
    if (/cash|tunai|kredit/.test(t)) return { id: 'cash_credit', label: 'Cash vs Kredit' };
    if (/mahal|berat|kemahalan|kegedean/.test(t)) return { id: 'objection_mahal', label: 'Atur Budget Cicilan' };
    if (/promo|diskon|potongan|dp murah|dp ringan/.test(t)) return { id: 'promo_dp', label: 'Promo & DP Ringan' };
    if (/slik|bi check|survei|survey|acc|lolos|tolak/.test(t)) return { id: 'faq_slik', label: 'Info SLIK & Survei' };
    if (/ongkir|kirim|bandung|kbb|cimahi|area|jabar|luar kota|lokasi|alamat/.test(t)) return { id: 'faq_area', label: 'Area & Ongkir' };
    if (/tukar|tambah|tt\b|bonus|hadiah|helm|jas hujan|toolkit/.test(t)) return { id: 'closing', label: 'Tukar Tambah & Bonus' };
    if (/dealer|cibiru|daya motor|wa\b|whatsapp|nomor|kontak/.test(t)) return { id: 'dealer_trust', label: 'Daya Motor Cibiru' };
    if (/syarat|ktp|kk|berkas|proses|berapa hari/.test(t)) return { id: 'idle_2', label: 'Syarat & Proses' };
    if (/halo|hai|hi\b|assalam|sampurasun|punten|hadir|wilujeng|greet|sapa/.test(t)) return { id: 'reply_greet', label: 'Sapa Penonton' };
    return { id: 'keep_watching', label: 'Sapa & Ajak Komen' };
  }

  function onLiveInfo(ev) {
    if (!pref.enabled || !pref.tts) return;
    var mapped = mapInfoEventToClip(ev && ev.detail);
    queueContextualReply(mapped.id, mapped.label);
  }

  function onLiveChat(ev) {
    if (!pref.enabled || !pref.tts) return;
    var motor = String((ev && ev.detail && ev.detail.motorName) || '').toLowerCase();
    if (/stylo/.test(motor)) return queueContextualReply('stylo', 'Stylo 160');
    if (/beat|scoopy/.test(motor)) return queueContextualReply('spot_beat_scoopy', 'BeAT / Scoopy');
    if (/genio|vario 125/.test(motor)) return queueContextualReply('spot_genio_vario125', 'Genio / Vario 125');
    if (/vario|pcx/.test(motor)) return queueContextualReply('spot_pcx_vario', 'Vario 160 / PCX');
    if (/adv|cbr|cb150|crf|sonic|gtr/.test(motor)) return queueContextualReply('spot_adv_sport', 'ADV / Sport');
    queueContextualReply('reply_sim', 'Simulasi layar');
  }

  function speakWelcome(force) {
    if (!force && (!pref.enabled || !pref.tts)) return false;
    var idx = (lastWelcomeIdx + 1) % WELCOME_ORDER.length;
    lastWelcomeIdx = idx;
    pendingReplyClip = null;
    flashBannerText('Halo Kak! Wilujeng sumping · Klik link di bio', 7000);
    return playClip(WELCOME_ORDER[idx]);
  }

  function speakCurrent(force) {
    unlockAudioFromGesture();
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — Suara dijeda');
      return false;
    }
    if (!force && (!pref.enabled || !pref.tts)) return false;
    return playClip(pickNextIdleClip());
  }

  function stopSpeech() {
    pendingReplyClip = null;
    stopCurrentPlayback();
    setSpeakingUI(false);
    emitStatus('Berhenti');
  }

  function startWatchers() {
    if (micWatchTimer) clearInterval(micWatchTimer);
    micWatchTimer = setInterval(function () {
      if (window.__hondaVoiceListening && isSpeaking) {
        stopCurrentPlayback();
        setSpeakingUI(false);
        emitStatus('Mic aktif — Suara dijeda');
      }
    }, 280);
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
      unlockAudioFromGesture();
      shuffleDeck();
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
    else if (pref.enabled) { unlockAudioFromGesture(); scheduleNextInteraction(800); }
    try { window.dispatchEvent(new CustomEvent('honda:afk-change', { detail: { enabled: pref.enabled, tts: pref.tts } })); } catch (e) {}
  }

  function setPreset(idx) {
    var n = Number(idx);
    if (!isFinite(n)) return;
    pref.presetIdx = ((Math.floor(n) % PRESETS.length) + PRESETS.length) % PRESETS.length;
    savePref();
    updateBannerText();
  }

  function getActiveVoiceInfo() {
    var hasPack = !!(window.HONDA_AFK_AUDIO_PACK && Object.keys(window.HONDA_AFK_AUDIO_PACK).length);
    return {
      name: hasPack ? 'Zephyr Bandung-Sunda (24 klip)' : 'Zephyr Bandung-Sunda (file audio/)',
      lang: 'id-ID',
      local: true,
      mode: hasPack ? 'webaudio-pack' : 'audio-file'
    };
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
      // KRUSIAL untuk iOS Safari: unlock AudioContext DI SINI (sebelum setTimeout 750ms)
      unlockAudioFromGesture();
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
    bindGlobalUnlock();
    bindAssistantLongPress();
    window.addEventListener('honda:live-info', onLiveInfo);
    window.addEventListener('honda:live-chat', onLiveChat);
    emitStatus('Siap · Zephyr Bandung (24 klip)');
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
    stopSpeech: stopSpeech,
    unlockAudio: unlockAudioFromGesture,
    queueContextualReply: queueContextualReply,
    getPresetIdx: function () { return pref.presetIdx; },
    getPresets: function () { return PRESETS.slice(); },
    setPreset: setPreset,
    getActiveVoiceInfo: getActiveVoiceInfo,
    getClips: function () { return Object.keys(CLIPS).map(function (k) { return CLIPS[k]; }); },
    getDeckRemaining: function () { return deck.slice(); },
    getPendingReply: function () { return pendingReplyClip; },
    getLastClipId: function () { return lastClipId; },
    getStatus: function () { return lastStatus; },
    readLiveSnapshot: readLiveSnapshot
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
