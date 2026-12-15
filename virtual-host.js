/* =========================================================
   virtual-host.js — Dynamic Island Assistant (Multi-Ekspresi)
   ========================================================= */
(function () {
  'use strict';

  var reactionTimer = null;
  var lookInterval = null;
  var blinkInterval = null;
  var currentMode = 'idle';

  var ASSISTANT_DATA = {
    idle:       { capsuleW: 60, capsuleH: 24, lookX: 0,    lookY: 0.4,  eyeScaleX: 1,    eyeScaleY: 1,    pupilScale: 1,    glow: 'rgba(255,255,255,0.16)' },
    reading:    { capsuleW: 72, capsuleH: 25, lookX: -2.4, lookY: 1.4,  eyeScaleX: 1.06, eyeScaleY: 0.9,  pupilScale: 1.12, glow: 'rgba(56,189,248,0.45)' },
    simulating: { capsuleW: 68, capsuleH: 25, lookX: 2.2,  lookY: 0.8,  eyeScaleX: 0.96, eyeScaleY: 0.86, pupilScale: 1.05, glow: 'rgba(250,204,21,0.45)' },
    listening:  { capsuleW: 74, capsuleH: 26, lookX: 0,    lookY: -0.8, eyeScaleX: 1.14, eyeScaleY: 1.14, pupilScale: 1.18, glow: 'rgba(230,0,18,0.65)' },
    promo:      { capsuleW: 76, capsuleH: 26, lookX: 0,    lookY: -0.4, eyeScaleX: 1.18, eyeScaleY: 1.18, pupilScale: 1.24, glow: 'rgba(255,69,58,0.75)' },
    surprised:  { capsuleW: 66, capsuleH: 27, lookX: 0,    lookY: -0.5, eyeScaleX: 1.22, eyeScaleY: 1.24, pupilScale: 0.82, glow: 'rgba(255,255,255,0.35)' },
    tada:       { capsuleW: 72, capsuleH: 26, lookX: 0,    lookY: -1.0, eyeScaleX: 1.14, eyeScaleY: 0.52, pupilScale: 1.1,  glow: 'rgba(52,199,89,0.65)' }
  };

  function injectDynamicIslandStyles() {
    if (document.getElementById('honda-dynamic-island-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-dynamic-island-styles';
    style.textContent = [
      '@keyframes diSpringBounce {',
      '  0% { transform: scale(0.92); }',
      '  45% { transform: scale(1.08); }',
      '  100% { transform: scale(1); }',
      '}',
      '#honda-dynamic-island-host {',
      '  position: fixed !important;',
      '  z-index: 2147483642 !important;',
      '  width: var(--di-w, 60px) !important;',
      '  height: var(--di-h, 24px) !important;',
      '  border-radius: 999px !important;',
      '  background: #0B0B0E !important;',
      '  border: 1px solid var(--di-glow, rgba(255, 255, 255, 0.16)) !important;',
      '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255,255,255,0.12) !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 0 8px !important;',
      '  box-sizing: border-box !important;',
      '  pointer-events: none !important;',
      '  user-select: none !important;',
      '  transition: width 0.32s cubic-bezier(0.34,1.56,0.64,1), height 0.32s cubic-bezier(0.34,1.56,0.64,1), border-color 0.25s ease, top 0.2s ease, right 0.2s ease;',
      '}',
      '#honda-dynamic-island-host.is-popping { animation: diSpringBounce 0.38s cubic-bezier(0.22, 1, 0.36, 1); }',
      '.di-eyes-wrap { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }',
      '.di-eye {',
      '  position: relative; width: 8px; height: 10.5px;',
      '  border-radius: 50% 50% 46% 46%; background: #FFFDF7; overflow: hidden;',
      '  transform: scale(var(--eye-sx, 1), var(--eye-sy, 1));',
      '  transition: transform 0.22s cubic-bezier(0.34,1.56,0.64,1);',
      '}',
      '.di-eye.is-blinking { transform: scale(1.06, 0.08) !important; }',
      '.di-pupil {',
      '  position: absolute; top: 52%; left: 50%; width: 4.6px; height: 5.4px; border-radius: 50%; background: #121216;',
      '  transform: translate3d(calc(-50% + var(--look-x, 0px)), calc(-50% + var(--look-y, 0.4px)), 0) scale(var(--pupil-s, 1));',
      '  transition: transform 0.22s ease;',
      '}',
      '.di-pupil::before { content: ""; position: absolute; top: 0.8px; right: 0.8px; width: 1.7px; height: 1.7px; border-radius: 50%; background: #FFFFFF; }'
    ].join('
');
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
      var themeBtn = header ? header.querySelector('.theme-toggle') : null;
      if (header) {
        var hr = header.getBoundingClientRect();
        if (hr.height > 20) {
          var rightOffset = 50;
          if (themeBtn) {
            var tr = themeBtn.getBoundingClientRect();
            if (tr.width > 10) {
              rightOffset = Math.round(vw - tr.left + 8);
            }
          }
          host.style.setProperty('top', Math.round(hr.top + (hr.height - 24) / 2) + 'px', 'important');
          host.style.setProperty('right', Math.max(46, rightOffset) + 'px', 'important');
          host.style.setProperty('left', 'auto', 'important');
          return;
        }
      }
    }

    var resCard = document.getElementById('resultCard');
    if (resCard) {
      var rr = resCard.getBoundingClientRect();
      if (rr.width > 100 && rr.height > 80) {
        host.style.setProperty('top', Math.max(12, Math.round(rr.top + 12)) + 'px', 'important');
        host.style.setProperty('right', Math.max(14, Math.round(vw - rr.right + 14)) + 'px', 'important');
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
    host.style.setProperty('--di-glow', cfg.glow || 'rgba(255,255,255,0.16)');
    host.classList.remove('is-popping');
    void host.offsetWidth;
    host.classList.add('is-popping');
  }

  function triggerAssistantMode(mode, durationMs) {
    currentMode = mode || 'idle';
    applyModeState(currentMode);
    clearTimeout(reactionTimer);
    if (currentMode !== 'idle') {
      reactionTimer = setTimeout(function () {
        currentMode = 'idle';
        applyModeState('idle');
      }, durationMs || 1900);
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
    }, 2800);

    var frames = [
      { x: 0, y: 0.4 }, { x: -2.2, y: -0.2 }, { x: 0, y: 0.4 }, { x: 2.2, y: 0.3 }, { x: 0, y: -0.6 }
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
    }, 1650);
  }

  function bindInteractiveReactions() {
    document.addEventListener('input', function (e) {
      if (e.target && (e.target.id === 'dpSlider' || e.target.id === 'cicilanSlider')) {
        triggerAssistantMode('simulating', 1100);
      }
    });
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      if (e.target.closest('.motor-item')) triggerAssistantMode('surprised', 1400);
      else if (e.target.closest('.tenor-chip')) triggerAssistantMode('simulating', 1100);
      else if (e.target.closest('#promo-btn-float')) triggerAssistantMode('promo', 2000);
      else if (e.target.closest('#voice-btn-float')) triggerAssistantMode('listening', 2800);
    });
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

  window.triggerHondaAssistantMode = triggerAssistantMode;
  window.addEventListener('honda:assistant-reaction', function (ev) {
    if (ev && ev.detail && ev.detail.mode) triggerAssistantMode(ev.detail.mode, ev.detail.duration || 1800);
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
  bindInteractiveReactions();
  startLivingLoops();
  setInterval(function () {
    var h = document.getElementById('honda-dynamic-island-host');
    if (h) positionDynamicIsland(h);
  }, 500);
})();
