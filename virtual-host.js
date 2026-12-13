/* =========================================================
   virtual-host.js — Asisten Sales Variatif & Ekspresif (1/4)
   ========================================================= */
(function () {
  'use strict';

  var IDLE_SCRIPTS = [
    { mood: 'pitch', text: 'BeAT CBS mah aman pisan, enteng & irit! Mau cek DP sabaraha?' },
    { mood: 'sunda', text: 'Mangga di-cek heula kang/teh, gampil pisan prosessna di Bandung!' },
    { mood: 'pitch', text: 'Inget ya, Stylo mah sok inden rada lami. Nu ready ge aya!' },
    { mood: 'sunda', text: 'Ulah isin naroskeun cicilan, sok ketik motor & DP di komen!' },
    { mood: 'groove', text: 'Area Bandung Raya proses dibantu nepi beres, santuy!' },
    { mood: 'sunda', text: 'Hayu digeser DP atawa tenorna, milari nu pas sareng dompet!' },
    { mood: 'pitch', text: 'Butuh motor harian kencang? Vario 160 atawa PCX 160 ge siap dihitung!' },
    { mood: 'sunda', text: 'Nu nuju nonton di Bandung, sok absen heula ti daerah mana?' },
    { mood: 'groove', text: 'Cukup siapkeun foto KTP & KK, urang bantu cek simulasi heula!' },
    { mood: 'sunda', text: 'Mun cicilanna kirang pas, cobi ubah tenorna jadi 35 atanapi 47 bln!' },
    { mood: 'pitch', text: 'Scoopy mah gaya klasik pisan, cocok keur ngampus atawa jalan sore!' },
    { mood: 'sunda', text: 'Sok komenna kang/teh, tong cicing wae bisi kaburu seep kuotana!' }
  ];

  var MAD_LINES = [
    'Ehh kumaha sih?! DP sakitu mah hese asup atuh mang 😅',
    'Aduh ampun, ulah ngaco kitu atuh! Cek DP realistis heula yeuh!',
    'Cik atuh kang/teh, mun kieu carana mah salesna ge mumet 😤',
    'Waduh... ulah menta aneh-aneh, nu pasti-pasti wae di Bandung!',
    'Astaghfirullah, DP sakitu mah teu kabagean unit atuh kang/teh 💢',
    'Ulah heureuy wae atuh mang, bisi disangka bot yeuh 😂😤'
  ];

  var MAD_KEYWORDS = [
    'dp 0', 'dp0', 'nol rupiah', 'gratis', 'murah pisan', 'bohong', 'tipu',
    'php', 'ngaco', 'canda', 'mahal pisan', 'gak masuk', 'ga masuk', '100rb', '200rb'
  ];

  var MOTOR_LINES = {
    beat: [
      'BeAT mah juara irit & lincah! Cek cicilanna: {val}',
      'Siap! BeAT mah gampil pisan prosessna di Bandung · {val}',
      'Pilihan pas keur harian, BeAT {val} — DPna tos cocok?'
    ],
    scoopy: [
      'Scoopy mah tampil beda & kece! Hitunganna {val}',
      'Cakep tuh Scoopy! Simulasi ayeuna {val}, kumaha kang/teh?'
    ],
    vario: [
      'Vario mah gagah & bertenaga! Cicilan simulasi {val}',
      'Gas Vario! Cek heula {val}, mun cocok langsung tanyakeun!'
    ],
    pcx: [
      'PCX mah nyaman pisan keur touring & harian! {val}',
      'Kelas premium santuy, PCX simulasi ayeuna {val}!'
    ],
    stylo: [
      'Stylo retro modern! Inget ya sok inden rada lami · {val}',
      'Stylo mah loba nu ngincer, cek heula {val} sareng tenorna!'
    ],
    adv: [
      'ADV siap segala medan Bandung! Simulasi ayeuna {val}',
      'Gagah pisan ADV mah, cek {val} — pas teu jeung rencana?'
    ],
    genio: [
      'Genio simpel & enteng! Hitunganna {val}',
      'Cocok keur mobilitas santai, Genio ayeuna {val}!'
    ]
  };

  var EVENT_LINES = {
    join: [
      'Wilujeng sumping {user}! Mangga cek simulasi cicilanna',
      'Hatur nuhun tos gabung {user}! Hayu tanyakeun motorna'
    ],
    like: [
      'Nuhun tap-tap layarna {user}! Mantap pisan 👏',
      'Like-na nambah deui ti {user}, hatur nuhun kang/teh!'
    ],
    follow: [
      'Nuhun tos follow {user}! Ulah hilap cek promo cicilanna',
      'Hatur nuhun follow-na {user}, mugia lancar urusanna!'
    ],
    share: [
      'Wah nuhun tos di-share {user}! Makin rame yeuh!'
    ]
  };

  var idleIndex = 0;
  var madIndex = 0;
  var motorLineCursor = 0;
  var eventLineCursor = 0;
  var idleTimer = null;
  var reactTimer = null;
  var lastSimSnapshot = '';
  var isBooted = false;

  function pickVaried(arr, cursorRefName) {
    if (!arr || !arr.length) return '';
    if (cursorRefName === 'motor') {
      var mOut = arr[motorLineCursor % arr.length];
      motorLineCursor += 1;
      return mOut;
    }
    if (cursorRefName === 'event') {
      var eOut = arr[eventLineCursor % arr.length];
      eventLineCursor += 1;
      return eOut;
    }
    var idx = Math.floor(Math.random() * arr.length);
    return arr[idx];
  }
  function injectHostStyle() {
    if (document.getElementById('honda-virtual-host-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-virtual-host-style';
    style.textContent = [
      '.live-result-badges, .live-badge { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
      '@keyframes vhBodyIdle {',
      '  0%, 100% { transform: translateY(0px) scaleY(1) scaleX(1); }',
      '  50% { transform: translateY(-3.5px) scaleY(1.025) scaleX(0.99); }',
      '}',
      '@keyframes vhBodyCheer {',
      '  0%, 100% { transform: translateY(0px) scale(1); }',
      '  25% { transform: translateY(-12px) scale(1.06, 0.95); }',
      '  55% { transform: translateY(-2px) scale(0.97, 1.05); }',
      '  80% { transform: translateY(-7px) scale(1.03, 0.98); }',
      '}',
      '@keyframes vhHeadTalk {',
      '  0%, 100% { transform: rotate(0deg) translateY(0px); }',
      '  22% { transform: rotate(-6deg) translateY(-1.5px); }',
      '  48% { transform: rotate(2.5deg) translateY(0.5px); }',
      '  74% { transform: rotate(5.5deg) translateY(-1.5px); }',
      '}',
      '@keyframes vhHeadMad {',
      '  0%, 100% { transform: rotate(0deg) translateX(0px); }',
      '  16% { transform: rotate(-11deg) translateX(-3px); }',
      '  32% { transform: rotate(11deg) translateX(3px); }',
      '  48% { transform: rotate(-9deg) translateX(-2.5px); }',
      '  64% { transform: rotate(9deg) translateX(2.5px); }',
      '  80% { transform: rotate(-5deg) translateX(-1.5px); }',
      '}',
      '@keyframes vhArmWaveLeft {',
      '  0%, 100% { transform: rotate(0deg); }',
      '  28% { transform: rotate(-28deg); }',
      '  62% { transform: rotate(10deg); }',
      '}',
      '@keyframes vhArmWaveRight {',
      '  0%, 100% { transform: rotate(0deg); }',
      '  28% { transform: rotate(22deg); }',
      '  62% { transform: rotate(-12deg); }',
      '}',
      '@keyframes vhArmMadLeft {',
      '  0%, 100% { transform: rotate(-14deg); }',
      '  50% { transform: rotate(18deg); }',
      '}',
      '@keyframes vhArmMadRight {',
      '  0%, 100% { transform: rotate(14deg); }',
      '  50% { transform: rotate(-18deg); }',
      '}',
      '@keyframes vhPadGlow {',
      '  0%, 100% { transform: scaleX(0.95); opacity: 0.72; }',
      '  50% { transform: scaleX(1.08); opacity: 1; }',
      '}',
      '@keyframes vhShockRing {',
      '  0% { transform: scale(0.72); opacity: 0.92; }',
      '  100% { transform: scale(1.48); opacity: 0; }',
      '}',
      '@keyframes vhSparkPop {',
      '  0% { transform: translateY(4px) scale(0.5); opacity: 0; }',
      '  38% { opacity: 1; }',
      '  100% { transform: translateY(-20px) scale(1.2); opacity: 0; }',
      '}',
      '@keyframes vhBubbleSlide {',
      '  0% { opacity: 0; transform: translateX(10px) scale(0.92); }',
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
      '  width: 102px;',
      '  height: 104px;',
      '  flex-shrink: 0;',
      '  filter: drop-shadow(0 9px 16px rgba(0, 0, 0, 0.38));',
      '}',
      '#honda-virtual-host .vh-ring {',
      '  position: absolute;',
      '  inset: 10px;',
      '  border-radius: 50%;',
      '  border: 2.2px solid rgba(124, 242, 176, 0.85);',
      '  opacity: 0;',
      '}',
      '#honda-virtual-host.is-reacting .vh-ring {',
      '  animation: vhShockRing 0.85s ease-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-ring {',
      '  border-color: rgba(255, 130, 60, 0.92);',
      '  animation: vhShockRing 0.65s ease-out infinite;',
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
      '  animation: vhHeadTalk 3.1s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-arm-l {',
      '  transform-box: fill-box;',
      '  transform-origin: right top;',
      '  animation: vhArmWaveLeft 2.3s ease-in-out infinite;',
      '}',
      '#honda-virtual-host .vh-arm-r {',
      '  transform-box: fill-box;',
      '  transform-origin: left top;',
      '  animation: vhArmWaveRight 2.5s ease-in-out infinite;',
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
      '  animation: vhHeadTalk 0.62s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-head-part {',
      '  animation: vhHeadMad 0.36s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-arm-l {',
      '  animation: vhArmMadLeft 0.34s ease-in-out infinite;',
      '}',
      '#honda-virtual-host.is-mad .vh-arm-r {',
      '  animation: vhArmMadRight 0.34s ease-in-out infinite;',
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
      '#honda-virtual-host .vh-fx.f3 { bottom: 26px; left: 0px; }',
      '#honda-virtual-host.is-reacting .vh-fx,',
      '#honda-virtual-host.is-mad .vh-fx {',
      '  animation: vhSparkPop 0.9s ease-out infinite;',
      '}',
      '#honda-virtual-host.is-reacting .vh-fx.f2, #honda-virtual-host.is-mad .vh-fx.f2 { animation-delay: 0.2s; }',
      '#honda-virtual-host.is-reacting .vh-fx.f3, #honda-virtual-host.is-mad .vh-fx.f3 { animation-delay: 0.4s; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(230px, 36vw);',
      '  padding: 8px 12px;',
      '  border-radius: 14px;',
      '  border-top-right-radius: 4px;',
      '  background: rgba(18, 18, 22, 0.92);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.24);',
      '  border-right: 3.5px solid #FF2A3B;',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.3);',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  line-height: 1.34;',
      '  animation: vhBubbleSlide 0.24s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble {',
      '  background: rgba(125, 8, 18, 0.95);',
      '  border-right-color: #7CF2B0;',
      '}',
      '#honda-virtual-host.is-mad .vh-bubble {',
      '  background: rgba(68, 6, 12, 0.96);',
      '  border-color: rgba(255, 130, 80, 0.58);',
      '  border-right-color: #FFAE00;',
      '  color: #FFE7D6;',
      '}',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { top: 8px; right: 34px; gap: 6px; }',
      '  #honda-virtual-host .vh-character-box { width: 86px; height: 88px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 198px; padding: 6px 10px; font-size: 10.5px; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function createCharacterSvg() {
    return [
      '<svg class="vh-svg" viewBox="0 0 120 124" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <radialGradient id="vhSkin3D" cx="36%" cy="28%" r="72%">',
      '      <stop offset="0%" stop-color="#FFE7D4"/>',
      '      <stop offset="62%" stop-color="#F6C5A2"/>',
      '      <stop offset="100%" stop-color="#D49269"/>',
      '    </radialGradient>',
      '    <linearGradient id="vhShirt3D" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#FF3344"/>',
      '      <stop offset="58%" stop-color="#E60012"/>',
      '      <stop offset="100%" stop-color="#96000A"/>',
      '    </linearGradient>',
      '    <linearGradient id="vhHair3D" x1="0%" y1="0%" x2="0%" y2="100%">',
      '      <stop offset="0%" stop-color="#4D535E"/>',
      '      <stop offset="55%" stop-color="#252830"/>',
      '      <stop offset="100%" stop-color="#131519"/>',
      '    </linearGradient>',
      '    <radialGradient id="vhHolo3D" cx="50%" cy="35%" r="65%">',
      '      <stop offset="0%" stop-color="#ECFDFF"/>',
      '      <stop offset="55%" stop-color="#76EBFF"/>',
      '      <stop offset="100%" stop-color="#1E90B5"/>',
      '    </radialGradient>',
      '  </defs>',
      '  <g class="vh-pad-part">',
      '    <polygon points="36,98 84,98 95,111 25,111" fill="rgba(145,245,255,0.3)"/>',
      '    <ellipse cx="60" cy="111" rx="35" ry="9" fill="#7D8998" stroke="#1E2228" stroke-width="2.5"/>',
      '    <ellipse cx="60" cy="110" rx="26" ry="5.5" fill="url(#vhHolo3D)"/>',
      '  </g>',
      '  <g class="vh-body-part">',
      '    <rect x="46" y="88" width="10" height="16" rx="4.5" fill="#2A2E36" stroke="#191C22" stroke-width="2.3"/>',
      '    <rect x="64" y="88" width="10" height="16" rx="4.5" fill="#2A2E36" stroke="#191C22" stroke-width="2.3"/>',
      '    <g class="vh-arm-l">',
      '      <path d="M37 67 L19 53 L24 47 L41 62 Z" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.4" stroke-linejoin="round"/>',
      '      <circle cx="19" cy="48" r="5.8" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.3"/>',
      '      <rect x="17" y="42" width="4.3" height="6" rx="2" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="1.9"/>',
      '    </g>',
      '    <g class="vh-arm-r">',
      '      <path d="M83 67 L101 59 L98 52 L80 61 Z" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.4" stroke-linejoin="round"/>',
      '      <ellipse cx="103" cy="55" rx="6.4" ry="4.5" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.3"/>',
      '    </g>',
      '    <path d="M36 64 Q60 60 84 64 L86 91 Q60 93 34 91 Z" fill="url(#vhShirt3D)" stroke="#22252A" stroke-width="2.8"/>',
      '    <path d="M36 67 L44 67 L44 86 L35 85 Z" fill="#FFFFFF"/>',
      '    <path d="M84 67 L76 67 L76 86 L85 85 Z" fill="#FFFFFF"/>',
      '    <path d="M51 63 L60 71 L69 63" fill="none" stroke="#22252A" stroke-width="2.5" stroke-linejoin="round"/>',
      '    <path d="M53 64 L49 82 M67 64 L71 82" stroke="#22252A" stroke-width="2.1" stroke-linecap="round"/>',
      '    <rect x="67.5" y="79" width="7.8" height="11" rx="1.8" fill="#FFFFFF" stroke="#22252A" stroke-width="1.9"/>',
      '    <line x1="69.5" y1="82.5" x2="73.5" y2="82.5" stroke="#E60012" stroke-width="1.6" stroke-linecap="round"/>',
      '    <g class="vh-head-part">',
      '      <ellipse cx="60" cy="39" rx="27" ry="25" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.8"/>',
      '      <circle cx="33" cy="41" r="5.2" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.3"/>',
      '      <circle cx="87" cy="41" r="5.2" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.3"/>',
      '      <path d="M33 34 Q36 11 61 10 Q86 11 87 34 Q79 22 69 20 Q62 26 54 19 Q44 25 33 34 Z" fill="url(#vhHair3D)" stroke="#15171C" stroke-width="2.6" stroke-linejoin="round"/>',
      '      <ellipse cx="41" cy="47" rx="4.8" ry="2.8" fill="#FF8E9B" opacity="0.74"/>',
      '      <ellipse cx="79" cy="47" rx="4.8" ry="2.8" fill="#FF8E9B" opacity="0.74"/>',
      '      <g class="vh-eye-normal">',
      '        <path d="M39 34 Q42 31 46.5 31.5" fill="none" stroke="#22252A" stroke-width="2.3" stroke-linecap="round"/>',
      '        <path d="M73.5 31.5 Q78 31 81 34" fill="none" stroke="#22252A" stroke-width="2.3" stroke-linecap="round"/>',
      '        <circle cx="48" cy="41" r="5.4" fill="#231712"/>',
      '        <circle cx="72" cy="41" r="5.4" fill="#231712"/>',
      '        <circle cx="46.2" cy="39.1" r="2.1" fill="#FFFFFF"/>',
      '        <circle cx="70.2" cy="39.1" r="2.1" fill="#FFFFFF"/>',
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
      '        <line x1="42" y1="34.5" x2="53" y2="39" stroke="#231712" stroke-width="2.9" stroke-linecap="round"/>',
      '        <line x1="78" y1="34.5" x2="67" y2="39" stroke="#231712" stroke-width="2.9" stroke-linecap="round"/>',
      '        <circle cx="48" cy="42" r="4.5" fill="#231712"/>',
      '        <circle cx="72" cy="42" r="4.5" fill="#231712"/>',
      '        <circle cx="47" cy="40.8" r="1.5" fill="#FFFFFF"/>',
      '        <circle cx="71" cy="40.8" r="1.5" fill="#FFFFFF"/>',
      '      </g>',
      '      <path d="M53.5 51 Q60 59.5 66.5 51 Z" fill="#D94A68" stroke="#22252A" stroke-width="2.1"/>',
      '      <circle cx="87" cy="41" r="5.6" fill="#373C45" stroke="#16181D" stroke-width="2.1"/>',
      '      <path d="M85 45.5 L70 53.5" stroke="#262930" stroke-width="2.8" stroke-linecap="round"/>',
      '      <circle cx="69" cy="54" r="3.3" fill="#373C45" stroke="#16181D" stroke-width="1.7"/>',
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
        '<div class="vh-ring"></div>' +
        createCharacterSvg() +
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
    var line = customText || pickVaried(MAD_LINES, 'mad');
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

    var matchedKey = null;
    var keys = ['beat', 'scoopy', 'vario', 'pcx', 'stylo', 'adv', 'genio'];
    for (var i = 0; i < keys.length; i++) {
      if (mLow.indexOf(keys[i]) !== -1) {
        matchedKey = keys[i];
        break;
      }
    }

    if (matchedKey && MOTOR_LINES[matchedKey]) {
      var tpl = pickVaried(MOTOR_LINES[matchedKey], 'motor');
      return { mad: false, text: tpl.replace(/\{val\}/g, val) };
    }

    var genericReplies = [
      'Sip! Hitungan ayeuna ' + (motor ? motor + ' · ' : '') + val,
      'Tos di-update mang! ' + (motor ? motor + ' jadi ' : '') + val,
      'Mantap, cek heula ' + val + ' — pas teu jeung budget?'
    ];
    return { mad: false, text: pickVaried(genericReplies, 'motor') };
  }

  function startIdleCycle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(function () {
      var host = document.getElementById('honda-virtual-host');
      if (host && (host.classList.contains('is-reacting') || host.classList.contains('is-mad'))) return;
      idleIndex = (idleIndex + 1) % IDLE_SCRIPTS.length;
      setBubbleText(IDLE_SCRIPTS[idleIndex].text);
    }, 5000);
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
    window.addEventListener('honda:auto-sim-toggle', function (e) {
      var on = !!(e && e.detail && e.detail.enabled);
      if (on) {
        reactVirtualHost('Auto Hitung ON! Komentar cicilan langsung dihitung 🚀');
      } else {
        setBubbleText('Auto Hitung OFF — fokus baca komen & event heula ya');
      }
    });

    window.addEventListener('honda:host-mad', function (e) {
      var msg = e && e.detail && e.detail.text;
      triggerMadReaction(msg);
    });

    window.addEventListener('honda:live-chat', function (e) {
      var d = e && e.detail;
      if (!d || !d.comment) return;
      var c = String(d.comment).trim();
      if (detectMadText(c)) {
        triggerMadReaction('Ehh "' + c.slice(0, 24) + '" mah ulah ngaco atuh kang 😤');
      } else if (c.toLowerCase().indexOf('stylo') !== -1) {
        reactVirtualHost('Stylo sok inden rada lami, cek heula: "' + c.slice(0, 22) + '"');
      } else {
        var chatReplies = [
          'Mangga, cek simulasi: "' + c.slice(0, 26) + '"',
          'Siap kang/teh! "' + c.slice(0, 26) + '"',
          'Nanya "' + c.slice(0, 24) + '"? Gas di-cek!'
        ];
        reactVirtualHost(pickVaried(chatReplies, 'chat'));
      }
    });

    window.addEventListener('honda:live-event', function (e) {
      var ev = e && e.detail;
      if (!ev) return;
      var kind = String(ev.event || ev.type || '').toLowerCase();
      var u = String(ev.user || 'penonton').trim();
      var pool = null;
      if (kind.indexOf('join') !== -1) pool = EVENT_LINES.join;
      else if (kind.indexOf('like') !== -1) pool = EVENT_LINES.like;
      else if (kind.indexOf('follow') !== -1) pool = EVENT_LINES.follow;
      else if (kind.indexOf('share') !== -1) pool = EVENT_LINES.share;

      if (pool) {
        reactVirtualHost(pickVaried(pool, 'event').replace(/\{user\}/g, u));
      } else if (ev.label) {
        reactVirtualHost('Hatur nuhun! ' + String(ev.label).slice(0, 32));
      }
    });

    window.addEventListener('message', function (e) {
      var data = e && e.data;
      if (!data) return;
      if (data.type === 'chat' && data.comment) {
        var c = String(data.comment).trim();
        if (detectMadText(c)) {
          triggerMadReaction('Aduh "' + c.slice(0, 24) + '" mah hese mang 😤');
        } else {
          reactVirtualHost('Siap! "' + c.slice(0, 28) + '"');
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
