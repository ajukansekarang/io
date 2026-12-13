/* =========================================================
   virtual-host.js — Asisten Sales Variatif & UI iOS (1/4)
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
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function injectHostStyle() {
    if (document.getElementById('honda-virtual-host-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-virtual-host-style';
    style.textContent = [
      '.live-result-badges, .live-badge { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
      '@keyframes vhBodyIdle { 0%, 100% { transform: translateY(0px) scaleY(1); } 50% { transform: translateY(-3px) scaleY(1.02); } }',
      '@keyframes vhBodyCheer { 0%, 100% { transform: translateY(0px) scale(1); } 25% { transform: translateY(-10px) scale(1.05, 0.96); } 55% { transform: translateY(-2px) scale(0.98, 1.04); } 80% { transform: translateY(-6px) scale(1.02, 0.98); } }',
      '@keyframes vhHeadTalk { 0%, 100% { transform: rotate(0deg) translateY(0px); } 24% { transform: rotate(-4.5deg) translateY(-1px); } 50% { transform: rotate(2deg) translateY(0.5px); } 76% { transform: rotate(4.5deg) translateY(-1px); } }',
      '@keyframes vhHeadMad { 0%, 100% { transform: rotate(0deg) translateX(0px); } 18% { transform: rotate(-9deg) translateX(-2.5px); } 36% { transform: rotate(9deg) translateX(2.5px); } 54% { transform: rotate(-7deg) translateX(-2px); } 72% { transform: rotate(7deg) translateX(2px); } }',
      '@keyframes vhArmWaveLeft { 0%, 100% { transform: rotate(0deg); } 30% { transform: rotate(-22deg); } 65% { transform: rotate(8deg); } }',
      '@keyframes vhArmWaveRight { 0%, 100% { transform: rotate(0deg); } 30% { transform: rotate(18deg); } 65% { transform: rotate(-10deg); } }',
      '@keyframes vhArmMadLeft { 0%, 100% { transform: rotate(-12deg); } 50% { transform: rotate(16deg); } }',
      '@keyframes vhArmMadRight { 0%, 100% { transform: rotate(12deg); } 50% { transform: rotate(-16deg); } }',
      '@keyframes vhPadGlow { 0%, 100% { transform: scaleX(0.95); opacity: 0.72; } 50% { transform: scaleX(1.06); opacity: 1; } }',
      '@keyframes vhShockRing { 0% { transform: scale(0.75); opacity: 0.9; } 100% { transform: scale(1.42); opacity: 0; } }',
      '@keyframes vhSparkPop { 0% { transform: translateY(4px) scale(0.5); opacity: 0; } 38% { opacity: 1; } 100% { transform: translateY(-18px) scale(1.15); opacity: 0; } }',
      '@keyframes vhBubbleSlide { 0% { opacity: 0; transform: translateX(8px) scale(0.94); } 100% { opacity: 1; transform: translateX(0) scale(1); } }',
      '#honda-virtual-host {',
      '  position: fixed;',
      '  top: 20px;',
      '  right: 26px;',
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
      '  width: 78px;',
      '  height: 82px;',
      '  flex-shrink: 0;',
      '  filter: drop-shadow(0 8px 14px rgba(0, 0, 0, 0.32));',
      '}',
      '#honda-virtual-host .vh-ring { position: absolute; inset: 10px; border-radius: 50%; border: 2px solid rgba(124, 242, 176, 0.85); opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-ring { animation: vhShockRing 0.85s ease-out infinite; }',
      '#honda-virtual-host.is-mad .vh-ring { border-color: rgba(255, 130, 60, 0.92); animation: vhShockRing 0.65s ease-out infinite; }',
      '#honda-virtual-host .vh-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
      '#honda-virtual-host .vh-body-part { transform-box: fill-box; transform-origin: center bottom; animation: vhBodyIdle 2.5s ease-in-out infinite; }',
      '#honda-virtual-host .vh-head-part { transform-box: fill-box; transform-origin: center bottom; animation: vhHeadTalk 3.1s ease-in-out infinite; }',
      '#honda-virtual-host .vh-arm-l { transform-box: fill-box; transform-origin: right top; animation: vhArmWaveLeft 2.4s ease-in-out infinite; }',
      '#honda-virtual-host .vh-arm-r { transform-box: fill-box; transform-origin: left top; animation: vhArmWaveRight 2.6s ease-in-out infinite; }',
      '#honda-virtual-host .vh-pad-part { transform-box: fill-box; transform-origin: center; animation: vhPadGlow 2.2s ease-in-out infinite; }',
      '#honda-virtual-host.is-reacting .vh-body-part { animation: vhBodyCheer 0.72s cubic-bezier(0.22, 1, 0.36, 1) infinite; }',
      '#honda-virtual-host.is-reacting .vh-head-part { animation: vhHeadTalk 0.62s ease-in-out infinite; }',
      '#honda-virtual-host.is-mad .vh-head-part { animation: vhHeadMad 0.36s ease-in-out infinite; }',
      '#honda-virtual-host.is-mad .vh-arm-l { animation: vhArmMadLeft 0.34s ease-in-out infinite; }',
      '#honda-virtual-host.is-mad .vh-arm-r { animation: vhArmMadRight 0.34s ease-in-out infinite; }',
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
      '#honda-virtual-host .vh-fx { position: absolute; font-size: 12px; line-height: 1; opacity: 0; }',
      '#honda-virtual-host .vh-fx.f1 { top: 2px; left: 4px; }',
      '#honda-virtual-host .vh-fx.f2 { top: 10px; right: 2px; }',
      '#honda-virtual-host .vh-fx.f3 { bottom: 24px; left: 0px; }',
      '#honda-virtual-host.is-reacting .vh-fx, #honda-virtual-host.is-mad .vh-fx { animation: vhSparkPop 0.9s ease-out infinite; }',
      '#honda-virtual-host.is-reacting .vh-fx.f2, #honda-virtual-host.is-mad .vh-fx.f2 { animation-delay: 0.2s; }',
      '#honda-virtual-host.is-reacting .vh-fx.f3, #honda-virtual-host.is-mad .vh-fx.f3 { animation-delay: 0.4s; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(192px, 30vw);',
      '  padding: 6px 10px;',
      '  border-radius: 14px;',
      '  border-top-right-radius: 5px;',
      '  background: rgba(15, 23, 42, 0.88);',
      '  backdrop-filter: blur(14px);',
      '  -webkit-backdrop-filter: blur(14px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.2);',
      '  border-right: 3px solid #FF2A3B;',
      '  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);',
      '  font-size: 10px;',
      '  font-weight: 700;',
      '  line-height: 1.32;',
      '  animation: vhBubbleSlide 0.24s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble { background: rgba(125, 8, 18, 0.94); border-right-color: #7CF2B0; }',
      '#honda-virtual-host.is-mad .vh-bubble { background: rgba(68, 6, 12, 0.96); border-color: rgba(255, 130, 80, 0.58); border-right-color: #FFAE00; color: #FFE7D6; }',
      '@media (orientation: landscape) {',
      '  #honda-virtual-host { top: 18px; right: 26px; gap: 6px; }',
      '  #honda-virtual-host .vh-character-box { width: 70px; height: 74px; }',
      '  #honda-virtual-host .vh-bubble { max-width: 175px; padding: 5px 9px; font-size: 9.8px; }',
      '}',
      '/* === iOS UI Polish & Layout Alignment === */',
      '.vh-ios-card {',
      '  border-radius: 22px !important;',
      '  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05) !important;',
      '  border: 1px solid rgba(15, 23, 42, 0.05) !important;',
      '}',
      '.vh-ios-tenor-card {',
      '  height: auto !important;',
      '  min-height: 0 !important;',
      '  padding-top: 13px !important;',
      '  padding-bottom: 13px !important;',
      '}',
      '.vh-ios-result-panel {',
      '  border-radius: 28px !important;',
      '  padding-top: 32px !important;',
      '  padding-bottom: 20px !important;',
      '  justify-content: space-between !important;',
      '}',
      '.vh-ios-cicilan-block {',
      '  margin-top: 22px !important;',
      '  margin-bottom: 8px !important;',
      '}',
      '.vh-ios-inner-white {',
      '  border-radius: 20px !important;',
      '  padding: 14px 16px !important;',
      '  box-shadow: 0 10px 26px rgba(120, 0, 12, 0.14) !important;',
      '}',
      '.vh-ios-benefit-grid {',
      '  display: grid !important;',
      '  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;',
      '  gap: 5px !important;',
      '}',
      '.vh-ios-benefit-pill {',
      '  border-radius: 10px !important;',
      '  background: #F4F6F9 !important;',
      '  color: #1E293B !important;',
      '  font-size: 10.5px !important;',
      '  font-weight: 700 !important;',
      '  padding: 5px 8px !important;',
      '  margin: 0 !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '}',
      '.vh-ios-syarat-pill {',
      '  display: block !important;',
      '  width: 100% !important;',
      '  text-align: center !important;',
      '  border-radius: 10px !important;',
      '  background: rgba(230, 0, 18, 0.07) !important;',
      '  color: #B91C1C !important;',
      '  font-weight: 700 !important;',
      '  font-size: 10.5px !important;',
      '  padding: 5px 8px !important;',
      '  margin-top: 6px !important;',
      '}',
      '.vh-ios-dealer-col {',
      '  border-left: 1px solid #E2E8F0 !important;',
      '  padding-left: 14px !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  justify-content: center !important;',
      '  gap: 5px !important;',
      '}',
      '.vh-ios-dealer-tag {',
      '  border-radius: 8px !important;',
      '  background: rgba(230, 0, 18, 0.08) !important;',
      '  color: #D90012 !important;',
      '  font-size: 9px !important;',
      '  font-weight: 800 !important;',
      '  letter-spacing: 0.5px !important;',
      '  padding: 4px 8px !important;',
      '  width: fit-content !important;',
      '}',
      '.vh-ios-sales-name {',
      '  font-size: 16px !important;',
      '  font-weight: 800 !important;',
      '  color: #0F172A !important;',
      '  line-height: 1.2 !important;',
      '}',
      '.vh-ios-sales-name::after {',
      '  content: " · Sales Consultant";',
      '  font-size: 10.5px;',
      '  font-weight: 600;',
      '  color: #64748B;',
      '}',
      '.vh-ios-wa-pill {',
      '  border-radius: 10px !important;',
      '  background: #ECFDF5 !important;',
      '  border: 1px solid #A7F3D0 !important;',
      '  color: #065F46 !important;',
      '  font-size: 11px !important;',
      '  font-weight: 800 !important;',
      '  padding: 5px 10px !important;',
      '  width: fit-content !important;',
      '}',
      '.vh-ios-action-row {',
      '  display: grid !important;',
      '  grid-template-columns: 1fr 1fr !important;',
      '  gap: 12px !important;',
      '  padding-right: 0 !important;',
      '}',
      '.vh-ios-action-btn {',
      '  width: 100% !important;',
      '  height: 44px !important;',
      '  border-radius: 15px !important;',
      '  font-weight: 800 !important;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function createCharacterSvg() {
    return [
      '<svg class="vh-svg" viewBox="0 0 120 124" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <radialGradient id="vhSkin3D" cx="38%" cy="28%" r="70%">',
      '      <stop offset="0%" stop-color="#FFE8D6"/>',
      '      <stop offset="65%" stop-color="#F6C5A2"/>',
      '      <stop offset="100%" stop-color="#D6946C"/>',
      '    </radialGradient>',
      '    <linearGradient id="vhShirt3D" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#FF3344"/>',
      '      <stop offset="58%" stop-color="#E60012"/>',
      '      <stop offset="100%" stop-color="#96000A"/>',
      '    </linearGradient>',
      '    <linearGradient id="vhHair3D" x1="0%" y1="0%" x2="0%" y2="100%">',
      '      <stop offset="0%" stop-color="#4A505C"/>',
      '      <stop offset="55%" stop-color="#242730"/>',
      '      <stop offset="100%" stop-color="#13151A"/>',
      '    </linearGradient>',
      '    <radialGradient id="vhHolo3D" cx="50%" cy="35%" r="65%">',
      '      <stop offset="0%" stop-color="#ECFDFF"/>',
      '      <stop offset="55%" stop-color="#76EBFF"/>',
      '      <stop offset="100%" stop-color="#1E90B5"/>',
      '    </radialGradient>',
      '  </defs>',
      '  <g class="vh-pad-part">',
      '    <polygon points="36,99 84,99 95,112 25,112" fill="rgba(145,245,255,0.28)"/>',
      '    <ellipse cx="60" cy="112" rx="34" ry="8.5" fill="#7D8998" stroke="#1E2228" stroke-width="2.4"/>',
      '    <ellipse cx="60" cy="111" rx="25" ry="5" fill="url(#vhHolo3D)"/>',
      '  </g>',
      '  <g class="vh-body-part">',
      '    <rect x="46" y="89" width="10" height="16" rx="4.5" fill="#2A2E36" stroke="#191C22" stroke-width="2.2"/>',
      '    <rect x="64" y="89" width="10" height="16" rx="4.5" fill="#2A2E36" stroke="#191C22" stroke-width="2.2"/>',
      '    <g class="vh-arm-l">',
      '      <path d="M37 68 L19 54 L24 48 L41 63 Z" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.3" stroke-linejoin="round"/>',
      '      <circle cx="19" cy="49" r="5.5" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.2"/>',
      '      <rect x="17" y="43" width="4.2" height="5.8" rx="2" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="1.8"/>',
      '    </g>',
      '    <g class="vh-arm-r">',
      '      <path d="M83 68 L101 60 L98 53 L80 62 Z" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.3" stroke-linejoin="round"/>',
      '      <ellipse cx="103" cy="56" rx="6" ry="4.3" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.2"/>',
      '    </g>',
      '    <path d="M36 65 Q60 61 84 65 L86 92 Q60 94 34 92 Z" fill="url(#vhShirt3D)" stroke="#22252A" stroke-width="2.6"/>',
      '    <path d="M36 68 L44 68 L44 87 L35 86 Z" fill="#FFFFFF"/>',
      '    <path d="M84 68 L76 68 L76 87 L85 86 Z" fill="#FFFFFF"/>',
      '    <path d="M51 64 L60 72 L69 64" fill="none" stroke="#22252A" stroke-width="2.4" stroke-linejoin="round"/>',
      '    <path d="M53 65 L49 83 M67 65 L71 83" stroke="#22252A" stroke-width="2" stroke-linecap="round"/>',
      '    <rect x="67.5" y="80" width="7.8" height="11" rx="1.8" fill="#FFFFFF" stroke="#22252A" stroke-width="1.8"/>',
      '    <line x1="69.5" y1="83.5" x2="73.5" y2="83.5" stroke="#E60012" stroke-width="1.6" stroke-linecap="round"/>',
      '    <g class="vh-head-part">',
      '      <ellipse cx="60" cy="40" rx="25.5" ry="23.5" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.6"/>',
      '      <circle cx="34.5" cy="42" r="4.8" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.2"/>',
      '      <circle cx="85.5" cy="42" r="4.8" fill="url(#vhSkin3D)" stroke="#22252A" stroke-width="2.2"/>',
      '      <path d="M34.5 35 Q37 13 61 12 Q84.5 13 85.5 35 Q78 24 68.5 22 Q62 27.5 54 21 Q44.5 26.5 34.5 35 Z" fill="url(#vhHair3D)" stroke="#15171C" stroke-width="2.5" stroke-linejoin="round"/>',
      '      <ellipse cx="42" cy="47.5" rx="4.5" ry="2.6" fill="#FF8E9B" opacity="0.72"/>',
      '      <ellipse cx="78" cy="47.5" rx="4.5" ry="2.6" fill="#FF8E9B" opacity="0.72"/>',
      '      <g class="vh-eye-normal">',
      '        <path d="M40 35 Q43 32.2 47.5 32.7" fill="none" stroke="#22252A" stroke-width="2.2" stroke-linecap="round"/>',
      '        <path d="M72.5 32.7 Q77 32.2 80 35" fill="none" stroke="#22252A" stroke-width="2.2" stroke-linecap="round"/>',
      '        <circle cx="48.5" cy="41.5" r="5.1" fill="#231712"/>',
      '        <circle cx="71.5" cy="41.5" r="5.1" fill="#231712"/>',
      '        <circle cx="46.8" cy="39.7" r="1.9" fill="#FFFFFF"/>',
      '        <circle cx="69.8" cy="39.7" r="1.9" fill="#FFFFFF"/>',
      '      </g>',
      '      <g class="vh-eye-blink">',
      '        <line x1="43.5" y1="41.5" x2="53.5" y2="41.5" stroke="#231712" stroke-width="2.5" stroke-linecap="round"/>',
      '        <line x1="66.5" y1="41.5" x2="76.5" y2="41.5" stroke="#231712" stroke-width="2.5" stroke-linecap="round"/>',
      '      </g>',
      '      <g class="vh-eye-happy">',
      '        <path d="M43.5 43 Q48.5 36.2 53.5 43" fill="none" stroke="#231712" stroke-width="2.7" stroke-linecap="round"/>',
      '        <path d="M66.5 43 Q71.5 36.2 76.5 43" fill="none" stroke="#231712" stroke-width="2.7" stroke-linecap="round"/>',
      '      </g>',
      '      <g class="vh-eye-mad">',
      '        <line x1="42.5" y1="35" x2="53.5" y2="39.5" stroke="#231712" stroke-width="2.8" stroke-linecap="round"/>',
      '        <line x1="77.5" y1="35" x2="66.5" y2="39.5" stroke="#231712" stroke-width="2.8" stroke-linecap="round"/>',
      '        <circle cx="48.5" cy="42.5" r="4.3" fill="#231712"/>',
      '        <circle cx="71.5" cy="42.5" r="4.3" fill="#231712"/>',
      '        <circle cx="47.5" cy="41.3" r="1.4" fill="#FFFFFF"/>',
      '        <circle cx="70.5" cy="41.3" r="1.4" fill="#FFFFFF"/>',
      '      </g>',
      '      <path d="M54 51.5 Q60 59 66 51.5 Z" fill="#D94A68" stroke="#22252A" stroke-width="2"/>',
      '      <circle cx="85.5" cy="42" r="5.3" fill="#373C45" stroke="#16181D" stroke-width="2"/>',
      '      <path d="M83.5 46 L69.5 54" stroke="#262930" stroke-width="2.6" stroke-linecap="round"/>',
      '      <circle cx="68.5" cy="54.5" r="3.1" fill="#373C45" stroke="#16181D" stroke-width="1.6"/>',
      '    </g>',
      '  </g>',
      '</svg>'
    ].join('\n');
  }

  function applyIosLayoutPolish() {
    var motorName = document.getElementById('motorName');
    if (motorName) {
      var motorCard = motorName.closest('.card, section, article, div');
      if (motorCard && motorCard.parentElement) {
        var leftContainer = motorCard.parentElement;
        leftContainer.style.paddingBottom = '54px';
        for (var i = 0; i < leftContainer.children.length; i++) {
          var childCard = leftContainer.children[i];
          if (childCard.tagName === 'DIV' || childCard.tagName === 'SECTION') {
            childCard.classList.add('vh-ios-card');
            var txt = (childCard.textContent || '').trim();
            if (txt.indexOf('11') !== -1 && txt.indexOf('35') !== -1 && txt.indexOf('UANG MUKA') === -1) {
              childCard.classList.add('vh-ios-tenor-card');
            }
          }
        }
      }
    }

    var resVal = document.getElementById('resultValue');
    if (resVal) {
      var resCard = resVal.closest('.result, section, article, div');
      if (resCard && !resCard.classList.contains('vh-ios-result-panel')) {
        resCard.classList.add('vh-ios-result-panel');
      }
      var cicilanWrap = resVal.parentElement;
      if (cicilanWrap && cicilanWrap !== resCard) {
        cicilanWrap.classList.add('vh-ios-cicilan-block');
      }
    }

    var allNodes = document.querySelectorAll('div, span, p');
    for (var j = 0; j < allNodes.length; j++) {
      var el = allNodes[j];
      if (el.closest('#honda-virtual-host, #honda-ws-control-bar')) continue;
      var t = (el.textContent || '').trim();

      if (t === 'DEALER HONDA BANDUNG' && el.children.length === 0) {
        el.classList.add('vh-ios-dealer-tag');
        var dealerCol = el.parentElement;
        if (dealerCol) {
          dealerCol.classList.add('vh-ios-dealer-col');
          var whiteBox = dealerCol.parentElement;
          if (whiteBox) whiteBox.classList.add('vh-ios-inner-white');
        }
      } else if (t === 'Dion' && el.children.length === 0) {
        el.classList.add('vh-ios-sales-name');
      } else if (t.indexOf('WA 0851') === 0 && el.children.length === 0) {
        el.classList.add('vh-ios-wa-pill');
      } else if (t.indexOf('Syarat:') === 0 && el.children.length === 0) {
        el.classList.add('vh-ios-syarat-pill');
        var benCol = el.parentElement;
        if (benCol && benCol.children.length > 0 && benCol.children[0].children.length >= 4) {
          var gridWrap = benCol.children[0];
          gridWrap.classList.add('vh-ios-benefit-grid');
          for (var k = 0; k < gridWrap.children.length; k++) {
            gridWrap.children[k].classList.add('vh-ios-benefit-pill');
          }
        }
      }
    }

    var btns = document.querySelectorAll('button');
    for (var b = 0; b < btns.length; b++) {
      var bt = (btns[b].textContent || '').trim();
      if (bt.indexOf('Rincian') !== -1 || bt.indexOf('Suara') !== -1) {
        btns[b].classList.add('vh-ios-action-btn');
        if (btns[b].parentElement) {
          btns[b].parentElement.classList.add('vh-ios-action-row');
        }
      }
    }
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
    applyIosLayoutPolish();
    setTimeout(applyIosLayoutPolish, 400);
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
