/* =========================================================
   afk-mode.js — Mode AFK Pintar & Responsif Real-Time (v79)
   Suara: 32 klip Zephyr Bandung–Sunda (silence-trimmed, EQ, loudnorm)
   Baru di v79:
     • Jeda napas rapat & natural (0.65–1.2 dtk) + trim hening awal/akhir MP3
     • Respon komentar LANGSUNG (fade-out 180ms klip idle lalu balas ~0.25 dtk)
     • Sadar perubahan layar (#motorName MutationObserver -> spotlight motor cocok)
     • Lock anti-potong 4.5 dtk saat sedang membalas komentar penonton
     • Unlock AudioContext sinkron iOS Safari (tetap utuh dari v71)
   ========================================================= */
(function () {
  'use strict';

  var PREF_KEY = 'honda-afk-pref-v2';
  var PRESETS = [
    'Istirahat sebentar · Klik link di bio untuk chat WA',
    'Kembali 5 menit lagi · Geser/komen motor yang dicari ya!',
    'Lagi cek stok unit dulu · Chat WA via link di bio'
  ];

  var CLIPS = {
    welcome_1: { id: 'welcome_1', label: 'Sambutan 1', group: 'welcome' },
    welcome_2: { id: 'welcome_2', label: 'Sambutan 2', group: 'welcome' },
    idle_1: { id: 'idle_1', label: 'Sapaan Live', group: 'engage' },
    engage_shy: { id: 'engage_shy', label: 'Ajak Chat WA', group: 'engage' },
    engage_harian: { id: 'engage_harian', label: 'Tanya Kebutuhan', group: 'engage' },
    keep_watching: { id: 'keep_watching', label: 'Jangan Scroll Dulu', group: 'engage' },
    idle_2: { id: 'idle_2', label: 'Syarat & Proses', group: 'faq' },
    faq_slik: { id: 'faq_slik', label: 'Info SLIK & Survei', group: 'faq' },
    faq_area: { id: 'faq_area', label: 'Area & Free Ongkir', group: 'faq' },
    stnk_bpkb: { id: 'stnk_bpkb', label: 'Surat STNK & BPKB', group: 'faq' },
    garansi_servis: { id: 'garansi_servis', label: 'Garansi & AHASS', group: 'faq' },
    cash_credit: { id: 'cash_credit', label: 'Cash vs Kredit', group: 'faq' },
    promo_dp: { id: 'promo_dp', label: 'Promo & DP Ringan', group: 'sales' },
    objection_mahal: { id: 'objection_mahal', label: 'Atur Budget Cicilan', group: 'sales' },
    indent_why: { id: 'indent_why', label: 'Kenapa Stylo Inden', group: 'spot' },
    stylo: { id: 'stylo', label: 'Info Stylo 160', group: 'spot' },
    spot_beat_scoopy: { id: 'spot_beat_scoopy', label: 'Info BeAT & Scoopy', group: 'spot' },
    spot_genio_vario125: { id: 'spot_genio_vario125', label: 'Info Genio & Vario 125', group: 'spot' },
    spot_pcx_vario: { id: 'spot_pcx_vario', label: 'Info Vario 160 & PCX', group: 'spot' },
    spot_adv_sport: { id: 'spot_adv_sport', label: 'Info ADV & Sport', group: 'spot' },
    closing: { id: 'closing', label: 'Tukar Tambah & Bonus', group: 'closing' },
    dealer_trust: { id: 'dealer_trust', label: 'Daya Motor Cibiru', group: 'closing' },
    reply_greet: { id: 'reply_greet', label: 'Balas Sapaan', group: 'reply' },
    reply_sim: { id: 'reply_sim', label: 'Balas Simulasi', group: 'reply' },
    funnel_save_wa: { id: 'funnel_save_wa', label: 'Simpan WA di Bio', group: 'funnel' },
    funnel_hitung_privasi: { id: 'funnel_hitung_privasi', label: 'Konsul Privat WA', group: 'funnel' },
    funnel_unit_terbatas: { id: 'funnel_unit_terbatas', label: 'Stok Warna Terbatas', group: 'funnel' },
    funnel_konsul_gratis: { id: 'funnel_konsul_gratis', label: 'Konsul Gratis WA', group: 'funnel' },
    funnel_cek_slik_wa: { id: 'funnel_cek_slik_wa', label: 'Cek SLIK via WA', group: 'funnel' },
    funnel_antar_rumah: { id: 'funnel_antar_rumah', label: 'Antar ke Rumah', group: 'funnel' },
    funnel_keluarga: { id: 'funnel_keluarga', label: 'Diskusi Keluarga', group: 'funnel' },
    funnel_repeat_cta: { id: 'funnel_repeat_cta', label: 'CTA Link Bio', group: 'funnel' }
  };

  var WELCOME_ORDER = ['welcome_1', 'welcome_2'];
  var IDLE_POOL = [
    'idle_1', 'engage_shy', 'engage_harian', 'keep_watching',
    'idle_2', 'faq_slik', 'faq_area', 'stnk_bpkb', 'garansi_servis', 'cash_credit',
    'promo_dp', 'objection_mahal', 'indent_why', 'stylo',
    'spot_beat_scoopy', 'spot_genio_vario125', 'spot_pcx_vario', 'spot_adv_sport',
    'closing', 'dealer_trust',
    'funnel_save_wa', 'funnel_hitung_privasi', 'funnel_unit_terbatas', 'funnel_konsul_gratis',
    'funnel_cek_slik_wa', 'funnel_antar_rumah', 'funnel_keluarga', 'funnel_repeat_cta'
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
    spot_adv_sport: ['spot_pcx_vario', 'keep_watching'],
    funnel_save_wa: ['funnel_repeat_cta', 'dealer_trust'],
    funnel_hitung_privasi: ['funnel_konsul_gratis', 'engage_shy'],
    funnel_unit_terbatas: ['funnel_save_wa', 'funnel_repeat_cta'],
    funnel_konsul_gratis: ['funnel_hitung_privasi', 'objection_mahal'],
    funnel_cek_slik_wa: ['faq_slik', 'idle_2'],
    funnel_antar_rumah: ['faq_area', 'dealer_trust'],
    funnel_keluarga: ['funnel_konsul_gratis', 'funnel_save_wa'],
    funnel_repeat_cta: ['funnel_save_wa', 'funnel_unit_terbatas']
  };

  var pref = loadPref();
  var bannerEl = null;
  var lastWelcomeIdx = -1;
  var lastClipId = '';
  var lastObservedMotor = '';
  var lastSpokenAt = {};
  loadAfkHistory();
  var deck = [];
  var HIST_KEY = 'honda-afk-history-v1';
  var recentClips = [];
  var hasWelcomedSession = false;
  var wakeLockSentinel = null;
  function loadAfkHistory() {
    try {
      var raw = localStorage.getItem(HIST_KEY);
      if (!raw) return;
      var h = JSON.parse(raw);
      if (Array.isArray(h.recent)) recentClips = h.recent.slice(-10);
      if (h.lastSpoken && typeof h.lastSpoken === 'object') {
        var now = Date.now();
        Object.keys(h.lastSpoken).forEach(function (k) {
          if (now - Number(h.lastSpoken[k]) < 1800000) lastSpokenAt[k] = Number(h.lastSpoken[k]);
        });
      }
    } catch (e) {}
  }
  function saveAfkHistory(id) {
    if (id) {
      recentClips = recentClips.filter(function (c) { return c !== id; });
      recentClips.push(id);
      if (recentClips.length > 10) recentClips = recentClips.slice(-10);
    }
    try { localStorage.setItem(HIST_KEY, JSON.stringify({ recent: recentClips, lastSpoken: lastSpokenAt })); } catch (e) {}
  }
  function requestWakeLock() {
    if (!('wakeLock' in navigator) || !pref.enabled) return;
    try {
      navigator.wakeLock.request('screen').then(function (s) {
        wakeLockSentinel = s;
        s.addEventListener('release', function () { wakeLockSentinel = null; });
      }).catch(function () {});
    } catch (e) {}
  }
  function releaseWakeLock() {
    if (wakeLockSentinel) { try { wakeLockSentinel.release(); } catch (e) {} wakeLockSentinel = null; }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && pref.enabled && !wakeLockSentinel) requestWakeLock();
  });
  var pendingReplyClip = null;
  var pendingScreenClip = null;
  var replyLockUntil = 0;
  var activeIsReply = false;
  var nextLoopTimer = null;
  var interruptTimer = null;
  var micWatchTimer = null;
  var bannerRestoreTimer = null;
  var motorObs = null;
  var dynamicSpeakTimer = null;
  var dynamicWatchdog = null;
  var lastUserReplyAt = {};
  var isSpeaking = false;
  var lastStatus = 'Siap · Zephyr Bandung (32 klip)';

  var audioCtx = null;
  var audioUnlocked = false;
  var activeSource = null;
  var activeGain = null;
  var decodedCache = {};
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

  function motorToSpotlightClip(motorName) {
    var m = String(motorName || '').toLowerCase();
    if (/stylo/.test(m)) return 'stylo';
    if (/beat|scoopy/.test(m)) return 'spot_beat_scoopy';
    if (/genio|vario 125/.test(m)) return 'spot_genio_vario125';
    if (/vario|pcx/.test(m)) return 'spot_pcx_vario';
    if (/adv|cbr|cb150|crf|sonic|gtr/.test(m)) return 'spot_adv_sport';
    return '';
  }

  function clipMatchesScreenMotor(clipId, motorName) {
    var m = String(motorName || '').toLowerCase();
    if (clipId === 'stylo' || clipId === 'indent_why') return /stylo/.test(m);
    if (clipId === 'spot_beat_scoopy') return /beat|scoopy/.test(m);
    if (clipId === 'spot_genio_vario125') return /genio|vario\s*125/.test(m);
    if (clipId === 'spot_pcx_vario') return /vario\s*160|pcx/.test(m);
    if (clipId === 'spot_adv_sport') return /adv|cbr|cb150|crf|sonic|gtr/.test(m);
    return true; // klip umum/netral selalu cocok dengan motor apa saja di layar
  }

  function pickNextClip() {
    if (pendingReplyClip) {
      var rId = pendingReplyClip;
      pendingReplyClip = null;
      return { id: rId, isReply: true };
    }
    if (pendingScreenClip) {
      var sId = pendingScreenClip;
      pendingScreenClip = null;
      var sIdx = deck.indexOf(sId);
      if (sIdx !== -1) deck.splice(sIdx, 1);
      return { id: sId, isReply: false };
    }
    if (!deck.length) shuffleDeck();
    var snapNow = readLiveSnapshot();
    var currentMotor = (snapNow && snapNow.motor) || '';
    for (var i = 0; i < deck.length; i++) {
      var cand = deck[i];
      if (clipMatchesScreenMotor(cand, currentMotor)) {
        deck.splice(i, 1);
        return { id: cand, isReply: false };
      }
    }
    shuffleDeck();
    for (var j = 0; j < deck.length; j++) {
      if (clipMatchesScreenMotor(deck[j], currentMotor)) {
        var picked = deck.splice(j, 1)[0];
        return { id: picked, isReply: false };
      }
    }
    return { id: 'promo_dp', isReply: false };
  }

  function chooseWithCooldown(preferredId) {
    var now = Date.now();
    var cooldownMs = 240000;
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
    return preferredId;
  }

  function clearTimers() {
    if (nextLoopTimer) { clearTimeout(nextLoopTimer); nextLoopTimer = null; }
    if (interruptTimer) { clearTimeout(interruptTimer); interruptTimer = null; }
  }

  function scheduleNextInteraction(delayMs) {
    if (nextLoopTimer) { clearTimeout(nextLoopTimer); nextLoopTimer = null; }
    if (!pref.enabled || !pref.tts) return;
    if (window.__hondaVoiceListening) {
      nextLoopTimer = setTimeout(function () { scheduleNextInteraction(1200); }, 1200);
      return;
    }
    // Jeda napas natural (3.8–6.2 dtk) agar tidak sibuk ngomong terus; balasan komentar tetap cepat (0.25 dtk)
    var wait = typeof delayMs === 'number'
      ? delayMs
      : (pendingReplyClip ? 250 : (3800 + Math.floor(Math.random() * 2400)));

    nextLoopTimer = setTimeout(function () {
      nextLoopTimer = null;
      if (!pref.enabled || !pref.tts || isSpeaking) return;
      if (window.__hondaVoiceListening) {
        scheduleNextInteraction(1200);
        return;
      }
      if (document.hidden) {
        scheduleNextInteraction(2500);
        return;
      }
      var next = pickNextClip();
      if (next.isReply && window.HondaSoundFX && window.HondaSoundFX.play) {
        try { window.HondaSoundFX.play('info'); } catch (e) {}
      }
      playClip(next.id, next.isReply);
    }, wait);
  }

  function onClipFinished(clip) {
    var wasReply = activeIsReply;
    setSpeakingUI(false);
    activeIsReply = false;
    emitStatus('Selesai · ' + (clip ? clip.label : 'Zephyr Bandung'));
    if (pref.enabled && pref.tts) scheduleNextInteraction(wasReply ? 4500 : undefined);
  }

  function stopCurrentPlayback(fadeMs) {
    playToken++;
    clearTimers();
    var src = activeSource;
    var gain = activeGain;
    activeSource = null;
    activeGain = null;
    if (src) {
      try { src.onended = null; } catch (e) {}
      if (fadeMs && gain && audioCtx && audioCtx.state === 'running') {
        try {
          var now = audioCtx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000);
          setTimeout(function () {
            try { src.stop(0); } catch (e) {}
          }, fadeMs + 25);
        } catch (e) {
          try { src.stop(0); } catch (e2) {}
        }
      } else {
        try { src.stop(0); } catch (e) {}
      }
    }
  }

  var masterBusInput = null;
  function getCleanMasterBus(ctx) {
    if (!ctx) return null;
    if (masterBusInput && masterBusInput.context === ctx) return masterBusInput;
    try {
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 85;
      hp.Q.value = 0.7;

      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 11500;
      lp.Q.value = 0.7;

      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      var out = ctx.createGain();
      out.gain.value = 0.80;

      hp.connect(lp);
      lp.connect(comp);
      comp.connect(out);
      out.connect(ctx.destination);
      masterBusInput = hp;
      return hp;
    } catch (e) {
      return ctx.destination;
    }
  }

  function startDecodedBuffer(buf, clip, token, isReply) {
    if (token !== playToken) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {}
      }
      var gain = ctx.createGain();
      var nowT = ctx.currentTime || 0;
      gain.gain.setValueAtTime(0.001, nowT);
      gain.gain.linearRampToValueAtTime(0.88, nowT + 0.018);
      gain.connect(getCleanMasterBus(ctx) || ctx.destination);

      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(gain);

      activeSource = src;
      activeGain = gain;
      activeIsReply = !!isReply;
      if (isReply) replyLockUntil = Date.now() + 4500;

      src.onended = function () {
        if (activeSource === src) { activeSource = null; activeGain = null; }
        if (token === playToken) onClipFinished(clip);
      };
      src.start(0);
      emitTtsState(ttsState.online, 'clip:zephyr', ttsState.mode);
      setSpeakingUI(true);
      emitStatus((isReply ? 'Membalas · ' : 'Berbicara · ') + clip.label);
    } catch (err) {
      setSpeakingUI(false);
      emitStatus('Gagal memutar · ' + clip.label);
    }
  }

  function playClip(clipId, isReply) {
    var clip = CLIPS[clipId];
    if (!clip) {
      emitStatus('Klip tidak ditemukan: ' + clipId);
      return false;
    }
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — Suara dijeda');
      return false;
    }

    stopCurrentPlayback(0);
    var token = playToken;
    currentClip = clip;
    lastClipId = clip.id;
    lastSpokenAt[clip.id] = Date.now();
    saveAfkHistory(clip.id);
    syncStickman(clip);
    spotlightForClip(clip.id);
    emitStatus((isReply ? 'Membalas · ' : 'Memutar · ') + clip.label);

    var b64 = (window.HONDA_AFK_AUDIO_PACK && window.HONDA_AFK_AUDIO_PACK[clip.id]) || '';
    var ctx = b64 ? getAudioCtx() : null;

    if (b64 && ctx && typeof ctx.decodeAudioData === 'function') {
      if (decodedCache[clip.id]) {
        startDecodedBuffer(decodedCache[clip.id], clip, token, isReply);
      } else {
        try {
          var arrBuf = base64ToArrayBuffer(b64);
          ctx.decodeAudioData(arrBuf, function (decoded) {
            decodedCache[clip.id] = decoded;
            startDecodedBuffer(decoded, clip, token, isReply);
          }, function () {
            if (token === playToken) {
              setSpeakingUI(false);
              emitStatus('Gagal decode · ' + clip.label);
            }
          });
        } catch (err) {
          setSpeakingUI(false);
          emitStatus('Error Audio: ' + (err && err.message ? err.message : 'unknown'));
        }
      }
    } else {
      setSpeakingUI(false);
      emitStatus('Audio pack belum siap');
    }
    return true;
  }

  // Respon komentar prioritas tinggi: fade-out klip idle (180ms) lalu langsung balas (~220ms)
  function respondToCommentNow(preferredId, reasonLabel, userName) {
    if (!pref.enabled || !pref.tts) return;
    var chosen = chooseWithCooldown(preferredId);
    var who = userName ? ('@' + String(userName).replace(/^@/, '') + ' · ') : '';
    flashBannerText(who + reasonLabel, 4800);
    if (window.StickmanBuddy && typeof window.StickmanBuddy.react === 'function') {
      try { window.StickmanBuddy.react('clap', (userName ? '@' + String(userName).replace(/^@/, '').slice(0, 12) : 'Respon!'), 'footer', false); } catch (e) {}
    }

    var canInterrupt = isSpeaking && !activeIsReply;
    if (canInterrupt) {
      pendingReplyClip = null;
      stopCurrentPlayback(180);
      setSpeakingUI(false);
      interruptTimer = setTimeout(function () {
        interruptTimer = null;
        if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return;
        if (window.HondaSoundFX && window.HondaSoundFX.play) {
          try { window.HondaSoundFX.play('info'); } catch (e) {}
        }
        playClip(chosen, true);
      }, 220);
    } else if (!isSpeaking) {
      pendingReplyClip = chosen;
      scheduleNextInteraction(220);
    } else {
      // Sedang membalas komentar lain -> antre rapi agar tidak saling memotong
      pendingReplyClip = chosen;
    }
  }


  var spotlightTimers = [];
  var activeSpotlightEl = null;

  function clearSpotlightTimers() {
    while (spotlightTimers.length) clearTimeout(spotlightTimers.pop());
  }

  function clearSpotlight() {
    clearSpotlightTimers();
    if (activeSpotlightEl) {
      activeSpotlightEl.classList.remove('afk-spotlight-focus');
      activeSpotlightEl = null;
    }
    var stuck = document.querySelectorAll('.afk-spotlight-focus');
    for (var i = 0; i < stuck.length; i++) stuck[i].classList.remove('afk-spotlight-focus');
  }

  function resolveSpotlightTarget(kind) {
    if (kind === 'motor') return document.getElementById('openPicker');
    if (kind === 'dp') {
      var dpVal = document.getElementById('dpValue');
      return (dpVal && dpVal.closest) ? dpVal.closest('.card') : dpVal;
    }
    if (kind === 'cicilan') return document.getElementById('resultCard');
    return null;
  }

  function highlightSection(kind) {
    if (!pref.enabled) return false;
    var el = resolveSpotlightTarget(kind);
    if (activeSpotlightEl && activeSpotlightEl !== el) {
      activeSpotlightEl.classList.remove('afk-spotlight-focus');
    }
    if (el) {
      el.classList.add('afk-spotlight-focus');
      activeSpotlightEl = el;
      return true;
    }
    activeSpotlightEl = null;
    return false;
  }

  function runSpotlightTour(steps) {
    clearSpotlightTimers();
    if (!Array.isArray(steps) || !steps.length) return;
    steps.forEach(function (st) {
      var t = setTimeout(function () {
        if (!pref.enabled) return;
        if (st.kind) highlightSection(st.kind);
        else clearSpotlight();
      }, st.atMs || 0);
      spotlightTimers.push(t);
    });
  }

  function spotlightForClip(clipId) {
    if (!clipId) return;
    var snap = readLiveSnapshot();
    var motorOnScreen = (snap && snap.motor) || '';
    if (/^(stylo|indent_why|spot_)/.test(clipId)) {
      // Hanya highlight kartu motor JIKA tipe di layar benar-benar cocok dengan klip!
      if (clipMatchesScreenMotor(clipId, motorOnScreen)) {
        runSpotlightTour([{ kind: 'motor', atMs: 120 }, { kind: null, atMs: 5200 }]);
      } else {
        clearSpotlight();
      }
    } else if (/^(promo_dp|objection_mahal|idle_2|funnel_hitung_privasi|funnel_cek_slik_wa|faq_slik)/.test(clipId)) {
      runSpotlightTour([{ kind: 'dp', atMs: 120 }, { kind: 'cicilan', atMs: 2800 }, { kind: null, atMs: 6200 }]);
    } else if (/^(cash_credit|reply_sim|closing|funnel_keluarga|funnel_unit_terbatas)/.test(clipId)) {
      runSpotlightTour([{ kind: 'cicilan', atMs: 120 }, { kind: null, atMs: 5200 }]);
    } else if (/^(funnel_save_wa|funnel_repeat_cta|funnel_konsul_gratis|dealer_trust)/.test(clipId)) {
      runSpotlightTour([{ kind: 'cicilan', atMs: 150 }, { kind: null, atMs: 4200 }]);
    } else {
      clearSpotlight();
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
      '@keyframes afkPulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.28); opacity: 0.55; } }',
      '@keyframes afkSpeakPulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.42); opacity: 0.72; } }',
      '#honda-afk-banner .afk-text { overflow: hidden; text-overflow: ellipsis; }',
      '#honda-afk-banner .afk-tap { font-size: 9.5px; opacity: 0.65; font-weight: 600; flex-shrink: 0; }',
      'body.has-picker-open #honda-afk-banner, body.has-settings-open #honda-afk-banner { display: none !important; }',
      '#honda-dynamic-island-host.afk-di-pressing { transform: scale(0.90) !important; border-color: rgba(255,159,10,0.85) !important; box-shadow: 0 0 14px rgba(255,159,10,0.55) !important; }',
      '#honda-dynamic-island-host.afk-di-speaking { border-color: rgba(52,199,89,0.72) !important; box-shadow: 0 0 14px rgba(52,199,89,0.38) !important; transition: border-color 0.25s ease, box-shadow 0.25s ease; }',
      'body.afk-is-on #honda-dynamic-island-host { border-color: rgba(255,159,10,0.55); }',
      '.afk-spotlight-focus { position: relative; z-index: 25 !important; transform: scale(1.028) !important; box-shadow: 0 0 0 2.5px rgba(255,196,46,0.94), 0 12px 30px rgba(230,0,18,0.28) !important; transition: transform 0.32s cubic-bezier(0.22,1,0.36,1), box-shadow 0.32s ease !important; }',
      '#resultCard.afk-spotlight-focus { box-shadow: 0 0 0 2.5px rgba(255,214,10,0.96), 0 14px 34px rgba(230,0,18,0.36) !important; }',
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  #honda-afk-banner { top: calc(clamp(52px, 7.6dvh, 74px) - 34px + env(safe-area-inset-top)); font-size: 10.5px; padding: 5px 11px; }',
      '  body.has-ps-deck #honda-afk-banner { top: calc(env(safe-area-inset-top, 0px) + 8px) !important; bottom: auto !important; max-width: calc(100vw - 24px) !important; font-size: 10px !important; padding: 4px 12px !important; z-index: 2147483630 !important; }',
      '  body.has-ps-deck:has(#honda-ios-chat-toast.is-visible) #honda-afk-banner { opacity: 0 !important; pointer-events: none !important; }',
      '}',
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  #honda-afk-banner { top: 6px; font-size: 10.5px; padding: 4px 12px; }',
      '  body.has-ps-landscape #honda-afk-banner { top: 15px !important; height: 28px !important; box-sizing: border-box !important; left: calc(max(54px, calc(env(safe-area-inset-left) + 12px)) + 48px) !important; right: auto !important; transform: translate3d(0, 0, 0) scale(1) !important; max-width: min(290px, calc(100vw - clamp(276px, 37vw, 355px) - 206px)) !important; font-size: 10px !important; padding: 0 11px !important; }',
      '  body.has-ps-landscape #honda-afk-banner:not(.is-on) { transform: translate3d(0, -6px, 0) scale(0.96) !important; }',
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
    }, durationMs || 6000);
  }

  var hostPulseTimer = null;
  function syncCoHostVisuals(on) {
    var di = document.getElementById('honda-dynamic-island-host');
    if (document.body) {
      document.body.classList.toggle('afk-is-on', !!pref.enabled);
      document.body.classList.toggle('afk-is-speaking', !!on);
    }
    if (di) di.classList.toggle('afk-di-speaking', !!on);
  }
  function setSpeakingUI(on) {
    isSpeaking = !!on;
    if (bannerEl) bannerEl.classList.toggle('is-speaking', isSpeaking);
    syncCoHostVisuals(isSpeaking);
    if (hostPulseTimer) { clearInterval(hostPulseTimer); hostPulseTimer = null; }
    if (on) {
      if (typeof window.triggerHondaAssistant === 'function') {
        try { window.triggerHondaAssistant('happy', 2200); } catch (e) {}
      }
      hostPulseTimer = setInterval(function () {
        if (!isSpeaking || !pref.enabled) {
          clearInterval(hostPulseTimer); hostPulseTimer = null;
          return;
        }
        if (typeof window.triggerHondaAssistant === 'function') {
          try { window.triggerHondaAssistant('happy', 1600); } catch (e) {}
        }
      }, 3200);
    }
  }

  var COHOST_CHOREO = {
    welcome_1:          ['salute',    'Wilujeng sumping!'],
    welcome_2:          ['clap',      'Aku temenin dulu!'],
    idle_1:             ['megaphone', 'Komen motornya!'],
    engage_shy:         ['selfie',    'Chat WA di bio!'],
    engage_harian:      ['coffee',    'Buat kerja/kuliah?'],
    keep_watching:      ['megaphone', 'Jangan scroll dulu!'],
    idle_2:             ['laptop',    'Cukup KTP & KK!'],
    faq_slik:           ['laptop',    'Cek SLIK & survei'],
    faq_area:           ['salute',    'Free ongkir BDG!'],
    stnk_bpkb:          ['salute',    'STNK/BPKB resmi'],
    garansi_servis:     ['cheer',     'Garansi & AHASS'],
    cash_credit:        ['laptop',    'Cash / kredit oke!'],
    promo_dp:           ['megaphone', 'Cek DP di layar!'],
    objection_mahal:    ['coffee',    'Atur sesuai budget'],
    indent_why:         ['selfie',    'Stylo favorit bgt!'],
    stylo:              ['scooter',   'Inden 3–7 mgg!'],
    spot_beat_scoopy:   ['scooter',   'Irit & lincah!'],
    spot_genio_vario125:['scooter',   'Stylish harian!'],
    spot_pcx_vario:     ['scooter',   'Lega & bertenaga!'],
    spot_adv_sport:     ['scooter',   'Siap tanjakan!'],
    closing:            ['cheer',     'Bonus lengkap!'],
    dealer_trust:       ['salute',    'Daya Motor Cibiru'],
    reply_greet:        ['clap',      'Halo Kak! Euy!'],
    reply_sim:             ['clap',      'Sudah dihitung!'],
    funnel_save_wa:        ['selfie',    'Save WA di bio!'],
    funnel_hitung_privasi: ['coffee',    'Privasi aman di WA'],
    funnel_unit_terbatas:  ['megaphone', 'Warna favorit cepat'],
    funnel_konsul_gratis:  ['salute',    'Tanya gratis WA!'],
    funnel_cek_slik_wa:    ['laptop',    'Cek SLIK via WA'],
    funnel_antar_rumah:    ['scooter',   'Diantar ke rumah!'],
    funnel_keluarga:       ['coffee',    'Minta rincian WA'],
    funnel_repeat_cta:     ['cheer',     'Tap link di bio!']
  };
  function syncStickman(clip, customMsg) {
    if (!window.StickmanBuddy || typeof window.StickmanBuddy.react !== 'function') return;
    var pair = (clip && COHOST_CHOREO[clip.id]) || ['megaphone', 'Cek link di bio!'];
    var action = pair[0];
    var msg = customMsg || pair[1];
    try { window.StickmanBuddy.react(action, msg, 'footer', false); } catch (e) {}
  }

  function readLiveSnapshot() {
    var t = window.__hondaTargetSim;
    if (t && t.motor && (Date.now() - (t.at || 0) < 4000)) {
      return {
        motor: t.motor,
        dp: t.isCash ? '' : String(t.dp || ''),
        cicilan: t.isCash ? '' : String(t.cicilan || ''),
        tenor: String(t.tenor || ''),
        isStylo: /stylo/i.test(t.motor)
      };
    }
    var nameEl = document.getElementById('motorName') || document.querySelector('.picker-name');
    var dpEl = document.getElementById('dpValue');
    var resEl = document.getElementById('resultValue');
    var activeChip = document.querySelector('.tenor-chip.is-active');
    var motor = nameEl ? (nameEl.textContent || '').trim() : '';
    return {
      motor: motor,
      dp: dpEl ? (dpEl.textContent || '').trim() : '',
      cicilan: resEl ? (resEl.textContent || '').replace(/\s*\/bln/i, '').trim() : '',
      tenor: activeChip ? ((activeChip.textContent || '').match(/\d+/) || [''])[0] : '',
      isStylo: /stylo/i.test(motor)
    };
  }


  function humanizeRpShort(str) {
    if (!str) return '';
    var num = parseInt(String(str).replace(/[^\d]/g, ''), 10);
    if (!num || !isFinite(num)) return '';
    if (num >= 1000000) {
      var jt = Math.round((num / 1000000) * 10) / 10;
      var w = Math.floor(jt);
      var f = Math.round((jt - w) * 10);
      if (f === 0) return w + ' juta';
      if (f === 5 && w >= 1) return w + ' setengah juta';
      return w + ' koma ' + f + ' juta';
    }
    if (num >= 1000) return Math.round(num / 1000) + ' ribu';
    return String(num);
  }

  function pronounceMotor(name) {
    return String(name || '')
      .replace(/\bNew\b/gi, '')
      .replace(/\bAll\b/gi, '')
      .replace(/\bBeAT\b/gi, 'Bit')
      .replace(/\bScoopy\b/gi, 'Skupi')
      .replace(/\bPCX\b/gi, 'Pi Si Eks')
      .replace(/\bStylo\b/gi, 'Stailo')
      .replace(/\bADV\b/gi, 'Ey Di Vi')
      .replace(/\bCBR\b/gi, 'Ce Be Er')
      .replace(/\bCB150X\b/gi, 'Ce Be seratus lima puluh eks')
      .replace(/\bCB150R\b/gi, 'Ce Be seratus lima puluh er')
      .replace(/\bCRF\b/gi, 'Ce Er Ef')
      .replace(/\bCBS-?ISS\b/gi, 'si bi es i es es')
      .replace(/\bCBS\b/gi, 'si bi es')
      .replace(/\bABS\b/gi, 'a be es')
      .replace(/\bISS\b/gi, 'i es es')
      .replace(/\bDeluxe\b/gi, 'Delaks')
      .replace(/\bStreet\b/gi, 'Strit')
      .replace(/\bRoadSync\b/gi, 'Rodsing')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatTenorShort(tenor) {
    var n = parseInt(String(tenor || '').replace(/[^\d]/g, ''), 10);
    if (!n) return '';
    if (n >= 12 && n % 12 === 0) return (n / 12) + ' tahun';
    return n + ' bulan';
  }

  var simReplyCounter = 0;
  var infoReplyCounter = 0;

  function buildDynamicSimReply(detail, snap) {
    var motorRaw = (detail && detail.motorName) || (snap && snap.motor) || 'Honda';
    var motorSpoken = pronounceMotor(motorRaw);
    var rawUser = String((detail && detail.user) || '').replace(/^@/, '').trim();
    var isGenericUser = !rawUser || /^(suara|penonton|tester|anon|_anon)$/i.test(rawUser);
    var who = isGenericUser ? 'Kak' : ('Kak ' + rawUser.slice(0, 14));
    var intent = (detail && detail.intent) || {};
    var isCash = !!intent.isCash;
    var isCarryover = !!intent.contextCarryover;
    var isStylo = /stylo/i.test(motorRaw);

    var domMotor = (snap && snap.motor) ? snap.motor.toLowerCase() : '';
    var reqMotor = String((detail && detail.motorName) || '').toLowerCase();
    var domMatches = !reqMotor || !domMotor || domMotor.indexOf(reqMotor.split(' ')[0]) !== -1 || reqMotor.indexOf(domMotor.split(' ')[0]) !== -1;

    var dpStr = (domMatches && snap && snap.dp) ? humanizeRpShort(snap.dp) : ((typeof intent.dp === 'number' && intent.dp > 0) ? humanizeRpShort(intent.dp) : '');
    var cicilStr = (domMatches && snap && snap.cicilan) ? humanizeRpShort(snap.cicilan) : ((typeof intent.cicilan === 'number' && intent.cicilan > 0) ? humanizeRpShort(intent.cicilan) : '');
    var tenorStr = (domMatches && snap && snap.tenor) ? formatTenorShort(snap.tenor) : (intent.tenor ? formatTenorShort(intent.tenor) : '');
    var mention = isGenericUser ? ' ya' : (' ya Kak ' + rawUser.slice(0, 14));

    var idx = simReplyCounter++;

    var promoSt = null;
    try {
      if (typeof window.__getHondaPromoState === 'function') promoSt = window.__getHondaPromoState();
    } catch (e) {}
    var isPromoActive = !!(promoSt && promoSt.active);
    var priceNote = isPromoActive
      ? ' Promo sudah termasuk di layar ya.'
      : ' Harga ini masih harga sistem, belum termasuk potongan ya.';
    var ctaNote = ' Untuk lebih jelasnya, klik link di bio!';

    if (isCash) {
      var cashTemplates = isStylo ? [
        'Siap ' + who + ', ' + motorSpoken + ' cash di layar ya. Stailo inden 3 sampai 7 minggu.' + priceNote + ctaNote,
        'Oke ' + who + ', harga cash ' + motorSpoken + ' udah tampil. Stailo inden 3 sampai 7 minggu.' + priceNote + ctaNote
      ] : [
        'Siap ' + who + ', ' + motorSpoken + ' cash di layar ya.' + priceNote + ctaNote,
        'Oke ' + who + ', harga cash ' + motorSpoken + ' udah tampil.' + priceNote + ctaNote
      ];
      return {
        text: cashTemplates[idx % cashTemplates.length],
        banner: motorRaw + ' · CASH',
        shortBubble: 'CASH di layar!'
      };
    }

    var core = motorSpoken +
      (dpStr ? ', DP ' + dpStr : '') +
      (cicilStr ? ', cicilan ' + cicilStr + ' per bulan' : '') +
      (tenorStr ? ', tenor ' + tenorStr : '');
    var styloShort = isStylo ? ' Inden 3 sampai 7 minggu.' : '';

    var templates;
    if (isCarryover && tenorStr) {
      templates = [
        'Oke ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote,
        'Udah diubah nih ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote
      ];
    } else if (isCarryover && dpStr) {
      templates = [
        'Siap ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote,
        'Jadi segini ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote
      ];
    } else {
      templates = [
        'Oke ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote,
        'Siap ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote,
        'Nih ' + who + ', ' + core + '.' + styloShort + priceNote + ctaNote
      ];
    }

    var bubble = (cicilStr ? cicilStr + '/bln' : 'Cek layar!') + (tenorStr ? ' · ' + tenorStr : '');
    var banner = motorRaw + (dpStr ? ' · DP ' + dpStr : '') + (cicilStr ? ' · ' + cicilStr + '/bln' : '');
    return {
      text: templates[idx % templates.length],
      banner: banner,
      shortBubble: bubble.slice(0, 22)
    };
  }

  // Jawaban kontekstual mendalam untuk pertanyaan bebas / kebijakan khusus di live
  function buildContextualFaqReply(detail) {
    var comment = String((detail && detail.comment) || '').toLowerCase();
    var rawFaqU = String((detail && detail.user) || '').replace(/^@/, '').trim();
    var isGenFaqU = !rawFaqU || /^(suara|penonton|tester|anon|_anon)$/i.test(rawFaqU);
    var who = isGenFaqU ? 'Kak, ' : ('Kak ' + rawFaqU.slice(0, 14) + ', ');
    var idx = infoReplyCounter++;

    if (detail && detail.topic === 'stok' || /\b(stok|stock|ready|redi|redy|ada\s*(ga+|gak|nggak|engga|teu|unit)|kosong)\b/.test(comment)) {
      var mName = String((detail && detail.motorName) || '').trim();
      var mSpoken = mName ? pronounceMotor(mName) : '';
      if (/stylo/i.test(mName) || /stylo/i.test(comment)) {
        return {
          text: 'Siap ' + who + 'Stailo 160 lagi inden 3 sampai 7 minggu ya. Cek antrean di bio!',
          banner: 'Stok Stylo · Inden 3–7 Mgg',
          shortBubble: 'Stylo inden 3–7 mgg!'
        };
      }
      var unitLabel = mSpoken ? ('unit ' + mSpoken) : 'unit yang dicari';
      return {
        text: 'Siap ' + who + unitLabel + ' rata-rata ready. Cek warna di link bio ya!',
        banner: mName ? ('Cek Stok · ' + mName) : 'Cek Stok Unit',
        shortBubble: 'Cek stok di bio!'
      };
    }

    if (/warna|color|pilihan|cat/.test(comment)) {
      var arr = [
        who + 'pilihan warna terbaru tiap tipe bisa beda-beda tergantung stok dealer ya. Klik link di bio biar dicekin warna ready hari ini lewat WhatsApp!',
        'Siap ' + who + 'soal ketersediaan warna paling pas langsung dicek admin di link bio ya, nanti difotoin unit yang ready!'
      ];
      return { text: arr[idx % arr.length], banner: 'Cek Stok Warna', shortBubble: 'Cek warna di bio!' };
    }
    if (/dp\s*0|tanpa\s*dp|nol|gratis\s*dp/.test(comment)) {
      return {
        text: 'Siap ' + who + 'buat simulasi DP paling ringan, ketentuannya mengikuti hasil cek Slik dan promo aktif bulan ini ya. Langsung chat WhatsApp di link bio biar dicekin opsi paling pas!',
        banner: 'Info DP Ringan',
        shortBubble: 'Cek promo di bio!'
      };
    }
    if (/\b(0\s*dp|dp\s*0|tanpa\s*dp|dp\s*nol|nol\s*dp)\b/.test(comment)) {
      return {
        text: 'Mohon maaf ' + who + 'belum ada DP 0% ya. DP minimal mulai 15% dari OTR sesuai ketentuan leasing resmi.',
        banner: 'DP Min 15%',
        shortBubble: 'DP min 15%!'
      };
    }
    if (/\b(warna|color|burgundy|bergundy|merah|hitam|putih|biru|matte|doff)\b/.test(comment)) {
      var mW = String((detail && detail.motorName) || '').trim();
      return {
        text: 'Siap ' + who + 'pilihan warna ' + (mW ? pronounceMotor(mW) : 'unit Honda') + ' tersedia sesuai varian resmi. Untuk cek warna ready hari ini, langsung WA di bio ya!',
        banner: 'Info Warna',
        shortBubble: 'Cek warna di WA!'
      };
    }
    if (/\b(fitur|spesifikasi|spek|smartkey|keyless|abs|cbs|roadsync|bagasi|irit|cc)\b/.test(comment)) {
      var mF = String((detail && detail.motorName) || '').trim();
      return {
        text: 'Untuk fitur resmi ' + (mF ? pronounceMotor(mF) : 'unit ini') + ' bisa langsung dicek pada badge layar (CBS/ABS/Smartkey/RoadSync). Mau brosur lengkapnya? WA di bio ya!',
        banner: 'Info Fitur',
        shortBubble: 'Cek badge fitur!'
      };
    }
    if (/tenor|berapa\s*tahun|bulan\s*aja|maksimal|paling\s*lama/.test(comment)) {
      return {
        text: 'Oke ' + who + 'pilihan tenor bisa langsung digeser dan dipilih di layar simulasi ya, mulai dari tenor pendek sampai panjang sesuai budget. Kalau mau rekomendasi paling ringan, sok klik link di bio!',
        banner: 'Pilihan Tenor',
        shortBubble: 'Geser tenor layar!'
      };
    }
    if (/luar\s*(kota|bandung)|ktp\s*luar|domisili|beda\s*ktp|ngontrak|kos/.test(comment)) {
      return {
        text: 'Siap ' + who + 'area utama kami Jawa Barat, khususnya Bandung Kota, Kabupaten Bandung, dan Bandung Barat sudah free ongkir. Kalau luar area itu ada ketentuan khusus, langsung konsultasi santai di link bio ya!',
        banner: 'Domisili & Area',
        shortBubble: 'Cek syarat area!'
      };
    }
    if (/atas\s*nama|ortu|orang\s*tua|istri|suami|keluarga|pacar/.test(comment)) {
      return {
        text: 'Tenang ' + who + 'pengajuan atas nama anggota keluarga dalam satu ka-ka bisa dibantu dicek dulu sesuai aturan leasing ya. Tinggal tanya lewat WhatsApp di link bio aja atuh!',
        banner: 'Info Atas Nama',
        shortBubble: 'Bantu cek di WA!'
      };
    }
    if (/angsuran\s*pertama|jatuh\s*tempo|bayar\s*kapan|tgl|tanggal/.test(comment)) {
      return {
        text: 'Siap ' + who + 'jadwal angsuran pertama dan tanggal jatuh tempo akan dijelaskan transparan waktu survei dan serah terima unit ya. Detailnya boleh tanya langsung di link bio!',
        banner: 'Info Jatuh Tempo',
        shortBubble: 'Transparan di WA!'
      };
    }
    if (detail && detail.topic === 'general') {
      var genReplies = [
        'Makasih ' + who + 'mau cek cicilan? Tulis tipe dan DP ya!',
        'Siap ' + who + 'tanya tipe atau DP langsung aja komen ya!'
      ];
      return {
        text: genReplies[idx % genReplies.length],
        banner: 'Respon Komentar',
        shortBubble: 'Makasih komennya!'
      };
    }
    return null;
  }

  function pickQuickIdVoice() {
    if (typeof window.speechSynthesis === 'undefined') return null;
    var voices = window.speechSynthesis.getVoices() || [];
    var best = null, bestScore = -1;
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      var lang = (v.lang || '').toLowerCase();
      var name = (v.name || '').toLowerCase();
      if (lang.indexOf('id') !== 0 && name.indexOf('indonesia') === -1) continue;
      var s = 10;
      if (lang === 'id-id' || lang === 'id_id') s += 10;
      if (/natural|neural|wavenet|enhanced|premium/.test(name)) s += 20;
      if (/google/.test(name)) s += 12;
      if (s > bestScore) { bestScore = s; best = v; }
    }
    return best;
  }

  function cancelDynamicSpeech() {
    if (dynamicSpeakTimer) { clearTimeout(dynamicSpeakTimer); dynamicSpeakTimer = null; }
    if (dynamicWatchdog) { clearTimeout(dynamicWatchdog); dynamicWatchdog = null; }
    try { if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel(); } catch (e) {}
  }

  // Bicara jawaban singkat kontekstual; jika browser tidak mendukung TTS (mis. Brave Android),
  // otomatis jatuh ke klip studio Zephyr yang paling relevan agar tidak pernah hening.
  var LOCAL_TTS_URL = 'http://127.0.0.1:8081/tts';
  var LOCAL_TTS_HEALTH_URL = 'http://127.0.0.1:8081/health';
  var localTtsDownUntil = 0;
  var GOOGLE_TTS_SPEED = 1.18; // lebih gesit & natural seperti host live
  var ttsState = { online: false, engine: 'offline', mode: 'offline' };

  function emitTtsState(online, engine, mode) {
    ttsState = { online: !!online, engine: engine || (online ? 'google-id' : 'offline'), mode: mode || engine || 'offline' };
    try { window.dispatchEvent(new CustomEvent('honda:tts-state', { detail: Object.assign({}, ttsState) })); } catch (e) {}
  }

  function probeLocalTtsHealth() {
    if (typeof fetch !== 'function') return;
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 1500);
    fetch(LOCAL_TTS_HEALTH_URL, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) {
        clearTimeout(t);
        if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
        return r.json();
      })
      .then(function (j) {
        localTtsDownUntil = 0;
        var m = (j && j.mode) ? String(j.mode) : 'google-id';
        var eng = isSpeaking ? ttsState.engine : ('ready:' + m);
        emitTtsState(true, eng, m);
      })
      .catch(function () {
        clearTimeout(t);
        emitTtsState(false, 'offline', 'offline');
      });
  }

  function logTtsDiag(evName, detail) {
    try {
      if (window.HondaDebugLog && typeof window.HondaDebugLog.record === 'function') {
        window.HondaDebugLog.record('tts', Object.assign({ event: evName }, detail || {}));
      }
    } catch (e) {}
  }

  function tryLocalNeuralTts(text, token, replyObj, onDone, onFail) {
    if (typeof fetch !== 'function' || Date.now() < localTtsDownUntil) {
      logTtsDiag('skip_backoff', { downMsLeft: Math.max(0, localTtsDownUntil - Date.now()) });
      onFail();
      return;
    }
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var abortTimer = setTimeout(function () {
      if (ctrl) { try { ctrl.abort(); } catch (e) {} }
    }, 4500);

    var safeText = String(text || '');
    var cleaned = '';
    for (var si = 0; si < safeText.length; si++) {
      var code = safeText.charCodeAt(si);
      if (code >= 0xD800 && code <= 0xDBFF) {
        if (si + 1 < safeText.length) {
          var next = safeText.charCodeAt(si + 1);
          if (next >= 0xDC00 && next <= 0xDFFF) {
            cleaned += safeText.charAt(si) + safeText.charAt(si + 1);
            si++;
          }
        }
      } else if (code >= 0xDC00 && code <= 0xDFFF) {
        // drop lone low surrogate
      } else {
        cleaned += safeText.charAt(si);
      }
    }
    var encoded = '';
    try { encoded = encodeURIComponent(cleaned); } catch (eEnc) { encoded = encodeURIComponent(cleaned.replace(/[^\x20-\x7E]/g, ' ')); }
    var url = LOCAL_TTS_URL + '?text=' + encoded;
    fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (resp) {
        clearTimeout(abortTimer);
        if (!resp || !resp.ok) throw new Error('HTTP ' + (resp ? resp.status : 0));
        var engHdr = '';
        var ctype = '';
        try { engHdr = (resp.headers && resp.headers.get && resp.headers.get('X-TTS-Engine')) || ''; } catch (e) {}
        try { ctype = (resp.headers && resp.headers.get && resp.headers.get('Content-Type')) || 'audio/mpeg'; } catch (e) {}
        var cleanEng = engHdr.replace(/^cache:/i, '') || 'google-id';
        ttsState.lastRespEng = cleanEng;
        ttsState.lastContentType = ctype;
        emitTtsState(true, cleanEng, ttsState.mode || cleanEng);
        return resp.arrayBuffer();
      })
      .then(function (arrBuf) {
        if (token !== playToken || !pref.enabled || !pref.tts || window.__hondaVoiceListening) return;
        var byteLen = arrBuf ? arrBuf.byteLength : 0;
        logTtsDiag('fetched', { engine: ttsState.lastRespEng, bytes: byteLen, ctype: ttsState.lastContentType });

        function playViaWebAudio(bufCopy) {
          var ctx = getAudioCtx();
          if (!ctx || typeof ctx.decodeAudioData !== 'function') {
            logTtsDiag('webaudio_unavailable');
            onFail();
            return;
          }
          var startDecode = function () {
            ctx.decodeAudioData(bufCopy, function (decoded) {
              if (token !== playToken || !pref.enabled || !pref.tts || window.__hondaVoiceListening) return;
              try {
                var gain = ctx.createGain();
                var nowT2 = ctx.currentTime || 0;
                gain.gain.setValueAtTime(0.001, nowT2);
                gain.gain.linearRampToValueAtTime(0.92, nowT2 + 0.018);
                gain.connect(getCleanMasterBus(ctx) || ctx.destination);
                var src = ctx.createBufferSource();
                src.buffer = decoded;
                if (ttsState.lastRespEng === 'google-id') {
                  src.playbackRate.value = (ttsReplyQueue.length > 0 ? Math.max(GOOGLE_TTS_SPEED, 1.18) : GOOGLE_TTS_SPEED);
                }
                src.connect(gain);
                activeSource = src;
                activeGain = gain;
                activeIsReply = true;
                replyLockUntil = Date.now() + 2500;
                src.onended = function () {
                  if (activeSource === src) { activeSource = null; activeGain = null; }
                  if (token === playToken) onDone('Selesai · ' + replyObj.banner);
                };
                src.start(0);
                setSpeakingUI(true);
                emitStatus('Google/Neural TTS · ' + replyObj.banner);
                logTtsDiag('play_ok', { via: 'webaudio', state: ctx.state, engine: ttsState.lastRespEng });
              } catch (e) {
                logTtsDiag('webaudio_start_err', { err: String(e && e.message || e) });
                onFail();
              }
            }, function (err) {
              logTtsDiag('webaudio_decode_err', { err: String(err && err.message || err || 'decode_fail') });
              onFail();
            });
          };
          if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            ctx.resume().then(startDecode, startDecode);
          } else {
            startDecode();
          }
        }

        // Jalur utama: HTMLAudioElement (lebih stabil di Android Chrome/WebAPK untuk MP3 google-id)
        try {
          if (typeof Blob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof Audio === 'function') {
            var copyForWa = arrBuf.slice(0);
            var blob = new Blob([arrBuf], { type: (ttsState.lastContentType || 'audio/mpeg').split(';')[0] });
            var blobUrl = URL.createObjectURL(blob);
            var audioEl = new Audio(blobUrl);
            audioEl.preload = 'auto';
            audioEl.volume = 0.96;
            if (ttsState.lastRespEng === 'google-id') {
              audioEl.playbackRate = (ttsReplyQueue.length > 0 ? Math.max(GOOGLE_TTS_SPEED, 1.18) : GOOGLE_TTS_SPEED);
            }
            var cleaned = false;
            var cleanupUrl = function () {
              if (cleaned) return;
              cleaned = true;
              try { URL.revokeObjectURL(blobUrl); } catch (e) {}
            };
            audioEl.onended = function () {
              cleanupUrl();
              if (activeSource && activeSource.__el === audioEl) { activeSource = null; activeGain = null; }
              if (token === playToken) onDone('Selesai · ' + replyObj.banner);
            };
            audioEl.onerror = function () {
              cleanupUrl();
              logTtsDiag('html_audio_err', { engine: ttsState.lastRespEng });
              playViaWebAudio(copyForWa);
            };
            activeSource = { __el: audioEl, stop: function () { try { audioEl.pause(); audioEl.currentTime = 0; } catch (e) {} cleanupUrl(); } };
            activeGain = null;
            activeIsReply = true;
            replyLockUntil = Date.now() + 2500;
            var pr = audioEl.play();
            if (pr && typeof pr.then === 'function') {
              pr.then(function () {
                setSpeakingUI(true);
                emitStatus('Google/Neural TTS · ' + replyObj.banner);
                logTtsDiag('play_ok', { via: 'html_audio', engine: ttsState.lastRespEng });
              }).catch(function (err) {
                cleanupUrl();
                logTtsDiag('html_audio_play_err', { err: String(err && err.message || err) });
                playViaWebAudio(copyForWa);
              });
            } else {
              setSpeakingUI(true);
              emitStatus('Google/Neural TTS · ' + replyObj.banner);
              logTtsDiag('play_ok', { via: 'html_audio_sync', engine: ttsState.lastRespEng });
            }
            return;
          }
        } catch (e) {
          logTtsDiag('html_audio_init_err', { err: String(e && e.message || e) });
        }
        playViaWebAudio(arrBuf);
      })
      .catch(function (err) {
        clearTimeout(abortTimer);
        logTtsDiag('fetch_err', { err: String(err && err.message || err) });
        localTtsDownUntil = Date.now() + 8000;
        emitTtsState(false, 'offline', 'offline');
        if (token === playToken) onFail();
      });
  }

  function speakBrowserTtsOrClip(replyObj, fallbackClipId, userName) {
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return false;
    var canTts = (typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined');
    if (!canTts) {
      respondToCommentNow(fallbackClipId || 'reply_sim', replyObj.banner, userName);
      return true;
    }

    stopCurrentPlayback(160);
    cancelDynamicSpeech();
    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      try { window.HondaSoundFX.play('info'); } catch (e) {}
    }

    var started = false;
    var finishDynamic = function (statusMsg) {
      if (dynamicWatchdog) { clearTimeout(dynamicWatchdog); dynamicWatchdog = null; }
      activeIsReply = false;
      setSpeakingUI(false);
      emitStatus(statusMsg || 'Selesai · Respon komentar');
      if (pref.enabled && pref.tts) scheduleNextInteraction(4500);
    };

    dynamicSpeakTimer = setTimeout(function () {
      dynamicSpeakTimer = null;
      if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return;
      try {
        var syn = window.speechSynthesis;
        var u = new SpeechSynthesisUtterance(replyObj.text);
        var v = pickQuickIdVoice();
        if (v) { u.voice = v; u.lang = v.lang || 'id-ID'; } else { u.lang = 'id-ID'; }
        u.rate = (ttsReplyQueue.length > 0 ? 1.16 : 1.10);
        u.pitch = 1.06;
        u.volume = 1.0;

        u.onstart = function () {
          started = true;
          activeIsReply = true;
          replyLockUntil = Date.now() + 4500;
          emitTtsState(ttsState.online, 'browser-tts', ttsState.mode);
          setSpeakingUI(true);
          emitStatus('TTS HP · ' + replyObj.banner);
        };
        u.onend = function () { finishDynamic('Selesai · ' + replyObj.banner); };
        u.onerror = function () {
          if (!started) {
            respondToCommentNow(fallbackClipId || 'reply_sim', replyObj.banner, userName);
          } else {
            finishDynamic('Selesai · ' + replyObj.banner);
          }
        };

        window.__hondaAfkDynUtterance = u;
        syn.speak(u);
        try { if (syn.paused) syn.resume(); } catch (e) {}

        // Pancing resume Android/Chrome bila synthesis sempat pause
        var myToken = playToken;
        setTimeout(function () {
          if (myToken !== playToken) return;
          try { if (syn.paused) syn.resume(); } catch (e) {}
        }, 260);
        setTimeout(function () {
          if (myToken !== playToken) return;
          try { if (syn.paused) syn.resume(); } catch (e) {}
        }, 900);

        // Beri waktu 2.2 detik bagi TTS Android memanggil voice ID sebelum fallback ke klip template
        setTimeout(function () {
          if (myToken !== playToken) return;
          if (!started && !syn.speaking && activeIsReply === false && pref.enabled && pref.tts) {
            try { syn.cancel(); } catch (e) {}
            respondToCommentNow(fallbackClipId || 'reply_sim', replyObj.banner, userName);
          }
        }, 2200);

        var maxMs = Math.min(12500, Math.max(4500, replyObj.text.length * 95));
        dynamicWatchdog = setTimeout(function () {
          if (myToken !== playToken) return;
          finishDynamic('Selesai · ' + replyObj.banner);
        }, maxMs);
      } catch (e) {
        respondToCommentNow(fallbackClipId || 'reply_sim', replyObj.banner, userName);
      }
    }, 200);
    return true;
  }

  var ttsReplyQueue = [];
  var ttsCurrentStartedAt = 0;
  var ttsPreemptTimer = null;
  var ttsQueueBusy = false;

  function drainTtsReplyQueue() {
    if (ttsQueueBusy || !ttsReplyQueue.length) return;
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) {
      ttsReplyQueue = [];
      return;
    }
    var item = ttsReplyQueue.shift();
    ttsQueueBusy = true;
    startDynamicReplyNow(item.replyObj, item.fallbackClipId, item.userName, function () {
      ttsQueueBusy = false;
      if (ttsReplyQueue.length > 0 && pref.enabled && pref.tts && !window.__hondaVoiceListening) {
        setTimeout(drainTtsReplyQueue, 80);
      }
    });
  }

  function startDynamicReplyNow(replyObj, fallbackClipId, userName, onQueueRelease) {
    var released = false;
    var releaseOnce = function () {
      if (released) return;
      released = true;
      if (typeof onQueueRelease === 'function') onQueueRelease();
    };
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) {
      releaseOnce();
      return false;
    }
    var who = userName ? ('@' + String(userName).replace(/^@/, '') + ' · ') : '';
    flashBannerText(who + replyObj.banner, 5500);
    runSpotlightTour([
      { kind: 'motor', atMs: 150 },
      { kind: 'dp', atMs: 2000 },
      { kind: 'cicilan', atMs: 4000 },
      { kind: null, atMs: 7000 }
    ]);
    if (window.StickmanBuddy && typeof window.StickmanBuddy.react === 'function') {
      try { window.StickmanBuddy.react('clap', replyObj.shortBubble || 'Sudah dihitung!', 'footer', false); } catch (e) {}
    }

    stopCurrentPlayback(120);
    cancelDynamicSpeech();
    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      try { window.HondaSoundFX.play('info'); } catch (e) {}
    }

    var myToken = playToken;
    ttsCurrentStartedAt = Date.now();
    if (ttsPreemptTimer) { clearTimeout(ttsPreemptTimer); ttsPreemptTimer = null; }
    var safetyTimer = setTimeout(releaseOnce, 22000);
    var onDone = function (statusMsg) {
      clearTimeout(safetyTimer);
      activeIsReply = false;
      setSpeakingUI(false);
      emitStatus(statusMsg || 'Selesai · Respon komentar');
      releaseOnce();
      if (!ttsReplyQueue.length && pref.enabled && pref.tts) scheduleNextInteraction(4500);
    };
    var onFail = function () {
      clearTimeout(safetyTimer);
      if (myToken !== playToken || !pref.enabled || !pref.tts || window.__hondaVoiceListening) {
        releaseOnce();
        return;
      }
      speakBrowserTtsOrClip(replyObj, fallbackClipId, userName);
      setTimeout(releaseOnce, 4500);
    };

    tryLocalNeuralTts(replyObj.text, myToken, replyObj, onDone, onFail);
    return true;
  }

  function speakDynamicOrFallback(replyObj, fallbackClipId, userName, questionText) {
    if (replyObj && replyObj.text) {
      try {
        window.dispatchEvent(new CustomEvent('honda:qa-answer', {
          detail: {
            user: userName || '',
            question: questionText || '',
            answer: replyObj.text,
            tag: replyObj.banner || 'JAWAB'
          }
        }));
      } catch (eQa1) {}
    }
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return false;
    // Simpan maksimal 1 antrian terbaru agar penonton tidak menunggu lama
    if (ttsReplyQueue.length >= 1) ttsReplyQueue = [];
    ttsReplyQueue.push({ replyObj: replyObj, fallbackClipId: fallbackClipId, userName: userName });
    if (!ttsQueueBusy) {
      drainTtsReplyQueue();
    } else {
      logTtsDiag('queued', { qLen: ttsReplyQueue.length, user: userName || '' });
      // Jika kalimat sebelumnya sudah jalan >= 2.8 detik, segera potong halus & jawab penonton terbaru
      var elapsedMs = Date.now() - (ttsCurrentStartedAt || 0);
      var waitBeforeCut = Math.max(0, 2800 - elapsedMs);
      if (ttsPreemptTimer) clearTimeout(ttsPreemptTimer);
      ttsPreemptTimer = setTimeout(function () {
        ttsPreemptTimer = null;
        if (ttsQueueBusy && ttsReplyQueue.length > 0 && pref.enabled && pref.tts && !window.__hondaVoiceListening) {
          stopCurrentPlayback(80);
          cancelDynamicSpeech();
          ttsQueueBusy = false;
          drainTtsReplyQueue();
        }
      }, waitBeforeCut);
    }
    return true;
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
    if (/syarat|persyaratan|berkas|ktp|kk|proses|berapa hari/.test(t)) return { id: 'idle_2', label: 'Syarat & Proses' };
    if (/stok|stock|ready|redi|redy|ada\s*(ga+|gak|nggak|engga|teu|unit)|kosong/.test(t)) return { id: 'dealer_trust', label: 'Cek Stok Unit' };
    if (/halo|hai|hi\b|assalam|sampurasun|punten|hadir|wilujeng|greet|sapa/.test(t)) return { id: 'reply_greet', label: 'Sapa Penonton' };
    return { id: 'keep_watching', label: 'Sapa & Ajak Komen' };
  }

  function onLiveInfo(ev) {
    if (!pref.enabled || !pref.tts) return;
    var detail = (ev && ev.detail) || {};
    var topicKey = String(detail.topic || 'general').toLowerCase();
    var uKey = 'info:' + String(detail.user || '_anon').toLowerCase() + ':' + topicKey;
    var now = Date.now();
    if (lastUserReplyAt[uKey] && now - lastUserReplyAt[uKey] < 900) return;
    lastUserReplyAt[uKey] = now;
    var mapped = mapInfoEventToClip(detail);
    var deep = buildContextualFaqReply(detail);
    if (detail.displayOnly) {
      if (deep && deep.text) {
        try {
          window.dispatchEvent(new CustomEvent('honda:qa-answer', {
            detail: { user: detail.user || '', question: detail.comment || '', answer: deep.text, tag: deep.banner || 'INFO' }
          }));
        } catch (eQa0) {}
      }
      return;
    }
    if (deep) {
      speakDynamicOrFallback(deep, mapped.id, detail.user, detail.comment);
    } else {
      respondToCommentNow(mapped.id, mapped.label, detail.user);
    }
  }

  function onLiveChat(ev) {
    if (!pref.enabled || !pref.tts) return;
    var detail = (ev && ev.detail) || {};
    if (detail.intent && detail.intent.skipAutoSpeak) return;
    var uKey = String(detail.user || '_anon').toLowerCase();
    var now = Date.now();
    if (lastUserReplyAt[uKey] && now - lastUserReplyAt[uKey] < 1500) return;
    lastUserReplyAt[uKey] = now;

    // Kunci sebentar agar MutationObserver tidak menyelipkan klip campur saat menunggu DOM 580ms
    replyLockUntil = Date.now() + 2500;
    pendingScreenClip = null;
    var fallbackId = 'reply_sim';
    setTimeout(function () {
      if (!pref.enabled || !pref.tts) return;
      var snap = readLiveSnapshot();
      var replyObj = buildDynamicSimReply(detail, snap);
      speakDynamicOrFallback(replyObj, fallbackId, detail.user, detail.comment || '');
    }, 60);
  }

  function startScreenAwareness() {
    var nameEl = document.getElementById('motorName') || document.querySelector('.picker-name');
    if (!nameEl || typeof MutationObserver !== 'function' || motorObs) return;
    lastObservedMotor = (nameEl.textContent || '').trim();
    motorObs = new MutationObserver(function () {
      if (!pref.enabled || !pref.tts) return;
      var nowMotor = (nameEl.textContent || '').trim();
      if (!nowMotor || nowMotor === lastObservedMotor) return;
      lastObservedMotor = nowMotor;
      if (activeIsReply || Date.now() < replyLockUntil + 8000) return;
      var spot = motorToSpotlightClip(nowMotor);
      if (spot && (!lastSpokenAt[spot] || Date.now() - lastSpokenAt[spot] > 60000)) {
        pendingScreenClip = spot;
      }
    });
    motorObs.observe(nameEl, { childList: true, characterData: true, subtree: true });
  }

  function speakWelcome(force) {
    if (!force && (!pref.enabled || !pref.tts)) return false;
    var idx = (lastWelcomeIdx + 1) % WELCOME_ORDER.length;
    lastWelcomeIdx = idx;
    pendingReplyClip = null;
    pendingScreenClip = null;
    flashBannerText('Halo Kak! Wilujeng sumping · Klik link di bio', 6500);
    return playClip(WELCOME_ORDER[idx], false);
  }

  function speakCurrent(force) {
    unlockAudioFromGesture();
    if (window.__hondaVoiceListening) {
      emitStatus('Mic aktif — Suara dijeda');
      return false;
    }
    if (!force && (!pref.enabled || !pref.tts)) return false;
    var next = pickNextClip();
    return playClip(next.id, next.isReply);
  }

  function stopSpeech() {
    pendingReplyClip = null;
    pendingScreenClip = null;
    activeIsReply = false;
    cancelDynamicSpeech();
    clearSpotlight();
    stopCurrentPlayback(0);
    setSpeakingUI(false);
    emitStatus('Berhenti');
  }

  function startWatchers() {
    if (micWatchTimer) clearInterval(micWatchTimer);
    micWatchTimer = setInterval(function () {
      if (window.__hondaVoiceListening && isSpeaking) {
        stopCurrentPlayback(0);
        setSpeakingUI(false);
        emitStatus('Mic aktif — Suara dijeda');
      }
    }, 280);
    startScreenAwareness();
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
    syncCoHostVisuals(isSpeaking);

    if (next) {
      unlockAudioFromGesture();
      requestWakeLock();
      if (!deck.length) shuffleDeck();
      startWatchers();
      if (window.HondaLiveBoost && window.HondaLiveBoost.setShowcaseEnabled) {
        window.HondaLiveBoost.setShowcaseEnabled(false);
      }
      if (typeof window.triggerHondaAssistant === 'function') {
        try { window.triggerHondaAssistant('happy', 1600); } catch (e) {}
      }
      if (window.HondaSoundFX && window.HondaSoundFX.play) {
        window.HondaSoundFX.play('toggleOn');
      }
      if (pref.tts) {
        if (!hasWelcomedSession) {
          hasWelcomedSession = true;
          speakWelcome(true);
        } else {
          var resumePick = pickNextClip();
          if (resumePick && resumePick.id) {
            flashBannerText('Lanjut nemenin live · Klik link di bio', 5500);
            playClip(resumePick.id, resumePick.isReply);
          } else {
            speakWelcome(true);
          }
        }
      }
    } else {
      releaseWakeLock();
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
    else if (pref.enabled) { unlockAudioFromGesture(); scheduleNextInteraction(400); }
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
      name: hasPack ? 'Zephyr Bandung-Sunda (32 klip)' : 'Zephyr Bandung-Sunda',
      lang: 'id-ID',
      local: true,
      mode: hasPack ? 'webaudio-pack' : 'none'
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
    try { if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.getVoices(); } catch (e) {}
    window.addEventListener('honda:live-info', onLiveInfo);
    window.addEventListener('honda:live-chat', onLiveChat);
    setTimeout(probeLocalTtsHealth, 600);
    setInterval(probeLocalTtsHealth, 12000);
    emitStatus('Siap · Zephyr Bandung (32 klip)');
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
    respondToCommentNow: respondToCommentNow,
    getPresetIdx: function () { return pref.presetIdx; },
    getPresets: function () { return PRESETS.slice(); },
    setPreset: setPreset,
    getActiveVoiceInfo: getActiveVoiceInfo,
    getClips: function () { return Object.keys(CLIPS).map(function (k) { return CLIPS[k]; }); },
    getDeckRemaining: function () { return deck.slice(); },
    getRecentClips: function () { return recentClips.slice(); },
    hasWakeLock: function () { return !!wakeLockSentinel; },
    getTtsState: function () { return Object.assign({}, ttsState); },
    probeTtsHealth: probeLocalTtsHealth,
    getPendingReply: function () { return pendingReplyClip; },
    getPendingScreenClip: function () { return pendingScreenClip; },
    getLastClipId: function () { return lastClipId; },
    getStatus: function () { return lastStatus; },
    readLiveSnapshot: readLiveSnapshot,
    buildDynamicSimReply: buildDynamicSimReply,
    humanizeRpShort: humanizeRpShort,
    buildContextualFaqReply: buildContextualFaqReply,
    highlightSection: highlightSection,
    runSpotlightTour: runSpotlightTour,
    clearSpotlight: clearSpotlight,
    clipMatchesScreenMotor: clipMatchesScreenMotor
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
