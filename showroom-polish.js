/* =========================================================
   showroom-polish.js — Micro-Animasi Elegan ala iOS (v56)
   Shimmer kartu · Spotlight komentar · Badge pulse · Spring press
   Transisi foto motor · Sparkle halus · Equalizer DI · Progress bar
   ========================================================= */
(function () {
  'use strict';

  var STYLE_ID = 'honda-showroom-polish-css';
  var SHOWCASE_CYCLE_MS = 14000;
  var showcaseTimer = null;
  var showcaseStartAt = 0;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      /* 1. Shimmer diagonal tipis di kartu merah (#resultCard) */
      '#resultCard { position: relative; overflow: hidden; }',
      '#resultCard.hp-shimmer::after {',
      '  content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 2;',
      '  background: linear-gradient(115deg, transparent 22%, rgba(255,255,255,0.28) 48%, rgba(255,255,255,0.06) 62%, transparent 78%);',
      '  transform: translateX(-115%);',
      '  animation: hpShimmerSweep 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;',
      '}',
      '@keyframes hpShimmerSweep {',
      '  0%   { transform: translateX(-115%); opacity: 0.9; }',
      '  100% { transform: translateX(115%);  opacity: 0; }',
      '}',

      /* 2. Spotlight ring glow lembut pada elemen yang baru berubah */
      '.hp-spotlight {',
      '  animation: hpSpotlightGlow 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;',
      '}',
      '@keyframes hpSpotlightGlow {',
      '  0%   { box-shadow: 0 0 0 0 rgba(230,0,18,0.42), 0 8px 24px rgba(230,0,18,0.12); }',
      '  45%  { box-shadow: 0 0 0 3.5px rgba(230,0,18,0.28), 0 10px 26px rgba(230,0,18,0.16); }',
      '  100% { box-shadow: 0 0 0 0 rgba(230,0,18,0), var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.06)); }',
      '}',
      '[data-theme="dark"] .hp-spotlight {',
      '  animation: hpSpotlightGlowDark 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;',
      '}',
      '@keyframes hpSpotlightGlowDark {',
      '  0%   { box-shadow: 0 0 0 0 rgba(255,69,58,0.5), 0 8px 24px rgba(230,0,18,0.2); }',
      '  45%  { box-shadow: 0 0 0 3.5px rgba(255,69,58,0.34), 0 10px 26px rgba(230,0,18,0.24); }',
      '  100% { box-shadow: 0 0 0 0 rgba(255,69,58,0), var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.3)); }',
      '}',

      /* 3. Pulse halus badge READY / INDEN */
      '#honda-stock-badge {',
      '  animation: hpBadgeBreath 2.8s ease-in-out infinite !important;',
      '}',
      '@keyframes hpBadgeBreath {',
      '  0%, 100% { opacity: 1; transform: scale(1); }',
      '  50%      { opacity: 0.78; transform: scale(0.975); }',
      '}',

      /* 4. iOS Spring Press pada kartu & tombol */
      '#openPicker, .tenor-chip, .live-bottom-actions button, .live-ios-dealer-strip, .theme-toggle {',
      '  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, box-shadow 0.2s ease;',
      '}',
      '#openPicker:active, .tenor-chip:active, .live-bottom-actions button:active, .live-ios-dealer-strip:active, .theme-toggle:active {',
      '  transform: scale(0.965) !important;',
      '}',

      /* 5. Transisi foto motor (slide + fade halus) */
      '.picker-emoji img.hp-thumb-swap {',
      '  animation: hpThumbSwap 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards;',
      '}',
      '@keyframes hpThumbSwap {',
      '  0%   { opacity: 0; transform: translateX(8px) scale(0.92); }',
      '  100% { opacity: 1; transform: translateX(0) scale(1); }',
      '}',

      /* 6. Sparkle glint minimal di tepi atas kartu merah */
      '.hp-sparkle-dot {',
      '  position: absolute; top: 6px; width: 6px; height: 6px; border-radius: 999px;',
      '  pointer-events: none; z-index: 4;',
      '  background: radial-gradient(circle, #fff 0%, rgba(255,255,255,0.65) 45%, transparent 72%);',
      '  box-shadow: 0 0 8px rgba(255,255,255,0.85);',
      '  animation: hpSparklePop 0.75s cubic-bezier(0.22, 1, 0.36, 1) forwards;',
      '}',
      '@keyframes hpSparklePop {',
      '  0%   { opacity: 0; transform: scale(0.2) translateY(4px); }',
      '  35%  { opacity: 1; transform: scale(1.25) translateY(-4px); }',
      '  100% { opacity: 0; transform: scale(0.3) translateY(-12px); }',
      '}',

      /* 7. Progress bar super tipis (2px) Auto-Showcase di bawah #openPicker */
      '#hp-showcase-progress {',
      '  position: absolute; left: 10px; right: 10px; bottom: 2px; height: 2px;',
      '  border-radius: 999px; overflow: hidden; pointer-events: none; z-index: 3;',
      '  background: rgba(120,120,128,0.12); opacity: 0; transition: opacity 0.25s ease;',
      '}',
      '#hp-showcase-progress.is-active { opacity: 1; }',
      '#hp-showcase-progress > span {',
      '  display: block; height: 100%; width: 0%; border-radius: 999px;',
      '  background: linear-gradient(90deg, rgba(230,0,18,0.45), rgba(230,0,18,0.9));',
      '}',

      /* 8. Equalizer mini 3-bar di dalam Dynamic Island saat mic aktif */
      '#hp-di-eq {',
      '  position: absolute; right: 7px; top: 50%; transform: translateY(-50%);',
      '  display: none; align-items: center; gap: 2px; height: 11px; pointer-events: none; z-index: 5;',
      '}',
      'body.hp-voice-on #hp-di-eq { display: inline-flex; }',
      '#hp-di-eq i {',
      '  display: block; width: 2px; height: 4px; border-radius: 2px; background: #FF453A;',
      '  animation: hpEqBar 0.72s ease-in-out infinite;',
      '}',
      '#hp-di-eq i:nth-child(2) { animation-delay: 0.16s; height: 9px; }',
      '#hp-di-eq i:nth-child(3) { animation-delay: 0.32s; height: 6px; }',
      '@keyframes hpEqBar {',
      '  0%, 100% { transform: scaleY(0.45); opacity: 0.75; }',
      '  50%      { transform: scaleY(1.25); opacity: 1; }',
      '}',

      /* 9. Indikator koneksi bernapas di dot hijau/kuning pil status */
      '.live-dot.is-ok, #liveStatusDot.is-ok, .ws-dot-ok, [data-ws-state="connected"] {',
      '  animation: hpConnBreath 2.4s ease-in-out infinite;',
      '}',
      '@keyframes hpConnBreath {',
      '  0%, 100% { transform: scale(1); opacity: 1; }',
      '  50%      { transform: scale(1.22); opacity: 0.72; }',
      '}',
      '.hp-conn-dot-breath { animation: hpConnBreath 2.2s ease-in-out infinite !important; }',
      '.hp-conn-dot-warn   { animation: hpConnWarn 1.0s ease-in-out infinite !important; }',
      '@keyframes hpConnWarn {',
      '  0%, 100% { opacity: 1; }',
      '  50%      { opacity: 0.38; }',
      '}',

      /* Hormati preferensi reduce motion */
      '@media (prefers-reduced-motion: reduce) {',
      '  #resultCard.hp-shimmer::after, .hp-spotlight, #honda-stock-badge, .hp-sparkle-dot, #hp-di-eq i, .hp-conn-dot-breath { animation: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function triggerShimmer() {
    var card = document.getElementById('resultCard');
    if (!card) return;
    card.classList.remove('hp-shimmer');
    void card.offsetWidth;
    card.classList.add('hp-shimmer');
    setTimeout(function () { card.classList.remove('hp-shimmer'); }, 780);
  }

  function spotlight(selector) {
    var el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!el) return;
    el.classList.remove('hp-spotlight');
    void el.offsetWidth;
    el.classList.add('hp-spotlight');
    setTimeout(function () { el.classList.remove('hp-spotlight'); }, 900);
  }

  function triggerSparkles(count) {
    var card = document.getElementById('resultCard');
    if (!card) return;
    var n = Math.max(2, Math.min(6, count || 4));
    for (var i = 0; i < n; i++) {
      var dot = document.createElement('span');
      dot.className = 'hp-sparkle-dot';
      dot.style.left = (12 + Math.random() * 76).toFixed(1) + '%';
      dot.style.animationDelay = (i * 0.08).toFixed(2) + 's';
      card.appendChild(dot);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 950);
      })(dot);
    }
  }

  function ensureShowcaseProgressBar() {
    var picker = document.getElementById('openPicker');
    if (!picker) return null;
    var bar = document.getElementById('hp-showcase-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'hp-showcase-progress';
      bar.innerHTML = '<span></span>';
      picker.appendChild(bar);
    }
    return bar;
  }

  function updateShowcaseProgress(active) {
    var bar = ensureShowcaseProgressBar();
    if (!bar) return;
    var fill = bar.firstElementChild;
    if (!fill) return;
    if (!active) {
      bar.classList.remove('is-active');
      fill.style.width = '0%';
      showcaseStartAt = 0;
      return;
    }
    bar.classList.add('is-active');
    if (!showcaseStartAt) showcaseStartAt = Date.now();
    var elapsed = (Date.now() - showcaseStartAt) % SHOWCASE_CYCLE_MS;
    fill.style.width = Math.min(100, (elapsed / SHOWCASE_CYCLE_MS) * 100).toFixed(1) + '%';
  }

  function ensureDynamicIslandEq() {
    var host = document.getElementById('honda-dynamic-island-host');
    if (!host) return;
    if (document.getElementById('hp-di-eq')) return;
    var eq = document.createElement('span');
    eq.id = 'hp-di-eq';
    eq.setAttribute('aria-hidden', 'true');
    eq.innerHTML = '<i></i><i></i><i></i>';
    host.appendChild(eq);
  }

  function syncVoiceClass() {
    var on = !!window.__hondaVoiceListening;
    if (document.body) {
      document.body.classList.toggle('hp-voice-on', on);
    }
  }

  function animateThumbSwap() {
    var img = document.querySelector('.picker-emoji img');
    if (!img) return;
    img.classList.remove('hp-thumb-swap');
    void img.offsetWidth;
    img.classList.add('hp-thumb-swap');
    setTimeout(function () { img.classList.remove('hp-thumb-swap'); }, 400);
  }

  function initObservers() {
    // Deteksi pergantian motor pada #pickerName / #openPicker
    var nameEl = document.getElementById('pickerName') || document.querySelector('.picker-name');
    if (nameEl && typeof MutationObserver === 'function') {
      var lastMotor = (nameEl.textContent || '').trim();
      var mObs = new MutationObserver(function () {
        var nowMotor = (nameEl.textContent || '').trim();
        if (nowMotor && nowMotor !== lastMotor) {
          lastMotor = nowMotor;
          triggerShimmer();
          animateThumbSwap();
          spotlight('#openPicker');
          showcaseStartAt = Date.now();
        }
      });
      mObs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }

    // Event komentar live & info hot-lead
    window.addEventListener('honda:live-chat', function (ev) {
      var d = (ev && ev.detail) || {};
      var intent = d.intent || {};
      triggerShimmer();
      if (intent.dp) spotlight('.h-dp-card');
      else if (intent.cicilan || intent.isCash) spotlight('.h-cicilan-card');
      else if (intent.tenor) spotlight('.h-tenor-card');
      else spotlight('#openPicker');
    });

    window.addEventListener('honda:live-info', function (ev) {
      var d = (ev && ev.detail) || {};
      if (d.topic && d.topic !== 'greet') {
        triggerSparkles(4);
        spotlight('#resultCard');
      }
    });

    window.addEventListener('honda:live-event', function () {
      triggerSparkles(5);
      triggerShimmer();
    });

    window.addEventListener('honda:ws-sfx', function (ev) {
      var st = ev && ev.detail && ev.detail.state;
      var pills = document.querySelectorAll('#honda-live-dots span, .live-status-dot, .h-dot');
      pills.forEach(function (dot) {
        dot.classList.remove('hp-conn-dot-breath', 'hp-conn-dot-warn');
        if (st === 'connected') dot.classList.add('hp-conn-dot-breath');
        else if (st === 'closed') dot.classList.add('hp-conn-dot-warn');
      });
    });

    // Polling super ringan (450ms) untuk equalizer DI & progress bar auto-showcase
    showcaseTimer = setInterval(function () {
      ensureDynamicIslandEq();
      syncVoiceClass();
      var showcaseActive = false;
      if (window.HondaLiveBoost && typeof window.HondaLiveBoost.getShowcaseState === 'function') {
        showcaseActive = !!window.HondaLiveBoost.getShowcaseState().active;
      } else if (window.HondaLiveBoost && typeof window.HondaLiveBoost.isShowcaseEnabled === 'function') {
        showcaseActive = !!(window.HondaLiveBoost.isShowcaseEnabled() && !window.__hondaVoiceListening && !(document.body && document.body.classList.contains('afk-is-speaking')));
      }
      updateShowcaseProgress(showcaseActive);
    }, 450);

    // Highlight ringan saat klik chip tenor
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('.tenor-chip')) {
        spotlight('.h-tenor-card');
        triggerShimmer();
      } else if (t.closest('[data-promo-btn="1"]')) {
        triggerSparkles(3);
      }
    }, { passive: true });
  }

  function init() {
    injectStyles();
    ensureDynamicIslandEq();
    ensureShowcaseProgressBar();
    initObservers();
  }

  window.HondaShowroomPolish = {
    shimmer: triggerShimmer,
    spotlight: spotlight,
    sparkles: triggerSparkles,
    thumbSwap: animateThumbSwap
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
