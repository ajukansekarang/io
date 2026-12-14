/* =========================================================
   virtual-host.js (1/2) — Solid Black Cute Dynamic Island Eyes
   ========================================================= */
(function () {
  'use strict';

  var reactionTimer = null;
  var lookInterval = null;
  var blinkInterval = null;
  var currentMode = 'idle';

  var ASSISTANT_DATA = {
    idle: {
      capsuleW: 74,
      capsuleH: 30,
      lookX: 0,
      lookY: 0.4,
      eyeScaleX: 1,
      eyeScaleY: 1,
      pupilScale: 1
    },
    reading: {
      capsuleW: 86,
      capsuleH: 31,
      lookX: -2.5,
      lookY: -0.4,
      eyeScaleX: 1.04,
      eyeScaleY: 0.92,
      pupilScale: 1.08
    },
    simulating: {
      capsuleW: 82,
      capsuleH: 31,
      lookX: 1.8,
      lookY: 0.8,
      eyeScaleX: 0.96,
      pupilScale: 0.95,
      eyeScaleY: 0.94
    },
    tada: {
      capsuleW: 88,
      capsuleH: 32,
      lookX: 0,
      lookY: -1.2,
      eyeScaleX: 1.12,
      eyeScaleY: 0.52,
      pupilScale: 1.1
    },
    floor15: {
      capsuleW: 84,
      capsuleH: 31,
      lookX: 0,
      lookY: -0.6,
      eyeScaleX: 1.06,
      eyeScaleY: 1.04,
      pupilScale: 1.05
    },
    event: {
      capsuleW: 82,
      capsuleH: 31,
      lookX: 0,
      lookY: -0.8,
      eyeScaleX: 1.08,
      eyeScaleY: 0.62,
      pupilScale: 1.08
    }
  };

  function injectDynamicIslandStyles() {
    if (document.getElementById('honda-dynamic-island-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-dynamic-island-styles';
    style.textContent = [
      '@keyframes diCuteBreath {',
      '  0%, 100% { transform: translateY(0px) scale(1); }',
      '  50% { transform: translateY(-1.5px) scale(1.02, 0.985); }',
      '}',
      '@keyframes diCuteCuriousTilt {',
      '  0% { transform: rotate(0deg) scale(1); }',
      '  40% { transform: rotate(-3.5deg) scale(1.04); }',
      '  100% { transform: rotate(-2deg) scale(1.02); }',
      '}',
      '@keyframes diCuteHappyHop {',
      '  0% { transform: translateY(0) scale(1); }',
      '  26% { transform: translateY(-5px) scale(1.12, 0.9); }',
      '  55% { transform: translateY(1px) scale(0.95, 1.06); }',
      '  80% { transform: translateY(-2px) scale(1.03, 0.98); }',
      '  100% { transform: translateY(0) scale(1); }',
      '}',
      '#honda-dynamic-island-host {',
      '  position: fixed;',
      '  top: 12px;',
      '  right: 14px;',
      '  z-index: 2147483640;',
      '  width: var(--di-w, 74px);',
      '  height: var(--di-h, 30px);',
      '  border-radius: 999px;',
      '  background: #0B0B0D;',
      '  border: 1px solid rgba(255, 255, 255, 0.12);',
      '  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.34);',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 0 10px;',
      '  box-sizing: border-box;',
      '  pointer-events: none;',
      '  user-select: none;',
      '  animation: diCuteBreath 3.4s ease-in-out infinite;',
      '  transition: width 0.38s cubic-bezier(0.34, 1.56, 0.64, 1), height 0.34s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.28s ease;',
      '  will-change: width, height, transform;',
      '}',
      '#honda-dynamic-island-host.is-reading-react {',
      '  animation: diCuteCuriousTilt 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;',
      '}',
      '#honda-dynamic-island-host.is-active-react {',
      '  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.42), 0 0 0 1.5px rgba(255, 255, 255, 0.18);',
      '}',
      '#honda-dynamic-island-host.is-tada-react {',
      '  animation: diCuteHappyHop 0.62s cubic-bezier(0.22, 1, 0.36, 1);',
      '  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45), 0 0 0 1.5px rgba(255, 224, 102, 0.55);',
      '}',
      '.di-eyes-wrap {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 9px;',
      '}',
      '.di-eye {',
      '  position: relative;',
      '  width: 9.5px;',
      '  height: 11.5px;',
      '  border-radius: 50% 50% 46% 46%;',
      '  background: #FFF9EE;',
      '  overflow: hidden;',
      '  transform: scale(var(--eye-sx, 1), var(--eye-sy, 1));',
      '  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), border-radius 0.2s ease, background 0.2s ease;',
      '  will-change: transform;',
      '}',
      '#honda-dynamic-island-host.is-tada-react .di-eye {',
      '  border-radius: 999px 999px 3px 3px;',
      '  background: #FFE57F;',
      '}',
      '.di-eye.is-blinking {',
      '  transform: scale(1.08, 0.08) !important;',
      '}',
      '.di-pupil {',
      '  position: absolute;',
      '  top: 52%;',
      '  left: 50%;',
      '  width: 5.4px;',
      '  height: 6.2px;',
      '  border-radius: 50%;',
      '  background: #141418;',
      '  transform: translate3d(calc(-50% + var(--look-x, 0px)), calc(-50% + var(--look-y, 0.4px)), 0) scale(var(--pupil-s, 1));',
      '  transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);',
      '  will-change: transform;',
      '}',
      '.di-pupil::before {',
      '  content: "";',
      '  position: absolute;',
      '  top: 0.9px;',
      '  right: 0.9px;',
      '  width: 2px;',
      '  height: 2px;',
      '  border-radius: 50%;',
      '  background: #FFFFFF;',
      '}',
      '.di-pupil::after {',
      '  content: "";',
      '  position: absolute;',
      '  bottom: 1.1px;',
      '  left: 1.1px;',
      '  width: 1px;',
      '  height: 1px;',
      '  border-radius: 50%;',
      '  background: rgba(255, 255, 255, 0.85);',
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
     virtual-host.js (2/2) — Cleaner, Position & Cute Loops
     ========================================================= */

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
        '</span>'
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
    host.style.setProperty('--eye-sx', String(cfg.eyeScaleX || 1));
    host.style.setProperty('--eye-sy', String(cfg.eyeScaleY || 1));
    host.style.setProperty('--pupil-s', String(cfg.pupilScale || 1));
    host.style.setProperty('--look-x', cfg.lookX + 'px');
    host.style.setProperty('--look-y', cfg.lookY + 'px');

    host.classList.remove('is-active-react', 'is-tada-react', 'is-reading-react');
    if (mode === 'tada') {
      void host.offsetWidth;
      host.classList.add('is-tada-react');
    } else if (mode === 'reading') {
      void host.offsetWidth;
      host.classList.add('is-reading-react', 'is-active-react');
    } else if (mode !== 'idle') {
      host.classList.add('is-active-react');
    }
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

  function blinkEyesOnce(doubleBlink) {
    var leftEye = document.getElementById('diEyeLeft');
    var rightEye = document.getElementById('diEyeRight');
    if (!leftEye || !rightEye) return;

    leftEye.classList.add('is-blinking');
    rightEye.classList.add('is-blinking');
    setTimeout(function () {
      leftEye.classList.remove('is-blinking');
      rightEye.classList.remove('is-blinking');

      if (doubleBlink) {
        setTimeout(function () {
          leftEye.classList.add('is-blinking');
          rightEye.classList.add('is-blinking');
          setTimeout(function () {
            leftEye.classList.remove('is-blinking');
            rightEye.classList.remove('is-blinking');
          }, 110);
        }, 120);
      }
    }, 125);
  }

  function startLivingLoops() {
    clearInterval(blinkInterval);
    clearInterval(lookInterval);

    var blinkCount = 0;
    blinkInterval = setInterval(function () {
      if (currentMode !== 'idle') return;
      blinkCount++;
      blinkEyesOnce(blinkCount % 3 === 0);
    }, 2800);

    var lookFrames = [
      { x: 0, y: 0.4, sx: 1, sy: 1 },
      { x: -2.2, y: -0.3, sx: 1.03, sy: 0.96 },
      { x: 0, y: 0.4, sx: 1, sy: 1 },
      { x: 2.2, y: 0.3, sx: 1.03, sy: 0.96 },
      { x: 0, y: 0.9, sx: 1.04, sy: 0.92 }
    ];
    var idx = 0;
    lookInterval = setInterval(function () {
      if (currentMode !== 'idle') return;
      idx = (idx + 1) % lookFrames.length;
      var f = lookFrames[idx];
      var host = document.getElementById('honda-dynamic-island-host');
      if (host) {
        host.style.setProperty('--look-x', f.x + 'px');
        host.style.setProperty('--look-y', f.y + 'px');
        host.style.setProperty('--eye-sx', String(f.sx));
        host.style.setProperty('--eye-sy', String(f.sy));
      }
    }, 1750);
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
    if (d.mode === 'tada') triggerAssistantMode('tada', 1700);
    else if (d.mode === 'reading') triggerAssistantMode('reading', 2400);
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
