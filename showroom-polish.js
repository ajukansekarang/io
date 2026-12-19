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
      '  display: block; width: 2px; height: 4px; border-radius: 2px; background: #D28B96;',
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


  var LIQUID_GLASS_ID = 'honda-liquid-glass-css';
  function injectLiquidGlass() {
    if (document.getElementById(LIQUID_GLASS_ID)) return;
    var st = document.createElement('style');
    st.id = LIQUID_GLASS_ID;
    st.textContent = [
      '/* === VELVET BURGUNDY LIQUID GLASS (v116) === */',
      /* 1. Silk ambient ribbons behind glass (Light & Dark) */
      'html:has(body.has-ps-deck), body.has-ps-deck,',
      'html:has(body.has-ps-landscape), body.has-ps-landscape {',
      '  background-color: #EFE0E3 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 68% 42% at 14% 12%, rgba(255,255,255,0.78) 0%, transparent 62%),',
      '    radial-gradient(ellipse 58% 46% at 88% 18%, rgba(166,76,97,0.44) 0%, transparent 60%),',
      '    radial-gradient(ellipse 76% 38% at 22% 58%, rgba(210,139,150,0.48) 0%, transparent 64%),',
      '    radial-gradient(ellipse 55% 44% at 82% 80%, rgba(112,43,64,0.34) 0%, transparent 58%),',
      '    linear-gradient(148deg, #FDF4F6 0%, #F1DDE0 36%, #DFB5BF 68%, #C48A98 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',
      'html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck,',
      'html[data-theme="dark"]:has(body.has-ps-landscape), html[data-theme="dark"] body.has-ps-landscape {',
      '  background-color: #1D1015 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 62% 38% at 12% 10%, rgba(210,139,150,0.36) 0%, transparent 58%),',
      '    radial-gradient(ellipse 56% 44% at 90% 16%, rgba(166,76,97,0.52) 0%, transparent 60%),',
      '    radial-gradient(ellipse 72% 40% at 26% 62%, rgba(112,43,64,0.58) 0%, transparent 64%),',
      '    radial-gradient(ellipse 60% 42% at 85% 84%, rgba(66,27,41,0.82) 0%, transparent 60%),',
      '    linear-gradient(148deg, #3A1724 0%, #1D1015 48%, #12080C 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',

      /* 2. Optical Glass Slabs (Main Container & Host Control Deck) */
      'body.has-ps-deck .main .stack, body.has-ps-landscape .main .stack,',
      '#honda-portrait-deck {',
      '  backdrop-filter: blur(8px) saturate(125%) !important;',
      '  -webkit-backdrop-filter: blur(8px) saturate(125%) !important;',
      '  transform: translateZ(0);',
      '  background: linear-gradient(165deg, rgba(255,250,252,0.56) 0%, rgba(241,221,224,0.34) 55%, rgba(255,244,246,0.46) 100%) !important;',
      '  border: 1px solid rgba(255,252,253,0.78) !important;',
      '  box-shadow:',
      '    inset 0 1.5px 1px rgba(255,255,255,0.92),',
      '    inset 0 -2px 8px rgba(112,43,64,0.14),',
      '    inset 1px 0 1px rgba(255,255,255,0.55),',
      '    inset -1px 0 1px rgba(166,76,97,0.20),',
      '    0 18px 40px -12px rgba(66,27,41,0.24),',
      '    0 2px 8px rgba(29,16,21,0.06) !important;',
      '}',
      'html[data-theme="dark"] body.has-ps-deck .main .stack, html[data-theme="dark"] body.has-ps-landscape .main .stack,',
      'html[data-theme="dark"] #honda-portrait-deck {',
      '  background: linear-gradient(165deg, rgba(166,76,97,0.20) 0%, rgba(66,27,41,0.36) 52%, rgba(29,16,21,0.52) 100%) !important;',
      '  border: 1px solid rgba(241,221,224,0.26) !important;',
      '  box-shadow:',
      '    inset 0 1.5px 1px rgba(241,221,224,0.34),',
      '    inset 0 -2px 10px rgba(0,0,0,0.45),',
      '    inset 1px 0 1px rgba(210,139,150,0.22),',
      '    inset -1px 0 1px rgba(166,76,97,0.18),',
      '    0 20px 44px -10px rgba(0,0,0,0.62) !important;',
      '}',

      /* 3. Inner Cards (Header, Motor Picker, DP/Cicilan boxes, Dealer strip) */
      'body.has-ps-deck .header, body.has-ps-deck #openPicker, body.has-ps-deck .stack > .card.d2, body.has-ps-deck .live-ios-dealer-strip,',
      'body.has-ps-landscape .header, body.has-ps-landscape #openPicker, body.has-ps-landscape .stack > .card.d2, body.has-ps-landscape .live-ios-dealer-strip,',
      '.psd-sbox {',
      '  backdrop-filter: none !important;',
      '  -webkit-backdrop-filter: none !important;',
      '  background: linear-gradient(180deg, rgba(255,255,255,0.68) 0%, rgba(255,244,247,0.44) 100%) !important;',
      '  border: 0.75px solid rgba(255,255,255,0.86) !important;',
      '  box-shadow:',
      '    inset 0 1px 0.5px rgba(255,255,255,0.95),',
      '    inset 0 -1.5px 4px rgba(112,43,64,0.10),',
      '    0 6px 18px -6px rgba(66,27,41,0.14) !important;',
      '}',
      'html[data-theme="dark"] body.has-ps-deck .header, html[data-theme="dark"] body.has-ps-deck #openPicker, html[data-theme="dark"] body.has-ps-deck .stack > .card.d2, html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip,',
      'html[data-theme="dark"] body.has-ps-landscape .header, html[data-theme="dark"] body.has-ps-landscape #openPicker, html[data-theme="dark"] body.has-ps-landscape .stack > .card.d2, html[data-theme="dark"] body.has-ps-landscape .live-ios-dealer-strip,',
      'html[data-theme="dark"] .psd-sbox {',
      '  background: linear-gradient(180deg, rgba(241,221,224,0.12) 0%, rgba(66,27,41,0.34) 100%) !important;',
      '  border: 0.75px solid rgba(241,221,224,0.22) !important;',
      '  box-shadow:',
      '    inset 0 1px 0.5px rgba(241,221,224,0.26),',
      '    inset 0 -1.5px 5px rgba(0,0,0,0.38),',
      '    0 8px 20px -6px rgba(0,0,0,0.45) !important;',
      '}',

      /* 4. Hero Slab (#resultCard) — Ray-traced Velvet Burgundy Crystal */
      '#resultCard {',
      '  background: linear-gradient(142deg, rgba(182,92,113,0.88) 0%, rgba(112,43,64,0.92) 48%, rgba(66,27,41,0.96) 100%) !important;',
      '  backdrop-filter: none !important;',
      '  -webkit-backdrop-filter: none !important;',
      '  transform: translateZ(0);',
      '  border: 1px solid rgba(241,221,224,0.42) !important;',
      '  box-shadow:',
      '    inset 0 1.5px 1px rgba(255,235,239,0.58),',
      '    inset 0 -3px 10px rgba(29,16,21,0.42),',
      '    inset 1.5px 0 2px rgba(241,221,224,0.22),',
      '    0 16px 34px -8px rgba(66,27,41,0.46),',
      '    0 2px 6px rgba(29,16,21,0.18) !important;',
      '}',
      '#resultCard::before {',
      '  background: radial-gradient(ellipse 65% 45% at 24% 8%, rgba(255,240,243,0.30) 0%, transparent 65%) !important;',
      '}',

      /* 5. Convex Liquid Pills (Buttons, Tenor Active, Nav) */
      '.psd-btn, .psd-act, .psd-qbtn, .psd-nudge {',
      '  background: linear-gradient(180deg, rgba(255,255,255,0.78) 0%, rgba(241,221,224,0.46) 54%, rgba(255,250,252,0.58) 100%) !important;',
      '  border: 0.75px solid rgba(255,255,255,0.88) !important;',
      '  box-shadow:',
      '    inset 0 1px 0.5px rgba(255,255,255,0.96),',
      '    inset 0 -1.5px 3px rgba(112,43,64,0.12),',
      '    0 4px 10px -3px rgba(66,27,41,0.14) !important;',
      '}',
      'html[data-theme="dark"] .psd-btn, html[data-theme="dark"] .psd-act, html[data-theme="dark"] .psd-qbtn, html[data-theme="dark"] .psd-nudge {',
      '  background: linear-gradient(180deg, rgba(241,221,224,0.16) 0%, rgba(66,27,41,0.38) 54%, rgba(166,76,97,0.14) 100%) !important;',
      '  border: 0.75px solid rgba(241,221,224,0.24) !important;',
      '  box-shadow:',
      '    inset 0 1px 0.5px rgba(241,221,224,0.30),',
      '    inset 0 -1.5px 4px rgba(0,0,0,0.40),',
      '    0 5px 12px -4px rgba(0,0,0,0.50) !important;',
      '}',
      '.psd-tenor.is-active {',
      '  background: linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(241,221,224,0.82) 100%) !important;',
      '  border: 0.75px solid rgba(255,255,255,0.96) !important;',
      '  box-shadow: inset 0 1.5px 0 #FFFFFF, inset 0 -1.5px 3px rgba(112,43,64,0.14), 0 4px 12px rgba(66,27,41,0.16) !important;',
      '}',
      'html[data-theme="dark"] .psd-tenor.is-active {',
      '  background: linear-gradient(180deg, rgba(166,76,97,0.72) 0%, rgba(112,43,64,0.82) 100%) !important;',
      '  color: #F1DDE0 !important;',
      '  border: 0.75px solid rgba(241,221,224,0.42) !important;',
      '  box-shadow: inset 0 1px 0 rgba(255,240,243,0.46), 0 4px 14px rgba(112,43,64,0.46) !important;',
      '}',
      '.psd-tenors {',
      '  background: linear-gradient(180deg, rgba(112,43,64,0.12) 0%, rgba(255,255,255,0.30) 100%) !important;',
      '  border: 0.75px solid rgba(255,255,255,0.55) !important;',
      '  box-shadow: inset 0 1.5px 4px rgba(66,27,41,0.12) !important;',
      '}',
      'html[data-theme="dark"] .psd-tenors {',
      '  background: linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(66,27,41,0.28) 100%) !important;',
      '  border: 0.75px solid rgba(241,221,224,0.16) !important;',
      '  box-shadow: inset 0 1.5px 5px rgba(0,0,0,0.45) !important;',
      '}',
      '.psd-qbtn.is-on {',
      '  border-color: rgba(48,209,88,0.48) !important;',
      '}',
      '.psd-qbtn.is-afk {',
      '  background: linear-gradient(180deg, rgba(255,196,90,0.30) 0%, rgba(255,159,10,0.18) 100%) !important;',
      '  border-color: rgba(255,159,10,0.46) !important;',
      '}',
      '.psd-qbtn.is-gear {',
      '  background: linear-gradient(180deg, rgba(100,180,255,0.26) 0%, rgba(10,132,255,0.14) 100%) !important;',
      '  border-color: rgba(10,132,255,0.34) !important;',
      '}',
      '.picker-emoji {',
      '  background: linear-gradient(145deg, rgba(255,250,252,0.90) 0%, rgba(241,221,224,0.72) 100%) !important;',
      '  border: 0.75px solid rgba(255,255,255,0.88) !important;',
      '  box-shadow: inset 0 1px 1px rgba(255,255,255,0.90), 0 4px 10px -4px rgba(66,27,41,0.18) !important;',
      '}',
      'html[data-theme="dark"] .picker-emoji {',
      '  background: linear-gradient(145deg, rgba(241,221,224,0.88) 0%, rgba(210,139,150,0.48) 100%) !important;',
      '  border: 0.75px solid rgba(241,221,224,0.42) !important;',
      '  box-shadow: inset 0 1px 2px rgba(255,245,247,0.52), inset 0 -2px 5px rgba(66,27,41,0.22), 0 6px 14px -4px rgba(0,0,0,0.42) !important;',
      '}',
      '.picker-emoji img {',
      '  width: 100% !important; height: 100% !important;',
      '  object-fit: contain !important; padding: 0 !important; display: block !important;',
      '  mix-blend-mode: multiply !important;',
      '  filter: contrast(1.04) saturate(1.05) !important;',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function init() {
    injectStyles();
    injectLiquidGlass();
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
