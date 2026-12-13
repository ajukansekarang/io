/* =========================================================
   virtual-host.js — Asisten Sales Hidup di Kanan Atas (1/2)
   ========================================================= */
(function () {
  'use strict';

  var IDLE_LINES = [
    'Ketik tipe motor & DP di komentar ya!',
    'Mau cek cicilan BeAT, Scoopy, atau PCX?',
    'Area Bandung Raya siap bantu simulasi',
    'Geser DP atau tenor buat lihat hitungan pas'
  ];

  var idleIndex = 0;
  var idleTimer = null;
  var reactTimer = null;
  var blinkTimer = null;
  var gestureTimer = null;
  var gestureStep = 0;
  var lastSimSnapshot = '';
  var isBooted = false;

  function injectHostStyle() {
    if (document.getElementById('honda-virtual-host-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-virtual-host-style';
    style.textContent = [
      '.live-result-badges, .live-badge { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
      '@keyframes vhBreath3D {',
      '  0%, 100% { transform: translateY(0px) scaleY(1) scaleX(1); }',
      '  50% { transform: translateY(-3px) scaleY(1.025) scaleX(0.99); }',
      '}',
      '@keyframes vhHeadNod {',
      '  0%, 100% { transform: rotate(0deg) translateY(0px); }',
      '  30% { transform: rotate(-4deg) translateY(-1px); }',
      '  70% { transform: rotate(3.5deg) translateY(-1px); }',
      '}',
      '@keyframes vhArmWave {',
      '  0%, 100% { transform: rotate(0deg); }',
      '  35% { transform: rotate(-16deg); }',
      '  70% { transform: rotate(8deg); }',
      '}',
      '@keyframes vhArmPitch {',
      '  0%, 100% { transform: rotate(0deg); }',
      '  45% { transform: rotate(12deg); }',
      '}',
      '@keyframes vhReactJump3D {',
      '  0% { transform: translateY(0) scale(1); }',
      '  25% { transform: translateY(-13px) scale(1.08, 0.95); }',
      '  55% { transform: translateY(-3px) scale(0.96, 1.05); }',
      '  80% { transform: translateY(-6px) scale(1.02); }',
      '  100% { transform: translateY(0) scale(1); }',
      '}',
      '@keyframes vhRingExpand {',
      '  0% { transform: scale(0.75); opacity: 0.9; }',
      '  100% { transform: scale(1.45); opacity: 0; }',
      '}',
      '@keyframes vhBubbleIn {',
      '  0% { opacity: 0; transform: translateX(8px) scale(0.94); }',
      '  100% { opacity: 1; transform: translateX(0) scale(1); }',
      '}',
      '#honda-virtual-host {',
      '  position: fixed;',
      '  top: 12px;',
      '  right: 26px;',
      '  z-index: 9995;',
      '  display: flex;',
      '  flex-direction: row-reverse;',
      '  align-items: center;',
      '  gap: 8px;',
      '  pointer-events: none;',
      '  user-select: none;',
      '}',
      '#honda-virtual-host .vh-stage {',
      '  position: relative;',
      '  width: 82px;',
      '  height: 82px;',
      '  flex-shrink: 0;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '}',
      '#honda-virtual-host .vh-avatar-wrap {',
      '  width: 100%;',
      '  height: 100%;',
      '  animation: vhBreath3D 2.6s ease-in-out infinite;',
      '  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.36)) drop-shadow(0 0 10px rgba(255, 255, 255, 0.16));',
      '}',
      '#honda-virtual-host.is-reacting .vh-avatar-wrap {',
      '  animation: vhReactJump3D 0.72s cubic-bezier(0.22, 1, 0.36, 1);',
      '  filter: drop-shadow(0 12px 22px rgba(0, 0, 0, 0.42)) drop-shadow(0 0 16px rgba(124, 242, 176, 0.45));',
      '}',
      '#honda-virtual-host .vh-svg {',
      '  width: 100%;',
      '  height: 100%;',
      '  display: block;',
      '  overflow: visible;',
      '}',
      '#honda-virtual-host .vh-head-group {',
      '  transform-origin: 55px 46px;',
      '  animation: vhHeadNod 3.8s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-arm-left {',
      '  transform-origin: 35px 60px;',
      '  animation: vhArmWave 3.2s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-arm-right {',
      '  transform-origin: 75px 60px;',
      '  animation: vhArmPitch 2.9s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-arm-left {',
      '  animation: vhArmWave 0.55s ease-in-out 2;',
      '}',
      '#honda-virtual-host.is-reacting .vh-arm-right {',
      '  animation: vhArmPitch 0.55s ease-in-out 2;',
      '}',
      '#honda-virtual-host .vh-react-ring {',
      '  position: absolute;',
      '  inset: 8px;',
      '  border-radius: 50%;',
      '  border: 2px solid rgba(124, 242, 176, 0.8);',
      '  opacity: 0;',
      '  pointer-events: none;',
      '}',
      '#honda-virtual-host.is-reacting .vh-react-ring {',
      '  animation: vhRingExpand 0.85s ease-out;',
      '}',
      '#honda-virtual-host .vh-eye-open { transition: opacity 0.1s ease; }',
      '#honda-virtual-host .vh-eye-happy { opacity: 0; transition: opacity 0.1s ease; }',
      '#honda-virtual-host .vh-eye-blink { opacity: 0; transition: opacity 0.07s ease; }',
      '#honda-virtual-host.is-blinking .vh-eye-open { opacity: 0; }',
      '#honda-virtual-host.is-blinking .vh-eye-blink { opacity: 1; }',
      '#honda-virtual-host.is-reacting .vh-eye-open { opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-eye-blink { opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-eye-happy { opacity: 1; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(215px, 34vw);',
      '  padding: 8px 12px;',
      '  border-radius: 14px;',
      '  border-top-right-radius: 4px;',
      '  background: rgba(18, 18, 22, 0.9);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.24);',
      '  border-right: 3.5px solid #FF2A3B;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  line-height: 1.32;',
      '  animation: vhBubbleIn 0.25s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble {',
      '  background: rgba(125, 8, 18, 0.94);',
      '  border-right-color: #7CF2B0;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { top: 10px; right: 34px; gap: 7px; }',
      '  #honda-virtual-host .vh-stage { width: 72px; height: 72px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 190px; padding: 6px 10px; font-size: 10.5px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createAvatarSvg() {
    return [
      '<svg class="vh-svg" viewBox="0 0 110 112" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <radialGradient id="vhSkinGrad" cx="38%" cy="32%" r="68%">',
      '      <stop offset="0%" stop-color="#FFE2CC"/>',
      '      <stop offset="65%" stop-color="#F6C5A2"/>',
      '      <stop offset="100%" stop-color="#D99B74"/>',
      '    </radialGradient>',
      '    <linearGradient id="vhShirtGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#FF2B3C"/>',
      '      <stop offset="60%" stop-color="#E60012"/>',
      '      <stop offset="100%" stop-color="#9E000C"/>',
      '    </linearGradient>',
      '    <linearGradient id="vhHairGrad" x1="0%" y1="0%" x2="0%" y2="100%">',
      '      <stop offset="0%" stop-color="#454A54"/>',
      '      <stop offset="55%" stop-color="#272A30"/>',
      '      <stop offset="100%" stop-color="#14161A"/>',
      '    </linearGradient>',
      '    <radialGradient id="vhPadGrad" cx="50%" cy="35%" r="65%">',
      '      <stop offset="0%" stop-color="#DDFBFF"/>',
      '      <stop offset="55%" stop-color="#6FE8FF"/>',
      '      <stop offset="100%" stop-color="#2296B8"/>',
      '    </radialGradient>',
      '  </defs>',
      '  <g class="vh-pad-glow">',
      '    <polygon points="33,87 77,87 86,98 24,98" fill="rgba(130,242,255,0.25)"/>',
      '    <ellipse cx="55" cy="98" rx="31" ry="8" fill="#7D8996" stroke="#22262C" stroke-width="2.4"/>',
      '    <ellipse cx="55" cy="97" rx="23" ry="5" fill="url(#vhPadGrad)"/>',
      '  </g>',
      '  <rect x="43" y="78" width="9" height="15" rx="4.2" fill="#2B2F36" stroke="#1B1E24" stroke-width="2.2"/>',
      '  <rect x="58" y="78" width="9" height="15" rx="4.2" fill="#2B2F36" stroke="#1B1E24" stroke-width="2.2"/>',
      '  <g class="vh-arm-left">',
      '    <path d="M35 61 L20 51 L24 45 L39 56 Z" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.3" stroke-linejoin="round"/>',
      '    <circle cx="20" cy="46" r="5.2" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.2"/>',
      '    <rect x="18" y="40.5" width="4" height="5.5" rx="2" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="1.8"/>',
      '  </g>',
      '  <g class="vh-arm-right">',
      '    <path d="M75 61 L90 56 L88 50 L73 56 Z" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.3" stroke-linejoin="round"/>',
      '    <ellipse cx="92" cy="53" rx="5.8" ry="4.2" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.2"/>',
      '  </g>',
      '  <path d="M34 58 Q55 55 76 58 L78 81 Q55 83 32 81 Z" fill="url(#vhShirtGrad)" stroke="#23262B" stroke-width="2.6"/>',
      '  <path d="M34 61 L41 61 L41 77 L33 76 Z" fill="#FFFFFF"/>',
      '  <path d="M76 61 L69 61 L69 77 L77 76 Z" fill="#FFFFFF"/>',
      '  <path d="M47 57 L55 64 L63 57" fill="none" stroke="#23262B" stroke-width="2.4" stroke-linejoin="round"/>',
      '  <path d="M49 58 L46 73 M61 58 L64 73" stroke="#23262B" stroke-width="2" stroke-linecap="round"/>',
      '  <rect x="61.5" y="71" width="7" height="9.5" rx="1.6" fill="#FFFFFF" stroke="#23262B" stroke-width="1.8"/>',
      '  <g class="vh-head-group">',
      '    <ellipse cx="55" cy="36" rx="24.5" ry="22.5" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.6"/>',
      '    <circle cx="30.5" cy="38" r="4.6" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.2"/>',
      '    <circle cx="79.5" cy="38" r="4.6" fill="url(#vhSkinGrad)" stroke="#23262B" stroke-width="2.2"/>',
      '    <path d="M30.5 32 Q32.5 12 56 11 Q78.5 12 79.5 32 Q73 22 64 20 Q58 25 51 19 Q42 24 30.5 32 Z" fill="url(#vhHairGrad)" stroke="#181A1F" stroke-width="2.5" stroke-linejoin="round"/>',
      '    <path d="M35.5 31.5 Q37 28.5 42 28.5" fill="none" stroke="#23262B" stroke-width="2.2" stroke-linecap="round"/>',
      '    <path d="M68 28.5 Q73 28.5 74.5 31.5" fill="none" stroke="#23262B" stroke-width="2.2" stroke-linecap="round"/>',
      '    <ellipse cx="38" cy="43" rx="4.4" ry="2.6" fill="#FF8E9B" opacity="0.7"/>',
      '    <ellipse cx="72" cy="43" rx="4.4" ry="2.6" fill="#FF8E9B" opacity="0.7"/>',
      '    <g class="vh-eye-open">',
      '      <circle cx="44" cy="38" r="5" fill="#231712"/>',
      '      <circle cx="66" cy="38" r="5" fill="#231712"/>',
      '      <circle cx="42.3" cy="36.2" r="1.9" fill="#FFFFFF"/>',
      '      <circle cx="64.3" cy="36.2" r="1.9" fill="#FFFFFF"/>',
      '    </g>',
      '    <g class="vh-eye-blink">',
      '      <line x1="39" y1="38" x2="49" y2="38" stroke="#231712" stroke-width="2.5" stroke-linecap="round"/>',
      '      <line x1="61" y1="38" x2="71" y2="38" stroke="#231712" stroke-width="2.5" stroke-linecap="round"/>',
      '    </g>',
      '    <g class="vh-eye-happy">',
      '      <path d="M39 39.5 Q44 33 49 39.5" fill="none" stroke="#231712" stroke-width="2.6" stroke-linecap="round"/>',
      '      <path d="M61 39.5 Q66 33 71 39.5" fill="none" stroke="#231712" stroke-width="2.6" stroke-linecap="round"/>',
      '    </g>',
      '    <path d="M49 47 Q55 54.5 61 47 Z" fill="#D94A68" stroke="#23262B" stroke-width="2"/>',
      '    <circle cx="79.5" cy="38" r="5.2" fill="#373C45" stroke="#16181D" stroke-width="2"/>',
      '    <path d="M77.5 42 L64 49" stroke="#272A30" stroke-width="2.6" stroke-linecap="round"/>',
      '    <circle cx="63" cy="49.5" r="3" fill="#373C45" stroke="#16181D" stroke-width="1.6"/>',
      '  </g>',
      '</svg>'
    ].join('\n');
  }
  function ensureHostEl() {
    injectHostStyle();
    var host = document.getElementById('honda-virtual-host');
    if (host) return host;

    host = document.createElement('div');
    host.id = 'honda-virtual-host';
    host.innerHTML =
      '<div class="vh-stage">' +
        '<div class="vh-react-ring"></div>' +
        '<div class="vh-avatar-wrap">' + createAvatarSvg() + '</div>' +
      '</div>' +
      '<div class="vh-bubble" id="vhBubbleText">' + IDLE_LINES[0] + '</div>';

    document.body.appendChild(host);
    return host;
  }

  function setBubbleText(text) {
    var host = ensureHostEl();
    var bubble = document.getElementById('vhBubbleText');
    if (!bubble || !text) return;
    bubble.style.animation = 'none';
    void bubble.offsetWidth;
    bubble.textContent = text;
    bubble.style.animation = 'vhBubbleIn 0.25s ease-out';
    host.style.display = 'flex';
  }

  function reactVirtualHost(message) {
    var host = ensureHostEl();
    if (message) {
      setBubbleText(message);
    }
    host.classList.remove('is-reacting');
    void host.offsetWidth;
    host.classList.add('is-reacting');

    clearTimeout(reactTimer);
    reactTimer = setTimeout(function () {
      host.classList.remove('is-reacting');
      startIdleCycle();
    }, 3400);
  }

  function startIdleCycle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (host && host.classList.contains('is-reacting')) return;
      idleIndex = (idleIndex + 1) % IDLE_LINES.length;
      setBubbleText(IDLE_LINES[idleIndex]);
    }, 6500);
  }

  function startBlinkCycle() {
    clearInterval(blinkTimer);
    blinkTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (!host || host.classList.contains('is-reacting')) return;
      host.classList.add('is-blinking');
      setTimeout(function () {
        if (host) host.classList.remove('is-blinking');
      }, 170);
    }, 3400);
  }

  function startGestureCycle() {
    clearInterval(gestureTimer);
    gestureTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (!host || host.classList.contains('is-reacting')) return;
      gestureStep = (gestureStep + 1) % 3;
      var wrap = host.querySelector('.vh-avatar-wrap');
      if (!wrap) return;
      if (gestureStep === 1) {
        wrap.style.transform = 'translateY(-3px) rotate(-2.5deg)';
      } else if (gestureStep === 2) {
        wrap.style.transform = 'translateY(-2px) rotate(2.5deg)';
      } else {
        wrap.style.transform = '';
      }
    }, 2200);
  }

  function readSimSnapshot() {
    var motor = (document.getElementById('motorName') && document.getElementById('motorName').textContent) || '';
    var val = (document.getElementById('resultValue') && document.getElementById('resultValue').textContent) || '';
    var dp = (document.getElementById('resultDp') && document.getElementById('resultDp').textContent) || '';
    var tenor = (document.getElementById('resultTenor') && document.getElementById('resultTenor').textContent) || '';
    return {
      key: [motor.trim(), val.trim(), dp.trim(), tenor.trim()].join('|'),
      motor: motor.trim(),
      val: val.trim()
    };
  }

  function watchSimulationChanges() {
    var snap = readSimSnapshot();
    if (snap.key && snap.key !== '|||') {
      lastSimSnapshot = snap.key;
    }

    setInterval(function () {
      var next = readSimSnapshot();
      if (!next.key || next.key === '|||') return;
      if (lastSimSnapshot && next.key !== lastSimSnapshot) {
        lastSimSnapshot = next.key;
        var label = next.motor ? (next.motor + ' · ' + next.val) : ('Update: ' + next.val);
        reactVirtualHost('Simulasi update: ' + label);
      } else if (!lastSimSnapshot) {
        lastSimSnapshot = next.key;
      }
    }, 350);
  }

  function hookExternalSignals() {
    window.addEventListener('honda:live-chat', function (e) {
      var d = e && e.detail;
      if (d && d.comment) {
        reactVirtualHost('Cek simulasi: "' + String(d.comment).slice(0, 38) + '"');
      }
    });

    window.addEventListener('message', function (e) {
      var data = e && e.data;
      if (!data) return;
      if (data.type === 'chat' && data.comment) {
        reactVirtualHost('Cek simulasi: "' + String(data.comment).slice(0, 38) + '"');
      } else if (data.type === 'live_event' && data.label) {
        reactVirtualHost(String(data.label).slice(0, 42));
      }
    });
  }

  function bootVirtualHost() {
    if (isBooted) return;
    isBooted = true;
    ensureHostEl();
    startIdleCycle();
    startBlinkCycle();
    startGestureCycle();
    watchSimulationChanges();
    hookExternalSignals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootVirtualHost);
  } else {
    bootVirtualHost();
  }
})();
