/* =========================================================
   virtual-host.js — Karakter Sales Virtual Honda (1/2)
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
  var lastSimSnapshot = '';
  var isBooted = false;

  function injectHostStyle() {
    if (document.getElementById('honda-virtual-host-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-virtual-host-style';
    style.textContent = [
      '@keyframes vhFloat {',
      '  0%, 100% { transform: translateY(0px); }',
      '  50% { transform: translateY(-4px); }',
      '}',
      '@keyframes vhHop {',
      '  0% { transform: translateY(0) scale(1); }',
      '  30% { transform: translateY(-11px) scale(1.06); }',
      '  60% { transform: translateY(-2px) scale(0.98); }',
      '  100% { transform: translateY(0) scale(1); }',
      '}',
      '@keyframes vhBubblePop {',
      '  0% { opacity: 0; transform: translateY(6px) scale(0.92); }',
      '  100% { opacity: 1; transform: translateY(0) scale(1); }',
      '}',
      '@keyframes vhPadPulse {',
      '  0%, 100% { opacity: 0.72; transform: scaleX(1); }',
      '  50% { opacity: 1; transform: scaleX(1.05); }',
      '}',
      '#honda-virtual-host {',
      '  position: fixed;',
      '  left: 16px;',
      '  bottom: 50px;',
      '  z-index: 9994;',
      '  display: flex;',
      '  align-items: flex-end;',
      '  gap: 8px;',
      '  pointer-events: none;',
      '  user-select: none;',
      '}',
      '#honda-virtual-host .vh-avatar-wrap {',
      '  width: 62px;',
      '  height: 62px;',
      '  flex-shrink: 0;',
      '  animation: vhFloat 2.8s ease-in-out infinite;',
      '  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.28));',
      '}',
      '#honda-virtual-host.is-reacting .vh-avatar-wrap {',
      '  animation: vhHop 0.65s cubic-bezier(0.22, 1, 0.36, 1);',
      '}',
      '#honda-virtual-host .vh-svg {',
      '  width: 100%;',
      '  height: 100%;',
      '  display: block;',
      '}',
      '#honda-virtual-host .vh-pad-glow {',
      '  transform-box: fill-box;',
      '  transform-origin: center;',
      '  animation: vhPadPulse 2.4s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-eye-open { transition: opacity 0.12s ease; }',
      '#honda-virtual-host .vh-eye-happy { opacity: 0; transition: opacity 0.12s ease; }',
      '#honda-virtual-host .vh-eye-blink { opacity: 0; transition: opacity 0.08s ease; }',
      '#honda-virtual-host.is-blinking .vh-eye-open { opacity: 0; }',
      '#honda-virtual-host.is-blinking .vh-eye-blink { opacity: 1; }',
      '#honda-virtual-host.is-reacting .vh-eye-open { opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-eye-blink { opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-eye-happy { opacity: 1; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(210px, 52vw);',
      '  padding: 7px 11px;',
      '  border-radius: 13px;',
      '  border-bottom-left-radius: 4px;',
      '  background: rgba(24, 24, 28, 0.86);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.2);',
      '  border-left: 3px solid #E60012;',
      '  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.22);',
      '  font-size: 11px;',
      '  font-weight: 700;',
      '  line-height: 1.3;',
      '  animation: vhBubblePop 0.25s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble {',
      '  background: rgba(145, 10, 22, 0.9);',
      '  border-left-color: #7CF2B0;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { left: 16px; bottom: 48px; gap: 6px; }',
      '  #honda-virtual-host .vh-avatar-wrap { width: 52px; height: 52px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 195px; padding: 6px 9px; font-size: 10px; border-radius: 11px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createAvatarSvg() {
    return [
      '<svg class="vh-svg" viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">',
      '  <g class="vh-pad-glow">',
      '    <polygon points="34,86 76,86 84,96 26,96" fill="rgba(110,231,255,0.22)"/>',
      '    <ellipse cx="55" cy="96" rx="30" ry="7.5" fill="#8C99A8" stroke="#2D333B" stroke-width="2.4"/>',
      '    <ellipse cx="55" cy="95" rx="22" ry="4.5" fill="#9FF3FF"/>',
      '  </g>',
      '  <rect x="44" y="77" width="8.5" height="14" rx="4" fill="#32363E" stroke="#23262B" stroke-width="2.2"/>',
      '  <rect x="57.5" y="77" width="8.5" height="14" rx="4" fill="#32363E" stroke="#23262B" stroke-width="2.2"/>',
      '  <path d="M35 58 Q55 55 75 58 L77 80 Q55 82 33 80 Z" fill="#E60012" stroke="#23262B" stroke-width="2.6"/>',
      '  <path d="M35 61 L41 61 L41 76 L34 75 Z" fill="#FFFFFF"/>',
      '  <path d="M75 61 L69 61 L69 76 L76 75 Z" fill="#FFFFFF"/>',
      '  <path d="M47 57 L55 64 L63 57" fill="none" stroke="#23262B" stroke-width="2.4" stroke-linejoin="round"/>',
      '  <path d="M49 58 L46 72 M61 58 L64 72" stroke="#23262B" stroke-width="2" stroke-linecap="round"/>',
      '  <rect x="61.5" y="70.5" width="6.5" height="9" rx="1.5" fill="#FFFFFF" stroke="#23262B" stroke-width="1.8"/>',
      '  <path d="M35 62 L22 53 L26 48 L38 57 Z" fill="#F6C8A8" stroke="#23262B" stroke-width="2.3" stroke-linejoin="round"/>',
      '  <circle cx="22" cy="48" r="5" fill="#F6C8A8" stroke="#23262B" stroke-width="2.2"/>',
      '  <rect x="20" y="43" width="3.8" height="5" rx="1.8" fill="#F6C8A8" stroke="#23262B" stroke-width="1.8"/>',
      '  <path d="M75 62 L89 58 L87 53 L73 57 Z" fill="#F6C8A8" stroke="#23262B" stroke-width="2.3" stroke-linejoin="round"/>',
      '  <ellipse cx="91" cy="55" rx="5.5" ry="4" fill="#F6C8A8" stroke="#23262B" stroke-width="2.2"/>',
      '  <ellipse cx="55" cy="36" rx="24" ry="22" fill="#F7CCA9" stroke="#23262B" stroke-width="2.6"/>',
      '  <circle cx="31" cy="38" r="4.5" fill="#F7CCA9" stroke="#23262B" stroke-width="2.2"/>',
      '  <circle cx="79" cy="38" r="4.5" fill="#F7CCA9" stroke="#23262B" stroke-width="2.2"/>',
      '  <path d="M31 32 Q33 13 56 12 Q78 13 79 32 Q73 23 64 21 Q58 26 51 20 Q42 25 31 32 Z" fill="#2A2D34" stroke="#23262B" stroke-width="2.5" stroke-linejoin="round"/>',
      '  <path d="M36 32 Q37 29 42 29" fill="none" stroke="#23262B" stroke-width="2.2" stroke-linecap="round"/>',
      '  <path d="M68 29 Q73 29 74 32" fill="none" stroke="#23262B" stroke-width="2.2" stroke-linecap="round"/>',
      '  <ellipse cx="38" cy="43" rx="4.2" ry="2.5" fill="#FF9AA2" opacity="0.65"/>',
      '  <ellipse cx="72" cy="43" rx="4.2" ry="2.5" fill="#FF9AA2" opacity="0.65"/>',
      '  <g class="vh-eye-open">',
      '    <circle cx="44" cy="38" r="4.8" fill="#2B1D16"/>',
      '    <circle cx="66" cy="38" r="4.8" fill="#2B1D16"/>',
      '    <circle cx="42.5" cy="36.3" r="1.7" fill="#FFFFFF"/>',
      '    <circle cx="64.5" cy="36.3" r="1.7" fill="#FFFFFF"/>',
      '  </g>',
      '  <g class="vh-eye-blink">',
      '    <line x1="39.5" y1="38" x2="48.5" y2="38" stroke="#2B1D16" stroke-width="2.4" stroke-linecap="round"/>',
      '    <line x1="61.5" y1="38" x2="70.5" y2="38" stroke="#2B1D16" stroke-width="2.4" stroke-linecap="round"/>',
      '  </g>',
      '  <g class="vh-eye-happy">',
      '    <path d="M39.5 39.5 Q44 33.5 48.5 39.5" fill="none" stroke="#2B1D16" stroke-width="2.5" stroke-linecap="round"/>',
      '    <path d="M61.5 39.5 Q66 33.5 70.5 39.5" fill="none" stroke="#2B1D16" stroke-width="2.5" stroke-linecap="round"/>',
      '  </g>',
      '  <path d="M49 47 Q55 54 61 47 Z" fill="#D9536F" stroke="#23262B" stroke-width="2"/>',
      '  <circle cx="79" cy="38" r="5" fill="#343840" stroke="#181A1F" stroke-width="2"/>',
      '  <path d="M77 42 L64 49" stroke="#2A2D34" stroke-width="2.5" stroke-linecap="round"/>',
      '  <circle cx="63" cy="49.5" r="2.8" fill="#343840" stroke="#181A1F" stroke-width="1.6"/>',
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
      '<div class="vh-avatar-wrap">' + createAvatarSvg() + '</div>' +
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
    bubble.style.animation = 'vhBubblePop 0.25s ease-out';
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
    }, 3600);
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
    watchSimulationChanges();
    hookExternalSignals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootVirtualHost);
  } else {
    bootVirtualHost();
  }
})();
