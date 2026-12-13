/* =========================================================
   virtual-host.js — Asisten Sales Bergerak Per Bagian (1/2)
   ========================================================= */
(function () {
  'use strict';

  var IDLE_SCRIPTS = [
    { mood: 'pitch', text: 'BeAT CBS mah aman, enteng & gampil! Mau cek DP berapa?' },
    { mood: 'sunda', text: 'Mangga di-cek heula kang/teh, gampil pisan prosessna di Bandung!' },
    { mood: 'pitch', text: 'Inget ya, Stylo mah sok inden rada lami. Nu ready ge aya!' },
    { mood: 'sunda', text: 'Ulah isin naroskeun cicilan, sok ketik motor & DP di komen!' },
    { mood: 'groove', text: 'Area Bandung Raya proses dibantu sampai beres, santuy!' },
    { mood: 'sunda', text: 'Hayu digeser DP atawa tenorna, milari nu pas sareng dompet!' }
  ];

  var MAD_LINES = [
    'Ehh kumaha sih?! DP sakitu mah hese asup atuh mang 😅',
    'Aduh ampun, ulah ngaco kitu atuh! Cek DP realistis heula yeuh!',
    'Cik atuh kang/teh, mun kieu carana mah salesna ge mumet 😤',
    'Waduh... ulah menta aneh-aneh, nu pasti-pasti wae di Bandung!'
  ];

  var MAD_KEYWORDS = [
    'dp 0', 'dp0', 'nol rupiah', 'gratis', 'murah pisan', 'bohong', 'tipu',
    'php', 'ngaco', 'canda', 'mahal pisan', 'gak masuk', 'ga masuk', '100rb', '200rb'
  ];

  var idleIndex = 0;
  var madIndex = 0;
  var idleTimer = null;
  var reactTimer = null;
  var lastSimSnapshot = '';
  var isBooted = false;

  function injectHostStyle() {
    if (document.getElementById('honda-virtual-host-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-virtual-host-style';
    style.textContent = [
      '.live-result-badges, .live-badge { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
      '@keyframes vhBodyIdle {',
      '  0%, 100% { transform: translateY(0px) scaleY(1); }',
      '  50% { transform: translateY(-3px) scaleY(1.02); }',
      '}',
      '@keyframes vhBodyCheer {',
      '  0%, 100% { transform: translateY(0px) scale(1); }',
      '  30% { transform: translateY(-10px) scale(1.05, 0.96); }',
      '  65% { transform: translateY(-2px) scale(0.97, 1.04); }',
      '}',
      '@keyframes vhHeadTalk {',
      '  0%, 100% { transform: rotate(0deg) translateY(0px); }',
      '  25% { transform: rotate(-5deg) translateY(-1.5px); }',
      '  50% { transform: rotate(2deg) translateY(0px); }',
      '  75% { transform: rotate(5deg) translateY(-1.5px); }',
      '}',
      '@keyframes vhHeadMad {',
      '  0%, 100% { transform: rotate(0deg) translateX(0px); }',
      '  20% { transform: rotate(-9deg) translateX(-2.5px); }',
      '  40% { transform: rotate(9deg) translateX(2.5px); }',
      '  60% { transform: rotate(-7deg) translateX(-2px); }',
      '  80% { transform: rotate(7deg) translateX(2px); }',
      '}',
      '@keyframes vhArmWaveLeft {',
      '  0%, 100% { transform: rotate(0deg); }',
      '  30% { transform: rotate(-24deg); }',
      '  65% { transform: rotate(8deg); }',
      '}',
      '@keyframes vhArmWaveRight {',
      '  0%, 100% { transform: rotate(0deg); }',
      '  30% { transform: rotate(18deg); }',
      '  65% { transform: rotate(-10deg); }',
      '}',
      '@keyframes vhArmMadLeft {',
      '  0%, 100% { transform: rotate(-12deg); }',
      '  50% { transform: rotate(16deg); }',
      '}',
      '@keyframes vhArmMadRight {',
      '  0%, 100% { transform: rotate(12deg); }',
      '  50% { transform: rotate(-16deg); }',
      '}',
      '@keyframes vhPadGlow {',
      '  0%, 100% { transform: scaleX(0.96); opacity: 0.72; }',
      '  50% { transform: scaleX(1.06); opacity: 1; }',
      '}',
      '@keyframes vhSparkPop {',
      '  0% { transform: translateY(4px) scale(0.5); opacity: 0; }',
      '  40% { opacity: 1; }',
      '  100% { transform: translateY(-18px) scale(1.15); opacity: 0; }',
      '}',
      '@keyframes vhBubbleSlide {',
      '  0% { opacity: 0; transform: translateX(8px) scale(0.93); }',
      '  100% { opacity: 1; transform: translateX(0) scale(1); }',
      '}',
      '#honda-virtual-host {',
      '  position: fixed;',
      '  top: 8px;',
      '  right: 28px;',
      '  z-index: 9995;',
      '  display: flex;',
      '  flex-direction: row-reverse;',
      '  align-items: center;',
      '  gap: 8px;',
      '  pointer-events: none;',
      '  user-select: none;',
      '}',
      '#honda-virtual-host .vh-character-box {',
      '  position: relative;',
      '  width: 96px;',
      '  height: 98px;',
      '  flex-shrink: 0;',
      '  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.36));',
      '}',
      '#honda-virtual-host .vh-svg {',
      '  width: 100%;',
      '  height: 100%;',
      '  display: block;',
      '  overflow: visible;',
      '}',
      '#honda-virtual-host .vh-body-part {',
      '  transform-box: fill-box;',
      '  transform-origin: center bottom;',
      '  animation: vhBodyIdle 2.5s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-head-part {',
      '  transform-box: fill-box;',
      '  transform-origin: center bottom;',
      '  animation: vhHeadTalk 3.2s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-arm-l {',
      '  transform-box: fill-box;',
      '  transform-origin: right top;',
      '  animation: vhArmWaveLeft 2.4s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-arm-r {',
      '  transform-box: fill-box;',
      '  transform-origin: left top;',
      '  animation: vhArmWaveRight 2.6s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-pad-part {',
      '  transform-box: fill-box;',
      '  transform-origin: center;',
      '  animation: vhPadGlow 2.2s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-body-part {',
      '  animation: vhBodyCheer 0.72s cubic-bezier(0.22, 1, 0.36, 1) infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-head-part {',
      '  animation: vhHeadTalk 0.65s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-head-part {',
      '  animation: vhHeadMad 0.38s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-arm-l {',
      '  animation: vhArmMadLeft 0.36s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-arm-r {',
      '  animation: vhArmMadRight 0.36s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-eye-normal { transition: opacity 0.1s ease; }',
      '#honda-virtual-host .vh-eye-blink { opacity: 0; transition: opacity 0.08s ease; }',
      '#honda-virtual-host .vh-eye-happy { opacity: 0; transition: opacity 0.1s ease; }',
      '#honda-virtual-host .vh-eye-mad { opacity: 0; transition: opacity 0.1s ease; }',
      '#honda-virtual-host.is-blinking .vh-eye-normal { opacity: 0; }',
      '#honda-virtual-host.is-blinking .vh-eye-blink { opacity: 1; }',
      '#honda-virtual-host.is-reacting .vh-eye-normal, #honda-virtual-host.is-reacting .vh-eye-blink { opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-eye-happy { opacity: 1; }',
      '#honda-virtual-host.is-mad .vh-eye-normal, #honda-virtual-host.is-mad .vh-eye-blink, #honda-virtual-host.is-mad .vh-eye-happy { opacity: 0; }',
      '#honda-virtual-host.is-mad .vh-eye-mad { opacity: 1; }',
      '#honda-virtual-host .vh-fx {',
      '  position: absolute;',
      '  font-size: 13px;',
      '  line-height: 1;',
      '  opacity: 0;',
      '}',
      '#honda-virtual-host .vh-fx.f1 { top: 2px; left: 4px; }',
      '#honda-virtual-host .vh-fx.f2 { top: 10px; right: 2px; }',
      '#honda-virtual-host .vh-fx.f3 { bottom: 24px; left: 0px; }',
      '#honda-virtual-host.is-reacting .vh-fx,',
      '#honda-virtual-host.is-mad .vh-fx {',
      '  animation: vhSparkPop 0.9s ease-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-fx.f2, #honda-virtual-host.is-mad .vh-fx.f2 { animation-delay: 0.2s; }',
      '#honda-virtual-host.is-reacting .vh-fx.f3, #honda-virtual-host.is-mad .vh-fx.f3 { animation-delay: 0.4s; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(225px, 35vw);',
      '  padding: 8px 12px;',
      '  border-radius: 14px;',
      '  border-top-right-radius: 4px;',
      '  background: rgba(18, 18, 22, 0.9);',
      '  backdrop-filter: blur(10px);',
      '  -webkit-backdrop-filter: blur(10px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  border-right: 3.5px solid #FF2A3B;',
      '  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28);',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  line-height: 1.34;',
      '  animation: vhBubbleSlide 0.24s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble {',
      '  background: rgba(125, 8, 18, 0.94);',
      '  border-right-color: #7CF2B0;',
      '}',
      '#honda-virtual-host.is-mad .vh-bubble {',
      '  background: rgba(68, 6, 12, 0.95);',
      '  border-color: rgba(255, 130, 80, 0.55);',
      '  border-right-color: #FFAE00;',
      '  color: #FFE7D6;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { top: 8px; right: 34px; gap: 6px; }',
      '  #honda-virtual-host .vh-character-box { width: 82px; height: 84px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 196px; padding: 6px 10px; font-size: 10.5px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function createFramelessSalesSvg() {
    return [
      '<svg class="vh-svg" viewBox="0 0 120 122" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <radialGradient id="vhFaceGrad" cx="38%" cy="30%" r="70%">',
      '      <stop offset="0%" stop-color="#FFE4CE"/>',
      '      <stop offset="65%" stop-color="#F6C5A2"/>',
      '      <stop offset="100%" stop-color="#D79870"/>',
      '    </radialGradient>',
      '    <linearGradient id="vhPoloGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#FF2E3F"/>',
      '      <stop offset="60%" stop-color="#E60012"/>',
      '      <stop offset="100%" stop-color="#9A000B"/>',
      '    </linearGradient>',
      '    <linearGradient id="vhHairGrad" x1="0%" y1="0%" x2="0%" y2="100%">',
      '      <stop offset="0%" stop-color="#484E58"/>',
      '      <stop offset="55%" stop-color="#262930"/>',
      '      <stop offset="100%" stop-color="#14161A"/>',
      '    </linearGradient>',
      '    <radialGradient id="vhHoloGrad" cx="50%" cy="35%" r="65%">',
      '      <stop offset="0%" stop-color="#E6FCFF"/>',
      '      <stop offset="55%" stop-color="#76EBFF"/>',
      '      <stop offset="100%" stop-color="#2297BA"/>',
      '    </radialGradient>',
      '  </defs>',
      '  <g class="vh-pad-part">',
      '    <polygon points="36,96 84,96 94,108 26,108" fill="rgba(145,245,255,0.28)"/>',
      '    <ellipse cx="60" cy="108" rx="34" ry="8.5" fill="#7E8A98" stroke="#20242A" stroke-width="2.5"/>',
      '    <ellipse cx="60" cy="107" rx="25" ry="5.2" fill="url(#vhHoloGrad)"/>',
      '  </g>',
      '  <g class="vh-body-part">',
      '    <rect x="46" y="86" width="10" height="16" rx="4.5" fill="#2A2E36" stroke="#191C22" stroke-width="2.3"/>',
      '    <rect x="64" y="86" width="10" height="16" rx="4.5" fill="#2A2E36" stroke="#191C22" stroke-width="2.3"/>',
      '    <g class="vh-arm-l">',
      '      <path d="M37 66 L20 53 L25 47 L41 61 Z" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.4" stroke-linejoin="round"/>',
      '      <circle cx="20" cy="48" r="5.6" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.3"/>',
      '      <rect x="18" y="42" width="4.2" height="5.8" rx="2" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="1.9"/>',
      '    </g>',
      '    <g class="vh-arm-r">',
      '      <path d="M83 66 L100 59 L97 52 L80 60 Z" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.4" stroke-linejoin="round"/>',
      '      <ellipse cx="102" cy="55" rx="6.2" ry="4.4" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.3"/>',
      '    </g>',
      '    <path d="M36 63 Q60 59 84 63 L86 89 Q60 91 34 89 Z" fill="url(#vhPoloGrad)" stroke="#22252A" stroke-width="2.8"/>',
      '    <path d="M36 66 L44 66 L44 84 L35 83 Z" fill="#FFFFFF"/>',
      '    <path d="M84 66 L76 66 L76 84 L85 83 Z" fill="#FFFFFF"/>',
      '    <path d="M51 62 L60 70 L69 62" fill="none" stroke="#22252A" stroke-width="2.5" stroke-linejoin="round"/>',
      '    <path d="M53 63 L49 80 M67 63 L71 80" stroke="#22252A" stroke-width="2.1" stroke-linecap="round"/>',
      '    <rect x="67.5" y="77.5" width="7.5" height="10.5" rx="1.8" fill="#FFFFFF" stroke="#22252A" stroke-width="1.9"/>',
      '    <g class="vh-head-part">',
      '      <ellipse cx="60" cy="39" rx="26.5" ry="24.5" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.8"/>',
      '      <circle cx="33.5" cy="41" r="5" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.3"/>',
      '      <circle cx="86.5" cy="41" r="5" fill="url(#vhFaceGrad)" stroke="#22252A" stroke-width="2.3"/>',
      '      <path d="M33.5 34 Q36 12 61 11 Q85.5 12 86.5 34 Q79 23 69 21 Q62 27 54 20 Q44 26 33.5 34 Z" fill="url(#vhHairGrad)" stroke="#16181D" stroke-width="2.6" stroke-linejoin="round"/>',
      '      <ellipse cx="41" cy="46.5" rx="4.6" ry="2.7" fill="#FF8E9B" opacity="0.72"/>',
      '      <ellipse cx="79" cy="46.5" rx="4.6" ry="2.7" fill="#FF8E9B" opacity="0.72"/>',
      '      <g class="vh-eye-normal">',
      '        <path d="M39 34 Q42 31 46.5 31.5" fill="none" stroke="#22252A" stroke-width="2.3" stroke-linecap="round"/>',
      '        <path d="M73.5 31.5 Q78 31 81 34" fill="none" stroke="#22252A" stroke-width="2.3" stroke-linecap="round"/>',
      '        <circle cx="48" cy="41" r="5.3" fill="#231712"/>',
      '        <circle cx="72" cy="41" r="5.3" fill="#231712"/>',
      '        <circle cx="46.2" cy="39.1" r="2" fill="#FFFFFF"/>',
      '        <circle cx="70.2" cy="39.1" r="2" fill="#FFFFFF"/>',
      '      </g>',
      '      <g class="vh-eye-blink">',
      '        <line x1="43" y1="41" x2="53" y2="41" stroke="#231712" stroke-width="2.6" stroke-linecap="round"/>',
      '        <line x1="67" y1="41" x2="77" y2="41" stroke="#231712" stroke-width="2.6" stroke-linecap="round"/>',
      '      </g>',
      '      <g class="vh-eye-happy">',
      '        <path d="M43 42.5 Q48 35.5 53 42.5" fill="none" stroke="#231712" stroke-width="2.8" stroke-linecap="round"/>',
      '        <path d="M67 42.5 Q72 35.5 77 42.5" fill="none" stroke="#231712" stroke-width="2.8" stroke-linecap="round"/>',
      '      </g>',
      '      <g class="vh-eye-mad">',
      '        <line x1="42" y1="35" x2="53" y2="39" stroke="#231712" stroke-width="2.8" stroke-linecap="round"/>',
      '        <line x1="78" y1="35" x2="67" y2="39" stroke="#231712" stroke-width="2.8" stroke-linecap="round"/>',
      '        <circle cx="48" cy="42" r="4.5" fill="#231712"/>',
      '        <circle cx="72" cy="42" r="4.5" fill="#231712"/>',
      '        <circle cx="47" cy="40.8" r="1.5" fill="#FFFFFF"/>',
      '        <circle cx="71" cy="40.8" r="1.5" fill="#FFFFFF"/>',
      '      </g>',
      '      <path d="M53.5 50.5 Q60 59 66.5 50.5 Z" fill="#D94A68" stroke="#22252A" stroke-width="2.1"/>',
      '      <circle cx="86.5" cy="41" r="5.5" fill="#373C45" stroke="#16181D" stroke-width="2.1"/>',
      '      <path d="M84.5 45.5 L70 53" stroke="#262930" stroke-width="2.8" stroke-linecap="round"/>',
      '      <circle cx="69" cy="53.5" r="3.2" fill="#373C45" stroke="#16181D" stroke-width="1.7"/>',
      '    </g>',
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
    host.className = 'mood-' + IDLE_SCRIPTS[0].mood;
    host.innerHTML =
      '<div class="vh-character-box">' +
        createFramelessSalesSvg() +
        '<span class="vh-fx f1" id="vhFx1">✨</span>' +
        '<span class="vh-fx f2" id="vhFx2">🔥</span>' +
        '<span class="vh-fx f3" id="vhFx3">💬</span>' +
      '</div>' +
      '<div class="vh-bubble" id="vhBubbleText">' + IDLE_SCRIPTS[0].text + '</div>';

    document.body.appendChild(host);
    return host;
  }

  function setFxIcons(isMad) {
    var f1 = document.getElementById('vhFx1');
    var f2 = document.getElementById('vhFx2');
    var f3 = document.getElementById('vhFx3');
    if (!f1 || !f2 || !f3) return;
    if (isMad) {
      f1.textContent = '💢';
      f2.textContent = '😤';
      f3.textContent = '⚡';
    } else {
      f1.textContent = '✨';
      f2.textContent = '🔥';
      f3.textContent = '💬';
    }
  }

  function setBubbleText(text) {
    var host = ensureHostEl();
    var bubble = document.getElementById('vhBubbleText');
    if (!bubble || !text) return;
    bubble.style.animation = 'none';
    void bubble.offsetWidth;
    bubble.textContent = text;
    bubble.style.animation = 'vhBubbleSlide 0.24s ease-out';
    host.style.display = 'flex';
  }

  function triggerMadReaction(customText) {
    var host = ensureHostEl();
    var line = customText || MAD_LINES[madIndex % MAD_LINES.length];
    madIndex += 1;

    setFxIcons(true);
    setBubbleText(line);
    host.classList.remove('is-reacting');
    host.classList.remove('is-mad');
    void host.offsetWidth;
    host.classList.add('is-mad');

    clearTimeout(reactTimer);
    reactTimer = setTimeout(function () {
      host.classList.remove('is-mad');
      setFxIcons(false);
      startIdleCycle();
    }, 4200);
  }

  function reactVirtualHost(message) {
    var host = ensureHostEl();
    setFxIcons(false);
    if (message) setBubbleText(message);

    host.classList.remove('is-mad');
    host.classList.remove('is-reacting');
    void host.offsetWidth;
    host.classList.add('is-reacting');

    clearTimeout(reactTimer);
    reactTimer = setTimeout(function () {
      host.classList.remove('is-reacting');
      startIdleCycle();
    }, 3600);
  }

  function detectMadText(rawText) {
    var low = String(rawText || '').toLowerCase();
    for (var i = 0; i < MAD_KEYWORDS.length; i++) {
      if (low.indexOf(MAD_KEYWORDS[i]) !== -1) {
        return true;
      }
    }
    return false;
  }

  function craftSmartSimMessage(motor, val, dp) {
    var mLow = String(motor || '').toLowerCase();
    var dpNum = parseInt(String(dp || '').replace(/[^0-9]/g, ''), 10);

    if (dpNum && dpNum < 700000) {
      return { mad: true, text: 'Aduh ' + dp + ' mah sakedik teuing mang! Sok naikkeun deui 😅' };
    }
    if (mLow.indexOf('stylo') !== -1) {
      return { mad: false, text: 'Stylo mah sok inden rada lami, ' + val + '! Minat nu mana?' };
    }
    if (mLow.indexOf('beat') !== -1) {
      return { mad: false, text: 'BeAT mah gampil pisan! ' + val + ' · Proses Bandung aman!' };
    }
    return { mad: false, text: 'Sip! ' + (motor ? motor + ' · ' : '') + val };
  }

  function startIdleCycle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (host && (host.classList.contains('is-reacting') || host.classList.contains('is-mad'))) return;
      idleIndex = (idleIndex + 1) % IDLE_SCRIPTS.length;
      setBubbleText(IDLE_SCRIPTS[idleIndex].text);
    }, 5200);
  }

  function startBlinkLoop() {
    setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (!host || host.classList.contains('is-reacting') || host.classList.contains('is-mad')) return;
      host.classList.add('is-blinking');
      setTimeout(function () {
        if (host) host.classList.remove('is-blinking');
      }, 170);
    }, 3400);
  }

  function readSimSnapshot() {
    var motor = (document.getElementById('motorName') && document.getElementById('motorName').textContent) || '';
    var val = (document.getElementById('resultValue') && document.getElementById('resultValue').textContent) || '';
    var dp = (document.getElementById('resultDp') && document.getElementById('resultDp').textContent) || '';
    var tenor = (document.getElementById('resultTenor') && document.getElementById('resultTenor').textContent) || '';
    return {
      key: [motor.trim(), val.trim(), dp.trim(), tenor.trim()].join('|'),
      motor: motor.trim(),
      val: val.trim(),
      dp: dp.trim()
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
        var smart = craftSmartSimMessage(next.motor, next.val, next.dp);
        if (smart.mad) {
          triggerMadReaction(smart.text);
        } else {
          reactVirtualHost(smart.text);
        }
      } else if (!lastSimSnapshot) {
        lastSimSnapshot = next.key;
      }
    }, 350);
  }

  function hookExternalSignals() {
    window.addEventListener('honda:host-mad', function (e) {
      var msg = e && e.detail && e.detail.text;
      triggerMadReaction(msg);
    });

    window.addEventListener('honda:live-chat', function (e) {
      var d = e && e.detail;
      if (!d || !d.comment) return;
      var c = String(d.comment).trim();
      if (detectMadText(c)) {
        triggerMadReaction('Ehh "' + c.slice(0, 26) + '" mah ulah ngaco atuh kang 😤');
      } else if (c.toLowerCase().indexOf('stylo') !== -1) {
        reactVirtualHost('Stylo sok inden rada lami, cek heula: "' + c.slice(0, 24) + '"');
      } else {
        reactVirtualHost('Mangga, cek simulasi: "' + c.slice(0, 28) + '"');
      }
    });

    window.addEventListener('message', function (e) {
      var data = e && e.data;
      if (!data) return;
      if (data.type === 'chat' && data.comment) {
        var c = String(data.comment).trim();
        if (detectMadText(c)) {
          triggerMadReaction('Aduh "' + c.slice(0, 26) + '" mah hese mang 😤');
        } else {
          reactVirtualHost('Siap! "' + c.slice(0, 30) + '"');
        }
      } else if (data.type === 'live_event' && data.label) {
        reactVirtualHost('Hatur nuhun! ' + String(data.label).slice(0, 34));
      }
    });
  }

  function bootVirtualHost() {
    if (isBooted) return;
    isBooted = true;
    ensureHostEl();
    startIdleCycle();
    startBlinkLoop();
    watchSimulationChanges();
    hookExternalSignals();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootVirtualHost);
  } else {
    bootVirtualHost();
  }
})();
