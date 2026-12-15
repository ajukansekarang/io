/* =========================================================
   virtual-host.js — Dynamic Island Eyes + Gelombang Siri + Live Info
   ========================================================= */
(function () {
  'use strict';

  var reactionTimer = null;
  var infoTimer = null;
  var lookInterval = null;
  var blinkInterval = null;
  var currentMode = 'idle';
  var isInfoExpanded = false;

  var ASSISTANT_DATA = {
    idle:       { capsuleW: 62,  capsuleH: 24, lookX: 0,    lookY: 0.4,  eyeScaleX: 1,    eyeScaleY: 1,    pupilScale: 1,    glow: 'rgba(255,255,255,0.16)', anim: '' },
    reading:    { capsuleW: 72,  capsuleH: 25, lookX: -2.4, lookY: -0.3, eyeScaleX: 1.06, eyeScaleY: 0.90, pupilScale: 1.08, glow: 'rgba(0,122,255,0.45)',   anim: 'di-anim-tilt' },
    simulating: { capsuleW: 70,  capsuleH: 25, lookX: 2.0,  lookY: 0.8,  eyeScaleX: 0.96, eyeScaleY: 0.92, pupilScale: 1.02, glow: 'rgba(255,204,0,0.45)',   anim: 'di-anim-scan' },
    tada:       { capsuleW: 76,  capsuleH: 26, lookX: 0,    lookY: -1.0, eyeScaleX: 1.14, eyeScaleY: 0.52, pupilScale: 1.10, glow: 'rgba(52,199,89,0.55)',   anim: 'di-anim-bounce' },
    listening:  { capsuleW: 102, capsuleH: 28, lookX: 0,    lookY: -0.2, eyeScaleX: 1.10, eyeScaleY: 1.08, pupilScale: 1.14, glow: 'rgba(255, 69, 58, 0.72)', anim: 'di-anim-pulse' },
    promo:      { capsuleW: 76,  capsuleH: 26, lookX: 0,    lookY: -0.8, eyeScaleX: 1.18, eyeScaleY: 0.85, pupilScale: 1.15, glow: 'rgba(255,149,0,0.65)',   anim: 'di-anim-bounce' },
    surprised:  { capsuleW: 70,  capsuleH: 27, lookX: 0,    lookY: -0.5, eyeScaleX: 1.22, eyeScaleY: 1.24, pupilScale: 0.82, glow: 'rgba(175,82,222,0.55)',  anim: 'di-anim-pop' },
    happy:      { capsuleW: 72,  capsuleH: 25, lookX: 0,    lookY: -1.1, eyeScaleX: 1.12, eyeScaleY: 0.56, pupilScale: 1.05, glow: 'rgba(255,45,85,0.55)',   anim: 'di-anim-bounce' }
  };

  function injectDynamicIslandStyles() {
    if (document.getElementById('honda-dynamic-island-styles')) return;
    var style = document.createElement('style');
    style.id = 'honda-dynamic-island-styles';
    style.textContent = [
      '@keyframes diBounce { 0%,100%{transform:scale(1)} 40%{transform:scale(1.08,0.94)} 70%{transform:scale(0.97,1.04)} }',
      '@keyframes diPulse  { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }',
      '@keyframes diTilt   { 0%,100%{transform:rotate(0deg)} 35%{transform:rotate(-3deg)} 75%{transform:rotate(2deg)} }',
      '@keyframes diPop    { 0%{transform:scale(0.88)} 50%{transform:scale(1.12)} 100%{transform:scale(1)} }',
      '@keyframes diScan   { 0%,100%{transform:translateX(0)} 30%{transform:translateX(-2px)} 70%{transform:translateX(2px)} }',
      '@keyframes diSiriBar {',
      '  0%,100% { height: 4px; opacity: 0.72; }',
      '  50% { height: 15px; opacity: 1; }',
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
      '  gap: 8px !important;',
      '  padding: 0 10px !important;',
      '  box-sizing: border-box !important;',
      '  pointer-events: auto !important;',
      '  cursor: pointer !important;',
      '  user-select: none !important;',
      '  overflow: hidden !important;',
      '  transition: width 0.32s cubic-bezier(.34,1.56,.64,1), height 0.32s cubic-bezier(.34,1.56,.64,1), top 0.25s ease, right 0.25s ease, left 0.25s ease, border-radius 0.28s ease, border-color 0.25s ease, box-shadow 0.25s ease;',
      '}',
      '#honda-dynamic-island-host.is-info-expanded {',
      '  justify-content: flex-start !important;',
      '  padding: 0 14px !important;',
      '  pointer-events: none !important;',
      '  border-color: rgba(255, 255, 255, 0.24) !important;',
      '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36) !important;',
      '}',
      '#honda-dynamic-island-host.is-listening {',
      '  border-color: rgba(255, 59, 48, 0.78) !important;',
      '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.4), 0 0 16px rgba(230, 0, 18, 0.48), 0 0 8px rgba(90, 200, 250, 0.35) !important;',
      '}',
      '#honda-dynamic-island-host.di-anim-bounce { animation: diBounce 0.55s ease; }',
      '#honda-dynamic-island-host.di-anim-pulse  { animation: diPulse 1.1s ease infinite; }',
      '#honda-dynamic-island-host.di-anim-tilt   { animation: diTilt 0.6s ease; }',
      '#honda-dynamic-island-host.di-anim-pop    { animation: diPop 0.4s cubic-bezier(.34,1.56,.64,1); }',
      '#honda-dynamic-island-host.di-anim-scan   { animation: diScan 0.65s ease; }',
      '.di-eyes-wrap { display: inline-flex; align-items: center; justify-content: center; gap: 7px; pointer-events: none; flex-shrink: 0; }',
      '.di-eye {',
      '  position: relative; width: 8px; height: 10px;',
      '  border-radius: 50% 50% 46% 46%; background: #FFF9EE; overflow: hidden;',
      '  transform: scale(var(--eye-sx, 1), var(--eye-sy, 1));',
      '  transition: transform 0.2s cubic-bezier(.34,1.56,.64,1);',
      '}',
      '.di-eye.is-blinking { transform: scale(1.05, 0.08) !important; }',
      '.di-pupil {',
      '  position: absolute; top: 52%; left: 50%; width: 4.5px; height: 5.2px; border-radius: 50%; background: #141418;',
      '  transform: translate3d(calc(-50% + var(--look-x, 0px)), calc(-50% + var(--look-y, 0.4px)), 0) scale(var(--pupil-s, 1));',
      '  transition: transform 0.16s ease;',
      '}',
      '.di-pupil::before { content: ""; position: absolute; top: 0.8px; right: 0.8px; width: 1.6px; height: 1.6px; border-radius: 50%; background: #FFFFFF; }',
      '.di-siri-wave {',
      '  display: none; align-items: center; justify-content: center; gap: 2.5px; height: 18px; flex-shrink: 0; pointer-events: none;',
      '}',
      '#honda-dynamic-island-host.is-listening .di-siri-wave { display: inline-flex; }',
      '#honda-dynamic-island-host.is-info-expanded .di-siri-wave { display: none !important; }',
      '.di-siri-wave span {',
      '  width: 2.6px; height: 5px; border-radius: 99px;',
      '  animation: diSiriBar 0.72s ease-in-out infinite;',
      '}',
      '.di-siri-wave span:nth-child(1) { background: #FF3B30; animation-delay: 0s; }',
      '.di-siri-wave span:nth-child(2) { background: #FF9500; animation-delay: 0.14s; }',
      '.di-siri-wave span:nth-child(3) { background: #5AC8FA; animation-delay: 0.28s; }',
      '.di-siri-wave span:nth-child(4) { background: #AF52DE; animation-delay: 0.12s; }',
      '.di-siri-wave span:nth-child(5) { background: #34C759; animation-delay: 0.24s; }',
      '.di-info-text {',
      '  display: none; align-items: center; gap: 6px; min-width: 0; flex: 1;',
      '  color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
      '  font-size: 11.5px; font-weight: 700; letter-spacing: -0.01em;',
      '  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none;',
      '}',
      '#honda-dynamic-island-host.is-info-expanded .di-info-text { display: flex; }',
      '.di-info-icon { flex-shrink: 0; font-size: 13px; }',
      '.di-info-msg { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function positionDynamicIsland(host) {
    if (!host) return;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw && vw <= 768;

    if (isInfoExpanded) {
      var root = document.documentElement || document.body;
      if (host.parentNode !== root) root.appendChild(host);
      host.style.setProperty('position', 'fixed', 'important');
      if (isPortrait) {
        var headerEl = document.querySelector('.header');
        if (headerEl) {
          var hr = headerEl.getBoundingClientRect();
          if (hr.width > 80) {
            host.style.setProperty('top', Math.round(hr.top) + 'px', 'important');
            host.style.setProperty('left', Math.round(hr.left) + 'px', 'important');
            host.style.setProperty('right', 'auto', 'important');
            host.style.setProperty('width', Math.round(hr.width) + 'px', 'important');
            host.style.setProperty('height', Math.round(hr.height) + 'px', 'important');
            host.style.setProperty('border-radius', '16px', 'important');
            return;
          }
        }
      }
      var res = document.getElementById('resultCard');
      if (res) {
        var rRect = res.getBoundingClientRect();
        if (rRect.width > 120) {
          var w = Math.min(320, Math.round(rRect.width - 24));
          host.style.setProperty('top', Math.max(10, Math.round(rRect.top + 10)) + 'px', 'important');
          host.style.setProperty('right', Math.max(12, Math.round(vw - rRect.right + 12)) + 'px', 'important');
          host.style.setProperty('left', 'auto', 'important');
          host.style.setProperty('width', w + 'px', 'important');
          host.style.setProperty('height', '34px', 'important');
          host.style.setProperty('border-radius', '999px', 'important');
          return;
        }
      }
      return;
    }

    host.style.removeProperty('width');
    host.style.removeProperty('height');
    host.style.removeProperty('border-radius');

    if (isPortrait) {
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
    if (!host || currentMode !== 'idle' || isInfoExpanded) return false;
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

  function showIslandInfo(icon, text, durationMs) {
    var host = document.getElementById('honda-dynamic-island-host');
    if (!host || !text) return;
    var iconEl = document.getElementById('diInfoIcon');
    var msgEl = document.getElementById('diInfoMsg');
    if (iconEl) iconEl.textContent = icon || '💬';
    if (msgEl) msgEl.textContent = text;

    isInfoExpanded = true;
    host.classList.add('is-info-expanded');
    positionDynamicIsland(host);

    clearTimeout(infoTimer);
    infoTimer = setTimeout(function () {
      isInfoExpanded = false;
      host.classList.remove('is-info-expanded');
      positionDynamicIsland(host);
      applyModeState(currentMode);
    }, durationMs || 4200);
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
      if (currentMode !== 'idle' || isInfoExpanded) return;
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
        '<span class="di-siri-wave" id="diSiriWave"><span></span><span></span><span></span><span></span><span></span></span>',
        '<span class="di-info-text"><span class="di-info-icon" id="diInfoIcon">💬</span><span class="di-info-msg" id="diInfoMsg"></span></span>'
      ].join('');
      host.addEventListener('click', function () {
        if (isInfoExpanded) return;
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
  window.showHondaIslandInfo = showIslandInfo;
  window.addEventListener('honda:assistant-reaction', function (ev) {
    if (ev && ev.detail && ev.detail.mode) {
      triggerAssistantMode(ev.detail.mode, ev.detail.duration || 1800);
    }
  });
  window.addEventListener('honda:live-info', function (ev) {
    var d = (ev && ev.detail) || {};
    if (d.text) showIslandInfo(d.icon || '💬', d.text, d.duration || 4200);
  });
  window.addEventListener('honda:stickman-event', function (ev) {
    var d = (ev && ev.detail) || {};
    var act = d.action;
    if (currentMode === 'listening' || isInfoExpanded) return;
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
