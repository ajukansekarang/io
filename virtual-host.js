/* =========================================================
   virtual-host.js — Dynamic Island Eyes (Selalu Aktif)
   ========================================================= */
(function () {
  'use strict';

  var reactionTimer = null;
  var lookInterval = null;
  var blinkInterval = null;
  var currentMode = 'idle';

  var ASSISTANT_DATA = {
    idle: { capsuleW: 62, capsuleH: 24, lookX: 0, lookY: 0.4, eyeScaleX: 1, eyeScaleY: 1, pupilScale: 1 },
    reading: { capsuleW: 70, capsuleH: 25, lookX: -2.2, lookY: -0.3, eyeScaleX: 1.04, eyeScaleY: 0.92, pupilScale: 1.06 },
    simulating: { capsuleW: 68, capsuleH: 25, lookX: 1.8, lookY: 0.7, eyeScaleX: 0.98, eyeScaleY: 0.94, pupilScale: 1 },
    tada: { capsuleW: 72, capsuleH: 26, lookX: 0, lookY: -1, eyeScaleX: 1.1, eyeScaleY: 0.56, pupilScale: 1.08 }
  };

  function injectDynamicIslandStyles() {
    if (document.getElementById('honda-dynamic-island-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-dynamic-island-styles';
    style.textContent = [
      '#honda-dynamic-island-host {',
      '  position: fixed !important;',
      '  z-index: 2147483642 !important;',
      '  width: var(--di-w, 62px) !important;',
      '  height: var(--di-h, 24px) !important;',
      '  border-radius: 999px !important;',
      '  background: #0B0B0D !important;',
      '  border: 1px solid rgba(255, 255, 255, 0.16) !important;',
      '  box-shadow: 0 5px 14px rgba(0, 0, 0, 0.32) !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 0 8px !important;',
      '  box-sizing: border-box !important;',
      '  pointer-events: none !important;',
      '  user-select: none !important;',
      '  transition: width 0.3s ease, height 0.3s ease, top 0.25s ease, right 0.25s ease;',
      '}',
      '.di-eyes-wrap { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }',
      '.di-eye {',
      '  position: relative; width: 8px; height: 10px;',
      '  border-radius: 50% 50% 46% 46%; background: #FFF9EE; overflow: hidden;',
      '  transform: scale(var(--eye-sx, 1), var(--eye-sy, 1));',
      '  transition: transform 0.2s ease;',
      '}',
      '.di-eye.is-blinking { transform: scale(1.05, 0.08) !important; }',
      '.di-pupil {',
      '  position: absolute; top: 52%; left: 50%; width: 4.5px; height: 5.2px; border-radius: 50%; background: #141418;',
      '  transform: translate3d(calc(-50% + var(--look-x, 0px)), calc(-50% + var(--look-y, 0.4px)), 0) scale(var(--pupil-s, 1));',
      '}',
      '.di-pupil::before { content: ""; position: absolute; top: 0.8px; right: 0.8px; width: 1.6px; height: 1.6px; border-radius: 50%; background: #FFFFFF; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function positionDynamicIsland(host) {
    if (!host) return;
    var rootHost = document.documentElement || document.body;
    if (host.parentNode !== rootHost) rootHost.appendChild(host);

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw && vw <= 768;

    if (isPortrait) {
      var header = document.querySelector('.header');
      if (header) {
        var hr = header.getBoundingClientRect();
        if (hr.height > 20) {
          host.style.setProperty('top', Math.round(hr.top + (hr.height - 24) / 2) + 'px', 'important');
          host.style.setProperty('right', Math.max(46, Math.round(vw - hr.right + 44)) + 'px', 'important');
          host.style.setProperty('left', 'auto', 'important');
          return;
        }
      }
    }

    var resCard = document.getElementById('resultCard');
    if (resCard) {
      var rr = resCard.getBoundingClientRect();
      if (rr.width > 100 && rr.height > 80) {
        host.style.setProperty('top', Math.max(10, Math.round(rr.top + 10)) + 'px', 'important');
        host.style.setProperty('right', Math.max(12, Math.round(vw - rr.right + 12)) + 'px', 'important');
        host.style.setProperty('left', 'auto', 'important');
        return;
      }
    }

    host.style.setProperty('top', '12px', 'important');
    host.style.setProperty('right', '14px', 'important');
    host.style.setProperty('left', 'auto', 'important');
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
  }

  function triggerAssistantMode(mode, durationMs) {
    currentMode = mode || 'idle';
    applyModeState(currentMode);
    clearTimeout(reactionTimer);
    if (currentMode !== 'idle') {
      reactionTimer = setTimeout(function () {
        currentMode = 'idle';
        applyModeState('idle');
      }, durationMs || 1800);
    }
  }

  function startLivingLoops() {
    clearInterval(blinkInterval);
    clearInterval(lookInterval);
    blinkInterval = setInterval(function () {
      var l = document.getElementById('diEyeLeft');
      var r = document.getElementById('diEyeRight');
      if (!l || !r || currentMode !== 'idle') return;
      l.classList.add('is-blinking');
      r.classList.add('is-blinking');
      setTimeout(function () {
        l.classList.remove('is-blinking');
        r.classList.remove('is-blinking');
      }, 130);
    }, 3000);

    var frames = [
      { x: 0, y: 0.4 }, { x: -2, y: -0.2 }, { x: 0, y: 0.4 }, { x: 2, y: 0.3 }
    ];
    var idx = 0;
    lookInterval = setInterval(function () {
      if (currentMode !== 'idle') return;
      idx = (idx + 1) % frames.length;
      var host = document.getElementById('honda-dynamic-island-host');
      if (host) {
        host.style.setProperty('--look-x', frames[idx].x + 'px');
        host.style.setProperty('--look-y', frames[idx].y + 'px');
      }
    }, 1800);
  }

  function init() {
    injectDynamicIslandStyles();
    var host = document.getElementById('honda-dynamic-island-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'honda-dynamic-island-host';
      host.innerHTML = '<span class="di-eyes-wrap"><span class="di-eye" id="diEyeLeft"><span class="di-pupil"></span></span><span class="di-eye" id="diEyeRight"><span class="di-pupil"></span></span></span>';
      (document.documentElement || document.body).appendChild(host);
    }
    positionDynamicIsland(host);
    applyModeState(currentMode);
  }

  window.addEventListener('honda:assistant-reaction', function (ev) {
    if (ev && ev.detail && ev.detail.mode) triggerAssistantMode(ev.detail.mode, 1700);
  });
  window.addEventListener('resize', function () {
    var h = document.getElementById('honda-dynamic-island-host');
    if (h) positionDynamicIsland(h);
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      var h = document.getElementById('honda-dynamic-island-host');
      if (h) positionDynamicIsland(h);
    }, 180);
  });

  init();
  startLivingLoops();
  setInterval(function () {
    var h = document.getElementById('honda-dynamic-island-host');
    if (h) positionDynamicIsland(h);
  }, 600);
})();
