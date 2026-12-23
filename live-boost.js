/* =========================================================
   live-boost.js — Badge Status Unit, Auto-Showcase & FAQ Ticker
   Ringan, tidak menambah tinggi layout safe zone, dan langsung
   berhenti saat ada komentar/sentuhan/mic Suara aktif.
   ========================================================= */
(function () {
  'use strict';

  var IDLE_START_MS = 65000;
  var CYCLE_MS = 14000;

  var SHOWCASE_LIST = [
    { motor: 'New BeAT CBS', tenor: 35, dp: null },
    { motor: 'SCOOPY Prestige & Stylish', tenor: 35, dp: null },
    { motor: 'All New Vario 125 CBS ISS', tenor: 35, dp: null },
    { motor: 'PCX 160 ABS', tenor: 35, dp: null },
    { motor: 'New Stylo 160 CBS', tenor: 35, dp: null }
  ];

  var FAQ_LINES = [
    'Sales Konsultan · Dion Prayoga',
    'Komen tipe & tenornya · langsung kita hitungin!',
    'Free ongkir Bandung Raya · Klik link di bio',
    'Cicilan di bawah 1 juta? Cek BeAT & Genio',
    'Terima tukar tambah · STNK, BPKB & KM',
    'Proses 1–2 hari · Dibantu sampai ACC',
    'Rata-rata ready stok · Stylo inden 3–7 minggu'
  ];

  var SHOWCASE_KEY_V2 = 'honda-showcase-enabled-v2';
  var showcaseEnabled = (function () {
    try {
      var v = localStorage.getItem(SHOWCASE_KEY_V2);
      return v === '1';
    } catch (e) { return false; }
  })();

  var lastActivityAt = Date.now();
  var showcaseIdx = 0;
  var showcaseTimer = null;
  var faqIdx = 0;
  var faqTimer = null;
  var isShowcasing = false;

  function injectStyles() {
    if (document.getElementById('honda-live-boost-style')) return;
    var st = document.createElement('style');
    st.id = 'honda-live-boost-style';
    st.textContent = [
      '.picker-label-row { display: inline-flex; align-items: center; gap: 6px; flex-wrap: nowrap; }',
      '#honda-stock-badge { display: inline-flex; align-items: center; padding: 1.5px 6px; border-radius: 999px; font-size: 8px; font-weight: 800; letter-spacing: 0.35px; line-height: 1.25; white-space: nowrap; transition: background 0.25s ease, color 0.25s ease; }',
      '#honda-stock-badge.is-ready { background: rgba(52,199,89,0.16); color: #167F34; border: 0.5px solid rgba(52,199,89,0.34); }',
      '#honda-stock-badge.is-indent { background: rgba(255,149,0,0.18); color: #B45309; border: 0.5px solid rgba(255,149,0,0.38); }',
      '[data-theme="dark"] #honda-stock-badge.is-ready { background: rgba(52,199,89,0.22); color: #4ADE80; }',
      '[data-theme="dark"] #honda-stock-badge.is-indent { background: rgba(255,159,10,0.22); color: #FBBF24; }',
      '.ios-dealer-sub.is-fading { opacity: 0 !important; transform: translateY(2px); }',
      '.ios-dealer-sub { transition: opacity 0.28s ease, transform 0.28s ease; }',
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  #honda-stock-badge { font-size: 7.5px; padding: 1px 5px; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureBadge() {
    var badge = document.getElementById('honda-stock-badge');
    if (badge) return badge;
    var pickerBody = document.querySelector('#openPicker .picker-body');
    var labelEl = document.querySelector('#openPicker .picker-label');
    if (!pickerBody) return null;

    badge = document.createElement('span');
    badge.id = 'honda-stock-badge';
    badge.className = 'is-ready';
    badge.textContent = 'READY';

    if (labelEl) {
      var wrap = document.createElement('div');
      wrap.className = 'picker-label-row';
      labelEl.parentNode.insertBefore(wrap, labelEl);
      wrap.appendChild(labelEl);
      wrap.appendChild(badge);
    } else {
      pickerBody.insertBefore(badge, pickerBody.firstChild);
    }
    return badge;
  }

  function updateStockBadge() {
    var badge = ensureBadge();
    var nameEl = document.getElementById('motorName');
    if (!badge || !nameEl) return;
    var name = String(nameEl.textContent || '').toLowerCase();
    var isStylo = name.indexOf('stylo') !== -1;
    badge.classList.toggle('is-indent', isStylo);
    badge.classList.toggle('is-ready', !isStylo);
    badge.textContent = isStylo ? 'INDEN 3–7 MGG' : 'READY';
  }

  function observeMotorName() {
    var nameEl = document.getElementById('motorName');
    if (!nameEl || typeof MutationObserver !== 'function') return;
    var obs = new MutationObserver(updateStockBadge);
    obs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    updateStockBadge();
  }

  function isOverlayOpen() {
    var ids = ['sheet', 'honda-debug-modal', 'honda-insight-modal'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.classList.contains('is-open')) return true;
    }
    var lm = document.getElementById('liveModal');
    if (lm && lm.classList.contains('show')) return true;
    return false;
  }

  function markActivity() {
    lastActivityAt = Date.now();
    isShowcasing = false;
  }

  function stepShowcase(forceNow) {
    if (!forceNow && (!showcaseEnabled || window.__hondaVoiceListening || isOverlayOpen() || (document.body && document.body.classList.contains('afk-is-speaking')))) return;
    if (!forceNow && (Date.now() - lastActivityAt < IDLE_START_MS)) return;
    if (typeof window.setLiveSimulation !== 'function') return;

    var data = window.DATA_MOTOR || {};
    var pick = null;
    for (var i = 0; i < SHOWCASE_LIST.length; i++) {
      var cand = SHOWCASE_LIST[(showcaseIdx + i) % SHOWCASE_LIST.length];
      if (data[cand.motor]) {
        pick = cand;
        showcaseIdx = (showcaseIdx + i + 1) % SHOWCASE_LIST.length;
        break;
      }
    }
    if (!pick) return;
    isShowcasing = true;
    window.setLiveSimulation(pick.motor, pick.tenor, pick.dp, null, false);
    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      window.HondaSoundFX.play('flip');
    }
    updateStockBadge();
  }

  function startShowcaseLoop() {
    clearInterval(showcaseTimer);
    showcaseTimer = setInterval(function () {
      stepShowcase(false);
    }, CYCLE_MS);
  }

  function startFaqTicker() {
    clearInterval(faqTimer);
    faqTimer = setInterval(function () {
      var subEl = document.querySelector('.ios-dealer-sub');
      if (!subEl) return;
      // Jangan ubah saat landscape (disembunyikan) atau saat modal terbuka
      if (window.innerWidth > window.innerHeight && window.innerHeight <= 600) return;
      if (getComputedStyle(subEl).display === 'none') return;
      faqIdx = (faqIdx + 1) % FAQ_LINES.length;
      subEl.classList.add('is-fading');
      setTimeout(function () {
        subEl.textContent = FAQ_LINES[faqIdx];
        subEl.classList.remove('is-fading');
      }, 280);
    }, 4500);
  }

  function setShowcaseEnabled(val) {
    var next = !!val;
    if (next && !showcaseEnabled) {
      lastActivityAt = Date.now();
    }
    showcaseEnabled = next;
    try { localStorage.setItem(SHOWCASE_KEY_V2, showcaseEnabled ? '1' : '0'); } catch (e) {}
    if (!showcaseEnabled) isShowcasing = false;
  }

  function getShowcaseState() {
    var blocked = !!(window.__hondaVoiceListening || isOverlayOpen() || (document.body && document.body.classList.contains('afk-is-speaking')));
    var idleMs = Math.max(0, Date.now() - lastActivityAt);
    var idleRemainingMs = Math.max(0, IDLE_START_MS - idleMs);
    var active = showcaseEnabled && !blocked && idleRemainingMs === 0;
    return {
      enabled: showcaseEnabled,
      blocked: blocked,
      active: active,
      idleMs: idleMs,
      idleRemainingMs: idleRemainingMs,
      cycleMs: CYCLE_MS,
      isShowcasing: isShowcasing
    };
  }

  function bindActivityListeners() {
    ['pointerdown', 'touchstart', 'input', 'keydown'].forEach(function (evName) {
      window.addEventListener(evName, markActivity, { passive: true, capture: true });
    });
    window.addEventListener('honda:live-chat', markActivity);
    window.addEventListener('honda:live-info', markActivity);
  }

  function init() {
    injectStyles();
    observeMotorName();
    bindActivityListeners();
    startShowcaseLoop();
    startFaqTicker();
  }

  window.HondaLiveBoost = {
    updateStockBadge: updateStockBadge,
    stepShowcaseNow: function () { stepShowcase(true); },
    isShowcaseEnabled: function () { return showcaseEnabled; },
    setShowcaseEnabled: setShowcaseEnabled,
    isShowcasing: function () { return isShowcasing; },
    isOverlayOpen: isOverlayOpen,
    getShowcaseState: getShowcaseState,
    getFaqLines: function () { return FAQ_LINES.slice(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () {
    updateStockBadge();
  });
})();
