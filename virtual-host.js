/* =========================================================
   virtual-host.js — Asisten Sales & Landscape 1-Layar (1/4)
   ========================================================= */
(function () {
  'use strict';

  var IDLE_SCRIPTS = [
    { mood: 'pitch', text: 'BeAT CBS mah aman pisan, enteng & irit! Cek DP sabaraha?' },
    { mood: 'sunda', text: 'Mangga di-cek heula kang/teh, gampil prosessna di Bandung!' },
    { mood: 'pitch', text: 'Inget ya, Stylo mah sok inden rada lami. Nu ready ge aya!' },
    { mood: 'sunda', text: 'Ulah isin naroskeun cicilan, ketik motor & DP di komen!' },
    { mood: 'groove', text: 'Area Bandung Raya proses dibantu nepi beres, santuy!' },
    { mood: 'sunda', text: 'Hayu digeser DP atawa tenorna, milari nu pas sareng budget!' },
    { mood: 'pitch', text: 'Butuh motor harian bertenaga? Vario 160 & PCX 160 siap cek!' },
    { mood: 'sunda', text: 'Nu nuju nonton di Bandung, sok absen heula ti daerah mana?' },
    { mood: 'groove', text: 'Cukup siapkeun foto KTP & KK, urang bantu simulasi heula!' },
    { mood: 'sunda', text: 'Mun cicilan kirang pas, cobi pilih tenor 35 atanapi 47 bln!' },
    { mood: 'pitch', text: 'Scoopy mah gaya klasik pisan, cocok keur ngampus & jalan sore!' },
    { mood: 'sunda', text: 'Sok komenna kang/teh, urang hitungkeun langsung di layar!' }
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
      'BeAT mah juara irit & lincah! Cicilanna: {val}',
      'Siap! BeAT gampil pisan prosessna di Bandung · {val}',
      'Pilihan pas keur harian, BeAT {val} — DPna tos cocok?'
    ],
    scoopy: [
      'Scoopy tampil beda & kece! Hitunganna {val}',
      'Cakep tuh Scoopy! Simulasi ayeuna {val}, kumaha kang/teh?'
    ],
    vario: [
      'Vario gagah & bertenaga! Cicilan simulasi {val}',
      'Gas Vario! Cek heula {val}, mun cocok langsung tanyakeun!'
    ],
    pcx: [
      'PCX nyaman pisan keur touring & harian! {val}',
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
      '@keyframes vhBodyIdle { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-2.5px); } }',
      '@keyframes vhBodyCheer { 0%, 100% { transform: translateY(0px) scale(1); } 30% { transform: translateY(-7px) scale(1.04, 0.97); } 65% { transform: translateY(-1px) scale(0.99, 1.02); } }',
      '@keyframes vhHeadTalk { 0%, 100% { transform: rotate(0deg); } 28% { transform: rotate(-3.5deg); } 72% { transform: rotate(3.5deg); } }',
      '@keyframes vhHeadMad { 0%, 100% { transform: rotate(0deg) translateX(0px); } 20% { transform: rotate(-8deg) translateX(-2px); } 40% { transform: rotate(8deg) translateX(2px); } 60% { transform: rotate(-6deg) translateX(-1.5px); } 80% { transform: rotate(6deg) translateX(1.5px); } }',
      '@keyframes vhArmWaveLeft { 0%, 100% { transform: rotate(0deg); } 35% { transform: rotate(-18deg); } 70% { transform: rotate(6deg); } }',
      '@keyframes vhArmWaveRight { 0%, 100% { transform: rotate(0deg); } 35% { transform: rotate(14deg); } 70% { transform: rotate(-8deg); } }',
      '@keyframes vhPadGlow { 0%, 100% { opacity: 0.65; } 50% { opacity: 1; } }',
      '@keyframes vhSparkPop { 0% { transform: translateY(3px) scale(0.6); opacity: 0; } 40% { opacity: 1; } 100% { transform: translateY(-14px) scale(1.1); opacity: 0; } }',
      '@keyframes vhBubbleSlide { 0% { opacity: 0; transform: translateX(6px) scale(0.96); } 100% { opacity: 1; transform: translateX(0) scale(1); } }',

      /* Virtual Host di sudut kanan atas panel merah */
      '#honda-virtual-host {',
      '  position: fixed;',
      '  top: 14px;',
      '  right: 22px;',
      '  z-index: 9995;',
      '  display: flex;',
      '  flex-direction: row-reverse;',
      '  align-items: center;',
      '  gap: 7px;',
      '  pointer-events: none;',
      '  user-select: none;',
      '}',
      '#honda-virtual-host .vh-character-box {',
      '  position: relative;',
      '  width: 56px;',
      '  height: 60px;',
      '  flex-shrink: 0;',
      '  filter: drop-shadow(0 5px 10px rgba(90, 0, 10, 0.28));',
      '}',
      '#honda-virtual-host .vh-svg { width: 100%; height: 100%; display: block; overflow: visible; }',
      '#honda-virtual-host .vh-body-part { transform-box: fill-box; transform-origin: center bottom; animation: vhBodyIdle 2.6s ease-in-out infinite; }',
      '#honda-virtual-host .vh-head-part { transform-box: fill-box; transform-origin: center bottom; animation: vhHeadTalk 3.2s ease-in-out infinite; }',
      '#honda-virtual-host .vh-arm-l { transform-box: fill-box; transform-origin: right top; animation: vhArmWaveLeft 2.5s ease-in-out infinite; }',
      '#honda-virtual-host .vh-arm-r { transform-box: fill-box; transform-origin: left top; animation: vhArmWaveRight 2.7s ease-in-out infinite; }',
      '#honda-virtual-host .vh-pad-part { transform-box: fill-box; transform-origin: center; animation: vhPadGlow 2.2s ease-in-out infinite; }',
      '#honda-virtual-host.is-reacting .vh-body-part { animation: vhBodyCheer 0.75s ease-out infinite; }',
      '#honda-virtual-host.is-mad .vh-head-part { animation: vhHeadMad 0.36s ease-in-out infinite; }',
      '#honda-virtual-host .vh-eye-normal { transition: opacity 0.1s ease; }',
      '#honda-virtual-host .vh-eye-blink, #honda-virtual-host .vh-eye-happy, #honda-virtual-host .vh-eye-mad { opacity: 0; transition: opacity 0.1s ease; }',
      '#honda-virtual-host.is-blinking .vh-eye-normal { opacity: 0; }',
      '#honda-virtual-host.is-blinking .vh-eye-blink { opacity: 1; }',
      '#honda-virtual-host.is-reacting .vh-eye-normal, #honda-virtual-host.is-reacting .vh-eye-blink { opacity: 0; }',
      '#honda-virtual-host.is-reacting .vh-eye-happy { opacity: 1; }',
      '#honda-virtual-host.is-mad .vh-eye-normal, #honda-virtual-host.is-mad .vh-eye-blink, #honda-virtual-host.is-mad .vh-eye-happy { opacity: 0; }',
      '#honda-virtual-host.is-mad .vh-eye-mad { opacity: 1; }',
      '#honda-virtual-host .vh-fx { position: absolute; font-size: 10px; line-height: 1; opacity: 0; }',
      '#honda-virtual-host .vh-fx.f1 { top: 0px; left: 2px; }',
      '#honda-virtual-host .vh-fx.f2 { top: 8px; right: 0px; }',
      '#honda-virtual-host .vh-fx.f3 { bottom: 18px; left: -2px; }',
      '#honda-virtual-host.is-reacting .vh-fx, #honda-virtual-host.is-mad .vh-fx { animation: vhSparkPop 0.9s ease-out infinite; }',
      '#honda-virtual-host .vh-bubble {',
      '  max-width: min(225px, 31vw);',
      '  padding: 5px 10px;',
      '  border-radius: 13px;',
      '  border-top-right-radius: 4px;',
      '  background: rgba(24, 10, 14, 0.78);',
      '  backdrop-filter: blur(14px);',
      '  -webkit-backdrop-filter: blur(14px);',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.24);',
      '  box-shadow: 0 5px 14px rgba(90, 0, 10, 0.2);',
      '  font-size: 9.8px;',
      '  font-weight: 700;',
      '  line-height: 1.26;',
      '  animation: vhBubbleSlide 0.24s ease-out;',
      '}',
      '#honda-virtual-host.is-reacting .vh-bubble { background: rgba(110, 6, 16, 0.88); border-color: rgba(124, 242, 176, 0.55); }',
      '#honda-virtual-host.is-mad .vh-bubble { background: rgba(65, 5, 10, 0.94); border-color: rgba(255, 180, 90, 0.65); color: #FFE8D6; }',

      /* Kunci 2 kolom berdampingan pas 1 layar landscape tanpa scroll */
      '@media (orientation: landscape), (min-width: 640px) {',
      '  .vh-ios-main-grid {',
      '    display: grid !important;',
      '    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;',
      '    gap: 12px !important;',
      '    height: 100dvh !important;',
      '    max-height: 100vh !important;',
      '    padding: 10px 14px !important;',
      '    box-sizing: border-box !important;',
      '    align-items: stretch !important;',
      '    overflow: hidden !important;',
      '  }',
      '  .vh-ios-left-col {',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    justify-content: space-between !important;',
      '    gap: 6px !important;',
      '    height: 100% !important;',
      '    min-height: 0 !important;',
      '    padding-bottom: 42px !important;',
      '    box-sizing: border-box !important;',
      '  }',
      '  .vh-ios-result-panel {',
      '    height: 100% !important;',
      '    min-height: 0 !important;',
      '    margin: 0 !important;',
      '    border-radius: 24px !important;',
      '    padding: 48px 18px 12px 18px !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    justify-content: space-between !important;',
      '    box-sizing: border-box !important;',
      '    overflow: hidden !important;',
      '  }',
      '}',

      /* Kartu Kiri iOS Ringkas & Ergonomis */
      '.vh-ios-card {',
      '  border-radius: 18px !important;',
      '  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05) !important;',
      '  border: 1px solid rgba(15, 23, 42, 0.05) !important;',
      '  height: auto !important;',
      '  min-height: 0 !important;',
      '  flex: 0 0 auto !important;',
      '  margin: 0 !important;',
      '}',
      '.vh-ios-motor-card { padding: 8px 12px !important; }',
      '.vh-ios-motor-reset {',
      '  height: auto !important;',
      '  min-height: 0 !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  width: 100% !important;',
      '  background: transparent !important;',
      '  border: none !important;',
      '  box-shadow: none !important;',
      '}',
      '.vh-ios-motor-row {',
      '  display: flex !important;',
      '  flex-direction: row !important;',
      '  align-items: center !important;',
      '  justify-content: space-between !important;',
      '  gap: 10px !important;',
      '  width: 100% !important;',
      '  height: auto !important;',
      '  min-height: 0 !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '  background: transparent !important;',
      '  border: none !important;',
      '  box-shadow: none !important;',
      '}',
      '.vh-ios-motor-icon {',
      '  flex: 0 0 36px !important;',
      '  width: 36px !important;',
      '  height: 36px !important;',
      '  border-radius: 11px !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  margin: 0 !important;',
      '}',
      '.vh-ios-motor-text-col {',
      '  flex: 1 1 auto !important;',
      '  min-width: 0 !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: flex-start !important;',
      '  justify-content: center !important;',
      '  gap: 1px !important;',
      '  background: transparent !important;',
      '  border: none !important;',
      '  box-shadow: none !important;',
      '  padding: 0 !important;',
      '  margin: 0 !important;',
      '}',
      '#motorName {',
      '  display: block !important;',
      '  width: 100% !important;',
      '  text-align: left !important;',
      '  font-size: 13px !important;',
      '  font-weight: 800 !important;',
      '  color: #0F172A !important;',
      '  line-height: 1.2 !important;',
      '  white-space: nowrap !important;',
      '  overflow: hidden !important;',
      '  text-overflow: ellipsis !important;',
      '  margin: 0 !important;',
      '}',
      '.vh-ios-motor-otr {',
      '  display: block !important;',
      '  width: 100% !important;',
      '  text-align: left !important;',
      '  font-size: 10.5px !important;',
      '  font-weight: 600 !important;',
      '  color: #64748B !important;',
      '  line-height: 1.15 !important;',
      '  white-space: nowrap !important;',
      '  margin: 0 !important;',
      '}',
      '.vh-ios-motor-arrow {',
      '  flex: 0 0 26px !important;',
      '  width: 26px !important;',
      '  height: 26px !important;',
      '  border-radius: 999px !important;',
      '  display: flex !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '  margin: 0 !important;',
      '}',

      /* Tenor & Slider Padat Tanpa Space Berlebih */
      '.vh-ios-tenor-card { padding: 6px 12px !important; }',
      '.vh-ios-tenor-card > div { margin: 0 !important; padding: 0 !important; }',
      '.vh-ios-tenor-card button { height: 29px !important; min-height: 29px !important; border-radius: 10px !important; font-size: 11.5px !important; }',
      '.vh-ios-slider-card { padding: 7px 13px !important; }',
      '.vh-ios-slider-card input[type="range"] { margin-top: 3px !important; margin-bottom: 2px !important; }',

      /* Panel Merah Kanan: Angka Cicilan di Tengah & Kartu Info Rapi */
      '.vh-ios-cicilan-block {',
      '  margin: auto 0 !important;',
      '  text-align: center !important;',
      '  display: flex !important;',
      '  flex-direction: column !important;',
      '  align-items: center !important;',
      '  justify-content: center !important;',
      '}',
      '#resultValue {',
      '  font-size: clamp(26px, 4.2vw, 38px) !important;',
      '  line-height: 1.08 !important;',
      '}',
      '.vh-ios-inner-white { border-radius: 18px !important; padding: 10px 12px !important; box-shadow: 0 6px 18px rgba(120, 0, 12, 0.14) !important; }',
      '.vh-ios-benefit-grid { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 4px !important; }',
      '.vh-ios-benefit-pill { border-radius: 8px !important; background: #F4F6F9 !important; color: #1E293B !important; font-size: 9.5px !important; font-weight: 700 !important; padding: 3px 6px !important; margin: 0 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }',
      '.vh-ios-syarat-pill { display: block !important; width: 100% !important; text-align: center !important; border-radius: 8px !important; background: rgba(230, 0, 18, 0.07) !important; color: #B91C1C !important; font-weight: 700 !important; font-size: 9.5px !important; padding: 4px 6px !important; margin-top: 5px !important; }',
      '.vh-ios-dealer-col { border-left: 1px solid #E2E8F0 !important; padding-left: 11px !important; display: flex !important; flex-direction: column !important; justify-content: center !important; gap: 3px !important; }',
      '.vh-ios-dealer-tag { border-radius: 6px !important; background: rgba(230, 0, 18, 0.08) !important; color: #D90012 !important; font-size: 8.5px !important; font-weight: 800 !important; letter-spacing: 0.4px !important; padding: 2px 6px !important; width: fit-content !important; }',
      '.vh-ios-sales-name { font-size: 14px !important; font-weight: 800 !important; color: #0F172A !important; line-height: 1.15 !important; }',
      '.vh-ios-sales-name::after { content: " · Sales Consultant"; font-size: 9.5px; font-weight: 600; color: #64748B; }',
      '.vh-ios-wa-pill { border-radius: 8px !important; background: #ECFDF5 !important; border: 1px solid #A7F3D0 !important; color: #065F46 !important; font-size: 10px !important; font-weight: 800 !important; padding: 3px 8px !important; width: fit-content !important; }',
      '.vh-ios-action-row { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 10px !important; padding-right: 0 !important; margin-top: 6px !important; }',
      '.vh-ios-action-btn { width: 100% !important; height: 36px !important; border-radius: 13px !important; font-weight: 800 !important; font-size: 12px !important; }',

      /* Bar Live Bawah: ruang lega & posisi indah sedikit ke kanan */
      '#honda-ws-control-bar {',
      '  bottom: 10px !important;',
      '  left: 48px !important;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function createCharacterSvg() {
    return [
      '<svg class="vh-svg" viewBox="0 0 120 124" xmlns="http://www.w3.org/2000/svg">',
      '  <defs>',
      '    <radialGradient id="vhSkin3D" cx="38%" cy="28%" r="70%">',
      '      <stop offset="0%" stop-color="#FFEDE0"/>',
      '      <stop offset="68%" stop-color="#F7C7A5"/>',
      '      <stop offset="100%" stop-color="#DC9B74"/>',
      '    </radialGradient>',
      '    <linearGradient id="vhShirt3D" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#FF4757"/>',
      '      <stop offset="60%" stop-color="#E60012"/>',
      '      <stop offset="100%" stop-color="#A3000D"/>',
      '    </linearGradient>',
      '    <linearGradient id="vhHair3D" x1="0%" y1="0%" x2="0%" y2="100%">',
      '      <stop offset="0%" stop-color="#3E4450"/>',
      '      <stop offset="60%" stop-color="#22252E"/>',
      '      <stop offset="100%" stop-color="#14161C"/>',
      '    </linearGradient>',
      '    <radialGradient id="vhGlow3D" cx="50%" cy="50%" r="50%">',
      '      <stop offset="0%" stop-color="rgba(255,255,255,0.65)"/>',
      '      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>',
      '    </radialGradient>',
      '  </defs>',
      '  <g class="vh-pad-part">',
      '    <ellipse cx="60" cy="112" rx="32" ry="7" fill="url(#vhGlow3D)"/>',
      '    <ellipse cx="60" cy="112" rx="24" ry="4.5" fill="rgba(255,255,255,0.35)"/>',
      '  </g>',
      '  <g class="vh-body-part">',
      '    <rect x="47" y="89" width="9" height="16" rx="4.5" fill="#282C34" stroke="#1E2128" stroke-width="1.6"/>',
      '    <rect x="64" y="89" width="9" height="16" rx="4.5" fill="#282C34" stroke="#1E2128" stroke-width="1.6"/>',
      '    <g class="vh-arm-l">',
      '      <path d="M37 68 L20 55 L24 49 L41 63 Z" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.7" stroke-linejoin="round"/>',
      '      <circle cx="20" cy="50" r="5" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.6"/>',
      '    </g>',
      '    <g class="vh-arm-r">',
      '      <path d="M83 68 L100 60 L97 54 L80 62 Z" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.7" stroke-linejoin="round"/>',
      '      <ellipse cx="101" cy="57" rx="5.5" ry="4" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.6"/>',
      '    </g>',
      '    <path d="M36 65 Q60 61 84 65 L86 92 Q60 94 34 92 Z" fill="url(#vhShirt3D)" stroke="#2A2D34" stroke-width="1.8"/>',
      '    <path d="M36 68 L43 68 L43 87 L35 86 Z" fill="#FFFFFF" opacity="0.95"/>',
      '    <path d="M84 68 L77 68 L77 87 L85 86 Z" fill="#FFFFFF" opacity="0.95"/>',
      '    <path d="M51 64 L60 72 L69 64" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>',
      '    <rect x="68" y="80" width="7.5" height="10.5" rx="2" fill="#FFFFFF" stroke="#2A2D34" stroke-width="1.3"/>',
      '    <line x1="70" y1="83.5" x2="73.5" y2="83.5" stroke="#E60012" stroke-width="1.5" stroke-linecap="round"/>',
      '    <g class="vh-head-part">',
      '      <ellipse cx="60" cy="40" rx="25" ry="23" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.8"/>',
      '      <circle cx="35" cy="42" r="4.5" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.6"/>',
      '      <circle cx="85" cy="42" r="4.5" fill="url(#vhSkin3D)" stroke="#2A2D34" stroke-width="1.6"/>',
      '      <path d="M35 35 Q37.5 13 61 12 Q84 13 85 35 Q78 24 68.5 22 Q62 27.5 54 21 Q44.5 26.5 35 35 Z" fill="url(#vhHair3D)" stroke="#1E2028" stroke-width="1.8" stroke-linejoin="round"/>',
      '      <ellipse cx="42.5" cy="47.5" rx="4.2" ry="2.3" fill="#FF9AA6" opacity="0.68"/>',
      '      <ellipse cx="77.5" cy="47.5" rx="4.2" ry="2.3" fill="#FF9AA6" opacity="0.68"/>',
      '      <g class="vh-eye-normal">',
      '        <path d="M40.5 35 Q43.5 32.5 47.5 33" fill="none" stroke="#2A2D34" stroke-width="1.8" stroke-linecap="round"/>',
      '        <path d="M72.5 33 Q76.5 32.5 79.5 35" fill="none" stroke="#2A2D34" stroke-width="1.8" stroke-linecap="round"/>',
      '        <circle cx="48.5" cy="41.5" r="4.8" fill="#231712"/>',
      '        <circle cx="71.5" cy="41.5" r="4.8" fill="#231712"/>',
      '        <circle cx="46.8" cy="39.8" r="1.8" fill="#FFFFFF"/>',
      '        <circle cx="69.8" cy="39.8" r="1.8" fill="#FFFFFF"/>',
      '      </g>',
      '      <g class="vh-eye-blink">',
      '        <line x1="44" y1="41.5" x2="53" y2="41.5" stroke="#231712" stroke-width="2.1" stroke-linecap="round"/>',
      '        <line x1="67" y1="41.5" x2="76" y2="41.5" stroke="#231712" stroke-width="2.1" stroke-linecap="round"/>',
      '      </g>',
      '      <g class="vh-eye-happy">',
      '        <path d="M44 43 Q48.5 36.5 53 43" fill="none" stroke="#231712" stroke-width="2.2" stroke-linecap="round"/>',
      '        <path d="M67 43 Q71.5 36.5 76 43" fill="none" stroke="#231712" stroke-width="2.2" stroke-linecap="round"/>',
      '      </g>',
      '      <g class="vh-eye-mad">',
      '        <line x1="43" y1="35" x2="53" y2="39.5" stroke="#231712" stroke-width="2.3" stroke-linecap="round"/>',
      '        <line x1="77" y1="35" x2="67" y2="39.5" stroke="#231712" stroke-width="2.3" stroke-linecap="round"/>',
      '        <circle cx="48.5" cy="42.5" r="4" fill="#231712"/>',
      '        <circle cx="71.5" cy="42.5" r="4" fill="#231712"/>',
      '      </g>',
      '      <path d="M54.5 51.5 Q60 58 65.5 51.5 Z" fill="#E05672" stroke="#2A2D34" stroke-width="1.5"/>',
      '      <circle cx="85" cy="42" r="4.8" fill="#373C45" stroke="#1E2028" stroke-width="1.5"/>',
      '      <path d="M83 46 L70 53.5" stroke="#2B2E36" stroke-width="2.1" stroke-linecap="round"/>',
      '      <circle cx="69" cy="54" r="2.7" fill="#373C45" stroke="#1E2028" stroke-width="1.3"/>',
      '    </g>',
      '  </g>',
      '</svg>'
    ].join('\n');
  }

  function normalizeMotorCardLayout(motorCard, motorName) {
    motorCard.classList.add('vh-ios-motor-card');

    var textCol = motorName.parentElement;
    if (!textCol) return;

    textCol.classList.add('vh-ios-motor-text-col');
    for (var i = 0; i < textCol.children.length; i++) {
      if (textCol.children[i] !== motorName) {
        textCol.children[i].classList.add('vh-ios-motor-otr');
      }
    }

    var rowWrap = textCol.parentElement;
    if (rowWrap && rowWrap !== motorCard) {
      rowWrap.classList.add('vh-ios-motor-row');
      if (rowWrap.children.length >= 2) {
        rowWrap.children[0].classList.add('vh-ios-motor-icon');
        rowWrap.children[rowWrap.children.length - 1].classList.add('vh-ios-motor-arrow');
      }
      var cur = rowWrap.parentElement;
      while (cur && cur !== motorCard) {
        cur.classList.add('vh-ios-motor-reset');
        cur = cur.parentElement;
      }
    }
  }

  function applyIosLayoutPolish() {
    var motorName = document.getElementById('motorName');
    var resVal = document.getElementById('resultValue');

    if (motorName && resVal) {
      var leftCol = motorName;
      while (leftCol && leftCol.parentElement && !leftCol.parentElement.contains(resVal)) {
        leftCol = leftCol.parentElement;
      }

      var rightCol = resVal;
      while (rightCol && rightCol.parentElement && !rightCol.parentElement.contains(motorName)) {
        rightCol = rightCol.parentElement;
      }

      if (leftCol && rightCol && leftCol !== rightCol && leftCol.parentElement === rightCol.parentElement) {
        leftCol.parentElement.classList.add('vh-ios-main-grid');
        leftCol.classList.add('vh-ios-left-col');
        rightCol.classList.add('vh-ios-result-panel');

        for (var i = 0; i < leftCol.children.length; i++) {
          var childCard = leftCol.children[i];
          if (childCard.tagName !== 'DIV' && childCard.tagName !== 'SECTION') continue;
          childCard.classList.add('vh-ios-card');
          var txt = (childCard.textContent || '').trim();

          if (childCard.contains(motorName)) {
            normalizeMotorCardLayout(childCard, motorName);
          } else if (childCard.querySelector('input[type="range"]')) {
            childCard.classList.add('vh-ios-slider-card');
          } else if (txt.indexOf('11') !== -1 && txt.indexOf('35') !== -1) {
            childCard.classList.add('vh-ios-tenor-card');
          }
        }
      }

      var cicilanWrap = resVal.parentElement;
      if (cicilanWrap && cicilanWrap !== rightCol) {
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
    setTimeout(applyIosLayoutPolish, 350);
    setTimeout(applyIosLayoutPolish, 900);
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
