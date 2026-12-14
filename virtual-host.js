/* =========================================================
   virtual-host.js (1/2) — Dynamic Island Living Eyes Assistant + Quota Badge Cleaner
   ========================================================= */
(function () {
  'use strict';

  var reactionTimer = null;
  var lookInterval = null;
  var blinkInterval = null;
  var currentMode = 'idle';

  var ASSISTANT_DATA = {
    idle: {
      capsuleW: 86,
      capsuleH: 30,
      lookX: 0,
      lookY: 0,
      eyeScaleY: 1,
      pupilScale: 1,
      badge: ''
    },
    reading: {
      capsuleW: 104,
      capsuleH: 32,
      lookX: -3.2,
      lookY: -0.6,
      eyeScaleY: 1.14,
      pupilScale: 1.18,
      badge: 'BACA'
    },
    simulating: {
      capsuleW: 98,
      capsuleH: 32,
      lookX: 2.2,
      lookY: 0.8,
      eyeScaleY: 1.08,
      pupilScale: 0.92,
      badge: 'HITUNG'
    },
    floor15: {
      capsuleW: 106,
      capsuleH: 32,
      lookX: 0,
      lookY: -1.2,
      eyeScaleY: 1.2,
      pupilScale: 1.12,
      badge: 'MIN 15%'
    },
    event: {
      capsuleW: 94,
      capsuleH: 31,
      lookX: 0,
      lookY: -1.4,
      eyeScaleY: 0.86,
      pupilScale: 1.15,
      badge: 'LIVE'
    }
  };

  function injectDynamicIslandStyles() {
    if (document.getElementById('honda-dynamic-island-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-dynamic-island-styles';
    style.textContent = [
      '#honda-dynamic-island-host {',
      '  position: fixed;',
      '  top: 12px;',
      '  right: 14px;',
      '  z-index: 2147483640;',
      '  width: var(--di-w, 86px);',
      '  height: var(--di-h, 30px);',
      '  border-radius: 999px;',
      '  background: radial-gradient(circle at 28% 18%, rgba(255,255,255,0.16), rgba(18,19,24,0.97) 52%, #090A0D 100%);',
      '  border: 1px solid rgba(255, 255, 255, 0.16);',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.36), inset 0 1px 1px rgba(255, 255, 255, 0.24);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 6px;',
      '  padding: 0 10px;',
      '  box-sizing: border-box;',
      '  pointer-events: none;',
      '  user-select: none;',
      '  transition: width 0.36s cubic-bezier(0.34, 1.56, 0.64, 1), height 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.28s ease, box-shadow 0.28s ease;',
      '  will-change: width, height, transform;',
      '}',
      '#honda-dynamic-island-host::after {',
      '  content: "";',
      '  position: absolute;',
      '  inset: 1px;',
      '  border-radius: 999px;',
      '  background: linear-gradient(180deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0) 58%);',
      '  pointer-events: none;',
      '}',
      '#honda-dynamic-island-host.is-active-react {',
      '  box-shadow: 0 10px 26px rgba(230, 0, 18, 0.28), 0 0 0 1.5px rgba(255, 69, 58, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.28);',
      '}',
      '.di-eyes-wrap {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 7px;',
      '}',
      '.di-eye {',
      '  position: relative;',
      '  width: 11px;',
      '  height: 14px;',
      '  border-radius: 999px;',
      '  background: radial-gradient(circle at 50% 45%, #FFFDF7 65%, #FDE8C8 100%);',
      '  box-shadow: 0 0 8px rgba(255, 244, 214, 0.45);',
      '  overflow: hidden;',
      '  transform: scaleY(var(--eye-sy, 1));',
      '  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);',
      '  will-change: transform;',
      '}',
      '.di-eye.is-blinking {',
      '  transform: scaleY(0.08) !important;',
      '}',
      '.di-pupil {',
      '  position: absolute;',
      '  top: 50%;',
      '  left: 50%;',
      '  width: 5.2px;',
      '  height: 6.4px;',
      '  border-radius: 999px;',
      '  background: #101116;',
      '  transform: translate3d(calc(-50% + var(--look-x, 0px)), calc(-50% + var(--look-y, 0px)), 0) scale(var(--pupil-s, 1));',
      '  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);',
      '  will-change: transform;',
      '}',
      '.di-pupil::after {',
      '  content: "";',
      '  position: absolute;',
      '  top: 1px;',
      '  right: 0.8px;',
      '  width: 1.8px;',
      '  height: 1.8px;',
      '  border-radius: 50%;',
      '  background: #FFFFFF;',
      '}',
      '.di-status-dot {',
      '  width: 5px;',
      '  height: 5px;',
      '  border-radius: 50%;',
      '  background: #34C759;',
      '  box-shadow: 0 0 6px rgba(52, 199, 89, 0.8);',
      '  flex-shrink: 0;',
      '  transition: background 0.25s ease, box-shadow 0.25s ease;',
      '}',
      '.di-status-dot.is-warn {',
      '  background: #FFCC00;',
      '  box-shadow: 0 0 7px rgba(255, 204, 0, 0.85);',
      '}',
      '.di-status-dot.is-alert {',
      '  background: #FF453A;',
      '  box-shadow: 0 0 7px rgba(255, 69, 58, 0.85);',
      '}',
      '[data-honda-hidden-quota="1"] {',
      '  display: none !important;',
      '  visibility: hidden !important;',
      '  opacity: 0 !important;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
   /* =========================================================
     virtual-host.js (2/2) — Cleaner, Position & Living Loops
     ========================================================= */

  /* Hapus pill "KUOTA TERBATAS" yang bertumpuk di belakang kapsul asisten */
  function removeQuotaBadgeFromResultCard() {
    var root = document.getElementById('resultCard') || document.body;
    if (!root) return;

    var nodes = root.querySelectorAll('div, span, p, button, a, label');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === 'resultCard' || el.id === 'honda-dynamic-island-host') continue;
      if (el.children.length > 3) continue;

      var txt = (el.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase();
      if (txt.indexOf('KUOTA TERBATAS') !== -1 || txt.indexOf('KUOTA TER') !== -1) {
        el.setAttribute('data-honda-hidden-quota', '1');
        el.style.setProperty('display', 'none', 'important');
      }
    }
  }

  /* Sembunyikan avatar/overlay virtual host lama agar tidak tumpang tindih */
  function hideLegacyVirtualHostElements() {
    var selectors = [
      '#honda-virtual-host',
      '#virtual-host',
      '#vh-container',
      '#vh-avatar',
      '.vh-widget',
      '.vh-floating'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var nodes = document.querySelectorAll(selectors[i]);
      for (var j = 0; j < nodes.length; j++) {
        var el = nodes[j];
        if (el.id !== 'honda-dynamic-island-host') {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    }
    removeQuotaBadgeFromResultCard();
  }

  function positionDynamicIsland(host) {
    var resCard = document.getElementById('resultCard');
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isLandscape = vw > vh && vh <= 600;

    if (isLandscape && resCard) {
      var r = resCard.getBoundingClientRect();
      if (r.width > 100 && r.height > 80) {
        host.style.top = Math.max(10, Math.round(r.top + 10)) + 'px';
        host.style.right = Math.max(12, Math.round(vw - r.right + 12)) + 'px';
        host.style.left = 'auto';
        return;
      }
    }

    host.style.top = '12px';
    host.style.right = '14px';
    host.style.left = 'auto';
  }

  function getOrCreateDynamicIsland() {
    injectDynamicIslandStyles();
    hideLegacyVirtualHostElements();

    var host = document.getElementById('honda-dynamic-island-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'honda-dynamic-island-host';
      host.setAttribute('aria-label', 'Asisten Kapsul');
      host.innerHTML = [
        '<span class="di-eyes-wrap">',
        '  <span class="di-eye" id="diEyeLeft"><span class="di-pupil" id="diPupilLeft"></span></span>',
        '  <span class="di-eye" id="diEyeRight"><span class="di-pupil" id="diPupilRight"></span></span>',
        '</span>',
        '<span class="di-status-dot" id="diStatusDot"></span>'
      ].join('');
      (document.documentElement || document.body).appendChild(host);
    }

    positionDynamicIsland(host);
    applyModeState(currentMode);
    return host;
  }

  function applyModeState(mode) {
    var host = document.getElementById('honda-dynamic-island-host');
    if (!host) return;
    var cfg = ASSISTANT_DATA[mode] || ASSISTANT_DATA.idle;

    host.style.setProperty('--di-w', cfg.capsuleW + 'px');
    host.style.setProperty('--di-h', cfg.capsuleH + 'px');
    host.style.setProperty('--eye-sy', String(cfg.eyeScaleY));
    host.style.setProperty('--pupil-s', String(cfg.pupilScale));
    host.style.setProperty('--look-x', cfg.lookX + 'px');
    host.style.setProperty('--look-y', cfg.lookY + 'px');

    var dot = document.getElementById('diStatusDot');
    if (dot) {
      dot.classList.remove('is-warn', 'is-alert');
      if (mode === 'floor15') dot.classList.add('is-alert');
      else if (mode === 'reading' || mode === 'simulating') dot.classList.add('is-warn');
    }

    if (mode !== 'idle') host.classList.add('is-active-react');
    else host.classList.remove('is-active-react');
  }

  function triggerAssistantMode(mode, durationMs) {
    currentMode = mode || 'idle';
    getOrCreateDynamicIsland();
    applyModeState(currentMode);

    clearTimeout(reactionTimer);
    if (currentMode !== 'idle') {
      reactionTimer = setTimeout(function () {
        currentMode = 'idle';
        applyModeState('idle');
      }, durationMs || 2200);
    }
  }

  function blinkEyesOnce() {
    var leftEye = document.getElementById('diEyeLeft');
    var rightEye = document.getElementById('diEyeRight');
    if (!leftEye || !rightEye) return;

    leftEye.classList.add('is-blinking');
    rightEye.classList.add('is-blinking');
    setTimeout(function () {
      leftEye.classList.remove('is-blinking');
      rightEye.classList.remove('is-blinking');
    }, 145);
  }

  function startLivingLoops() {
    clearInterval(blinkInterval);
    clearInterval(lookInterval);

    blinkInterval = setInterval(function () {
      if (currentMode === 'idle') blinkEyesOnce();
    }, 3400);

    var lookFrames = [
      { x: 0, y: 0 },
      { x: -2.4, y: -0.4 },
      { x: 0, y: 0 },
      { x: 2.4, y: 0.4 },
      { x: 0, y: 0.6 }
    ];
    var idx = 0;
    lookInterval = setInterval(function () {
      if (currentMode !== 'idle') return;
      idx = (idx + 1) % lookFrames.length;
      var host = document.getElementById('honda-dynamic-island-host');
      if (host) {
        host.style.setProperty('--look-x', lookFrames[idx].x + 'px');
        host.style.setProperty('--look-y', lookFrames[idx].y + 'px');
      }
    }, 2200);
  }

  function watchAndCleanQuotaBadge() {
    removeQuotaBadgeFromResultCard();
    if (typeof MutationObserver !== 'function') return;
    var target = document.getElementById('resultCard') || document.body;
    if (!target) return;

    var observer = new MutationObserver(function () {
      removeQuotaBadgeFromResultCard();
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  window.addEventListener('honda:assistant-reaction', function (ev) {
    var d = ev && ev.detail;
    if (!d || !d.mode) return;
    if (d.mode === 'reading') triggerAssistantMode('reading', 2400);
    else if (d.mode === 'floor15') triggerAssistantMode('floor15', 2600);
    else if (d.mode === 'simulating') triggerAssistantMode('simulating', 2200);
    else if (d.mode === 'event') triggerAssistantMode('event', 1800);
  });

  window.addEventListener('resize', function () {
    var host = getOrCreateDynamicIsland();
    positionDynamicIsland(host);
  });

  function initVirtualHost() {
    getOrCreateDynamicIsland();
    startLivingLoops();
    watchAndCleanQuotaBadge();
  }

  initVirtualHost();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVirtualHost);
  }
  window.addEventListener('load', function () {
    initVirtualHost();
    setTimeout(hideLegacyVirtualHostElements, 400);
    setTimeout(removeQuotaBadgeFromResultCard, 1200);
  });

  window.setDynamicIslandMode = triggerAssistantMode;
})();
