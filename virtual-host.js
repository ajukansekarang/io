/* =========================================================
   virtual-host.js — Dynamic Island Eyes (Mata berubah jadi Gelombang Siri)
   ========================================================= */
(function () {
  'use strict';

  var reactionTimer = null;
  var lookInterval = null;
  var blinkInterval = null;
  var currentMode = 'idle';

  var ASSISTANT_DATA = {
    idle:       { capsuleW: 62, capsuleH: 24, lookX: 0,    lookY: 0.4,  eyeScaleX: 1,    eyeScaleY: 1,    pupilScale: 1,    glow: 'rgba(255,255,255,0.16)', anim: '' },
    reading:    { capsuleW: 70, capsuleH: 25, lookX: -2.4, lookY: -0.3, eyeScaleX: 1.06, eyeScaleY: 0.90, pupilScale: 1.08, glow: 'rgba(110,31,52,0.52)',   anim: 'di-anim-tilt' },
    simulating: { capsuleW: 68, capsuleH: 25, lookX: 2.0,  lookY: 0.8,  eyeScaleX: 0.96, eyeScaleY: 0.92, pupilScale: 1.02, glow: 'rgba(255,204,0,0.45)',   anim: 'di-anim-scan' },
    tada:       { capsuleW: 74, capsuleH: 26, lookX: 0,    lookY: -1.0, eyeScaleX: 1.14, eyeScaleY: 0.52, pupilScale: 1.10, glow: 'rgba(52,199,89,0.55)',   anim: 'di-anim-bounce' },
    listening:  { capsuleW: 68, capsuleH: 25, lookX: 0,    lookY: 0,    eyeScaleX: 1,    eyeScaleY: 1,    pupilScale: 1,    glow: 'rgba(255, 69, 58, 0.72)', anim: 'di-anim-pulse' },
    promo:      { capsuleW: 74, capsuleH: 26, lookX: 0,    lookY: -0.8, eyeScaleX: 1.18, eyeScaleY: 0.85, pupilScale: 1.15, glow: 'rgba(255,149,0,0.65)',   anim: 'di-anim-bounce' },
    surprised:  { capsuleW: 68, capsuleH: 27, lookX: 0,    lookY: -0.5, eyeScaleX: 1.22, eyeScaleY: 1.24, pupilScale: 0.82, glow: 'rgba(175,82,222,0.55)',  anim: 'di-anim-pop' },
    happy:      { capsuleW: 70, capsuleH: 25, lookX: 0,    lookY: -1.1, eyeScaleX: 1.12, eyeScaleY: 0.56, pupilScale: 1.05, glow: 'rgba(74,17,32,0.55)',   anim: 'di-anim-bounce' }
  };

  function injectDynamicIslandStyles() {
    if (document.getElementById('honda-dynamic-island-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-dynamic-island-styles';
    style.textContent = [
      '@keyframes diBounce { 0%,100%{transform:scale(1)} 40%{transform:scale(1.08,0.94)} 70%{transform:scale(0.97,1.04)} }',
      '@keyframes diPulse  { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }',
      '@keyframes diTilt   { 0%,100%{transform:rotate(0deg)} 35%{transform:rotate(-3deg)} 75%{transform:rotate(2deg)} }',
      '@keyframes diPop    { 0%{transform:scale(0.88)} 50%{transform:scale(1.12)} 100%{transform:scale(1)} }',
      '@keyframes diScan   { 0%,100%{transform:translateX(0)} 30%{transform:translateX(-2px)} 70%{transform:translateX(2px)} }',
      '@keyframes diSiriBar {',
      '  0%,100% { transform: scaleY(0.28); opacity: 0.72; }',
      '  50% { transform: scaleY(1); opacity: 1; }',
      '}',
      '#honda-dynamic-island-host {',
      '  position: fixed !important;',
      '  z-index: 2147483642 !important;',
      '  width: var(--di-w, 62px) !important;',
      '  height: var(--di-h, 24px) !important;',
      '  border-radius: 999px !important;',
      '  background: #0B0B0D !important;',
      '  border: 1px solid var(--di-glow, rgba(255, 255, 255, 0.16)) !important;',
      '  box-shadow: 0 5px 14px rgba(0, 0, 0, 0.34), 0 0 12px var(--di-glow, transparent) !important;',
      '  display: inline-flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  padding: 0 8px !important;',
      '  box-sizing: border-box !important;',
      '  pointer-events: auto !important;',
      '  cursor: pointer !important;',
      '  user-select: none !important;',
      '  overflow: hidden !important;',
      '  transition: width 0.38s cubic-bezier(.32,1.28,.64,1), height 0.38s cubic-bezier(.32,1.28,.64,1), border-radius 0.35s ease, top 0.28s ease, right 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease;',
      '}',
      '#honda-dynamic-island-host.is-listening {',
      '  border-color: rgba(255, 59, 48, 0.78) !important;',
      '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4), 0 0 16px rgba(230, 0, 18, 0.48), 0 0 10px rgba(90, 200, 250, 0.36) !important;',
      '}',
      '#honda-dynamic-island-host.di-anim-bounce { animation: diBounce 0.55s ease; }',
      '#honda-dynamic-island-host.di-anim-pulse  { animation: diPulse 1.1s ease infinite; }',
      '#honda-dynamic-island-host.di-anim-tilt   { animation: diTilt 0.6s ease; }',
      '#honda-dynamic-island-host.di-anim-pop    { animation: diPop 0.4s cubic-bezier(.34,1.56,.64,1); }',
      '#honda-dynamic-island-host.di-anim-scan   { animation: diScan 0.65s ease; }',
      '.di-eyes-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 9px; padding: 0 7px; pointer-events: none; flex-shrink: 0; }',
      '.di-eyes-wrap::before, .di-eyes-wrap::after {',
      '  content: ""; position: absolute; bottom: -1px; width: 6px; height: 3.5px; border-radius: 999px;',
      '  background: transparent; display: none;',
      '}',
      '.di-eyes-wrap::before { left: 0; }',
      '.di-eyes-wrap::after { right: 0; }',
      '/* v226 Always-on Live Host Soundwave (White=Host Live, Amber=AFK Standby, Emerald=AFK Speaking) */',
      'html body #honda-dynamic-island-host .di-eyes-wrap { display: none !important; opacity: 0 !important; }',
      '#honda-dynamic-island-host .di-siri-wave { display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 3px !important; height: 14px !important; padding: 0 2px !important; }',
      '#honda-dynamic-island-host .di-siri-wave span { width: 2.5px !important; height: 12px !important; border-radius: 99px !important; background: #FFFFFF !important; opacity: 0.92 !important; transform-origin: center !important; animation: hondaLiveWave 1.05s ease-in-out infinite !important; will-change: transform !important; }',
      '#honda-dynamic-island-host .di-siri-wave span:nth-child(1) { animation-delay: 0.00s !important; }',
      '#honda-dynamic-island-host .di-siri-wave span:nth-child(2) { animation-delay: 0.14s !important; }',
      '#honda-dynamic-island-host .di-siri-wave span:nth-child(3) { animation-delay: 0.28s !important; }',
      '#honda-dynamic-island-host .di-siri-wave span:nth-child(4) { animation-delay: 0.14s !important; }',
      '#honda-dynamic-island-host .di-siri-wave span:nth-child(5) { animation-delay: 0.00s !important; }',
      'body.afk-is-on #honda-dynamic-island-host .di-siri-wave span { background: #F59E0B !important; }',
      'body.afk-is-speaking #honda-dynamic-island-host .di-siri-wave span, #honda-dynamic-island-host.afk-di-speaking .di-siri-wave span { background: #34C759 !important; animation-duration: 0.52s !important; }',
      '@keyframes hondaLiveWave { 0%, 100% { transform: scaleY(0.32); } 50% { transform: scaleY(1); } }',
      '.di-eye {',
      '  position: relative; width: 8.5px; height: 10.5px;',
      '  border-radius: 999px;',
      '  background: linear-gradient(180deg, #FFFFFF 0%, #E6F3FF 100%);',
      '  box-shadow: 0 0 7px rgba(220, 240, 255, 0.72);',
      '  transform: translate3d(calc(var(--look-x, 0px) * 0.45), calc(var(--look-y, 0px) * 0.45), 0) scale(var(--eye-sx, 1), var(--eye-sy, 1));',
      '  transition: transform 0.22s cubic-bezier(0.32, 0.72, 0, 1), box-shadow 0.2s ease;',
      '}',
      '.di-eye::after {',
      '  content: ""; position: absolute; top: 1.8px; left: 2px; width: 2.5px; height: 2.5px; border-radius: 50%;',
      '  background: rgba(255, 255, 255, 0.95); opacity: 0.9;',
      '}',
      '.di-eye.is-blinking { transform: scale(1.14, 0.14) !important; box-shadow: 0 0 4px rgba(255,255,255,0.4); }',
      '.di-pupil { display: none !important; }',
      '.di-siri-wave {',
      '  display: none; align-items: center; justify-content: center; gap: 3px; height: 18px; flex-shrink: 0; pointer-events: none;',
      '}',
      '#honda-dynamic-island-host.is-listening .di-siri-wave, body.afk-is-on #honda-dynamic-island-host .di-siri-wave { display: inline-flex !important; }',
      'body.afk-is-on #honda-dynamic-island-host .di-siri-wave span { animation-duration: 1.05s; }',
      'body.afk-is-on #honda-dynamic-island-host.afk-di-speaking .di-siri-wave span { animation-duration: 0.55s; }',
      '.di-siri-wave span {',
      '  width: 3px; height: 15px; border-radius: 99px; transform-origin: center center; will-change: transform, opacity;',
      '  animation: diSiriBar 0.7s ease-in-out infinite;',
      '}',
      '.di-siri-wave span:nth-child(1) { background: rgba(255,255,255,0.65); animation-delay: 0s; }',
      '.di-siri-wave span:nth-child(2) { background: #FFFFFF; animation-delay: 0.14s; }',
      '.di-siri-wave span:nth-child(3) { background: #6E1F34; animation-delay: 0.28s; }',
      '.di-siri-wave span:nth-child(4) { background: #FFFFFF; animation-delay: 0.12s; }',
      '.di-siri-wave span:nth-child(5) { background: rgba(255,255,255,0.65); animation-delay: 0.24s; }',
      '@media (prefers-reduced-motion: reduce) { #honda-dynamic-island-host, .di-siri-wave span { animation: none !important; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function positionDynamicIsland(host) {
    if (!host) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw && vw <= 768;
    var isLandscapeMobile = vw > vh && vh <= 600;

    if (isPortrait || isLandscapeMobile) {
      var header = document.querySelector('.header');
      if (header) {
        var rightSlot = document.getElementById('honda-header-right-slot');
        if (!rightSlot) {
          rightSlot = document.createElement('div');
          rightSlot.id = 'honda-header-right-slot';
          header.appendChild(rightSlot);
        }
        var themeBtn = header.querySelector('.theme-toggle');
        if (themeBtn && themeBtn.parentNode !== rightSlot) {
          rightSlot.appendChild(themeBtn);
        }
        if (host.parentNode !== rightSlot) {
          rightSlot.insertBefore(host, rightSlot.firstChild);
        }
        host.style.setProperty('position', 'relative', 'important');
        host.style.setProperty('top', 'auto', 'important');
        host.style.setProperty('right', 'auto', 'important');
        host.style.setProperty('left', 'auto', 'important');
        host.style.setProperty('margin', '0', 'important');
        host.style.setProperty('flex-shrink', '0', 'important');
        return;
      }
    }

    var rootHost = document.documentElement || document.body;
    if (host.parentNode !== rootHost) rootHost.appendChild(host);
    host.style.setProperty('position', 'fixed', 'important');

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

  function trackStickmanGaze() {
    var host = document.getElementById('honda-dynamic-island-host');
    if (!host || currentMode !== 'idle') return false;
    if (!window.StickmanBuddy || typeof window.StickmanBuddy.getState !== 'function') return false;
    var sb = window.StickmanBuddy.getState();
    if (!sb || !sb.enabled) return false;

    var hr = host.getBoundingClientRect();
    if (!hr.width) return false;
    var hx = hr.left + hr.width / 2;
    var hy = hr.top + hr.height / 2;
    var dx = sb.centerX - hx;
    var dy = sb.centerY - hy;
    var lx = Math.max(-2.7, Math.min(2.7, dx / 75));
    var ly = Math.max(-1.4, Math.min(1.5, dy / 95));

    host.style.setProperty('--look-x', lx.toFixed(2) + 'px');
    host.style.setProperty('--look-y', ly.toFixed(2) + 'px');
    return true;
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

    host.classList.toggle('is-listening', mode === 'listening');
    host.classList.remove('di-anim-bounce', 'di-anim-pulse', 'di-anim-tilt', 'di-anim-pop', 'di-anim-scan');
    if (cfg.anim) {
      void host.offsetWidth;
      host.classList.add(cfg.anim);
    }
    if (mode === 'idle') trackStickmanGaze();
  }

  function triggerAssistantMode(mode, durationMs) {
    currentMode = mode || 'idle';
    applyModeState(currentMode);
    clearTimeout(reactionTimer);
    if (currentMode !== 'idle' && currentMode !== 'listening') {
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
      { x: 0, y: 0.4 }, { x: -2.1, y: -0.2 }, { x: 0, y: 0.4 }, { x: 2.1, y: 0.3 }, { x: 0, y: -0.5 }
    ];
    var idx = 0;
    lookInterval = setInterval(function () {
      if (currentMode !== 'idle') return;
      if (trackStickmanGaze()) return;
      idx = (idx + 1) % frames.length;
      var host = document.getElementById('honda-dynamic-island-host');
      if (host) {
        host.style.setProperty('--look-x', frames[idx].x + 'px');
        host.style.setProperty('--look-y', frames[idx].y + 'px');
      }
    }, 240);
  }

  function init() {
    injectDynamicIslandStyles();
    var host = document.getElementById('honda-dynamic-island-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'honda-dynamic-island-host';
      host.title = 'Asisten Live Honda (Ketuk untuk sapa Stickman!)';
      host.innerHTML = [
        '<span class="di-eyes-wrap"><span class="di-eye" id="diEyeLeft"><span class="di-pupil"></span></span><span class="di-eye" id="diEyeRight"><span class="di-pupil"></span></span></span>',
        '<span class="di-siri-wave" id="diSiriWave"><span></span><span></span><span></span><span></span><span></span></span>'
      ].join('');
      host.addEventListener('click', function () {
        var moods = ['tada', 'happy', 'surprised', 'promo'];
        var pick = moods[Math.floor(Math.random() * moods.length)];
        triggerAssistantMode(pick, 1600);
        try {
          window.dispatchEvent(new CustomEvent('honda:host-poke', { detail: { mode: pick } }));
        } catch (e) {}
      });
      (document.documentElement || document.body).appendChild(host);
    }
    positionDynamicIsland(host);
    applyModeState(currentMode);
  }

  window.triggerHondaAssistant = triggerAssistantMode;
  window.addEventListener('honda:assistant-reaction', function (ev) {
    if (ev && ev.detail && ev.detail.mode) {
      triggerAssistantMode(ev.detail.mode, ev.detail.duration || 1800);
    }
  });
  window.addEventListener('honda:stickman-event', function (ev) {
    var d = (ev && ev.detail) || {};
    var act = d.action;
    if (currentMode === 'listening') return;
    if (act === 'juggle' || act === 'handstand' || act === 'flip' || act === 'drag-start' || act === 'fly-jet' || act === 'kungfu') {
      triggerAssistantMode('surprised', 1400);
    } else if (act === 'dance' || act === 'moonwalk' || act === 'party' || act === 'visit-host' || act === 'guitar') {
      triggerAssistantMode('tada', 1600);
    } else if (act === 'megaphone') {
      triggerAssistantMode('promo', 1700);
    } else if (act === 'sleep' || act === 'hide') {
      triggerAssistantMode('reading', 1800);
    } else if (act === 'weightlift' || act === 'pushup' || act === 'camera' || act === 'salute') {
      triggerAssistantMode('happy', 1400);
    }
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
  }, 550);
})();
