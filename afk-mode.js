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

  function pickFrom(arr, counter) {
    if (!arr || !arr.length) return '';
    return arr[Math.abs(counter) % arr.length];
  }

  function isBeatModel(name) {
    return /\bbeat\b/i.test(String(name || ''));
  }

  // Deteksi kondisi live rame (sliding window 15 detik)
  var recentCommentTs = [];
  function recordLiveActivity() {
    var now = Date.now();
    recentCommentTs.push(now);
    var cutoff = now - 15000;
    while (recentCommentTs.length && recentCommentTs[0] < cutoff) {
      recentCommentTs.shift();
    }
  }
  window.__hondaIsLiveBusy = isLiveBusy;
  function isLiveBusy() {
    var now = Date.now();
    var cutoff = now - 15000;
    while (recentCommentTs.length && recentCommentTs[0] < cutoff) {
      recentCommentTs.shift();
    }
    return recentCommentTs.length >= 3;
  }

  function formatRpFull(n) {
    return 'Rp ' + Math.max(0, Math.round(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function formatRpCompact(n) {
    var v = Math.max(0, Math.round(Number(n) || 0));
    if (v >= 1000000) {
      var jt = v / 1000000;
      var s = (v % 1000000 === 0) ? String(jt) : jt.toFixed(v % 100000 === 0 ? 1 : 2).replace('.', ',').replace(/,0+$/, '');
      return 'Rp ' + s + 'jt';
    }
    if (v >= 1000) {
      return 'Rp ' + Math.round(v / 1000) + 'rb';
    }
    return 'Rp ' + v;
  }
  function shortMotorLabel(name) {
    return String(name || 'Honda')
      .replace(/^(all\s+new|new)\s+/i, '')
      .replace(/CBS\s+ISS\s+DELUXE\s+SMARTKEY/i, 'Deluxe Smartkey')
      .replace(/CBS\s+ISS\s+DELUXE/i, 'Deluxe')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function parseNumericFromText(v) {
    if (typeof v === 'number' && !isNaN(v)) return v;
    var s = String(v || '').replace(/[^0-9]/g, '');
    return s ? parseInt(s, 10) : 0;
  }

  function buildDynamicSimReply(detail, snap) {
    var motorRaw = (detail && detail.motorName) || (snap && snap.motor) || 'Honda';
    var motorShort = shortMotorLabel(motorRaw);
    var motorSpoken = pronounceMotor(motorShort);
    var rawUser = String((detail && detail.user) || '').replace(/^@/, '').replace(/[^a-zA-Z0-9\s._-]/g, '').replace(/\s+/g, ' ').trim();
    var isGenericUser = !rawUser || rawUser.length < 2 || /^(suara|penonton|tester|anon|_anon)$/i.test(rawUser);
    var who = isGenericUser ? 'Kak' : ('Kak ' + rawUser.slice(0, 12));
    var intent = (detail && detail.intent) || {};
    var isCash = !!intent.isCash;
    var isBeat = isBeatModel(motorRaw);
    var busy = isLiveBusy();

    var domMotor = (snap && snap.motor) ? snap.motor.toLowerCase() : '';
    var reqMotor = String((detail && detail.motorName) || '').toLowerCase();
    var domMatches = !reqMotor || !domMotor || domMotor.indexOf(reqMotor.split(' ')[0]) !== -1 || reqMotor.indexOf(domMotor.split(' ')[0]) !== -1;

    // Ambil state promo TERBARU langsung dari sumber kebenaran promo-control.js
    var promoSt = null;
    try {
      if (typeof window.__getHondaPromoState === 'function') promoSt = window.__getHondaPromoState();
    } catch (e) {}

    // Fallback langsung ke window.PROMO_RULES jika tombol api ON & DOM baru berpindah
    var baseDpNum = (domMatches && snap && snap.dp) ? parseNumericFromText(snap.dp) : (Number(intent.dp) || 0);
    var baseCicNum = (domMatches && snap && snap.cicilan) ? parseNumericFromText(snap.cicilan) : (Number(intent.cicilan) || 0);
    var baseTenorNum = (domMatches && snap && snap.tenor) ? parseNumericFromText(snap.tenor) : (Number(intent.tenor) || 35);

    var isPromoActive = !!(promoSt && promoSt.active && domMatches);
    var effDpNum = baseDpNum;
    var effCicNum = baseCicNum;
    var effTenorNum = baseTenorNum;
    var potTenorNum = 0;
    var cashDiscNum = 0;
    var netOtrNum = 0;

    if (isPromoActive) {
      if (promoSt.newDp > 0) effDpNum = Number(promoSt.newDp);
      if (promoSt.newCicilan > 0) effCicNum = Number(promoSt.newCicilan);
      if (promoSt.newTenor > 0) effTenorNum = Number(promoSt.newTenor);
      potTenorNum = Number(promoSt.potTenor || 0);
      cashDiscNum = Number(promoSt.cashDiscount || 0);
      netOtrNum = Number(promoSt.netOtr || 0);
    } else if (window.__isPromoArmed && window.PROMO_RULES && window.PROMO_RULES[motorRaw]) {
      var rule = window.PROMO_RULES[motorRaw];
      var tKey = String(baseTenorNum || 35);
      if (isCash && rule.cashDiscount > 0) {
        isPromoActive = true;
        cashDiscNum = Number(rule.cashDiscount);
        var dObj = window.DATA_MOTOR && window.DATA_MOTOR[motorRaw];
        var otrVal = dObj ? Number(dObj.harga || dObj.otr || 0) : 0;
        if (otrVal > 0) netOtrNum = Math.max(0, otrVal - cashDiscNum);
      } else if (!isCash && rule.promos && rule.promos[tKey] && baseDpNum >= (rule.triggerDpMin || 0)) {
        var pr = rule.promos[tKey];
        isPromoActive = true;
        effDpNum = Math.max(0, baseDpNum - Number(pr.subsidiDp || 0));
        effCicNum = Math.max(0, baseCicNum - Number(pr.diskonCicilan || 0));
        potTenorNum = Number(pr.potonganTenor || 0);
        effTenorNum = Math.max(1, baseTenorNum - potTenorNum);
      }
    }

    // Jika mode cash
    if (isCash) {
      var cashVal = netOtrNum > 0 ? netOtrNum : (promoSt && promoSt.trueOtr ? promoSt.trueOtr : 0);
      var cashSpoken = cashVal > 0 ? humanizeRpShort(cashVal) : 'di layar';
      var discSpoken = cashDiscNum > 0 ? humanizeRpShort(cashDiscNum) : '900 ribu';
      var voiceCash = isPromoActive
        ? ('Oke ' + who + ', ' + motorSpoken + ' cash promo ' + cashSpoken + ', hemat ' + discSpoken + '.')
        : ('Siap ' + who + ', ' + motorSpoken + ' harga cash ' + cashSpoken + '.');
      var waCash = isPromoActive
        ? ('🔥 ' + motorShort + ' · Cash Promo ' + (cashVal > 0 ? formatRpFull(cashVal) : 'cek layar') + ' · Hemat ' + formatRpFull(cashDiscNum || 900000))
        : ('🏍️ ' + motorShort + ' · Cash OTR ' + (cashVal > 0 ? formatRpFull(cashVal) : 'cek layar'));
      return {
        text: voiceCash,
        waText: waCash,
        banner: isPromoActive ? 'CASH PROMO' : 'CASH',
        shortBubble: isPromoActive ? ('Hemat ' + formatRpCompact(cashDiscNum || 900000)) : 'CASH',
        priority: 3
      };
    }

    // Format ringkas untuk suara (tanpa bertele-tele: siapa, motor apa, DP berapa, cicilan berapa, tenor)
    var dpSpoken = effDpNum > 0 ? humanizeRpShort(effDpNum) : '';
    var cicSpoken = effCicNum > 0 ? humanizeRpShort(effCicNum) : '';
    var tenorSpoken = effTenorNum > 0 ? (effTenorNum + ' bulan') : '';

    var partsVoice = [];
    if (dpSpoken) partsVoice.push('DP ' + dpSpoken);
    if (cicSpoken) partsVoice.push('cicilan ' + cicSpoken + ' per bulan');
    if (tenorSpoken) partsVoice.push('tenor ' + tenorSpoken);

    var voiceText;
    if (isPromoActive) {
      voiceText = 'Oke ' + who + ', ' + motorSpoken + ' lagi promo, ' + partsVoice.join(', ') + (potTenorNum > 0 ? ', sudah potong 1 kali angsuran.' : '.');
    } else {
      voiceText = 'Siap ' + who + ', ' + motorSpoken + ', ' + partsVoice.join(', ') + '.';
    }

    // Format lengkap & jelas untuk layout chat WA (angka penuh, tidak disingkat)
    var waParts = [];
    if (effDpNum > 0) waParts.push('DP ' + formatRpFull(effDpNum));
    if (effCicNum > 0) waParts.push('Cicilan ' + formatRpFull(effCicNum) + '/bulan');
    if (effTenorNum > 0) waParts.push('Tenor ' + effTenorNum + ' bulan' + (potTenorNum > 0 ? ' (potongan 1x angsuran)' : ''));
    var waText = (isPromoActive ? '🔥 ' : '🏍️ ') + motorShort + (isPromoActive ? ' · PROMO' : '') + (waParts.length ? ' · ' + waParts.join(' · ') : '');

    var _bName = (typeof who === 'string' && who.trim() && who.trim().toLowerCase() !== 'kak') ? who.trim().replace(/^Kak\s+/i, '').slice(0, 18) : '';
    var banner = _bName ? ('@' + _bName.replace(/^@+/, '')) : (isPromoActive ? 'PROMO' : 'SIMULASI');
    var bubble = (effCicNum > 0 ? formatRpCompact(effCicNum) + '/bln' : 'Cek layar!') + (effTenorNum > 0 ? ' · ' + effTenorNum + ' bln' : '');
    return {
      text: voiceText,
      waText: waText,
      banner: banner,
      shortBubble: bubble.length > 38 ? bubble.slice(0, 38).trim() : bubble,
      priority: 3
    };
  }

  // Jawaban nyeletuk sopan & lucu untuk motor kompetitor (NMAX, Aerox, KLX, Vespa, dll.)
  function buildCompetitorBanterReply(detail) {
    var comment = String((detail && detail.comment) || '').toLowerCase();
    var rawU = String((detail && detail.user) || '').replace(/^@/, '').replace(/[^a-zA-Z0-9\s._-]/g, '').replace(/\s+/g, ' ').trim();
    var isGenU = !rawU || rawU.length < 2 || /^(suara|penonton|tester|anon|_anon)$/i.test(rawU);
    var who = isGenU ? 'Kak' : ('Kak ' + rawU.slice(0, 14));
    var idx = infoReplyCounter++;

    if (/\b(brio|mobilio|civic|hrv|crv|jazz|supra\s*mk4|iphone|i[\s-]*phone)\b/.test(comment)) {
      return {
        text: 'Waduh itu mobil atau HP ya ' + who + 'haha! Di sini khusus motor Honda nih.',
        waText: '😅 Di sini khusus motor Honda ya Kak, bukan mobil/HP!',
        banner: 'SANTUY',
        shortBubble: 'Khusus motor Honda!'
      };
    }
    if (/\b(dp\s*(apaan|kok)\s*(gede|mahal|tinggi))\b/.test(comment)) {
      return {
        text: 'Tenang ' + who + 'itu DP sistem 15 persen dari OTR. Kalau mau yang enteng banget, cek promo New BeAT DP mulai 500 ribu!',
        waText: '📌 DP sistem 15% OTR · Promo New BeAT DP bayar mulai Rp 500rb',
        banner: 'DP MIN 15%',
        shortBubble: 'BeAT mulai Rp 500rb!'
      };
    }
    if (/\b(hino|truk|truck|bus|mobil|angkot|fuso)\b/.test(comment)) {
      return {
        text: 'Waduh ' + who + ', itu mah gede banget haha! Di sini kita jualan motor Honda biar gampang nyelip di Bandung. Mau cek BeAT, Vario, atau PCX?',
        banner: 'Santuy · Tim Honda',
        shortBubble: 'Kegedean haha!'
      };
    }
    var brandMatch = comment.match(/\b(nmax|n\s*max|aerox|filano|fazzio|lexi|xmax|r15|r25|mt\s*15|mt15|wr\s*155|wr155|yamaha|klx|ninja|kawasaki|vespa|piaggio|suzuki|nex|burgman|satria|gsx|mx\s*king|mio|freego|gear\s*125)\b/);
    var mentioned = brandMatch ? brandMatch[0].toUpperCase().replace(/\s+/g, '') : 'motor sebelah';

    var suggestion = 'Vario 160 atau PCX 160';
    if (/aerox|r15|r25|satria|gsx|mx/.test(comment)) suggestion = 'Vario 160 atau CBR 150R';
    else if (/filano|fazzio|vespa|piaggio/.test(comment)) suggestion = 'Scoopy atau Stylo 160';
    else if (/mio|nex|freego|gear/.test(comment)) suggestion = 'New BeAT atau Genio';
    else if (/klx|wr/.test(comment)) suggestion = 'CRF 150L';
    else if (/nmax|xmax|lexi|burgman/.test(comment)) suggestion = 'PCX 160 atau ADV 160';

    var banters = [
      'Haha ' + mentioned + ' mah beda kamar ya ' + who + '! Di sini khusus tim Honda soalnya. Tapi kalau mau yang sekelas dan enak banget, coba deh lirik ' + suggestion + '!',
      'Waduh ' + mentioned + ' tuh tetangga sebelah ya ' + who + ', hehe. Di sini markas Honda nih! Mau aku hitungin saingannya kayak ' + suggestion + '?',
      'Eits salah pintu nih ' + who + ', kalau ' + mentioned + ' adanya di sebelah haha. Di sini kita siapin ' + suggestion + ' yang nggak kalah kece. Mau cek cicilannya?',
      'Sama-sama keren sih ' + who + ', cuma ' + mentioned + ' beda seragam sama kita haha. Kalau minat yang bergaransi resmi Honda, ' + suggestion + ' patut dilirik nih!',
      'Haha ketahuan nih nyari ' + mentioned + '! Boleh banget kok dibandingin, di sini adanya ' + suggestion + '. Sebut aja mau DP berapa biar kita adu hitungan!'
    ];
    return {
      text: pickFrom(banters, idx),
      banner: 'Beda Kamar · Tim Honda',
      shortBubble: 'Beda kamar haha!'
    };
  }

  // Jawaban kontekstual santuy, enjoy, luas & persuasif untuk semua pertanyaan dasar live
  function buildContextualFaqReply(detail) {
    var comment = String((detail && detail.comment) || '').toLowerCase();
    var rawFaqU = String((detail && detail.user) || '').replace(/^@/, '').replace(/[^a-zA-Z0-9\s._-]/g, '').replace(/\s+/g, ' ').trim();
    var isGenFaqU = !rawFaqU || rawFaqU.length < 2 || /^(suara|penonton|tester|anon|_anon)$/i.test(rawFaqU);
    var who = isGenFaqU ? 'Kak, ' : ('Kak ' + rawFaqU.slice(0, 14) + ', ');
    var idx = infoReplyCounter++;
    var mName = String((detail && detail.motorName) || '').trim();
    var mSpoken = mName ? pronounceMotor(mName) : '';
    var isBeat = isBeatModel(mName || comment);

    var promoSt = null;
    try {
      if (typeof window.__getHondaPromoState === 'function') promoSt = window.__getHondaPromoState();
    } catch (e) {}
    var isPromoActive = !!(promoSt && promoSt.active);

    // 0. Real-log edge cases (potongan tenor, double credit, nego/cashback, BI checking, 24 bln/telur, Sunda/nabung, unit khusus, truk/candaan)
    if (/\b(potongan\s*(tenor|1x|sekali)|maksud(nya)?\s*potongan|29\s*(jadi|ke)\s*28|23\s*(jadi|ke)\s*22)\b/.test(comment)) {
      return {
        text: 'Maksud potongan tenor itu bebas satu kali angsuran terakhir ya ' + who + 'contohnya di promo New BeAT, tenor 29 jadi 28 bulan dan 23 jadi 22 bulan. Lumayan banget kan?',
        waText: '🎉 Bebas 1x angsuran akhir: 29→28 bln · 23→22 bln',
        banner: 'POT. TENOR',
        shortBubble: '29→28 · 23→22!'
      };
    }
    if (/\b(masih\s*(ada|punya)\s*cicilan|double|dobel|cicilan\s*(berjalan|lain)|belum\s*lunas|take\s*over|ambil\s*lagi)\b/.test(comment)) {
      return {
        text: 'Kalau masih ada cicilan berjalan tetap bisa kita bantu cek dulu ya ' + who + 'biasanya leasing lihat riwayat angsuran lancar dan udah jalan minimal beberapa bulan. Konsul privat aja di WA bio!',
        banner: 'Info Cicilan Berjalan',
        shortBubble: 'Bantu cek di WA!'
      };
    }
    if (/\b(nego|kurang(in)?|cashback|casback|uang\s*kembali|masuk\s*dp|potong\s*langsung)\b/.test(comment)) {
      return {
        text: 'Untuk nego di luar promo dan tipe yang berlaku, langsung aja chat WA atau klik link di bio ya ' + who + 'biar cepet dibantu!',
        banner: 'Transparan Tanpa Ribet',
        shortBubble: 'Potongan langsung!'
      };
    }
    if (/\b(be\s*ceking|bi\s*ceking|bi\s*check|slik|macet|galbay|telat\s*bayar|blacklist)\b/.test(comment)) {
      return {
        text: 'Tenang ' + who + 'kalau soal riwayat kredit atau BI checking, paling enak kita cek privat dulu lewat WA di bio. Santai aja, nggak bakal malu dan kita cariin opsi paling pas!',
        banner: 'Cek SLIK Privat WA',
        shortBubble: 'Cek privat di WA!'
      };
    }
    if (/\b(24\s*(bln|bulan)|2\s*(thn|tahun|taun)|telur|1\s*bulan)\b/.test(comment)) {
      return {
        text: 'Oke ' + who + 'pilihan tenor resmi kita ada 11, 17, 23, 29, sampai 35 bulan ya. Kalau incaranmu sekitar 2 tahun, paling dekat itu di 23 bulan, dan khusus promo BeAT jadi 22 bulan!',
        banner: 'Pilihan Tenor Resmi',
        shortBubble: '2 thn ≈ 23 bln!'
      };
    }
    if (/\b(abi\s*polow|polow\s*heula|follow\s*dulu|ngumpulin\s*dp|nabung|lebaran|nuhun|hatur\s*nuhun|haturnuhun)\b/.test(comment)) {
      return {
        text: 'Hatur nuhun pisan ' + who + 'santai aja! Semoga lancar rezekinya biar cepet kebeli motor impiannya. Kapan pun siap gaskeun, tinggal colek kita ya!',
        banner: 'Hatur Nuhun Pisan!',
        shortBubble: 'Nuhun! Ditunggu!'
      };
    }
    // Celetukan Sunda (tangkap sebelum filter 'cibiru'/ongkir)
    if (/\b(gelo|modern\s*pisan|mantap\s*pisan|keren\s*pisan|alus\s*pisan|hade\s*pisan|edun)\b/.test(comment)) {
      return {
        text: 'Atuh muhun ' + who + 'Cibiru mah ayeuna makin keren atuh! Hatur nuhun udah mampir ya!',
        waText: 'Hatur nuhun! Cibiru makin keren 😎 Ada yang mau dicek?',
        banner: 'SANTUY',
        shortBubble: 'Hatur nuhun!'
      };
    }
    // Komplain / status inden
    if (/\b(udah\s*inden|sudah\s*inden|dah\s*inden|blm\s*datang|belum\s*datang|nunggu\s*inden|kapan\s*datang|antrean\s*inden)\b/.test(comment)) {
      return {
        text: 'Siap ' + who + 'kalau sudah PO atau inden, tinggal ditunggu aja sampai unitnya datang ya. Semoga cepet mendarat!',
        waText: 'Sudah PO/inden, tinggal tunggu unit datang ya 🙏 Info WA di bio',
        banner: 'INDEN',
        shortBubble: 'Ditunggu unitnya!'
      };
    }
    // Pengajuan kemana / izin WA
    if (/\b(pengajuan\s*(ke\s*mana|kemana|lewat\s*mana|gimana)|ajukan\s*(ke\s*mana|kemana)|cara\s*(pengajuan|ajukan|daftar)|izin\s*wa)\b/.test(comment)) {
      return {
        text: 'Langsung klik link di bio atau WA aja ya ' + who + 'lebih cepet dan praktis!',
        waText: '📲 Tanya santai via WA · Dion Prayoga 0851-5507-0692',
        banner: 'WA / BIO',
        shortBubble: 'WA / link bio!'
      };
    }
    // KTP luar JAWA BARAT (belum bisa diproses)
    if (/\b(makassar|palembang|malang|jogja|yogyakarta|jakarta|tangerang|surabaya|semarang|medan|bali|lampung|sulawesi|sumatra|sumatera|kalimantan|papua|ntt|ntb|aceh|riau|batam|luar\s*jabar|luar\s*pulau)\b/.test(comment)) {
      return {
        text: 'Mohon maaf belum bisa ya ' + who + 'kita melayani area Bandung aja. KTP luar Bandung bisa asal masih Jabar dan kerja di Bandung!',
        waText: '📍 Area Bandung saja · KTP luar BDG bisa asal Jabar + kerja di BDG (biaya pelwil)',
        banner: 'AREA BDG',
        shortBubble: 'Khusus Bandung/Jabar'
      };
    }
    // KTP luar Bandung tapi masih Jawa Barat (bisa asal kerja di Bandung + ada biaya pelwil)
    if (/\b(ktp\s*luar|luar\s*(bandung|bdg|kota|daerah)|jabar|jawa\s*barat|garut|sumedang|tasik|cianjur|subang|karawang|bekasi|bogor|depok|sukabumi|cirebon|majalengka|kuningan|indramayu|purwakarta|banjar|pangandaran|gunung\s*sindur)\b/.test(comment)) {
      return {
        text: 'Bisa ya ' + who + 'asal masih KTP Jawa Barat dan kerja di Bandung. Catatannya ada biaya pelwil ya, detailnya langsung WA di bio!',
        waText: '✅ KTP Jabar + kerja di BDG: BISA (ada biaya pelwil) · Detail WA bio',
        banner: 'KTP JABAR',
        shortBubble: 'Bisa + biaya pelwil'
      };
    }
    // Unit khusus / moge / Wing yang tidak ready
    if (/\b(cbr\s*1000|cbr\s*600|cbr\s*250|forza|transalp|nx\s*500|shadow\s*ace|x[\s-]*adv|adv\s*350|adv\s*750|crf\s*450|dio|monkey|dax|em1|cuv|icon|big\s*bike)\b/.test(comment)) {
      return {
        text: 'Untuk unit itu lagi nggak ready ya ' + who + 'kita fokus unit reguler yang ada di layar aja.',
        waText: '🙏 Unit lagi nggak ready · Fokus unit reguler di layar ya',
        banner: 'TIDAK READY',
        shortBubble: 'Unit ga ready!'
      };
    }
    // Unit lawas / diskontinu -> sudah ga produksi, arahkan unit baru / tukar tambah
    if (/\b(supra\s*fit|tiger\s*revo|cs\s*one|kharisma|vario\s*150|vario\s*110|vario\s*techno|beat\s*esp|beat\s*karbu|delux\w*\s*gen\s*2|led\s*old|scoopy\s*karbu)\b/.test(comment)) {
      return {
        text: 'Unit itu udah nggak produksi ya ' + who + 'kita jual unit baru aja, atau bisa tukar tambah ke unit barunya lewat WA di bio!',
        waText: '🔄 Udah stop produksi · Cek unit baru / tukar tambah via WA bio',
        banner: 'UNIT BARU / TT',
        shortBubble: 'Stop produksi!'
      };
    }
    // Bonus / kelengkapan unit
    if (/\b(bonus|hadiah|helm|jaket|jas\s*hujan|toolkit|dudukan\s*plat|kelengkapan)\b/.test(comment)) {
      return {
        text: 'Ada dong ' + who + 'dapet bonus kelengkapan standar resmi kayak helm, jaket, dudukan plat, sama toolkit sesuai ketentuan unit!',
        waText: '🎁 Bonus kelengkapan: helm, jaket, dudukan plat, toolkit',
        banner: 'KELENGKAPAN',
        shortBubble: 'Bonus kelengkapan!'
      };
    }
    if (/\b(hino|truk|truck|bus|mobil|angkot|fuso)\b/.test(comment)) {
      return {
        text: 'Waduh gede banget itu mah ' + who + 'haha! Di sini khusus motor Honda biar enak nyelip di Bandung. Mau cek PCX, Stylo, atau BeAT?',
        banner: 'Santuy · Tim Honda',
        shortBubble: 'Kegedean haha!'
      };
    }

    // 1. Sapaan / greeting santai
    if ((detail && detail.topic === 'greet') || /\b(halo+|hai+|hi+|assalam|sampurasun|punten|wilujeng|pagi|siang|sore|malem|malam|hadir|absen)\b/.test(comment)) {
      var greets = [
        'Halo ' + who + 'selamat gabung di live Honda Bandung! Lagi nyari motor apa nih? Komen aja tipenya, langsung kita hitungin!',
        'Wilujeng sumping ' + who + 'santuy aja di sini. Mau cek DP ringan atau cicilan motor favorit? Tulis aja di komentar!',
        'Hai ' + who + 'makasih udah mampir! Kalau lagi kepo sama cicilan BeAT, Scoopy, atau Vario, langsung sebut aja ya!',
        'Sampurasun ' + who + 'kita lagi live hitung-hitungan santai nih. Cari yang irit buat harian atau yang gagah buat touring? Komen yuk!'
      ];
      return { text: pickFrom(greets, idx), banner: 'Halo! Wilujeng Sumping', shortBubble: 'Halo Kak! Santuy!' };
    }

    // 2. Promo / diskon / potongan
    if ((detail && detail.topic === 'promo') || /\b(promo|diskon|potongan|subsidi|hemat|murah|bonus|hadiah)\b/.test(comment)) {
      if (isPromoActive && isBeat) {
        var beatPromoFaqs = [
          'Lagi jalan nih ' + who + 'promo New BeAT! Kredit dapet subsidi DP sampai 2 juta 500 ribu dan potongan angsuran buat tenor 35 bulan. Cash juga diskon 900 ribu!',
          'Mumpung anget ' + who + 'promo New BeAT lagi aktif banget! BeAT CBS bisa start DP bayar 500 ribu cicilan 818 ribu aja, unit 2026 gress!',
          'Bener banget ' + who + 'buat semua varian BeAT lagi ada promo resmi. Mau kredit dapet subsidi DP gede, mau cash dapet potongan 900 ribu!'
        ];
        return { text: pickFrom(beatPromoFaqs, idx), waText: '🔥 Promo BeAT: DP mulai Rp 500rb · Cicilan -Rp 75rb (35 bln) · 29→28 / 23→22 · Cash -Rp 900rb', banner: 'PROMO BEAT', shortBubble: 'Promo BeAT aktif!' };
      }
      var promoGeneral = [
        'Saat ini promo yang jalan baru khusus New BeAT ya ' + who + 'tipe lain belum termasuk diskon. Info lanjut langsung WA atau klik link di bio!',
        'Info santai ' + who + 'promo yang aktif di layar sekarang khusus keluarga New BeAT ya, mulai DP ringan sampai diskon cash 900 ribu. Kalau incaranmu Vario, Scoopy, atau PCX, langsung chat WA di bio biar dicekin program terbaru!',
        'Ada dong ' + who + 'untuk New BeAT semua varian lagi jalan promonya! Buat tipe Honda lain kita juga sering ada program khusus, tanya santai aja lewat WA di link bio ya!'
      ];
      return { text: pickFrom(promoGeneral, idx), waText: '🔥 Promo aktif: 4 varian New BeAT (DP mulai Rp 500rb · Cash -Rp 900rb). Tipe lain cek WA ya!', banner: 'INFO PROMO', shortBubble: 'BeAT lagi promo!' };
    }

    // 3. Stok / ready / inden
    if ((detail && detail.topic === 'stok') || /\b(stok|stock|ready|redi|redy|ada\s*(ga+|gak|nggak|engga|teu|unit)|kosong|inden|indent)\b/.test(comment)) {
      if (/stylo/i.test(mName) || /stylo/i.test(comment)) {
        var styloStok = [
          'Siap ' + who + 'Stailo 160 lagi laris manis nih, jadi posisinya inden 3 sampai 7 minggu ya. Kalau mau ngamanin antrean lebih awal, gas WA di bio!',
          'Jujur apa adanya ya ' + who + 'Stailo 160 itu inden 3 sampai 7 minggu karena peminatnya rame banget. Yang cepet masuk antrean biasanya duluan dapet unit!'
        ];
        return { text: pickFrom(styloStok, idx), waText: '⏳ Stylo 160: Inden 3–7 minggu · Amankan antrean via WA', banner: 'STOK STYLO', shortBubble: 'Inden 3–7 mgg!' };
      }
      var unitLabel = mSpoken ? ('unit ' + mSpoken) : 'unit Honda lainnya';
      var readyList = [
        'Siap ' + who + unitLabel + ' rata-rata ready stok ya, siap kirim! Warna yang ready hari ini bisa dicek cepat via WA di bio!',
        'Aman ' + who + 'selain Stailo, ' + unitLabel + ' umumnya ready nih. Mau langsung difotoin warna yang ada di gudang? Klik link di bio ya!',
        'Bisa langsung proses ' + who + unitLabel + ' rata-rata siap meluncur. Tinggal pilih warna favorit, kita bantu sampai unit nyampe rumah!'
      ];
      return { text: pickFrom(readyList, idx), waText: (mName ? shortMotorLabel(mName) : 'Unit Honda') + ': rata-rata ready ✅ Cek warna via WA', banner: 'CEK STOK', shortBubble: 'Rata-rata ready!' };
    }

    // 4. DP 0% / tanpa DP
    if (/\b(0\s*dp|dp\s*0|tanpa\s*dp|dp\s*nol|nol\s*dp|gratis\s*dp)\b/.test(comment)) {
      var noDpList = [
        'Waduh belum ada DP nol persen nih ' + who + 'aturan leasing resmi mulai DP 15 persen dari OTR. Tapi kalau ambil New BeAT pas promo aktif, DP bayarnya bisa enteng banget mulai 500 ribuan aja!',
        'Belum bisa nol persen ' + who + 'biar sama-sama aman dan cepat ACC, minimal DP 15 persen ya. Tenang aja, buat beberapa tipe ada subsidi DP jadi bayar awalnya tetap ramah di kantong!'
      ];
      return { text: pickFrom(noDpList, idx), waText: '📌 DP min 15% OTR · Promo BeAT DP bayar mulai Rp 500rb', banner: 'DP MIN 15%', shortBubble: 'DP min 15%!' };
    }

    // 5. Warna
    if (/\b(warna|color|pilihan|cat|burgundy|bergundy|merah|hitam|putih|biru|matte|doff|hijau|silver)\b/.test(comment)) {
      var colorList = [
        who + 'pilihan warna ' + (mSpoken || 'unit Honda') + ' lumayan lengkap nih sesuai varian resmi. Karena stok warna bisa muter cepet, paling enak kita cekin langsung yang ready hari ini via WA di bio!',
        'Siap ' + who + 'tiap tipe ada warna-warna favoritnya masing-masing ya. Mau difotoin unit aslinya biar nggak salah pilih? Langsung colek admin di WA bio!'
      ];
      return { text: pickFrom(colorList, idx), banner: 'Cek Stok Warna', shortBubble: 'Cek warna di WA!' };
    }

    // 5b. Leasing / pembiayaan resmi (FIF, OTO, Adira, BCA, Mega)
    if ((detail && detail.topic === 'leasing') || /\b(leasing|lising|lizing|finance|financing|pembiayaan|multifinance|multi\s*finance|fif|fifgroup|oto|adira|bca|bcamf|mega|mcf|maf)\b/.test(comment) || /\b(bank|leasing|lising|finance)\s*(apa|naon|mana|saja|aja)\b/.test(comment)) {
      var leasingList = [
        'Untuk pembiayaan atau leasing resmi kita kerja sama lengkap ya ' + who + 'ada FIF, OTO, Adira, BCA, sama Mega. Nanti tim bantu pilihin yang paling cocok dan gampang ACC buat kamu!',
        'Aman ' + who + 'pilihan leasing kita banyak banget: ada FIF, OTO, Adira, BCA Multifinance, dan Mega. Tinggal chat WA di bio buat dibantu cek jalur yang paling enak!',
        'Bisa lewat FIF, OTO, Adira, BCA, atau Mega ya ' + who + 'semua rekanan resmi dealer kita. Langsung aja klik WA di bio kalau mau dibantu pengajuan!'
      ];
      return { text: pickFrom(leasingList, idx), waText: '🏦 Leasing resmi: FIF, OTO, Adira, BCA & Mega', banner: 'LEASING', shortBubble: 'FIF · OTO · Adira · BCA · Mega' };
    }

    // 6. Syarat / berkas / proses / ACC / SLIK / survei
    if ((detail && detail.topic === 'proses') || /\b(syarat|persyaratan|berkas|ktp|kk|kartu keluarga|slik|bi check|survei|survey|acc|lolos|tolak|proses|berapa hari|lama)\b/.test(comment)) {
      var prosesList = [
        'Gampang kok ' + who + 'syarat utamanya cuma KTP sama KK aja. Prosesnya santai, sekitar 1 sampai 2 hari kerja, dan kita bantu kawal sampai ACC!',
        'Tenang ' + who + 'nggak ribet kok! Cukup siapin KTP dan KK, nanti tim kita bantu cek kelengkapan dan atur waktu survei yang enak. Estimasi 1 sampai 2 hari beres!',
        'Santuy aja ' + who + 'kalau soal proses atau pengajuan yang masih ragu-ragu, kita bisa bantu cek dulu lewat WA di bio secara privat sebelum jalan. Aman dan nggak dipaksa!'
      ];
      return { text: pickFrom(prosesList, idx), waText: '📄 Syarat: KTP + KK · Proses 1–2 hari kerja', banner: 'SYARAT', shortBubble: 'KTP + KK!' };
    }

    // 7. Area / ongkir / alamat dealer
    if ((detail && (detail.topic === 'ongkir' || detail.topic === 'area' || detail.topic === 'alamat')) || /\b(ongkir|kirim|antar|bandung|kbb|cimahi|area|jabar|luar kota|lokasi|alamat|dealer|cibiru|cinunuk|ktp\s*luar|domisili|ngontrak|kos)\b/.test(comment)) {
      var areaList = [
        'Dealer kita di Daya Motor Cibiru ya ' + who + 'buat area Bandung Kota, Kabupaten Bandung, dan Bandung Barat sudah free ongkir, motor dianter manis sampai depan rumah!',
        'Tenang ' + who + 'pengiriman se-Bandung Raya gratis ongkir ya! Kalau domisili luar Bandung atau KTP daerah, kita bisa obrolin dulu syarat khususnya di WA bio, santai aja!',
        'Bisa mampir atau dianter ' + who + 'markas kita di Daya Motor Cibiru. Khusus Bandung Raya free ongkir ya, tinggal duduk manis di rumah!'
      ];
      return { text: pickFrom(areaList, idx), waText: '🚚 Daya Motor Cibiru · Free ongkir Bandung Raya · Luar BDG cek WA', banner: 'ONGKIR', shortBubble: 'Free ongkir BDG!' };
    }

    // 8. Atas nama keluarga
    if (/atas\s*nama|ortu|orang\s*tua|istri|suami|keluarga|pacar|kakak|adik/.test(comment)) {
      var anList = [
        'Aman ' + who + 'pengajuan atas nama keluarga yang satu ka-ka tetap bisa kita bantu proses sesuai ketentuan leasing ya. Enaknya tanya-tanya detail di WA bio biar langsung dikasih jalur termudah!',
        'Bisa banget ' + who + 'sering kok yang pakai atas nama pasangan atau orang tua dalam satu KK. Nanti kita bantu cekin biar lancar jaya!'
      ];
      return { text: pickFrom(anList, idx), banner: 'Bisa Atas Nama KK', shortBubble: 'Bantu cek di WA!' };
    }

    // 9. Fitur / irit / bagasi / pertanyaan dasar BeAT & matic
    if (/\b(fitur|spesifikasi|spek|smartkey|keyless|abs|cbs|roadsync|bagasi|irit|cc|tinggi|jok|pendek|cewek|bobot|berat|perbedaan|bedanya|banding)\b/.test(comment)) {
      var featList = isBeat ? [
        'New BeAT itu juaranya irit dan lincah banget ' + who + 'cocok buat selap-selip di Bandung! Bedanya, CBS itu standar paling ekonomis, Deluxe ada ISS buat hemat bensin, Smartkey udah keyless, dan Street stangnya telanjang ala sporty!',
        'Kalau cari motor harian yang enteng dan nggak bikin pegel, New BeAT udah paling bener ' + who + 'tanya aja varian mana yang paling pas, mau yang keyless kayak Smartkey atau yang simpel kayak CBS!'
      ] : [
        'Buat fitur unggulan ' + (mSpoken || 'unit ini') + ' udah tercantum di badge layar ya ' + who + 'seperti CBS, ABS, atau Smartkey. Mau dijelasin perbandingan sama tipe lain? Komen aja!',
        'Asiknya Honda itu pilihannya lengkap ' + who + 'dari yang irit ringkas sampai yang lega dan elegan ada semua. Kalau mau brosur spek lengkapnya, WA di bio aja ya!'
      ];
      return { text: pickFrom(featList, idx), banner: 'Info Fitur & Varian', shortBubble: 'Irit & nyaman!' };
    }

    // 10. Tenor
    if (/tenor|berapa\s*tahun|bulan\s*aja|maksimal|paling\s*lama|paling\s*pendek/.test(comment)) {
      return {
        text: pickFrom([
          'Pilihan tenornya fleksibel banget ' + who + 'ada 11, 17, 23, 29, sampai 35 bulan. Tinggal sesuaikan aja sama kenyamanan bulananmu!',
          'Mau cepet lunas bisa ambil 11 atau 17 bulan ' + who + 'mau yang santuy di kantong bisa tarik sampai 35 bulan. Mau aku simulasiin yang mana?'
        ], idx),
        waText: '🗓️ Tenor: 11 / 17 / 23 / 29 / 35 bln',
        banner: 'TENOR',
        shortBubble: '11–35 bln!'
      };
    }

    // 11. Jatuh tempo / angsuran pertama
    if (/angsuran\s*pertama|jatuh\s*tempo|bayar\s*kapan|tgl|tanggal/.test(comment)) {
      return {
        text: 'Tenang ' + who + 'jadwal angsuran pertama dan tanggal jatuh tempo dijelasin transparan banget pas survei dan serah terima unit. Nggak ada biaya aneh-aneh kok!',
        banner: 'Info Jatuh Tempo',
        shortBubble: 'Transparan di WA!'
      };
    }

    // 12. Tukar tambah / bonus / STNK / BPKB / garansi
    if ((detail && detail.topic === 'tukar_tambah') || /\b(tukar\s*tambah|tt\b|trade\s*in|bekas|second)\b/.test(comment)) {
      return {
        text: pickFrom([
          'Bisa banget tukar tambah ' + who + 'cukup kirim foto motor sama tahunnya dulu ke WA Dion ya. Nanti dibantu taksir dan jelasin rinciannya di sana!',
          'Terima tukar tambah kok ' + who + 'motor lama kamu bisa langsung jadi tambahan DP biar cicilan makin tipis. Kirim fotonya lewat WA di bio aja!'
        ], idx),
        banner: 'Terima Tukar Tambah',
        shortBubble: 'Bisa tukar tambah!'
      };
    }
    if (/\b(stnk|bpkb|surat|plat|garansi|servis|service|ahass|oli)\b/.test(comment)) {
      return {
        text: 'Semua unit kita resmi ya ' + who + 'surat-surat STNK dan BPKB aman terjamin, plus garansi resmi Honda dan servis gratis di bengkel AHASS mana aja!',
        banner: 'Resmi & Bergaransi AHASS',
        shortBubble: 'Garansi resmi AHASS!'
      };
    }

    // 13. General / ngobrol santuy
    if (detail && detail.topic === 'general') {
      var genReplies = [
        'Makasih banyak ' + who + 'udah mampir! Lagi ngincer motor apa nih? Komen tipenya aja, kita hitungin santai!',
        'Siap ' + who + 'tanya-tanya dulu boleh banget, nggak wajib langsung beli kok. Mau cek DP atau cicilan unit apa nih?',
        'Asik ' + who + 'stay tune terus ya! Siapa tahu tipe motor impianmu lagi ada promo seru hari ini!'
      ];
      return {
        text: pickFrom(genReplies, idx),
        banner: 'Respon Santuy',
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
  var localTtsEverOnline = false;
  var localTtsFailStreak = 0;
  var pendingSimSpeakLockUntil = 0;
  var GOOGLE_TTS_SPEED = 1.24; // lebih gesit & konsisten seperti host live
  var ttsState = { online: false, engine: 'offline', mode: 'offline' };

  function trimSpokenDuration(txt, maxLen) {
    var s = String(txt || '').replace(/\s+/g, ' ').trim();
    var limit = maxLen || 145;
    if (s.length <= limit) return s;
    var cut = s.slice(0, limit);
    var pIdx = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    if (pIdx >= 55) return cut.slice(0, pIdx + 1).trim();
    var cIdx = cut.lastIndexOf(', ');
    if (cIdx >= 70) return cut.slice(0, cIdx).trim() + '.';
    return cut.trim() + '.';
  }

  function emitTtsState(online, engine, mode) {
    ttsState = { online: !!online, engine: engine || (online ? 'google-id' : 'offline'), mode: mode || engine || 'offline' };
    try { window.dispatchEvent(new CustomEvent('honda:tts-state', { detail: Object.assign({}, ttsState) })); } catch (e) {}
  }

  function probeLocalTtsHealth() {
    if (typeof fetch !== 'function') return;
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var t = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 3000);
    fetch(LOCAL_TTS_HEALTH_URL, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) {
        clearTimeout(t);
        if (!r || !r.ok) throw new Error('HTTP ' + (r ? r.status : 0));
        return r.json();
      })
      .then(function (j) {
        localTtsDownUntil = 0;
        localTtsEverOnline = true;
        localTtsFailStreak = 0;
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
    }, 25000);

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
    if (Date.now() < localTtsDownUntil) {
      clearTimeout(abortTimer);
      logTtsDiag('cooldown_skip', { waitMs: localTtsDownUntil - Date.now() });
      onFail();
      return;
    }
    var url = LOCAL_TTS_URL + '?text=' + encoded + '&voice=Zephyr&consistent=1';
    fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (resp) {
        clearTimeout(abortTimer);
        if (!resp || !resp.ok) {
          var stCode = resp ? resp.status : 0;
          if (stCode === 503 && resp.headers && resp.headers.get) {
            var ra = parseInt(resp.headers.get('Retry-After') || '0', 10);
            if (isFinite(ra) && ra > 0) {
              localTtsDownUntil = Date.now() + Math.min(ra * 1000, 60000);
            }
          }
          throw new Error('HTTP ' + stCode);
        }
        localTtsEverOnline = true;
        localTtsFailStreak = 0;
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
        var errMsg = String(err && err.message || err);
        logTtsDiag('fetch_err', { err: errMsg });
        var isAbort = /abort/i.test(errMsg) || (err && err.name === 'AbortError');
        localTtsFailStreak++;
        if (!isAbort && localTtsFailStreak >= 3) {
          localTtsDownUntil = Date.now() + 3000;
          emitTtsState(false, 'offline', 'offline');
        }
        if (token === playToken) onFail();
      });
  }

  function speakBrowserTtsOrClip(replyObj, fallbackClipId, userName, onFinish) {
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return false;
    var canTts = (typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined');
    if (!canTts) {
      respondToCommentNow(fallbackClipId || 'reply_sim', replyObj.banner, userName);
      if (typeof onFinish === 'function') setTimeout(onFinish, 2600);
      return true;
    }

    stopCurrentPlayback(160);
    cancelDynamicSpeech();
    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      try { window.HondaSoundFX.play('info'); } catch (e) {}
    }

    var started = false;
    var finishCalled = false;
    var finishDynamic = function (statusMsg) {
      if (finishCalled) return;
      finishCalled = true;
      if (dynamicWatchdog) { clearTimeout(dynamicWatchdog); dynamicWatchdog = null; }
      activeIsReply = false;
      setSpeakingUI(false);
      emitStatus(statusMsg || 'Selesai · Respon komentar');
      if (typeof onFinish === 'function') onFinish();
      if (pref.enabled && pref.tts && !ttsReplyQueue.length) scheduleNextInteraction(4500);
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
            finishDynamic('Fallback · ' + replyObj.banner);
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
  var activeReplyUser = '';

  window.__hondaIsTtsBusy = function () {
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return false;
    var now = Date.now();
    return !!(ttsQueueBusy || (activeIsReply && isSpeaking) || (ttsCurrentStartedAt > 0 && now - ttsCurrentStartedAt < 14000) || now < pendingSimSpeakLockUntil);
  };
  window.__hondaActiveReplyUser = '';

  function drainTtsReplyQueue() {
    if (ttsQueueBusy || !ttsReplyQueue.length) return;
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) {
      ttsReplyQueue = [];
      return;
    }
    var item = ttsReplyQueue.shift();
    ttsQueueBusy = true;
    activeReplyUser = String(item.userName || '').toLowerCase().replace(/^@/, '').trim();
    window.__hondaActiveReplyUser = activeReplyUser;
    startDynamicReplyNow(item.replyObj, item.fallbackClipId, item.userName, function () {
      ttsQueueBusy = false;
      ttsCurrentStartedAt = 0;
      activeReplyUser = '';
      window.__hondaActiveReplyUser = '';
      if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return;
      // Prioritas 1: jalankan simulasi terbaru yg tertahan saat TTS bicara (layar tidak lompat-lompat!)
      if (typeof window.__hondaFlushPendingSim === 'function' && window.__hondaFlushPendingSim()) {
        return;
      }
      // Prioritas 2: bacakan Q&A terbaru yang tersimpan
      if (ttsReplyQueue.length > 0) {
        setTimeout(drainTtsReplyQueue, 100);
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
    var safetyTimer = setTimeout(releaseOnce, 14000);
    var onDone = function (statusMsg) {
      clearTimeout(safetyTimer);
      activeIsReply = false;
      setSpeakingUI(false);
      emitStatus(statusMsg || 'Selesai · Respon komentar');
      releaseOnce();
      if (!ttsReplyQueue.length && pref.enabled && pref.tts) scheduleNextInteraction(isLiveBusy() ? 1500 : 4500);
    };
    var onFail = function () {
      clearTimeout(safetyTimer);
      if (myToken !== playToken || !pref.enabled || !pref.tts || window.__hondaVoiceListening) {
        releaseOnce();
        return;
      }
      // v485: Jika server TTS lokal sedang hidup dan hanya glitch sesaat (<3 gagal beruntun),
      // ulang 1x fetch ke server lokal supaya tidak ganti suara ke robot default HP (suara ke-3).
      if (localTtsEverOnline && localTtsFailStreak < 3 && !replyObj.__retriedLocal) {
        replyObj.__retriedLocal = true;
        setTimeout(function () {
          if (myToken !== playToken || !pref.enabled || !pref.tts || window.__hondaVoiceListening) {
            releaseOnce();
            return;
          }
          var spokenText = (replyObj && replyObj.priority === 3) ? replyObj.text : trimSpokenDuration(replyObj && replyObj.text, 145);
    tryLocalNeuralTts(spokenText, myToken, replyObj, onDone, onFail);
        }, 350);
        return;
      }
      // Hanya pakai fallback browser/clip jika server lokal benar-benar offline
      var fallbackStarted = speakBrowserTtsOrClip(replyObj, fallbackClipId, userName, releaseOnce);
      if (!fallbackStarted) releaseOnce();
    };

    tryLocalNeuralTts(replyObj.text, myToken, replyObj, onDone, onFail);
    return true;
  }

  function speakDynamicOrFallback(replyObj, fallbackClipId, userName, questionText) {
    recordLiveActivity();
    var waAnswer = (replyObj && replyObj.waText) ? replyObj.waText : (replyObj ? replyObj.text : '');
    if (waAnswer) {
      try {
        window.dispatchEvent(new CustomEvent('honda:qa-answer', {
          detail: {
            user: userName || '',
            question: questionText || '',
            answer: waAnswer,
            tag: (replyObj && replyObj.banner) || 'JAWAB'
          }
        }));
      } catch (eQa1) {}
    }
    if (!pref.enabled || !pref.tts || window.__hondaVoiceListening) return false;
    var prio = (replyObj && typeof replyObj.priority === 'number') ? replyObj.priority : (fallbackClipId === 'reply_sim' ? 3 : (fallbackClipId === 'reply_greet' || fallbackClipId === 'keep_watching' ? 1 : 2));
    var uNormQ = String(userName || '').toLowerCase().replace(/^@/, '').trim();

    if (!ttsQueueBusy) {
      ttsReplyQueue = [{ replyObj: replyObj, fallbackClipId: fallbackClipId, userName: userName, priority: prio }];
      drainTtsReplyQueue();
      return true;
    }

    // FINISH-FIRST: jangan potong kalimat yang sedang berjalan!
    // Anti-spam: abaikan komentar susulan dari user yang SEDANG dibacakan
    if (uNormQ && activeReplyUser && uNormQ === activeReplyUser) {
      logTtsDiag('skip_same_active_user', { user: uNormQ });
      return false;
    }
    // Single-slot LIFO: simpan 1 komentar PALING BARU saja (komentar sapaan/non-honda tidak menimpa pertanyaan/simulasi)
    if (ttsReplyQueue.length > 0 && prio < (ttsReplyQueue[0].priority || 2)) {
      logTtsDiag('skip_lower_prio', { user: uNormQ, prio: prio });
      return false;
    }
    ttsReplyQueue = [{ replyObj: replyObj, fallbackClipId: fallbackClipId, userName: userName, priority: prio }];
    logTtsDiag('queued_latest', { prio: prio, user: uNormQ || '_anon' });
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

  function onNonHonda(ev) {
    if (!pref.enabled || !pref.tts) return;
    var detail = (ev && ev.detail) || {};
    var uNorm = String(detail.user || '_anon').toLowerCase();
    var cNorm = String(detail.comment || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
    var uKey = 'nonhonda:' + uNorm;
    var cKey = 'nonhonda_dup:' + uNorm + ':' + cNorm;
    var now = Date.now();
    // Anti-spam: 15s cooldown untuk komentar kompetitor identik dari user yang sama
    if (cNorm && lastUserReplyAt[cKey] && now - lastUserReplyAt[cKey] < 15000) return;
    if (lastUserReplyAt[uKey] && now - lastUserReplyAt[uKey] < 3500) return;
    lastUserReplyAt[uKey] = now;
    if (cNorm) lastUserReplyAt[cKey] = now;
    var replyObj = buildCompetitorBanterReply(detail);
    speakDynamicOrFallback(replyObj, 'keep_watching', detail.user, detail.comment || '');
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
            detail: { user: detail.user || '', question: detail.comment || '', answer: deep.waText || deep.text, tag: deep.banner || 'INFO' }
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

    // Kunci sebentar agar layar & MutationObserver tidak menyelip saat menunggu DOM snapshot
    replyLockUntil = Date.now() + 3000;
    pendingSimSpeakLockUntil = Date.now() + 900;
    pendingScreenClip = null;
    var fallbackId = 'reply_sim';
    setTimeout(function () {
      if (!pref.enabled || !pref.tts) return;
      var snap = readLiveSnapshot();
      var replyObj = buildDynamicSimReply(detail, snap);
      speakDynamicOrFallback(replyObj, fallbackId, detail.user, detail.comment || '');
    }, 140);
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
    window.addEventListener('honda:non-honda', onNonHonda);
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
