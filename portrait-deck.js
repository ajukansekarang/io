/* =========================================================
   portrait-deck.js — Dual-Zone Broadcast + Minimal iOS Glass Deck (v99)
   Khusus PORTRAIT (@media orientation: portrait & max-width: 768px)
   • Zona Atas  : Visual bersih 100% read-only (nol tombol klik)
   • Zona Bawah : Kontrol utama ringkas + Sheet Pengaturan iOS frosted glass
   • Mode Landscape: Dual-Zone Kiri (Visual) + Kanan (Kontrol) proporsional
   • Mode Desktop: 100% tidak disentuh
   ========================================================= */
(function () {
  'use strict';

  var DECK_ID = 'honda-ps-deck';
  var SHEET_ID = 'honda-ps-settings';
  var STYLE_ID = 'honda-ps-deck-style';
  var deckEl = null;
  var sheetEl = null;
  var syncTimer = null;
  var dpSyncing = false;
  var motorObs = null;
  var lastMotorTxt = '';
  var lastResultTxt = '';
  function triggerAnim(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function isPortraitMobile() {
    return window.matchMedia && window.matchMedia('(orientation: portrait) and (max-width: 768px)').matches;
  }

  function isLandscapeMobile() {
    return window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 600px)').matches;
  }

  function isDualZoneActive() {
    return isPortraitMobile() || isLandscapeMobile();
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '#' + DECK_ID + ', #' + SHEET_ID + ' { display: none; }',

      '.psd-label-row { display: flex; align-items: center; justify-content: space-between; padding: 0 2px; margin-top: -1px; }',
      '.psd-ws-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 9px; font-weight: 700; color: rgba(60,60,67,0.58); }',
      '  html[data-theme="dark"] .psd-ws-badge { color: rgba(235,235,245,0.56); }',
      '.psd-ws-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(142,142,147,0.55); display: block; }',
      '.psd-ws-badge.is-live .psd-ws-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.75); }',
      '.psd-ws-badge.is-live { color: #248A3D; }',
      '  html[data-theme="dark"] .psd-ws-badge.is-live { color: #30D158; }',
      '.psd-ws-badge.is-standby .psd-ws-dot { background: #FF9F0A; box-shadow: 0 0 6px rgba(255,159,10,0.75); }',
      '.psd-ws-badge.is-standby { color: #B25E00; }',
      '  html[data-theme="dark"] .psd-ws-badge.is-standby { color: #FFD60A; }',
      '.psd-status-pair { display: inline-flex; align-items: center; gap: 8px; }',
      '.psd-tts-badge { display: inline-flex; align-items: center; gap: 3px; font-size: 9px; font-weight: 700; color: rgba(60,60,67,0.52); }',
      '  html[data-theme="dark"] .psd-tts-badge { color: rgba(235,235,245,0.52); }',
      '.psd-tts-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(142,142,147,0.5); display: block; }',
      '.psd-tts-badge.is-zephyr .psd-tts-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.75); }',
      '.psd-tts-badge.is-zephyr { color: #248A3D; }',
      '  html[data-theme="dark"] .psd-tts-badge.is-zephyr { color: #30D158; }',
      '.psd-tts-badge.is-google .psd-tts-dot { background: #8E8E93; box-shadow: 0 0 5px rgba(142,142,147,0.55); }',
      '.psd-tts-badge.is-google { color: #48484A; }',
      '  html[data-theme="dark"] .psd-tts-badge.is-google { color: #E5E5EA; }',
      '.psd-tts-badge.is-clip .psd-tts-dot { background: #AF52DE; box-shadow: 0 0 6px rgba(175,82,222,0.72); }',
      '.psd-tts-badge.is-clip { color: #7C22A8; }',
      '  html[data-theme="dark"] .psd-tts-badge.is-clip { color: #BF5AF2; }',
      '.psd-tts-badge.is-browser .psd-tts-dot { background: #FF9F0A; box-shadow: 0 0 6px rgba(255,159,10,0.72); }',
      '.psd-tts-badge.is-browser { color: #B25E00; }',
      '  html[data-theme="dark"] .psd-tts-badge.is-browser { color: #FFD60A; }',
      '/* v127: Mode Blur Kontrol Host (tampilan live bersih, tombol tetap 1-tap untuk buka) */',
      '#psdBlurBtn { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 18px; border-radius: 999px; border: 0; background: rgba(74,17,32,0.10); color: rgba(60,60,67,0.72); cursor: pointer; padding: 0; margin-right: 4px; transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease; }',
      'html[data-theme="dark"] #psdBlurBtn { background: rgba(232,232,236,0.14); color: rgba(232,232,236,0.82); }',
      '#psdBlurBtn:active { transform: scale(0.9); }',
      '#psdBlurBtn.is-on { background: rgba(74,17,32,0.88); color: #EAEAEF; }',
      'html[data-theme="dark"] #psdBlurBtn.is-on { background: rgba(180,180,188,0.85); color: #0B0B0B; }',
      '#honda-ps-deck > :not(.psd-label-row):not(.psd-grabber) { transition: filter 0.24s ease, opacity 0.24s ease; }',
      '#honda-ps-deck.is-blurred > :not(.psd-label-row):not(.psd-grabber) { filter: blur(9px) !important; opacity: 0.18 !important; pointer-events: none !important; user-select: none !important; }',
      '#honda-ps-deck.is-blurred { background: linear-gradient(165deg, rgba(255,255,255,0.28) 0%, rgba(232,232,236,0.18) 100%) !important; border-color: rgba(255,255,255,0.34) !important; box-shadow: 0 8px 24px -10px rgba(20,20,22,0.16) !important; }',
      'html[data-theme="dark"] #honda-ps-deck.is-blurred { background: linear-gradient(165deg, rgba(20,20,22,0.22) 0%, rgba(11,11,13,0.28) 100%) !important; border-color: rgba(232,232,236,0.12) !important; box-shadow: none !important; }',
      '.psd-grabber { cursor: pointer; }',
      '/* v120: Mode indikator senyap (titik & ikon saja, tanpa teks teknis) */',
      '.psd-label-row { justify-content: space-between !important; align-items: center !important; min-height: 22px; gap: 6px; }',
      '.psd-page-tabs { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border-radius: 99px; background: rgba(0,0,0,0.06); }',
      '/* v238: Compact Apple iOS Pill matching Kontrol/Komen tabs (no sliding knob) */',
      '#psdFlamePromoBtn { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 26px !important; min-height: 26px !important; max-height: 26px !important; padding: 0 10px !important; border-radius: 999px; border: 0.75px solid rgba(0,0,0,0.08); background: rgba(0,0,0,0.06); color: rgba(29,29,31,0.52); margin: 0 2px 0 0; cursor: pointer; flex-shrink: 0; transition: transform 0.14s ease, background-color 0.22s ease, color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease; }',
      'html[data-theme="dark"] #psdFlamePromoBtn { background: rgba(255,255,255,0.10); border-color: rgba(255,255,255,0.14); color: rgba(235,235,245,0.55); }',
      '#psdFlamePromoBtn:active { transform: scale(0.93); }',
      '#psdFlamePromoBtn .psd-fp-ico { width: 12px; height: 12px; display: block; flex-shrink: 0; }',
      '#psdFlamePromoBtn .psd-fp-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; opacity: 0.42; transition: background-color 0.22s ease, opacity 0.22s ease, box-shadow 0.22s ease; }',
      '#psdFlamePromoBtn.is-ready { background: rgba(74,17,32,0.10); border-color: rgba(74,17,32,0.28); color: #6E182F; }',
      '#psdFlamePromoBtn.is-ready .psd-fp-dot { background: #8F1D3A; opacity: 1; box-shadow: 0 0 6px rgba(143,29,58,0.65); }',
      '#psdFlamePromoBtn.is-active { background: linear-gradient(145deg, #6E182F 0%, #4A1120 100%) !important; border-color: rgba(255,255,255,0.22) !important; color: #FFFFFF !important; box-shadow: 0 3px 10px rgba(74,17,32,0.36), inset 0 1px 0 rgba(255,255,255,0.28) !important; }',
      '#psdFlamePromoBtn.is-active .psd-fp-dot { background: #FFD166; opacity: 1; box-shadow: 0 0 7px rgba(255,209,102,0.85); }',
      /* ---- Tema Switcher Pill in Pengaturan ---- */
      '.pss-seg { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border-radius: 999px; background: rgba(0,0,0,0.07); border: 0.5px solid rgba(0,0,0,0.06); }',
      'html[data-theme="dark"] .pss-seg { background: rgba(255,255,255,0.10); border-color: rgba(255,255,255,0.10); }',
      '.pss-seg-btn { border: 0; background: transparent; padding: 5px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; color: rgba(60,60,67,0.72); cursor: pointer; transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease; }',
      'html[data-theme="dark"] .pss-seg-btn { color: rgba(235,235,245,0.68); }',
      '.pss-seg-btn.is-on { background: #4A1120; color: #FFFFFF; box-shadow: 0 2px 8px rgba(74,17,32,0.34); }',
      'html[data-theme="dark"] .psd-page-tabs { background: rgba(255,255,255,0.10); }',
      '.psd-ptab { border: 0; background: transparent; color: rgba(29,29,31,0.68); font-size: 10px; font-weight: 700; padding: 3px 10px; border-radius: 99px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: background-color 0.2s ease, color 0.2s ease; }',
      'html[data-theme="dark"] .psd-ptab { color: rgba(245,245,247,0.68); }',
      '.psd-ptab.is-on { background: #4A1120; color: #FFFFFF; }',
      '.psd-ptab-badge { font-size: 8.5px; font-weight: 800; line-height: 1; padding: 2px 4px; border-radius: 99px; background: #4A1120; color: #FFFFFF; display: none; }',
      '.psd-ptab.is-on .psd-ptab-badge { background: rgba(255,255,255,0.24); color: #FFFFFF; }',
      '.psd-ptab-badge.has-n { display: inline-block; }',
      '.psd-slides-vp { position: relative; width: 100%; overflow: hidden; }',
      '.psd-slides-track { display: flex; width: 200%; transform: translate3d(0, 0, 0); transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); will-change: transform; }',
      '#honda-ps-deck.is-inbox-page .psd-slides-track { transform: translate3d(-50%, 0, 0); }',
      '.psd-slide { width: 50%; flex: 0 0 50%; box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; }',
      '.psd-slide-inbox { position: relative; }',
      '.psd-slide-inbox-inner { position: absolute; inset: 0; display: flex; flex-direction: column; border-radius: 12px; background: rgba(0,0,0,0.03); border: 0.75px solid rgba(0,0,0,0.07); overflow: hidden; }',
      'html[data-theme="dark"] .psd-slide-inbox-inner { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.10); }',
      '.psd-label { display: none !important; }',
      '#psdTtsTxt, #psdWsTxt { display: none !important; }',
      '#psdQuickAfk > span:not(.psd-dot), #psdOpenSettings > span { display: inline !important; font-size: 11px !important; font-weight: 700 !important; }',
      '#psdQuickAfk, #psdQuickSim, #psdOpenSettings { justify-content: center !important; min-height: 32px !important; }',
      '.psd-quick .psd-dot { width: 9px !important; height: 9px !important; }',
      '#psdTtsBadge, #psdWsBadge { padding: 2px; }',
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  /* ---- ZONA ATAS: Visual Penonton (Read-Only + iOS Glass) ---- */',
      '  html:has(body.has-ps-deck), body.has-ps-deck {',
      '    background-color: #EAEAEF !important;',
      '    background-image: radial-gradient(at 8% 6%, rgba(74,17,32,0.28) 0px, transparent 48%),',
      '                      radial-gradient(at 92% 14%, rgba(180,180,188,0.34) 0px, transparent 50%),',
      '                      radial-gradient(at 22% 58%, rgba(74,17,32,0.14) 0px, transparent 52%),',
      '                      radial-gradient(at 86% 82%, rgba(74,17,32,0.18) 0px, transparent 48%),',
      '                      linear-gradient(165deg, #F8F8FA 0%, #EAEAEF 52%, #DCDCE2 100%) !important;',
      '    background-attachment: scroll !important;',
      '  }',
      '  html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck {',
      '    background-color: #0B0B0B !important;',
      '    background-image: radial-gradient(at 10% 8%, rgba(74,17,32,0.34) 0px, transparent 48%),',
      '                      radial-gradient(at 90% 18%, rgba(74,17,32,0.42) 0px, transparent 52%),',
      '                      radial-gradient(at 18% 68%, rgba(180,180,188,0.16) 0px, transparent 50%),',
      '                      radial-gradient(at 84% 86%, rgba(20,20,22,0.55) 0px, transparent 48%),',
      '                      linear-gradient(165deg, #2B131C 0%, #0B0B0B 55%, #14090D 100%) !important;',
      '    background-attachment: scroll !important;',
      '  }',
      '  /* v122: Safe-zone atas Portrait + kartu ringkas agar stickman punya ruang bebas di Live */',
      '  body.has-ps-deck .main {',
      '    padding: max(98px, calc(env(safe-area-inset-top, 0px) + 82px)) 8px calc(40dvh + env(safe-area-inset-bottom) + 8px) !important;',
      '  }',
      '  /* v90: Satukan seluruh Zona Atas jadi 1 wadah iOS Frosted Glass (serasi dengan deck bawah!) */',
      '  body.has-ps-deck .main .stack {',
      '    padding: 7px !important;',
      '    gap: 5px !important;',
      '    border-radius: 26px !important;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.80) 0%, rgba(232,232,236,0.66) 100%) !important;',
      '    border: 0.5px solid rgba(255,255,255,0.84) !important;',
      '    box-shadow: 0 12px 34px rgba(24,34,64,0.08), inset 0 1px 0 rgba(255,255,255,0.92) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .main .stack {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.70) 0%, rgba(11,11,13,0.78) 100%) !important;',
      '    border: 0.5px solid rgba(255,255,255,0.14) !important;',
      '    box-shadow: 0 16px 40px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.10) !important;',
      '  }',
      '  body.has-ps-deck .header {',
      '    width: 100% !important;',
      '    max-width: 100% !important;',
      '    margin: 4px 0 0 !important;',
      '    padding: 6px 10px !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 18px !important;',
      '  }',
      '  body.has-ps-deck #resultCard {',
      '    border-radius: 18px !important;',
      '    padding: 13px 16px !important;',
      '    box-shadow: 0 10px 26px rgba(74,17,32, 0.28), inset 0 1px 0 rgba(255,255,255,0.28) !important;',
      '  }',
      '  body.has-ps-deck .result-divider, body.has-ps-deck .result-meta { margin-top: 8px !important; padding-top: 8px !important; }',
      '  body.has-ps-deck .stack > .card.d2 { padding: 8px 10px !important; }',
      '  body.has-ps-deck .live-ios-dealer-strip { padding: 6px 10px !important; margin-top: 0 !important; }',
      '  body.has-ps-deck .live-info-bar, body.has-ps-deck .syarat-bar { padding: 6px 10px !important; font-size: 11px !important; }',
      '  body.has-ps-deck .header, body.has-ps-deck .topbar,',
      '  body.has-ps-deck #openPicker,',
      '  body.has-ps-deck .stack > .card.d2,',
      '  body.has-ps-deck .live-ios-dealer-strip {',
      '    background: rgba(255, 255, 255, 0.62) !important;',
      '    backdrop-filter: none !important;',
      '    -webkit-backdrop-filter: none !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.78) !important;',
      '    border-radius: 16px !important;',
      '    box-shadow: 0 3px 10px rgba(24, 34, 64, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.80) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .header, body.has-ps-deck .topbar,',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker,',
      '  html[data-theme="dark"] body.has-ps-deck .stack > .card.d2,',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: rgba(255, 255, 255, 0.07) !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.10) !important;',
      '    border-radius: 16px !important;',
      '    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;',
      '  }',
      '  body.has-ps-deck #openPicker {',
      '    padding: 7px 11px !important;',
      '    align-items: center !important;',
      '    gap: 10px !important;',
      '    min-height: 0 !important;',
      '  }',
      '  body.has-ps-deck #openPicker #motorEmoji { width: 56px !important; height: 56px !important; flex-shrink: 0 !important; border-radius: 12px !important; }',
      '  body.has-ps-deck #openPicker .picker-body { display: flex !important; flex-direction: column !important; justify-content: center !important; gap: 2px !important; }',
      '  body.has-ps-deck #openPicker .picker-arrow { display: none !important; }',
      '  body.has-ps-deck #dpSlider,',
      '  body.has-ps-deck #cicilanSlider {',
      '    height: 6px !important; border-radius: 999px !important;',
      '  }',
      '  body.has-ps-deck #dpSlider::-webkit-slider-thumb,',
      '  body.has-ps-deck #cicilanSlider::-webkit-slider-thumb {',
      '    width: 0 !important; height: 0 !important; opacity: 0 !important; box-shadow: none !important; border: none !important;',
      '  }',
      '  body.has-ps-deck #dpSlider::-moz-range-thumb,',
      '  body.has-ps-deck #cicilanSlider::-moz-range-thumb {',
      '    width: 0 !important; height: 0 !important; opacity: 0 !important; border: none !important;',
      '  }',

      '  /* Sembunyikan kontrol lama di zona atas */',
      '  body.has-ps-deck .stack > .card.d3,',
      '  body.has-ps-deck .live-bottom-actions,',
      '  body.has-ps-deck .live-actions-bar,',
      '  body.has-ps-deck .live-assist-bar,',
      '  body.has-ps-deck .la-actions,',
      '  body.has-ps-deck #liveAssistBar,',
      '  body.has-ps-deck #themeToggle,',
      '  body.has-ps-deck #honda-auto-sim-btn,',
      '  body.has-ps-deck #honda-ws-dots-pill,',
      '  body.has-ps-deck .disclaimer { display: none !important; }',

      '  /* Nol tombol klik di seluruh zona visual atas */',
      '  body.has-ps-deck .header, body.has-ps-deck .topbar,',
      '  body.has-ps-deck .header *, body.has-ps-deck .topbar *,',
      '  body.has-ps-deck #openPicker,',
      '  body.has-ps-deck #openPicker *,',
      '  body.has-ps-deck #resultCard,',
      '  body.has-ps-deck #resultCard *,',
      '  body.has-ps-deck .live-ios-dealer-strip,',
      '  body.has-ps-deck .live-ios-dealer-strip *,',
      '  body.has-ps-deck #iosDealerWaBtn,',
      '  body.has-ps-deck .stack > .card.d2,',
      '  body.has-ps-deck .stack > .card.d2 * { pointer-events: none !important; cursor: default !important; }',
      '  body.has-ps-deck .header, body.has-ps-deck .topbar { padding-right: 14px !important; }',

      '  /* ---- SISTEM ANIMASI SERAGAM (iOS UIKit Curve) ---- */',
      '  @keyframes psdCardSwap {',
      '    0% { opacity: 0.80; transform: translate3d(0, 3px, 0) scale(0.992); }',
      '    100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  }',
      '  @keyframes psdNumTick {',
      '    0% { opacity: 0.76; transform: translate3d(0, 2px, 0) scale(0.985); }',
      '    100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  }',
      '  body.has-ps-deck .psd-swap { animation: psdCardSwap 0.26s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      '  body.has-ps-deck .psd-tick { animation: psdNumTick 0.20s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      '  body.has-ps-deck .stack > .card.d2,',
      '  body.has-ps-deck .live-ios-dealer-strip {',
      '    transition: box-shadow 0.26s ease, background 0.26s ease !important;',
      '  }',
      '  body.has-ps-deck #resultValue { display: inline-block; transform-origin: center; }',
      '  body.has-ps-deck.has-picker-open #honda-stickman-layer { opacity: 0 !important; pointer-events: none !important; transition: opacity 0.18s ease !important; }',
      '  body.has-ps-deck #honda-stickman-layer { transition: opacity 0.22s ease; }',
      '  /* Sheet pilih motor dipindah rapi ke setengah bawah layar */',
      '  body.has-ps-deck .backdrop { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1) !important; }',
      '  body.has-ps-deck .backdrop.is-open { background: rgba(0,0,0,0.14) !important; pointer-events: auto !important; }',
      '  body.has-ps-deck .sheet {',
      '    top: auto !important; bottom: 0 !important;',
      '    max-height: 46dvh !important; height: 46dvh !important;',
      '    border-radius: 26px 26px 0 0 !important;',
      '    background: rgba(255, 255, 255, 0.84) !important;',
      '    backdrop-filter: blur(12px) saturate(140%) !important;',
      '    -webkit-backdrop-filter: blur(12px) saturate(140%) !important;',
      '    box-shadow: 0 -12px 36px rgba(0,0,0,0.14) !important;',
      '    padding-bottom: calc(10px + env(safe-area-inset-bottom)) !important;',
      '    transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1) !important;',
      '    transform: translate3d(0, 104%, 0) !important; opacity: 0 !important;',
      '    will-change: transform;',
      '  }',
      '  body.has-ps-deck .sheet.is-open { transform: translate3d(0, 0, 0) !important; opacity: 1 !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .sheet { background: rgba(11,11,13, 0.90) !important; }',
      '  body.has-ps-deck.has-picker-open #' + DECK_ID + ',',
      '  body.has-ps-deck.has-settings-open #' + DECK_ID + ' { opacity: 0; pointer-events: none; transform: translateY(16px); }',
      '  body.has-ps-deck.has-settings-open #honda-stickman-layer { opacity: 0 !important; pointer-events: none !important; }',

      '  /* ---- ZONA BAWAH: Deck Kontrol Utama Ringkas (iOS Frosted Glass) ---- */',
      '  #' + DECK_ID + ' {',
      '    position: fixed; left: 8px; right: 8px; bottom: calc(6px + env(safe-area-inset-bottom));',
      '    z-index: 900;',
      '    display: flex; flex-direction: column; gap: 5px;',
      '    padding: 6px 10px 8px;',
      '    border-radius: 22px;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(232,232,236,0.72) 100%);',
      '    backdrop-filter: blur(12px) saturate(145%);',
      '    -webkit-backdrop-filter: blur(12px) saturate(145%);',
      '    transform: translateZ(0); will-change: transform;',
      '    border: 0.5px solid rgba(255,255,255,0.84);',
      '    box-shadow: 0 12px 38px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.92);',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif;',
      '    transition: opacity 0.24s ease, transform 0.34s cubic-bezier(0.32, 0.72, 0, 1);',
      '  }',
      '  html[data-theme="dark"] #' + DECK_ID + ' {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.76) 0%, rgba(11,11,13,0.84) 100%);',
      '    border: 0.5px solid rgba(255,255,255,0.14);',
      '    box-shadow: 0 16px 42px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.12);',
      '  }',
      '  .psd-grabber {',
      '    width: 30px; height: 3.5px; border-radius: 999px; margin: 0 auto 1px;',
      '    background: rgba(60,60,67,0.22);',
      '  }',
      '  html[data-theme="dark"] .psd-grabber { background: rgba(235,235,245,0.24); }',
      '  .psd-label {',
      '    text-align: center; font-size: 9px; font-weight: 700; letter-spacing: 0.08em;',
      '    text-transform: uppercase; color: rgba(60,60,67,0.50); margin-top: -1px;',
      '  }',
      '  html[data-theme="dark"] .psd-label { color: rgba(235,235,245,0.46); }',

      '  .psd-btn {',
      '    border: 0.5px solid rgba(255,255,255,0.78);',
      '    background: rgba(255,255,255,0.60); color: #1C1C1E;',
      '    border-radius: 13px; font-weight: 600; font-size: 12px;',
      '    display: flex; align-items: center; justify-content: center; gap: 5px;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.78);',
      '    cursor: pointer; -webkit-tap-highlight-color: transparent;',
      '    transition: transform 0.12s ease, background 0.18s ease, color 0.18s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-btn {',
      '    background: rgba(255,255,255,0.08); color: #F5F5F7;',
      '    border-color: rgba(255,255,255,0.10); box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);',
      '  }',
      '  .psd-btn:active { transform: scale(0.95); }',

      '  .psd-inbox-wrap { margin-bottom: 6px; border-radius: 10px; background: rgba(0,0,0,0.04); border: 0.75px solid rgba(0,0,0,0.07); overflow: hidden; }',
      '  html[data-theme="dark"] .psd-inbox-wrap { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.10); }',
      '  .psd-inbox-bar { width: 100%; display: flex; align-items: center; gap: 6px; padding: 5px 8px; border: 0; background: transparent; cursor: pointer; text-align: left; }',
      '  .psd-inbox-dot { width: 6px; height: 6px; border-radius: 50%; background: #4A1120; flex: 0 0 auto; }',
      '  .psd-inbox-txt { flex: 1; min-width: 0; font-size: 10.5px; color: #1D1D1F; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '  html[data-theme="dark"] .psd-inbox-txt { color: rgba(245,245,247,0.90); }',
      '  .psd-inbox-txt strong { color: #4A1120; font-weight: 800; margin-right: 3px; }',
      '  html[data-theme="dark"] .psd-inbox-txt strong { color: #FFFFFF; }',
      '  .psd-inbox-cnt { flex: 0 0 auto; font-size: 9.5px; font-weight: 800; color: #FFFFFF; background: #4A1120; border-radius: 99px; padding: 1px 6px; display: none; }',
      '  .psd-inbox-cnt.has-q { display: inline-block; }',
      '  .psd-inbox-chev { flex: 0 0 auto; font-size: 10px; opacity: 0.55; }',
      '  .psd-inbox-drawer { display: flex; flex-direction: column; flex: 1; min-height: 0; background: transparent; }',
      '  html[data-theme="dark"] .psd-inbox-drawer { border-top-color: rgba(255,255,255,0.10); background: rgba(22,22,26,0.95); }',
      '  .psd-inbox-wrap.is-open .psd-inbox-drawer { display: block; }',
      '  .psd-inbox-tools { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 7px; border-bottom: 0.5px solid rgba(0,0,0,0.06); }',
      '  html[data-theme="dark"] .psd-inbox-tools { border-bottom-color: rgba(255,255,255,0.08); }',
      '  .psd-inbox-tabs { display: flex; gap: 4px; }',
      '  .psd-itab { border: 0; background: rgba(0,0,0,0.06); color: #1D1D1F; font-size: 9.5px; font-weight: 700; padding: 3px 8px; border-radius: 99px; cursor: pointer; }',
      '  html[data-theme="dark"] .psd-itab { background: rgba(255,255,255,0.10); color: rgba(245,245,247,0.85); }',
      '  .psd-itab.is-on { background: #4A1120; color: #FFFFFF; }',
      '  .psd-iread-all { border: 0; background: transparent; color: #4A1120; font-size: 9.5px; font-weight: 700; padding: 2px 4px; cursor: pointer; }',
      '  html[data-theme="dark"] .psd-iread-all { color: rgba(255,255,255,0.80); }',
      '  .psd-inbox-list { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; }',
      '  .psd-icard { display: flex; align-items: center; gap: 6px; padding: 7px 10px 7px 9px; border-left: 3px solid #4A1120; border-bottom: 0.5px solid rgba(0,0,0,0.06); transition: opacity 0.2s ease, border-color 0.2s ease; content-visibility: auto; contain-intrinsic-size: 52px; }',
      '  html[data-theme="dark"] .psd-icard { border-bottom-color: rgba(255,255,255,0.07); }',
      '  .psd-icard:last-child { border-bottom: 0; }',
      '  .psd-icard.is-read { opacity: 0.48; border-left-color: transparent; }',
      '  .psd-icard-done { flex: 0 0 auto; width: 18px; text-align: center; font-size: 11px; font-weight: 800; color: #4A1120; opacity: 0; transition: opacity 0.2s ease; }',
      '  html[data-theme="dark"] .psd-icard-done { color: rgba(255,255,255,0.75); }',
      '  .psd-icard.is-read .psd-icard-done { opacity: 1; }',
      '  .psd-qmode-btn { border: 0.75px solid rgba(0,0,0,0.12); background: rgba(0,0,0,0.05); color: #1D1D1F; font-size: 9.5px; font-weight: 800; padding: 3px 8px; border-radius: 99px; cursor: pointer; white-space: nowrap; }',
      '  html[data-theme="dark"] .psd-qmode-btn { border-color: rgba(255,255,255,0.14); background: rgba(255,255,255,0.08); color: rgba(245,245,247,0.88); }',
      '  .psd-qmode-btn.is-queue { background: #4A1120; border-color: #631B2E; color: #FFFFFF; }',
      '  .psd-icard-main { flex: 1; min-width: 0; border: 0; background: transparent; padding: 0; text-align: left; cursor: pointer; }',
      '  .psd-icard-top { display: flex; align-items: center; gap: 5px; font-size: 10px; color: #1D1D1F; }',
      '  html[data-theme="dark"] .psd-icard-top { color: rgba(245,245,247,0.92); }',
      '  .psd-icard-top strong { color: #4A1120; font-weight: 800; max-width: 82px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '  html[data-theme="dark"] .psd-icard-top strong { color: #FFFFFF; }',
      '  .psd-icard-motor { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; opacity: 0.80; }',
      '  .psd-icard-badge { flex: 0 0 auto; font-size: 8.5px; font-weight: 800; padding: 1px 5px; border-radius: 5px; background: rgba(0,0,0,0.07); color: #3A3A3C; text-transform: uppercase; }',
      '  .psd-icard-badge.is-dup { background: rgba(160,60,30,0.12); color: #7A2312; }',
      '  .psd-icard-res { margin-top: 2px; font-size: 11px; font-weight: 800; color: #4A1120; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '  html[data-theme="dark"] .psd-icard-res { color: #FFFFFF; }',
      '  .psd-icard-chk { flex: 0 0 auto; width: 22px; height: 22px; border-radius: 99px; border: 1px solid rgba(74,17,32,0.22); background: transparent; color: #4A1120; font-size: 11px; font-weight: 800; display: flex; align-items: center; justify-content: center; cursor: pointer; }',
      '  .psd-icard.is-read .psd-icard-chk { background: #4A1120; color: #FFFFFF; border-color: #4A1120; }',
      '  .psd-motor-row { display: grid; grid-template-columns: 38px 1fr 38px; gap: 6px; }',
      '  .psd-motor-mid { height: 37px; padding: 0 10px; font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '  .psd-motor-nav { height: 37px; font-size: 19px; font-weight: 500; padding: 0; color: rgba(28,28,30,0.72); }',
      '  html[data-theme="dark"] .psd-motor-nav { color: rgba(245,245,247,0.76); }',

      '  .psd-sliders { display: grid; grid-template-columns: 1fr; gap: 6px; }',
      '  .psd-sbox { padding: 5px 9px !important;',
      '    background: rgba(255,255,255,0.56); border: 0.5px solid rgba(255,255,255,0.74);',
      '    border-radius: 14px; padding: 6px 8px 7px;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.74);',
      '  }',
      '  html[data-theme="dark"] .psd-sbox {',
      '    background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.10); box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);',
      '  }',
      '  .psd-shead { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; margin-bottom: 4px; }',
      '  .psd-sname { font-size: 9.5px; font-weight: 600; color: rgba(60,60,67,0.62); }',
      '  html[data-theme="dark"] .psd-sname { color: rgba(235,235,245,0.58); }',
      '  .psd-sval { font-size: 10.5px; font-weight: 700; color: #4A1120; white-space: nowrap; }',
      '  html[data-theme="dark"] .psd-sval { color: #2A2A2E; }',
      '  .psd-srow { display: grid; grid-template-columns: 24px 1fr 24px; align-items: center; gap: 4px; }',
      '  .psd-nudge {',
      '    width: 24px; height: 24px; border-radius: 999px; border: 0.5px solid rgba(0,0,0,0.06);',
      '    background: rgba(120,120,128,0.12); color: inherit; font-size: 14px; font-weight: 600;',
      '    display: grid; place-items: center; padding: 0; cursor: pointer;',
      '  }',
      '  html[data-theme="dark"] .psd-nudge { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.08); }',
      '  .psd-nudge:active { transform: scale(0.90); }',
      '  .psd-range { width: 100%; margin: 0; accent-color: #4A1120; height: 22px; }',
      '  html[data-theme="dark"] .psd-range { accent-color: #2A2A2E; }',

      '  .psd-tenors {',
      '    display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px;',
      '    padding: 3px; border-radius: 13px; background: rgba(118,118,128,0.12);',
      '  }',
      '  html[data-theme="dark"] .psd-tenors { background: rgba(118,118,128,0.22); }',
      '  .psd-tenor {',
      '    height: 32px; border-radius: 10px; border: none; background: transparent;',
      '    color: #1C1C1E; font-weight: 700; font-size: 12px; line-height: 1.05;',
      '    display: flex; flex-direction: column; align-items: center; justify-content: center;',
      '    cursor: pointer; padding: 0; transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-tenor { color: rgba(245,245,247,0.88); }',
      '  .psd-tenor span { font-size: 8px; font-weight: 500; opacity: 0.62; }',
      '  .psd-tenor.is-active { background: #FFFFFF; color: #4A1120; box-shadow: 0 2px 8px rgba(0,0,0,0.10), 0 0.5px 1px rgba(0,0,0,0.06); }',
      '  html[data-theme="dark"] .psd-tenor.is-active { background: rgba(255,255,255,0.18); color: #2A2A2E; box-shadow: 0 2px 8px rgba(0,0,0,0.35), inset 0 0.5px 0 rgba(255,255,255,0.16); }',
      '  .psd-tenor:active { transform: scale(0.95); }',

      '  .psd-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }',
      '  .psd-act { height: 37px; font-size: 12px; font-weight: 600; }',
      '  .psd-act.is-promo-active { background: rgba(74,17,32,0.18); color: #4A1120; border-color: rgba(74,17,32,0.34); }',
      '  html[data-theme="dark"] .psd-act.is-promo-active { background: rgba(74,17,32,0.26); color: #EAEAEF; border-color: rgba(180,180,188,0.38); }',
      '  .psd-act.is-promo-muted { opacity: 0.58; }',
      '  .psd-act.is-mic-active { background: rgba(74,17,32,0.20); color: #4A1120; border-color: rgba(74,17,32,0.38); }',

      '  /* Baris 5 Ringkas: hanya 3 tombol utama */',
      '  .psd-quick { display: grid; grid-template-columns: 1fr 1.25fr 1fr; gap: 6px; }',
      '  .psd-qbtn {',
      '    height: 34px; border-radius: 12px; border: 0.5px solid rgba(0,0,0,0.06);',
      '    background: rgba(120,120,128,0.11); color: rgba(28,28,30,0.78);',
      '    font-size: 11px; font-weight: 600;',
      '    display: flex; align-items: center; justify-content: center; gap: 6px;',
      '    cursor: pointer; white-space: nowrap; transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-qbtn { background: rgba(255,255,255,0.08); color: rgba(235,235,245,0.78); border-color: rgba(255,255,255,0.09); }',
      '  .psd-qbtn:active { transform: scale(0.95); }',
      '  .psd-dot { width: 7px; height: 7px; border-radius: 50%; background: rgba(142,142,147,0.48); flex-shrink: 0; transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease; }',
      '  .psd-qbtn.is-on { background: rgba(255,255,255,0.84); color: #1C1C1E; box-shadow: 0 2px 6px rgba(0,0,0,0.05); }',
      '  html[data-theme="dark"] .psd-qbtn.is-on { background: rgba(255,255,255,0.18); color: #FFF; }',
      '  .psd-qbtn.is-on .psd-dot { background: #30D158; box-shadow: 0 0 7px rgba(48,209,88,0.7); }',
      '  .psd-qbtn.is-afk { background: rgba(255,159,10,0.16); color: #A64B00; border-color: rgba(255,159,10,0.32); }',
      '  html[data-theme="dark"] .psd-qbtn.is-afk { background: rgba(255,159,10,0.22); color: #FFD60A; }',
      '  .psd-qbtn.is-afk .psd-dot { background: #FF9F0A; box-shadow: 0 0 7px rgba(255,159,10,0.75); }',
      '  .psd-qbtn.is-gear { background: rgba(20,20,22,0.06); color: #1C1C1E; border-color: rgba(20,20,22,0.14); }',
      '  html[data-theme="dark"] .psd-qbtn.is-gear { background: rgba(255,255,255,0.10); color: #F4F4F6; border-color: rgba(255,255,255,0.18); }',

      '  /* ---- SHEET PENGATURAN FITUR (iOS Grouped Settings) ---- */',
      '  #' + SHEET_ID + ' {',
      '    position: fixed; left: 8px; right: 8px; bottom: calc(6px + env(safe-area-inset-bottom));',
      '    z-index: 2147483646; max-height: 46dvh;',
      '    display: flex; flex-direction: column;',
      '    border-radius: 26px; overflow: hidden;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(232,232,236,0.88) 100%);',
      '    backdrop-filter: blur(14px) saturate(145%);',
      '    -webkit-backdrop-filter: blur(14px) saturate(145%);',
      '    transform: translateZ(0); will-change: transform;',
      '    border: 0.5px solid rgba(255,255,255,0.88);',
      '    box-shadow: 0 18px 48px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.95);',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif;',
      '    opacity: 0; pointer-events: none; transform: translateY(24px) scale(0.98);',
      '    transition: opacity 0.24s ease, transform 0.34s cubic-bezier(0.32, 0.72, 0, 1);',
      '  }',
      '  html[data-theme="dark"] #' + SHEET_ID + ' {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.92) 0%, rgba(11,11,13,0.94) 100%);',
      '    border-color: rgba(255,255,255,0.14);',
      '    box-shadow: 0 20px 52px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.12);',
      '  }',
      '  body.has-ps-deck.has-settings-open #' + SHEET_ID + ' {',
      '    opacity: 1; pointer-events: auto; transform: translate3d(0, 0, 0) scale(1);',
      '  }',
      '  .pss-head {',
      '    display: flex; align-items: center; justify-content: space-between;',
      '    padding: 12px 14px 10px; border-bottom: 0.5px solid rgba(60,60,67,0.12);',
      '    flex-shrink: 0;',
      '  }',
      '  html[data-theme="dark"] .pss-head { border-bottom-color: rgba(235,235,245,0.12); }',
      '  .pss-title { font-size: 14px; font-weight: 700; color: #1C1C1E; }',
      '  html[data-theme="dark"] .pss-title { color: #F5F5F7; }',
      '  .pss-close {',
      '    border: none; border-radius: 999px; padding: 5px 12px;',
      '    background: rgba(120,120,128,0.14); color: #1C1C1E;',
      '    font-size: 12px; font-weight: 600; cursor: pointer;',
      '  }',
      '  html[data-theme="dark"] .pss-close { background: rgba(255,255,255,0.14); color: #F5F5F7; }',
      '  .pss-list { overflow-y: auto; padding: 8px 12px 14px; display: flex; flex-direction: column; gap: 6px; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; contain: layout paint; transform: translateZ(0); }',
      '  .pss-row {',
      '    display: flex; align-items: center; justify-content: space-between; gap: 10px;',
      '    padding: 9px 12px; border-radius: 14px;',
      '    background: rgba(255,255,255,0.68); border: 0.5px solid rgba(255,255,255,0.78);',
      '  }',
      '  html[data-theme="dark"] .pss-row { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.08); }',
      '  .pss-lg-panel { display: none; padding: 10px 12px 12px; margin: -2px 0 6px; border-radius: 13px; background: rgba(74,17,32,0.06); border: 1px solid rgba(74,17,32,0.14); }',
      '  html[data-theme="dark"] .pss-lg-panel { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.14); }',
      '  .pss-lg-panel.is-open { display: block; }',
      '  .pss-lg-row { display: flex; flex-direction: column; gap: 5px; margin-bottom: 10px; }',
      '  .pss-lg-row:last-child { margin-bottom: 0; }',
      '  .pss-lg-head { display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 600; color: #1D1D1F; }',
      '  html[data-theme="dark"] .pss-lg-head { color: rgba(245,245,247,0.92); }',
      '  .pss-lg-val { font-variant-numeric: tabular-nums; font-weight: 700; color: #4A1120; }',
      '  html[data-theme="dark"] .pss-lg-val { color: #FFFFFF; }',
      '  .pss-lg-range { -webkit-appearance: none; appearance: none; width: 100%; height: 6px; border-radius: 99px; background: rgba(0,0,0,0.12); outline: none; }',
      '  html[data-theme="dark"] .pss-lg-range { background: rgba(255,255,255,0.18); }',
      '  .pss-lg-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; border-radius: 50%; background: #4A1120; border: 2px solid #FFFFFF; box-shadow: 0 2px 6px rgba(0,0,0,0.28); cursor: pointer; }',
      '  .pss-lg-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 2px; font-size: 10px; color: rgba(60,60,67,0.72); }',
      '  .pss-lg-reset { border: 0; background: rgba(74,17,32,0.12); color: #4A1120; font-size: 10px; font-weight: 700; padding: 4px 10px; border-radius: 99px; cursor: pointer; }',
      '  .pss-info { min-width: 0; }',
      '  .pss-name { font-size: 12.5px; font-weight: 600; color: #1C1C1E; line-height: 1.2; }',
      '  html[data-theme="dark"] .pss-name { color: #F5F5F7; }',
      '  .pss-desc { font-size: 10.5px; color: rgba(60,60,67,0.62); margin-top: 2px; line-height: 1.25; }',
      '  html[data-theme="dark"] .pss-desc { color: rgba(235,235,245,0.56); }',
      '  /* Native-style iOS Toggle Switch */',
      '  .ios-sw {',
      '    position: relative; width: 42px; height: 25px; border-radius: 999px; border: none;',
      '    background: rgba(120,120,128,0.28); cursor: pointer; flex-shrink: 0;',
      '    transition: background 0.24s cubic-bezier(0.32, 0.72, 0, 1); padding: 0;',
      '  }',
      '  .ios-sw::after {',
      '    content: ""; position: absolute; top: 2px; left: 2px;',
      '    width: 21px; height: 21px; border-radius: 50%; background: #FFFFFF;',
      '    box-shadow: 0 2px 5px rgba(0,0,0,0.22); transition: transform 0.26s cubic-bezier(0.32, 0.72, 0, 1);',
      '  }',
      '  .ios-sw.is-on { background: #34C759; }',
      '  .ios-sw.is-on::after { transform: translateX(17px); }',
      '  .ios-sw.is-afk.is-on { background: #FF9F0A; }',
      '  .pss-action-btn {',
      '    border: none; border-radius: 10px; padding: 6px 11px; flex-shrink: 0;',
      '    background: rgba(74,17,32,0.10); color: #4A1120; border: 0.5px solid rgba(74,17,32,0.22); font-size: 11px; font-weight: 700; cursor: pointer;',
      '  }',
      '  html[data-theme="dark"] .pss-action-btn { background: #4A1120; color: #FFFFFF; border-color: #631B2E; }',
      '  /* v87: TikTok-safe Bio badge, Trust Ticker, Serving Pill, WS Dot, Session Summary */',
      '  body.has-ps-deck #iosDealerWaBtn { font-size: 0 !important; gap: 6px !important; padding: 6px 12px !important; }',
      '  body.has-ps-deck #iosDealerWaBtn::after { content: "0851-5507-0692"; font-size: 11px; font-weight: 800; letter-spacing: -0.01em; line-height: 1; }',
      '  #psdStageMeta { grid-column: 1 / -1; width: 100%; display: flex; flex-direction: column; gap: 6px; margin-top: 2px; pointer-events: none; }',
      '  .psd-ticker {',
      '    display: flex; align-items: center; justify-content: center; gap: 6px;',
      '    padding: 7px 12px; border-radius: 12px; min-height: 30px;',
      '    background: rgba(120,120,128,0.10);',
      '    border: 0.5px solid rgba(0,0,0,0.04);',
      '    box-shadow: none;',
      '    font-size: 11px; font-weight: 700; color: rgba(28,28,30,0.82); text-align: center;',
      '    transition: opacity 0.28s ease, transform 0.28s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-ticker { background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.06); color: rgba(245,245,247,0.88); }',
      '  .psd-ticker.is-fade { opacity: 0; transform: translateY(3px); }',
      '  .psd-serving {',
      '    align-self: center; display: none; align-items: center; gap: 6px;',
      '    padding: 4px 11px; border-radius: 999px;',
      '    background: #4A1120; border: 0.75px solid #631B2E; color: #FFFFFF !important;',
      '    font-size: 10.5px; font-weight: 700; white-space: nowrap;',
      '  }',
      '  html[data-theme="dark"] .psd-serving { background: #4A1120; color: #FFFFFF; border-color: #631B2E; }',
      '  .psd-serving.is-show { display: inline-flex; }',
      '  .pss-stats {',
      '    padding: 8px 12px; border-radius: 12px;',
      '    background: rgba(74,17,32,0.08); border: 0.5px solid rgba(74,17,32,0.18);',
      '    font-size: 11px; font-weight: 600; color: #4A1120; line-height: 1.35;',
      '  }',
      '  html[data-theme="dark"] .pss-stats { background: rgba(74,17,32,0.38); color: #F4F4F6; border-color: #631B2E; }',
      '  body.has-ps-deck #resultValue, body.has-ps-deck .result-meta-value, body.has-ps-deck .card-value, body.has-ps-deck .psd-sval, body.has-ps-deck .popup-cicilan { font-variant-numeric: tabular-nums; }',
      '  body.has-ps-deck .live-popup-modal { background: rgba(0,0,0,0.22) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; }',
      '  body.has-ps-deck .live-popup-content {',
      '    border-radius: 24px !important;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.94) 0%, rgba(232,232,236,0.90) 100%) !important;',
      '    backdrop-filter: blur(14px) saturate(145%) !important; -webkit-backdrop-filter: blur(14px) saturate(145%) !important;',
      '    border: 0.5px solid rgba(255,255,255,0.88) !important;',
      '    box-shadow: 0 18px 48px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.92) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .live-popup-content {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.92) 0%, rgba(11,11,13,0.94) 100%) !important;',
      '    border-color: rgba(255,255,255,0.14) !important;',
      '  }',
      '}',

      // ---- LANDSCAPE DUAL-ZONE: Kiri = Visual Penonton, Kanan = Kontrol Host ----
      '@media (orientation: landscape) and (max-height: 600px) {',
      '  html:has(body.has-ps-landscape), body.has-ps-landscape {',
      '    background-color: #EAEAEF !important;',
      '    background-image: radial-gradient(at 8% 6%, rgba(74,17,32,0.28) 0px, transparent 48%),',
      '                      radial-gradient(at 92% 14%, rgba(180,180,188,0.34) 0px, transparent 50%),',
      '                      radial-gradient(at 22% 58%, rgba(74,17,32,0.14) 0px, transparent 52%),',
      '                      radial-gradient(at 86% 82%, rgba(74,17,32,0.18) 0px, transparent 48%),',
      '                      linear-gradient(165deg, #F8F8FA 0%, #EAEAEF 52%, #DCDCE2 100%) !important;',
      '    background-attachment: scroll !important;',
      '  }',
      '  html[data-theme="dark"]:has(body.has-ps-landscape), html[data-theme="dark"] body.has-ps-landscape {',
      '    background-color: #0B0B0B !important;',
      '    background-image: radial-gradient(at 10% 8%, rgba(74,17,32,0.34) 0px, transparent 48%),',
      '                      radial-gradient(at 90% 18%, rgba(74,17,32,0.42) 0px, transparent 52%),',
      '                      radial-gradient(at 18% 68%, rgba(180,180,188,0.16) 0px, transparent 50%),',
      '                      radial-gradient(at 84% 86%, rgba(20,20,22,0.55) 0px, transparent 48%),',
      '                      linear-gradient(165deg, #2B131C 0%, #0B0B0B 55%, #14090D 100%) !important;',
      '    background-attachment: scroll !important;',
      '  }',
      '  body.has-ps-landscape {',
      '    --psd-deck-w: clamp(276px, 37vw, 355px);',
      '    --psd-pad-l: max(54px, calc(env(safe-area-inset-left) + 12px));',
      '    --psd-pad-r: max(54px, calc(env(safe-area-inset-right) + 12px));',
      '    --psd-gap: 10px;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    gap: 6px !important;',
      '    height: 100dvh !important;',
      '    width: 100vw !important;',
      '    box-sizing: border-box !important;',
      '    padding: 8px calc(var(--psd-deck-w) + var(--psd-pad-r) + var(--psd-gap)) 8px var(--psd-pad-l) !important;',
      '    overflow: hidden !important;',
      '  }',
      '  /* Header kiri atas (ditampilkan kembali agar sama persis dengan Portrait) */',
      '  body.has-ps-landscape .header {',
      '    display: flex !important;',
      '    align-items: center !important;',
      '    justify-content: space-between !important;',
      '    width: 100% !important;',
      '    max-width: 100% !important;',
      '    margin: 0 !important;',
      '    padding: 6px 12px !important;',
      '    min-height: 40px !important;',
      '    flex-shrink: 0 !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 16px !important;',
      '    background: rgba(255, 255, 255, 0.72) !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.84) !important;',
      '    box-shadow: 0 4px 14px rgba(24,34,64,0.06), inset 0 1px 0 rgba(255,255,255,0.86) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .header {',
      '    background: rgba(32, 32, 36, 0.72) !important;',
      '    border-color: rgba(255, 255, 255, 0.12) !important;',
      '    box-shadow: 0 6px 16px rgba(0,0,0,0.36), inset 0 1px 0 rgba(255,255,255,0.08) !important;',
      '  }',
      '  body.has-ps-landscape .header .brand-logo { width: 28px !important; height: 28px !important; font-size: 14px !important; border-radius: 9px !important; }',
      '  body.has-ps-landscape .header .brand-text { transition: opacity 0.22s ease; }',
      '  body.has-ps-landscape.afk-is-on .header .brand-text { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }',
      '  body.has-ps-landscape .header .brand-text strong { font-size: 11px !important; line-height: 1.15 !important; }',
      '  body.has-ps-landscape .header .brand-text span { font-size: 9.5px !important; line-height: 1.15 !important; }',
      '  /* Wadah visual kiri (override grid 2 kolom lama dari index.html) */',
      '  body.has-ps-landscape .main {',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    align-items: stretch !important;',
      '    justify-content: stretch !important;',
      '    flex: 1 1 auto !important;',
      '    min-height: 0 !important;',
      '    width: 100% !important;',
      '    max-width: 100% !important;',
      '    height: auto !important;',
      '    padding: 0 !important;',
      '    margin: 0 !important;',
      '    box-sizing: border-box !important;',
      '  }',
      '  body.has-ps-landscape .main .stack {',
      '    display: grid !important;',
      '    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;',
      '    grid-template-rows: auto minmax(0, 1fr) auto auto auto !important;',
      '    align-content: stretch !important;',
      '    gap: 6px !important;',
      '    flex: 1 1 auto !important;',
      '    min-height: 0 !important;',
      '    width: 100% !important;',
      '    max-height: 100% !important;',
      '    margin: 0 !important;',
      '    padding: 8px !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 22px !important;',
      '    overflow: hidden !important;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.80) 0%, rgba(232,232,236,0.66) 100%) !important;',
      '    border: 0.5px solid rgba(255,255,255,0.84) !important;',
      '    box-shadow: 0 12px 34px rgba(24,34,64,0.08), inset 0 1px 0 rgba(255,255,255,0.92) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .main .stack {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.70) 0%, rgba(11,11,13,0.78) 100%) !important;',
      '    border: 0.5px solid rgba(255,255,255,0.14) !important;',
      '    box-shadow: 0 16px 40px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.10) !important;',
      '  }',
      '  /* Sub-kartu sisi kiri (selaras dengan Portrait) */',
      '  body.has-ps-landscape #openPicker,',
      '  body.has-ps-landscape .stack > .card.d2,',
      '  body.has-ps-landscape .live-ios-dealer-strip {',
      '    background: rgba(255, 255, 255, 0.62) !important;',
      '    backdrop-filter: none !important;',
      '    -webkit-backdrop-filter: none !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.78) !important;',
      '    border-radius: 14px !important;',
      '    box-shadow: 0 2px 8px rgba(24, 34, 64, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.80) !important;',
      '    margin: 0 !important;',
      '    flex-shrink: 0 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape #openPicker,',
      '  html[data-theme="dark"] body.has-ps-landscape .stack > .card.d2,',
      '  html[data-theme="dark"] body.has-ps-landscape .live-ios-dealer-strip {',
      '    background: rgba(255, 255, 255, 0.07) !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.10) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;',
      '  }',
      '  body.has-ps-landscape #openPicker {',
      '    grid-column: 1 / -1 !important;',
      '    grid-row: 1 !important;',
      '    padding: 6px 10px !important;',
      '    align-items: center !important;',
      '    gap: 10px !important;',
      '    min-height: 0 !important;',
      '  }',
      '  body.has-ps-landscape #openPicker #motorEmoji { width: 44px !important; height: 44px !important; flex-shrink: 0 !important; border-radius: 10px !important; }',
      '  body.has-ps-landscape #openPicker .picker-body { display: flex !important; flex-direction: column !important; justify-content: center !important; gap: 1px !important; }',
      '  body.has-ps-landscape #openPicker .picker-label { display: flex !important; font-size: 9px !important; }',
      '  body.has-ps-landscape #openPicker #motorName { font-size: 13.5px !important; line-height: 1.15 !important; }',
      '  body.has-ps-landscape #openPicker #motorPrice { font-size: 10.5px !important; }',
      '  body.has-ps-landscape #openPicker .picker-arrow { display: none !important; }',
      '  body.has-ps-landscape #resultCard {',
      '    grid-column: 1 / -1 !important;',
      '    grid-row: 2 !important;',
      '    padding: 8px 14px 7px !important;',
      '    border-radius: 16px !important;',
      '    min-height: 0 !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    justify-content: center !important;',
      '    box-shadow: 0 8px 22px rgba(215, 0, 21, 0.22), inset 0 1px 0 rgba(255,255,255,0.28) !important;',
      '  }',
      '  body.has-ps-landscape #resultCard { padding: 7px 14px 6px !important; align-items: center !important; text-align: center !important; }',
      '  body.has-ps-landscape #resultCard .result-label { font-size: 8.5px !important; margin: 0 !important; line-height: 1.15 !important; letter-spacing: 0.06em !important; }',
      '  body.has-ps-landscape #resultCard .result-value { font-size: clamp(22px, 6.2vh, 28px) !important; margin: 1px 0 0 !important; line-height: 1.08 !important; }',
      '  body.has-ps-landscape #resultCard .live-per-day { width: auto !important; align-self: center !important; margin: 2px auto 3px !important; padding: 1.5px 10px !important; font-size: 9.5px !important; line-height: 1.25 !important; }',
      '  body.has-ps-landscape #resultCard .result-meta { width: 100% !important; padding-top: 4px !important; margin-top: 2px !important; }',
      '  body.has-ps-landscape #resultCard .result-meta-value { font-size: 11.5px !important; line-height: 1.15 !important; }',
      '  body.has-ps-landscape #resultCard .result-meta-label { font-size: 8.5px !important; line-height: 1.1 !important; margin-top: 1px !important; }',
      '  /* Dual bar DP & Cicilan berdampingan di baris 3 */',
      '  body.has-ps-landscape .stack > .card.d2 {',
      '    grid-row: 3 !important;',
      '    grid-column: auto !important;',
      '    padding: 6px 9px !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    justify-content: center !important;',
      '    gap: 2px !important;',
      '    min-width: 0 !important;',
      '  }',
      '  body.has-ps-landscape .stack > .card.d2:nth-of-type(1) { grid-column: 1 !important; }',
      '  body.has-ps-landscape .stack > .card.d2:nth-of-type(2) { grid-column: 2 !important; }',
      '  body.has-ps-landscape .stack > .card.d2 .card-head { margin-bottom: 2px !important; gap: 4px !important; align-items: baseline !important; }',
      '  body.has-ps-landscape .stack > .card.d2 .card-label { font-size: 8.5px !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }',
      '  body.has-ps-landscape .stack > .card.d2 .card-value { font-size: clamp(9.5px, 1.45vw, 11px) !important; white-space: nowrap !important; flex-shrink: 0 !important; }',
      '  body.has-ps-landscape .stack > .card.d2 .range-labels { font-size: 8.5px !important; margin-top: 1px !important; }',
      '  body.has-ps-landscape #dpSlider,',
      '  body.has-ps-landscape #cicilanSlider { height: 5px !important; border-radius: 999px !important; margin: 3px 0 !important; }',
      '  body.has-ps-landscape #dpSlider::-webkit-slider-thumb,',
      '  body.has-ps-landscape #cicilanSlider::-webkit-slider-thumb { width: 0 !important; height: 0 !important; opacity: 0 !important; box-shadow: none !important; border: none !important; }',
      '  body.has-ps-landscape #dpSlider::-moz-range-thumb,',
      '  body.has-ps-landscape #cicilanSlider::-moz-range-thumb { width: 0 !important; height: 0 !important; opacity: 0 !important; border: none !important; }',
      '  /* Dealer strip & Ticker */',
      '  body.has-ps-landscape .live-ios-dealer-strip {',
      '    grid-column: 1 / -1 !important;',
      '    grid-row: 5 !important;',
      '    max-width: none !important;',
      '    margin: 0 !important;',
      '    padding: 5px 9px !important;',
      '    min-height: 0 !important;',
      '  }',
      '  body.has-ps-landscape #iosDealerWaBtn { font-size: 0 !important; gap: 5px !important; padding: 5px 10px !important; }',
      '  body.has-ps-landscape #iosDealerWaBtn::after { content: "0851-5507-0692"; font-size: 10px; font-weight: 800; letter-spacing: -0.01em; line-height: 1; }',
      '  body.has-ps-landscape #psdStageMeta { grid-column: 1 / -1 !important; grid-row: 4 !important; width: 100%; display: flex; flex-direction: column; gap: 3px; margin: 0; flex-shrink: 0; pointer-events: none; }',
      '  body.has-ps-landscape .psd-ticker {',
      '    display: flex; align-items: center; justify-content: center; gap: 6px;',
      '    padding: 5px 10px; border-radius: 10px; min-height: 24px;',
      '    background: rgba(120,120,128,0.10); border: 0.5px solid rgba(0,0,0,0.04);',
      '    font-size: 10px; font-weight: 700; color: rgba(28,28,30,0.82); text-align: center;',
      '    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
      '    transition: opacity 0.28s ease, transform 0.28s ease;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-ticker { background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.06); color: rgba(245,245,247,0.88); }',
      '  body.has-ps-landscape .psd-ticker.is-fade { opacity: 0; transform: translateY(3px); }',
      '  body.has-ps-landscape .psd-serving {',
      '    align-self: center; display: none; align-items: center; gap: 6px;',
      '    padding: 2px 10px; border-radius: 999px;',
      '    background: #4A1120; border: 0.75px solid #631B2E; color: #FFFFFF !important;',
      '    font-size: 9.5px; font-weight: 700; white-space: nowrap;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-serving { background: #4A1120; color: #FFFFFF; border-color: #631B2E; }',
      '  body.has-ps-landscape .psd-serving.is-show { display: inline-flex; }',
      '  /* Sembunyikan kontrol lama & duplikat di zona kiri */',
      '  body.has-ps-landscape .stack > .card.d3,',
      '  body.has-ps-landscape .live-bottom-actions,',
      '  body.has-ps-landscape .live-actions-bar,',
      '  body.has-ps-landscape .live-assist-bar,',
      '  body.has-ps-landscape .la-actions,',
      '  body.has-ps-landscape #liveAssistBar,',
      '  body.has-ps-landscape #themeToggle,',
      '  body.has-ps-landscape #honda-auto-sim-btn,',
      '  body.has-ps-landscape #honda-ws-dots-pill,',
      '  body.has-ps-landscape #honda-stickman-layer,',
      '  body.has-ps-landscape .disclaimer { display: none !important; }',
      '  /* Zona kiri 100% read-only */',
      '  body.has-ps-landscape .header, body.has-ps-landscape .header *,',
      '  body.has-ps-landscape #openPicker, body.has-ps-landscape #openPicker *,',
      '  body.has-ps-landscape #resultCard, body.has-ps-landscape #resultCard *,',
      '  body.has-ps-landscape .live-ios-dealer-strip, body.has-ps-landscape .live-ios-dealer-strip *,',
      '  body.has-ps-landscape #iosDealerWaBtn,',
      '  body.has-ps-landscape .stack > .card.d2, body.has-ps-landscape .stack > .card.d2 * { pointer-events: none !important; cursor: default !important; }',
      '  /* Animasi halus seragam dengan Portrait */',
      '  @keyframes psdCardSwap {',
      '    0% { opacity: 0.80; transform: translate3d(0, 3px, 0) scale(0.992); }',
      '    100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  }',
      '  @keyframes psdNumTick {',
      '    0% { opacity: 0.76; transform: translate3d(0, 2px, 0) scale(0.985); }',
      '    100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '  }',
      '  body.has-ps-landscape .psd-swap { animation: psdCardSwap 0.26s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      '  body.has-ps-landscape .psd-tick { animation: psdNumTick 0.20s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      '  body.has-ps-landscape #resultValue { display: inline-block; transform-origin: center; }',
      '  /* ---- ZONA KANAN: Deck Kontrol Host Samping (proporsional iOS Glass) ---- */',
      '  body.has-ps-landscape #' + DECK_ID + ' {',
      '    position: fixed;',
      '    top: 8px; bottom: 8px;',
      '    right: var(--psd-pad-r, max(54px, calc(env(safe-area-inset-right) + 12px)));',
      '    left: auto;',
      '    width: var(--psd-deck-w, clamp(276px, 37vw, 355px));',
      '    z-index: 900;',
      '    display: flex; flex-direction: column; justify-content: space-between; gap: 6px;',
      '    padding: 9px 10px 10px;',
      '    box-sizing: border-box;',
      '    border-radius: 22px;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(232,232,236,0.72) 100%);',
      '    backdrop-filter: blur(12px) saturate(145%);',
      '    -webkit-backdrop-filter: blur(12px) saturate(145%);',
      '    transform: translateZ(0); will-change: transform;',
      '    border: 0.5px solid rgba(255,255,255,0.84);',
      '    box-shadow: 0 12px 38px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.92);',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif;',
      '    transition: opacity 0.24s ease, transform 0.34s cubic-bezier(0.32, 0.72, 0, 1);',
      '    overflow-y: auto;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape #' + DECK_ID + ' {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.76) 0%, rgba(11,11,13,0.84) 100%);',
      '    border: 0.5px solid rgba(255,255,255,0.14);',
      '    box-shadow: 0 16px 42px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.12);',
      '  }',
      '  body.has-ps-landscape .psd-grabber { display: none; }',
      '  body.has-ps-landscape .psd-label-row { display: flex; align-items: center; justify-content: space-between; padding: 0 2px; }',
      '  body.has-ps-landscape .psd-label { font-size: 9px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(60,60,67,0.52); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-label { color: rgba(235,235,245,0.48); }',
      '  body.has-ps-landscape .psd-ws-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 9.5px; font-weight: 700; color: rgba(60,60,67,0.58); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-ws-badge { color: rgba(235,235,245,0.56); }',
      '  body.has-ps-landscape .psd-ws-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(142,142,147,0.55); display: block; }',
      '  body.has-ps-landscape .psd-ws-badge.is-live .psd-ws-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.75); }',
      '  body.has-ps-landscape .psd-ws-badge.is-live { color: #248A3D; }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-ws-badge.is-live { color: #30D158; }',
      '  body.has-ps-landscape .psd-ws-badge.is-standby .psd-ws-dot { background: #FF9F0A; box-shadow: 0 0 6px rgba(255,159,10,0.75); }',
      '  body.has-ps-landscape .psd-ws-badge.is-standby { color: #B25E00; }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-ws-badge.is-standby { color: #FFD60A; }',
      '  body.has-ps-landscape .psd-btn {',
      '    border: 0.5px solid rgba(255,255,255,0.78);',
      '    background: rgba(255,255,255,0.62); color: #1C1C1E;',
      '    border-radius: 13px; font-weight: 600; font-size: 12px;',
      '    display: flex; align-items: center; justify-content: center; gap: 5px;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.78);',
      '    cursor: pointer; -webkit-tap-highlight-color: transparent;',
      '    transition: transform 0.12s ease, background 0.18s ease, color 0.18s ease;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-btn {',
      '    background: rgba(255,255,255,0.08); color: #F5F5F7;',
      '    border-color: rgba(255,255,255,0.10); box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);',
      '  }',
      '  body.has-ps-landscape .psd-btn:active { transform: scale(0.95); }',
      '  body.has-ps-landscape .psd-motor-row { display: grid; grid-template-columns: 40px 1fr 40px; gap: 6px; }',
      '  body.has-ps-landscape .psd-motor-mid { height: 36px; padding: 0 10px; font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '  body.has-ps-landscape .psd-motor-nav { height: 36px; font-size: 20px; font-weight: 500; padding: 0; color: rgba(28,28,30,0.72); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-motor-nav { color: rgba(245,245,247,0.76); }',
      '  body.has-ps-landscape .psd-sliders { display: grid; grid-template-columns: 1fr; gap: 7px; }',
      '  body.has-ps-landscape .psd-sbox {',
      '    background: rgba(255,255,255,0.58); border: 0.5px solid rgba(255,255,255,0.74);',
      '    border-radius: 13px; padding: 6px 9px 7px;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.74);',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-sbox {',
      '    background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.10); box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);',
      '  }',
      '  body.has-ps-landscape .psd-shead { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; margin-bottom: 4px; }',
      '  body.has-ps-landscape .psd-sname { font-size: 10px; font-weight: 600; color: rgba(60,60,67,0.62); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-sname { color: rgba(235,235,245,0.58); }',
      '  body.has-ps-landscape .psd-sval { font-size: 11px; font-weight: 700; color: #4A1120; white-space: nowrap; }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-sval { color: #2A2A2E; }',
      '  body.has-ps-landscape .psd-srow { display: grid; grid-template-columns: 28px 1fr 28px; align-items: center; gap: 6px; }',
      '  body.has-ps-landscape .psd-nudge {',
      '    width: 28px; height: 28px; border-radius: 999px; border: 0.5px solid rgba(0,0,0,0.06);',
      '    background: rgba(120,120,128,0.12); color: inherit; font-size: 15px; font-weight: 600;',
      '    display: grid; place-items: center; padding: 0; cursor: pointer;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-nudge { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.08); }',
      '  body.has-ps-landscape .psd-nudge:active { transform: scale(0.90); }',
      '  body.has-ps-landscape .psd-range { width: 100%; margin: 0; accent-color: #4A1120; height: 22px; }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-range { accent-color: #2A2A2E; }',
      '  body.has-ps-landscape .psd-tenors {',
      '    display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px;',
      '    padding: 3px; border-radius: 13px; background: rgba(118,118,128,0.12);',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-tenors { background: rgba(118,118,128,0.22); }',
      '  body.has-ps-landscape .psd-tenor {',
      '    height: 33px; border-radius: 10px; border: none; background: transparent;',
      '    color: #1C1C1E; font-weight: 700; font-size: 12px; line-height: 1.05;',
      '    display: flex; flex-direction: column; align-items: center; justify-content: center;',
      '    cursor: pointer; padding: 0; transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-tenor { color: rgba(245,245,247,0.88); }',
      '  body.has-ps-landscape .psd-tenor span { font-size: 8px; font-weight: 500; opacity: 0.62; }',
      '  body.has-ps-landscape .psd-tenor.is-active { background: #FFFFFF; color: #4A1120; box-shadow: 0 2px 8px rgba(0,0,0,0.10), 0 0.5px 1px rgba(0,0,0,0.06); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-tenor.is-active { background: rgba(255,255,255,0.18); color: #2A2A2E; box-shadow: 0 2px 8px rgba(0,0,0,0.35), inset 0 0.5px 0 rgba(255,255,255,0.16); }',
      '  body.has-ps-landscape .psd-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }',
      '  body.has-ps-landscape .psd-act { height: 36px; font-size: 12px; font-weight: 600; }',
      '  body.has-ps-landscape .psd-act.is-promo-active { background: rgba(74,17,32,0.18); color: #4A1120; border-color: rgba(74,17,32,0.34); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-act.is-promo-active { background: rgba(74,17,32,0.26); color: #EAEAEF; border-color: rgba(180,180,188,0.38); }',
      '  body.has-ps-landscape .psd-act.is-promo-muted { opacity: 0.58; }',
      '  body.has-ps-landscape .psd-act.is-mic-active { background: rgba(74,17,32,0.20); color: #4A1120; border-color: rgba(74,17,32,0.38); }',
      '  body.has-ps-landscape .psd-quick { display: grid; grid-template-columns: 1fr 1.25fr 1fr; gap: 6px; }',
      '  body.has-ps-landscape .psd-qbtn {',
      '    height: 34px; border-radius: 12px; border: 0.5px solid rgba(0,0,0,0.06);',
      '    background: rgba(120,120,128,0.11); color: rgba(28,28,30,0.78);',
      '    font-size: clamp(10px, 1.4vw, 11px); font-weight: 600; padding: 0 4px;',
      '    display: flex; align-items: center; justify-content: center; gap: 4px;',
      '    cursor: pointer; white-space: nowrap; transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-qbtn { background: rgba(255,255,255,0.08); color: rgba(235,235,245,0.78); border-color: rgba(255,255,255,0.09); }',
      '  body.has-ps-landscape .psd-dot { width: 7px; height: 7px; border-radius: 50%; background: rgba(142,142,147,0.48); flex-shrink: 0; transition: transform 0.16s ease, opacity 0.16s ease, background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease; }',
      '  body.has-ps-landscape .psd-qbtn.is-on { background: rgba(255,255,255,0.84); color: #1C1C1E; box-shadow: 0 2px 6px rgba(0,0,0,0.05); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-qbtn.is-on { background: rgba(255,255,255,0.18); color: #FFF; }',
      '  body.has-ps-landscape .psd-qbtn.is-on .psd-dot { background: #30D158; box-shadow: 0 0 7px rgba(48,209,88,0.7); }',
      '  body.has-ps-landscape .psd-qbtn.is-afk { background: rgba(255,159,10,0.16); color: #A64B00; border-color: rgba(255,159,10,0.32); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-qbtn.is-afk { background: rgba(255,159,10,0.22); color: #FFD60A; }',
      '  body.has-ps-landscape .psd-qbtn.is-afk .psd-dot { background: #FF9F0A; box-shadow: 0 0 7px rgba(255,159,10,0.75); }',
      '  body.has-ps-landscape .psd-qbtn.is-gear { background: rgba(20,20,22,0.06); color: #1C1C1E; border-color: rgba(20,20,22,0.14); }',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-qbtn.is-gear { background: rgba(255,255,255,0.10); color: #F4F4F6; border-color: rgba(255,255,255,0.18); }',
      '  /* Settings sheet & Picker di sisi kanan pada mode Landscape */',
      '  body.has-ps-landscape.has-picker-open #' + DECK_ID + ',',
      '  body.has-ps-landscape.has-settings-open #' + DECK_ID + ' { opacity: 0; pointer-events: none; transform: translateX(18px); }',
      '  body.has-ps-landscape #' + SHEET_ID + ' {',
      '    position: fixed; top: 8px; bottom: 8px;',
      '    right: var(--psd-pad-r, max(54px, calc(env(safe-area-inset-right) + 12px))); left: auto;',
      '    width: var(--psd-deck-w, clamp(276px, 37vw, 355px)); max-height: calc(100dvh - 16px);',
      '    z-index: 2147483646; display: flex; flex-direction: column;',
      '    border-radius: 22px; overflow: hidden;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(232,232,236,0.88) 100%);',
      '    backdrop-filter: blur(14px) saturate(145%); -webkit-backdrop-filter: blur(14px) saturate(145%);',
      '    border: 0.5px solid rgba(255,255,255,0.88);',
      '    box-shadow: 0 18px 48px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.95);',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif;',
      '    opacity: 0; pointer-events: none; transform: translateX(24px) scale(0.98);',
      '    transition: opacity 0.24s ease, transform 0.34s cubic-bezier(0.32, 0.72, 0, 1);',
      '  }',
      '  html[data-theme="dark"] body.has-ps-landscape #' + SHEET_ID + ' {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.92) 0%, rgba(11,11,13,0.94) 100%);',
      '    border-color: rgba(255,255,255,0.14);',
      '    box-shadow: 0 20px 52px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.12);',
      '  }',
      '  body.has-ps-landscape.has-settings-open #' + SHEET_ID + ' { opacity: 1; pointer-events: auto; transform: translate3d(0, 0, 0) scale(1); }',
      '  body.has-ps-landscape .pss-head { display: flex; align-items: center; justify-content: space-between; padding: 11px 14px 9px; border-bottom: 0.5px solid rgba(60,60,67,0.12); flex-shrink: 0; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-head { border-bottom-color: rgba(235,235,245,0.12); }',
      '  body.has-ps-landscape .pss-title { font-size: 13.5px; font-weight: 700; color: #1C1C1E; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-title { color: #F5F5F7; }',
      '  body.has-ps-landscape .pss-close { border: none; border-radius: 999px; padding: 5px 12px; background: rgba(120,120,128,0.14); color: #1C1C1E; font-size: 12px; font-weight: 600; cursor: pointer; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-close { background: rgba(255,255,255,0.14); color: #F5F5F7; }',
      '  body.has-ps-landscape .pss-list { overflow-y: auto; padding: 8px 11px 12px; display: flex; flex-direction: column; gap: 6px; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; }',
      '  body.has-ps-landscape .pss-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 11px; border-radius: 13px; background: rgba(255,255,255,0.68); border: 0.5px solid rgba(255,255,255,0.78); }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-row { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.08); }',
      '  body.has-ps-landscape .pss-info { min-width: 0; }',
      '  body.has-ps-landscape .pss-name { font-size: 12px; font-weight: 600; color: #1C1C1E; line-height: 1.2; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-name { color: #F5F5F7; }',
      '  body.has-ps-landscape .pss-desc { font-size: 10px; color: rgba(60,60,67,0.62); margin-top: 2px; line-height: 1.25; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-desc { color: rgba(235,235,245,0.56); }',
      '  body.has-ps-landscape .ios-sw { position: relative; width: 42px; height: 25px; border-radius: 999px; border: none; background: rgba(120,120,128,0.28); cursor: pointer; flex-shrink: 0; transition: background 0.24s cubic-bezier(0.32, 0.72, 0, 1); padding: 0; }',
      '  body.has-ps-landscape .ios-sw::after { content: ""; position: absolute; top: 2px; left: 2px; width: 21px; height: 21px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 2px 5px rgba(0,0,0,0.22); transition: transform 0.26s cubic-bezier(0.32, 0.72, 0, 1); }',
      '  body.has-ps-landscape .ios-sw.is-on { background: #34C759; }',
      '  body.has-ps-landscape .ios-sw.is-on::after { transform: translateX(17px); }',
      '  body.has-ps-landscape .ios-sw.is-afk.is-on { background: #FF9F0A; }',
      '  body.has-ps-landscape .pss-action-btn { border: 0.5px solid rgba(74,17,32,0.22); border-radius: 10px; padding: 6px 11px; flex-shrink: 0; background: rgba(74,17,32,0.10); color: #4A1120; font-size: 11px; font-weight: 700; cursor: pointer; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-action-btn { background: #4A1120; color: #FFFFFF; border-color: #631B2E; }',
      '  body.has-ps-landscape .pss-stats { padding: 7px 11px; border-radius: 11px; background: rgba(74,17,32,0.08); border: 0.5px solid rgba(74,17,32,0.18); font-size: 10.5px; font-weight: 600; color: #4A1120; line-height: 1.35; }',
      '  html[data-theme="dark"] body.has-ps-landscape .pss-stats { background: rgba(74,17,32,0.38); color: #F4F4F6; border-color: #631B2E; }',
      '  /* Picker motor tampil di sisi kanan supaya visual kiri tetap kelihatan */',
      '  body.has-ps-landscape .backdrop { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1) !important; }',
      '  body.has-ps-landscape .backdrop.is-open { background: rgba(0,0,0,0.14) !important; pointer-events: auto !important; }',
      '  body.has-ps-landscape .sheet {',
      '    top: 8px !important; bottom: 8px !important;',
      '    right: var(--psd-pad-r, max(54px, calc(env(safe-area-inset-right) + 12px))) !important; left: auto !important;',
      '    width: var(--psd-deck-w, clamp(276px, 37vw, 355px)) !important; max-width: var(--psd-deck-w, clamp(276px, 37vw, 355px)) !important;',
      '    max-height: calc(100dvh - 16px) !important; height: calc(100dvh - 16px) !important;',
      '    border-radius: 22px !important;',
      '    background: rgba(255, 255, 255, 0.88) !important;',
      '    backdrop-filter: blur(12px) saturate(140%) !important; -webkit-backdrop-filter: blur(12px) saturate(140%) !important;',
      '    box-shadow: 0 16px 44px rgba(0,0,0,0.18) !important;',
      '    transform: translate3d(calc(100% + 60px), 0, 0) !important; opacity: 0 !important;',
      '    will-change: transform, opacity;',
      '    transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1) !important;',
      '  }',
      '  body.has-ps-landscape .sheet.is-open { transform: translate3d(0, 0, 0) !important; opacity: 1 !important; }',
      '  html[data-theme="dark"] body.has-ps-landscape .sheet { background: rgba(24, 24, 28, 0.90) !important; }',
      '  /* v99: Tabular numbers & Modal Rincian serasi di panel kanan agar visual kiri tetap tampil penuh */',
      '  body.has-ps-landscape #resultValue, body.has-ps-landscape .result-meta-value, body.has-ps-landscape .card-value, body.has-ps-landscape .psd-sval, body.has-ps-landscape .popup-cicilan { font-variant-numeric: tabular-nums; }',
      '  body.has-ps-landscape .live-popup-modal {',
      '    background: rgba(0, 0, 0, 0.22) !important;',
      '    backdrop-filter: none !important; -webkit-backdrop-filter: none !important;',
      '    padding: 0 !important;',
      '    align-items: stretch !important; justify-content: flex-start !important;',
      '  }',
      '  body.has-ps-landscape .live-popup-content {',
      '    position: fixed !important;',
      '    top: 8px !important; bottom: 8px !important;',
      '    left: var(--psd-pad-l, max(54px, calc(env(safe-area-inset-left) + 12px))) !important;',
      '    right: auto !important;',
      '    width: calc(100vw - var(--psd-deck-w, clamp(276px, 37vw, 355px)) - var(--psd-pad-l, 54px) - var(--psd-pad-r, 54px) - 16px) !important;',
      '    max-width: 460px !important;',
      '    max-height: calc(100dvh - 16px) !important;',
      '    padding: 10px 14px 10px !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 22px !important;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(235,235,239,0.94) 100%) !important;',
      '    backdrop-filter: blur(14px) saturate(145%) !important; -webkit-backdrop-filter: blur(14px) saturate(145%) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.88) !important;',
      '    box-shadow: 0 18px 46px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.95) !important;',
      '    transform: translate3d(-24px, 0, 0) scale(0.98) !important;',
      '    transition: transform 0.30s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease !important;',
      '    overflow-y: auto !important;',
      '  }',
      '  body.has-ps-landscape .live-popup-modal.show .live-popup-content { transform: translate3d(0, 0, 0) scale(1) !important; }',
      '  html[data-theme="dark"] body.has-ps-landscape .live-popup-content {',
      '    background: linear-gradient(180deg, rgba(20,20,22,0.92) 0%, rgba(11,11,13,0.94) 100%) !important;',
      '    border-color: rgba(255,255,255,0.14) !important;',
      '  }',
      '  body.has-ps-landscape .live-popup-content .popup-grid { display: flex !important; flex-direction: column !important; gap: 5px !important; align-items: stretch !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-brand { font-size: 9px !important; letter-spacing: 0.08em !important; margin-bottom: 1px !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-motor { font-size: 14px !important; margin-bottom: 2px !important; line-height: 1.2 !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-cicilan { font-size: 19px !important; padding: 5px 8px !important; margin: 1px 0 2px !important; border-radius: 11px !important; line-height: 1.15 !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-row { padding: 3px 0 !important; font-size: 11px !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-syarat-box { padding: 6px 9px !important; border-radius: 11px !important; font-size: 10px !important; line-height: 1.28 !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-wa { margin-top: 4px !important; padding: 6px 8px !important; border-radius: 10px !important; font-size: 10.5px !important; }',
      '  body.has-ps-landscape .live-popup-content .popup-close { top: 8px !important; right: 8px !important; width: 24px !important; height: 24px !important; font-size: 12px !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function getMotorNames() {
    var d = window.DATA_MOTOR;
    if (!d) return [];
    if (Array.isArray(d)) return d.map(function (m) { return m.name || m.model || ''; }).filter(Boolean);
    return Object.keys(d);
  }

  function stepMotor(delta) {
    var names = getMotorNames();
    if (!names.length) return;
    var curEl = document.getElementById('motorName');
    var cur = curEl ? (curEl.textContent || '').trim() : '';
    var idx = names.indexOf(cur);
    if (idx === -1) idx = 0;
    var target = names[(idx + delta + names.length) % names.length];

    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      try { window.HondaSoundFX.play('chip'); } catch (e) {}
    }

    if (typeof window.HondaSelectMotor === 'function' && window.HondaSelectMotor(target)) {
      syncFromReal();
      return;
    }
    var items = document.querySelectorAll('#motorList .motor-item');
    for (var i = 0; i < items.length; i++) {
      if ((items[i].textContent || '').indexOf(target) !== -1) { items[i].click(); return; }
    }
  }

  function setSettingsOpen(open) { if (window.__hideSliderLoupe) window.__hideSliderLoupe();
    document.body.classList.toggle('has-settings-open', !!open);
    if (open) syncUtils();
  }

  function buildUI() {
    if (deckEl) return;
    injectStyles();

    // 1. Deck Kontrol Utama Ringkas
    deckEl = document.createElement('div');
    deckEl.id = DECK_ID;
    deckEl.setAttribute('aria-label', 'Area Kontrol Host');
    deckEl.innerHTML = [
      '<div class="psd-grabber"></div>',
      '<div class="psd-label-row">' +
      '  <span class="psd-label">Area Kontrol Host</span>' +
      '  <div class="psd-page-tabs" role="tablist">' +
      '    <button type="button" class="psd-ptab is-on" data-page="0" role="tab">Kontrol</button>' +
      '    <button type="button" class="psd-ptab" data-page="1" role="tab">Komen<span class="psd-ptab-badge" id="psdInboxCnt">0</span></button>' +
      '  </div>' +
      '  <span class="psd-status-pair">' +
      '    <button type="button" id="psdFlamePromoBtn" role="button" aria-pressed="false" aria-label="Mode Eksklusif" title="Aktifkan/Nonaktifkan Potongan Resmi">' +
      '      <svg class="psd-fp-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.7 1.8c.4-.4 1.1-.1 1.1.5.1 2.2 1.1 3.9 2.6 5.4 1.9 1.9 3.6 4.1 3.6 7.1 0 4.4-3.6 7.9-8 7.9s-8-3.5-8-7.9c0-2.6 1.3-4.9 3.1-6.5.4-.4 1.1-.1 1.1.5 0 1.2.5 2.2 1.3 2.8-.2-2.9.9-6.6 3.2-9.8zm-.7 12.1c-.4 1.1-1.3 1.9-2.2 2.5-.5.3-.8.9-.8 1.5 0 1.5 1.3 2.6 2.9 2.6 1.7 0 3.1-1.3 3.1-3 0-1.6-1-3.1-2.3-4-.3-.2-.6 0-.7.4z"/></svg>' +
      '      <span class="psd-fp-dot" aria-hidden="true"></span>' +
      '    </button>' +
      '    <span class="psd-tts-badge" id="psdTtsBadge" title="Status Suara"><span class="psd-tts-dot"></span><span id="psdTtsTxt">Klip Lokal</span></span>' +
      '    <span class="psd-ws-badge" id="psdWsBadge" title="Status Live"><span class="psd-ws-dot"></span><span id="psdWsTxt">Live Offline</span></span>' +
      '  </span>' +
      '</div>',
      '<div class="psd-slides-vp" id="psdSlidesVp">',
      '  <div class="psd-slides-track" id="psdSlidesTrack">',
      '    <div class="psd-slide psd-slide-ctrl">',
      '<div class="psd-motor-row">',
      '  <button type="button" class="psd-btn psd-motor-nav" id="psdPrevMotor" aria-label="Motor sebelumnya">‹</button>',
      '  <button type="button" class="psd-btn psd-motor-mid" id="psdOpenPicker">Ganti Motor</button>',
      '  <button type="button" class="psd-btn psd-motor-nav" id="psdNextMotor" aria-label="Motor berikutnya">›</button>',
      '</div>',
      '<div class="psd-sliders">',
      '  <div class="psd-sbox">',
      '    <div class="psd-shead"><span class="psd-sname">DP</span><span class="psd-sval" id="psdDpVal">—</span></div>',
      '    <div class="psd-srow">',
      '      <button type="button" class="psd-nudge" id="psdDpMinus" aria-label="Kurangi DP">−</button>',
      '      <input type="range" class="psd-range" id="psdDpRange" min="0" max="100" value="0" step="1">',
      '      <button type="button" class="psd-nudge" id="psdDpPlus" aria-label="Tambah DP">+</button>',
      '    </div>',
      '  </div>',
      '  <div class="psd-sbox">',
      '    <div class="psd-shead"><span class="psd-sname">Cicilan</span><span class="psd-sval" id="psdCicilVal">—</span></div>',
      '    <div class="psd-srow">',
      '      <button type="button" class="psd-nudge" id="psdCicilMinus" aria-label="Kurangi cicilan">−</button>',
      '      <input type="range" class="psd-range" id="psdCicilRange" min="0" max="100" value="0" step="1">',
      '      <button type="button" class="psd-nudge" id="psdCicilPlus" aria-label="Tambah cicilan">+</button>',
      '    </div>',
      '  </div>',
      '</div>',
      '<div class="psd-tenors" id="psdTenors"></div>',
      '<div class="psd-actions psd-actions-3">',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnSuara"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg><span>Mic</span></button>',
      '  <button type="button" class="psd-btn psd-qbtn" id="psdQuickAfk" aria-label="AFK" title="Mode AFK"><span class="psd-dot"></span><span>AFK</span></button>',
      '  <button type="button" class="psd-btn psd-qbtn is-gear" id="psdOpenSettings" aria-label="Pengaturan" title="Pengaturan"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Atur</span></button>',
      '</div>',
      '    </div>',
      '    <div class="psd-slide psd-slide-inbox">',
      '      <div class="psd-slide-inbox-inner" id="psdInboxWrap">',
      '        <div class="psd-inbox-drawer" id="psdInboxDrawer">',
      '          <div class="psd-inbox-tools">',
      '            <div class="psd-inbox-tabs">',
      '              <button type="button" class="psd-itab is-on" data-filter="all">Semua</button>',
      '              <button type="button" class="psd-itab" data-filter="unread">Belum dicek</button>',
      '            </div>',
      '            <div style="display:flex;align-items:center;gap:5px;">',
      '              <button type="button" class="psd-qmode-btn" id="psdQueueModeBtn" title="Mode Auto atau Antri">Auto</button>',
      '              <button type="button" class="psd-iread-all" id="psdInboxReadAll">Bersihkan</button>',
      '            </div>',
      '          </div>',
      '          <div class="psd-inbox-list" id="psdInboxList"></div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(deckEl);

    // 2. Sheet Pengaturan Fitur (iOS Toggle Switches)
    sheetEl = document.createElement('div');
    sheetEl.id = SHEET_ID;
    sheetEl.setAttribute('aria-label', 'Pengaturan Fitur');
    sheetEl.innerHTML = [
      '<div class="pss-head">',
      '  <span class="pss-title">Pengaturan Fitur</span>',
      '  <button type="button" class="pss-close" id="pssCloseBtn">Selesai</button>',
      '</div>',
      '<div class="pss-list">',
      '  <div class="pss-stats" id="pssStatsBox">Sesi ini: 0 komentar · Belum ada motor ditanya</div>',
      '  <div class="pss-row">',
      '    <div class="pss-info"><div class="pss-name">Suara AFK</div><div class="pss-desc">Putar 32 klip suara Zephyr (mati = mode diam/teks)</div></div>',
      '    <button type="button" class="ios-sw" id="swSuaraAfk" aria-label="Toggle Suara AFK"></button>',
      '  </div>',
      '  <div class="pss-row">',
      '    <div class="pss-info"><div class="pss-name">Auto Ganti Motor</div><div class="pss-desc">Ganti unit otomatis saat komentar lagi sepi</div></div>',
      '    <button type="button" class="ios-sw" id="swAutoShowcase" aria-label="Toggle Auto Ganti Motor"></button>',
      '  </div>',
      '  <div class="pss-row" id="themeStyleRow">',
      '    <div class="pss-info"><div class="pss-name">Tema Tampilan</div><div class="pss-desc">Pilih Glass (kaca buram) atau Emboss (timbul abu-abu)</div></div>',
      '    <div class="pss-seg" role="group" aria-label="Tema Tampilan">' +
      '      <button type="button" class="pss-seg-btn is-on" data-uistyle="glass">Glass</button>' +
      '      <button type="button" class="pss-seg-btn" data-uistyle="emboss">Emboss</button>' +
      '    </div>',
      '  </div>',
      '  <div class="pss-row" id="lgToggleRow">',
      '    <div class="pss-info"><div class="pss-name">Mode Liquid Glass</div><div class="pss-desc">Kaca bening optik (hanya aktif di tema Glass)</div></div>',
      '    <button type="button" class="ios-sw" id="swLiquidGlass" aria-label="Toggle Mode Liquid Glass"></button>',
      '  </div>',
      '  <div class="pss-lg-panel" id="lgControlsPanel">',
      '    <div class="pss-lg-row">',
      '      <div class="pss-lg-head"><span>Intensitas Glass &amp; Refraksi</span><span class="pss-lg-val" id="lgIntVal">55%</span></div>',
      '      <input type="range" class="pss-lg-range" id="lgIntRange" min="0" max="100" step="1" value="55">',
      '    </div>',
      '    <div class="pss-lg-row">',
      '      <div class="pss-lg-head"><span>Blur Lensa</span><span class="pss-lg-val" id="lgBlurVal">8px</span></div>',
      '      <input type="range" class="pss-lg-range" id="lgBlurRange" min="0" max="20" step="1" value="8">',
      '    </div>',
      '    <div class="pss-lg-foot"><span>Smoked Crystal · Tanpa gradasi</span><button type="button" class="pss-lg-reset" id="lgResetBtn">Reset</button></div>',
      '  </div>',
      '  <div class="pss-row">',
      '    <div class="pss-info"><div class="pss-name">Efek Suara (SFX)</div><div class="pss-desc">Bunyi klik tombol &amp; notifikasi komentar masuk</div></div>',
      '    <button type="button" class="ios-sw" id="swSfx" aria-label="Toggle SFX"></button>',
      '  </div>',
      '  <div class="pss-row" id="darkModeRow">',
      '    <div class="pss-info"><div class="pss-name">Mode Gelap</div><div class="pss-desc">Ubah tampilan layar terang atau gelap</div></div>',
      '    <button type="button" class="ios-sw" id="swDark" aria-label="Toggle Mode Gelap"></button>',
      '  </div>',
      '  <div class="pss-row" style="flex-direction:column;align-items:stretch;gap:8px;">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
      '      <div class="pss-info"><div class="pss-name">Backsound Musik Lokal</div><div class="pss-desc" id="bgmTrackName">Belum ada lagu · pilih MP3 dari HP</div></div>',
      '      <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">',
      '        <button type="button" class="pss-action-btn" id="bgmPickBtn">Pilih</button>',
      '        <button type="button" class="pss-action-btn" id="bgmToggleBtn" style="display:none;background:#4A1120;color:#FFFFFF;">Jeda</button>',
      '      </div>',
      '    </div>',
      '    <div class="pss-lg-row" style="margin-bottom:0;">',
      '      <div class="pss-lg-head"><span>Volume Backsound (Internal Live)</span><span class="pss-lg-val" id="bgmVolVal">15%</span></div>',
      '      <input type="range" class="pss-lg-range" id="bgmVolRange" min="0" max="30" step="1" value="15">',
      '    </div>',
      '    <input type="file" id="bgmFileInput" accept="audio/*" multiple style="display:none;">',
      '  </div>',
      '  <div class="pss-row">',
      '    <div class="pss-info"><div class="pss-name">Pita Komen Non-Motor</div><div class="pss-desc">Teks berjalan di atas panel (tersaring spam/link)</div></div>',
      '    <button type="button" class="pss-action-btn" id="nmTickerToggle">Aktif</button>',
      '  </div>',
      '  <div class="pss-row">',
      '    <div class="pss-info"><div class="pss-name">Log Sistem</div><div class="pss-desc">Cek riwayat komentar, diagnosa suara &amp; error</div></div>',
      '    <button type="button" class="pss-action-btn" id="btnOpenLog">Buka</button>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(sheetEl);

    bindEvents();

    // v207 Ultra-light Local MP3 Backsound Player (0 KB repo bloat, true digital volume for TikTok internal audio!)
    (function initLocalBgm() {
      var pickBtn = sheetEl.querySelector('#bgmPickBtn');
      var toggleBtn = sheetEl.querySelector('#bgmToggleBtn');
      var fileInp = sheetEl.querySelector('#bgmFileInput');
      var nameEl = sheetEl.querySelector('#bgmTrackName');
      var volRange = sheetEl.querySelector('#bgmVolRange');
      var volVal = sheetEl.querySelector('#bgmVolVal');
      if (!pickBtn || !fileInp || !volRange) return;

      var audio = new Audio();
      audio.preload = 'metadata';
      var files = [];
      var urls = [];
      var idx = 0;
      var savedVol = 15;
      try {
        var sv = Number(localStorage.getItem('hondaBgmVol'));
        if (isFinite(sv) && sv >= 0) savedVol = Math.min(30, Math.round(sv));
      } catch (e) {}
      volRange.value = String(savedVol);
      if (volVal) volVal.textContent = savedVol + '%';
      audio.volume = savedVol / 100;

      function updateTrackLabel() {
        if (!nameEl) return;
        if (!files.length) {
          nameEl.textContent = 'Belum ada lagu · pilih MP3 dari HP';
          return;
        }
        var f = files[idx] || files[0];
        var label = (f && f.name) ? f.name.replace(/\.(mp3|m4a|wav|ogg|aac)$/i, '') : 'Lagu lokal';
        if (files.length > 1) label += ' (' + (idx + 1) + '/' + files.length + ')';
        nameEl.textContent = label;
      }

      function playAt(i) {
        if (!urls.length) return;
        idx = ((i % urls.length) + urls.length) % urls.length;
        audio.src = urls[idx];
        audio.volume = (Number(volRange.value) || 0) / 100;
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
        if (toggleBtn) { toggleBtn.style.display = 'inline-block'; toggleBtn.textContent = 'Jeda'; }
        updateTrackLabel();
      }

      audio.addEventListener('ended', function () {
        if (urls.length > 0) playAt(idx + 1);
      });

      pickBtn.addEventListener('click', function () {
        fileInp.value = '';
        fileInp.click();
      });

      fileInp.addEventListener('change', function () {
        var chosen = Array.prototype.slice.call(fileInp.files || []);
        if (!chosen.length) return;
        urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
        files = chosen;
        urls = chosen.map(function (f) { return URL.createObjectURL(f); });
        playAt(0);
      });

      if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
          if (!urls.length) return;
          if (audio.paused) {
            var p = audio.play();
            if (p && p.catch) p.catch(function () {});
            toggleBtn.textContent = 'Jeda';
          } else {
            audio.pause();
            toggleBtn.textContent = 'Putar';
          }
        });
      }

      volRange.addEventListener('input', function () {
        var v = Math.max(0, Math.min(30, Math.round(Number(volRange.value) || 0)));
        audio.volume = v / 100;
        if (volVal) volVal.textContent = v + '%';
        try { localStorage.setItem('hondaBgmVol', String(v)); } catch (e) {}
      });
    })();
  }

  function toggleAutoKomen() {
    var s = document.getElementById('honda-auto-sim-btn');
    if (s) s.click();
    syncUtils();
  }
  function toggleAfk() {
    if (window.HondaAfkMode) {
      if (window.HondaAfkMode.unlockAudio) window.HondaAfkMode.unlockAudio();
      window.HondaAfkMode.toggle();
    }
    syncUtils();
  }

  function bindEvents() {
    deckEl.querySelector('#psdOpenPicker').addEventListener('click', function () { if (window.__hideSliderLoupe) window.__hideSliderLoupe();
      var o = document.getElementById('openPicker');
      if (o) o.click();
    });
    deckEl.querySelector('#psdPrevMotor').addEventListener('click', function () { stepMotor(-1); });
    deckEl.querySelector('#psdNextMotor').addEventListener('click', function () { stepMotor(1); });

    function wireSlider(deckRangeId, realSliderId, minusId, plusId) {
      var dr = deckEl.querySelector('#' + deckRangeId);
      function pushVal(val) {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        dpSyncing = true;
        real.value = String(val);
        real.dispatchEvent(new Event('input', { bubbles: true }));
        real.dispatchEvent(new Event('change', { bubbles: true }));
        dpSyncing = false;
        syncFromReal();
      }
      var _flowT = null;
      dr.addEventListener('input', function () {
        dr.classList.add('is-flowing');
        if (_flowT) clearTimeout(_flowT);
        _flowT = setTimeout(function () { dr.classList.remove('is-flowing'); }, 220);
        pushVal(dr.value);
      });
      deckEl.querySelector('#' + minusId).addEventListener('click', function () {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        pushVal(Math.max(Number(real.min) || 0, Number(real.value) - (Number(real.step) || 1)));
      });
      deckEl.querySelector('#' + plusId).addEventListener('click', function () {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        pushVal(Math.min(Number(real.max) || 100, Number(real.value) + (Number(real.step) || 1)));
      });
    }
    wireSlider('psdDpRange', 'dpSlider', 'psdDpMinus', 'psdDpPlus');
    wireSlider('psdCicilRange', 'cicilanSlider', 'psdCicilMinus', 'psdCicilPlus');

    deckEl.querySelector('#psdTenors').addEventListener('click', function (e) {
      var btn = e.target.closest('.psd-tenor');
      if (!btn) return;
      var liveChip = document.querySelector('#tenorChips .tenor-chip[data-tenor="' + btn.dataset.tenor + '"]');
      if (liveChip) { liveChip.click(); setTimeout(syncFromReal, 30); }
    });

    (deckEl.querySelector('#psdBtnPromo') || {addEventListener:function(){}}).addEventListener('click', function () {
      var b = document.getElementById('promo-btn-float');
      if (b) { b.click(); setTimeout(syncActionsState, 50); }
    });
    (deckEl.querySelector('#psdBtnRincian') || {addEventListener:function(){}}).addEventListener('click', function () {
      var b = document.querySelector('[data-live-rincian="1"]');
      if (b) b.click();
    });
    deckEl.querySelector('#psdBtnSuara').addEventListener('click', function () {
      var b = document.getElementById('voice-btn-float');
      if (b) { b.click(); setTimeout(syncActionsState, 80); }
    });

    // Baris 5 Ringkas
    deckEl.querySelector('#psdQuickAfk').addEventListener('click', toggleAfk);
    (deckEl.querySelector('#psdQuickSim') || {addEventListener:function(){}}).addEventListener('click', toggleAutoKomen);
    deckEl.querySelector('#psdOpenSettings').addEventListener('click', function () { setSettingsOpen(true); });

    // Sheet Pengaturan
    sheetEl.querySelector('#pssCloseBtn').addEventListener('click', function () { setSettingsOpen(false); });
    (sheetEl.querySelector('#swAutoKomen') || {addEventListener:function(){}}).addEventListener('click', toggleAutoKomen);
    (sheetEl.querySelector('#swAfk') || {addEventListener:function(){}}).addEventListener('click', toggleAfk);
    sheetEl.querySelector('#swSuaraAfk').addEventListener('click', function () {
      if (window.HondaAfkMode) {
        if (window.HondaAfkMode.unlockAudio) window.HondaAfkMode.unlockAudio();
        window.HondaAfkMode.setTtsEnabled(!window.HondaAfkMode.isTtsEnabled());
      }
      syncUtils();
    });
    var DECK_BLUR_KEY = 'honda-deck-blur-v1';
    function applyDeckBlur(on) {
      var isOn = !!on;
      deckEl.classList.toggle('is-blurred', isOn);
      var bb = deckEl.querySelector('#psdBlurBtn');
      if (bb) {
        bb.classList.toggle('is-on', isOn);
        bb.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        bb.innerHTML = isOn
          ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>'
          : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      }
      var swb = sheetEl.querySelector('#swDeckBlur');
      if (swb) swb.classList.toggle('is-on', isOn);
      try { localStorage.setItem(DECK_BLUR_KEY, isOn ? '1' : '0'); } catch (e) {}
    }
    try { applyDeckBlur(localStorage.getItem(DECK_BLUR_KEY) === '1'); } catch (e) {}
    var flameBtnEl = deckEl.querySelector('#psdFlamePromoBtn');
    function syncFlameBtn(st) {
      if (!flameBtnEl) return;
      var s = st || (typeof window.__getHondaPromoState === 'function' ? window.__getHondaPromoState() : null);
      if (!s) { flameBtnEl.classList.remove('is-ready', 'is-active'); return; }
      flameBtnEl.classList.toggle('is-active', !!s.active);
      flameBtnEl.classList.toggle('is-ready', !!(s.eligible && !s.active));
      flameBtnEl.setAttribute('aria-pressed', s.active ? 'true' : 'false');
    }
    if (flameBtnEl) {
      flameBtnEl.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof window.__toggleHondaPromo === 'function') {
          var st = window.__toggleHondaPromo();
          syncFlameBtn(st);
        }
      });
      window.addEventListener('honda:promo-changed', function (ev) { syncFlameBtn(ev.detail); });
      setTimeout(function () { syncFlameBtn(); }, 250);
    }
    var blurBtnEl = deckEl.querySelector('#psdBlurBtn');
    if (blurBtnEl) {
      blurBtnEl.addEventListener('click', function (ev) {
        ev.stopPropagation();
        applyDeckBlur(!deckEl.classList.contains('is-blurred'));
      });
    }
    try { deckEl.classList.remove('is-blurred'); localStorage.removeItem('hondaDeckBlur'); } catch (e) {}
    var swDeckBlurEl = sheetEl.querySelector('#swDeckBlur');
    if (swDeckBlurEl) {
      swDeckBlurEl.addEventListener('click', function () {
        applyDeckBlur(!deckEl.classList.contains('is-blurred'));
      });
    }

    // =========================================================================
    // v239 FULL-AUDIT DUAL-THEME ENGINE
    //   • EMBOSS (Light = Crisp Neutral Cool Grey #E4E6EB, ZERO yellow/cream!)
    //   • EMBOSS (Dark  = Matte Charcoal Obsidian #1C1E22, 100% dark-aware!)
    //   • GLASS  (Clean iOS Frosted Glass, Light & Dark aware, zero overlap!)
    //   • LIQUID GLASS (Enhanced translucent optical rim & frost, zero milky glare!)
    //   • Zero backdrop-filter on Emboss • Zero transition:all • 84px locked #resultCard
    // =========================================================================
    function ensureThemeEngineV243() {
      var old = document.getElementById('honda-theme-engine-v238');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      var id = 'honda-theme-engine-v257';
      var st = document.getElementById(id);
      if (!st) {
        st = document.createElement('style');
        st.id = id;
        st.textContent = [
          /* =================================================================
             0. UNIVERSAL FIXES (ALL THEMES)
                - Fix double-nested pill on "Cek Cicilan Kamu Disini"
                - Prevent scrolled rows from bleeding behind .pss-head
                - Keep #resultCard height strictly 84px
             ================================================================= */
          'html body.has-ps-deck .header .brand-text,',
          'html body.has-ps-landscape .header .brand-text {',
          '  background: transparent !important; border: 0 !important; box-shadow: none !important;',
          '  padding: 0 !important; border-radius: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '}',
          'html body #' + SHEET_ID + ' .pss-head {',
          '  position: relative !important; z-index: 4 !important; border-top-left-radius: inherit; border-top-right-radius: inherit;',
          '}',
          'html body #' + SHEET_ID + ' .pss-list { position: relative !important; z-index: 1 !important; }',
          /* v241: Prevent button shadows from overlapping Kontrol/< />/Atur tabs & edges */
          'html body.has-ps-deck .psd-label-row { position: relative !important; z-index: 3 !important; }',
          'html body.has-ps-deck .psd-slides-vp { position: relative !important; z-index: 1 !important; }',
          'html body.has-ps-deck .psd-slide-ctrl { padding: 3px 3px 4px !important; }',

          /* =================================================================
             1. EMBOSS — SHARED TOP ZONE (Always Dark Obsidian Stage!)
                Applies to both Light & Dark Emboss so the showroom stays dual-tone
             ================================================================= */
          'html[data-ui-style="emboss"] body.has-ps-deck .header .brand-text > strong,',
          'html[data-ui-style="emboss"] body.has-ps-landscape .header .brand-text > strong {',
          '  background: #1C1E22 !important; color: #F4F5F7 !important;',
          '  border: 1px solid rgba(255,255,255,0.06) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 4px 4px 10px rgba(0,0,0,0.62), -3px -3px 8px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] #honda-dynamic-island-host {',
          '  background: #191B1F !important; border: 1px solid rgba(255,255,255,0.06) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: inset 3px 3px 7px rgba(0,0,0,0.72), inset -2px -2px 5px rgba(255,255,255,0.045) !important;',
          '}',
          'html[data-ui-style="emboss"] .hs-vchip {',
          '  background: #1B1D21 !important; border: 1px solid rgba(255,255,255,0.05) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 4px 4px 9px rgba(0,0,0,0.58), -2px -2px 6px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"] #hsStatusBadge,',
          'html[data-ui-style="emboss"] .hs-status-badge {',
          '  background: #1B1D21 !important; border: 1px solid rgba(255,255,255,0.07) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 5px 5px 12px rgba(0,0,0,0.62), -3px -3px 8px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] .hs-status-badge.is-ready { background: #16251C !important; border-color: rgba(48,209,88,0.28) !important; }',
          'html[data-ui-style="emboss"] .hs-status-badge.is-indent { background: #271F12 !important; border-color: rgba(255,159,10,0.32) !important; }',
          'html[data-ui-style="emboss"] #hsEdgePeek .hs-ep-bubble {',
          '  background: #1E2025 !important; color: #F4F5F7 !important; border: 1px solid rgba(255,255,255,0.06) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 6px 6px 14px rgba(0,0,0,0.64), -3px -3px 8px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] .hs-info-card {',
          '  background: #1C1E22 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  border: 1px solid rgba(255,255,255,0.06) !important;',
          '  box-shadow: 10px 10px 24px rgba(0,0,0,0.68), -5px -5px 14px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] .hs-ic-step,',
          'html[data-ui-style="emboss"] .hs-ic-pill,',
          'html[data-ui-style="emboss"] .hs-ic-bchip {',
          '  background: #15171A !important; border: 0 !important;',
          '  box-shadow: inset 3px 3px 6px rgba(0,0,0,0.68), inset -2px -2px 5px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard,',
          'html[data-ui-style="emboss"] body.has-ps-landscape #resultCard {',
          '  background: #1A1C20 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  border: 1px solid rgba(255,255,255,0.06) !important;',
          '  box-shadow: 9px 9px 22px rgba(0,0,0,0.66), -5px -5px 13px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard::after,',
          'html[data-ui-style="emboss"] body.has-ps-landscape #resultCard::after { opacity: 0 !important; }',
          'html[data-ui-style="emboss"] #resultCard .live-per-day {',
          '  background: #141518 !important; border: 0 !important;',
          '  box-shadow: inset 2.5px 2.5px 5px rgba(0,0,0,0.72), inset -2px -2px 4px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"] #liveModal .live-popup-content {',
          '  background: #1C1E22 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  border: 1px solid rgba(255,255,255,0.07) !important;',
          '  box-shadow: 12px 12px 30px rgba(0,0,0,0.76), -6px -6px 16px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"] #liveModal .popup-rows,',
          'html[data-ui-style="emboss"] #liveModal .popup-syarat-box {',
          '  background: #141619 !important; border: 0 !important;',
          '  box-shadow: inset 3px 3px 7px rgba(0,0,0,0.68), inset -2px -2px 5px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"] #liveModal .popup-close {',
          '  background: #23252A !important; border: 0 !important; color: #F4F5F7 !important;',
          '  box-shadow: 4px 4px 9px rgba(0,0,0,0.58), -2px -2px 6px rgba(255,255,255,0.045) !important;',
          '}',
          'html[data-ui-style="emboss"] #honda-ios-chat-toast {',
          '  background: #1E2025 !important; color: #F4F5F7 !important; border: 1px solid rgba(255,255,255,0.07) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 8px 8px 18px rgba(0,0,0,0.60), -4px -4px 12px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] #honda-ios-chat-toast .h-chat-msg { color: rgba(244,245,247,0.92) !important; }',
          'html[data-ui-style="emboss"] #honda-ios-chat-toast .h-chat-badge { background: #141619 !important; color: #F4F5F7 !important; box-shadow: inset 2px 2px 4px rgba(0,0,0,0.65) !important; }',

          /* =================================================================
             2A. EMBOSS LIGHT — CRISP NEUTRAL COOL GREY (#E4E6EB, ZERO cream!)
             ================================================================= */
          /* v240: Hide Liquid Glass controls completely while Emboss is active */
          'html[data-ui-style="emboss"] #lgToggleRow,',
          'html[data-ui-style="emboss"] #lgControlsPanel { display: none !important; }',
          /* v240: Dual-Tone Split — TOP STAGE stays Dark Obsidian, BOTTOM ZONE is Neutral Cool Grey #E4E6EB */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck {',
          '  background: linear-gradient(180deg, #0E0F12 0%, #141519 44%, #E4E6EB 44.5%, #E4E6EB 100%) !important;',
          '}',
          'html[data-ui-style="emboss"] body.has-ps-deck #openPicker {',
          '  background: transparent !important; color: #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"] .pss-lg-foot,',
          'html[data-ui-style="emboss"] .pss-lg-reset { display: none !important; }',
          /* v240: Fix dark-mode Liquid Glass footer & Reset button readability */
          'html[data-theme="dark"] .pss-lg-foot { color: rgba(235,235,245,0.68) !important; }',
          'html[data-theme="dark"] .pss-lg-reset { background: rgba(255,255,255,0.14) !important; color: #FFFFFF !important; }',
          /* v240: Clean monochrome neutral shadows (no colored halo bleed!) */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-action-btn {',
          '  background: #E4E6EB !important; border: 0 !important; color: #1C1C1E !important;',
          '  box-shadow: 2px 2px 5px rgba(15,20,30,0.10), -1.5px -1.5px 4px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-action-btn {',
          '  background: #22242A !important; border: 1px solid rgba(255,255,255,0.06) !important; color: #F4F5F7 !important;',
          '  box-shadow: 3px 3px 7px rgba(0,0,0,0.58), -2px -2px 5px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck #psdTickerBox,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-ticker,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .live-ios-dealer-strip,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck #iosDealerBar {',
          '  background: #E4E6EB !important; color: #1C1C1E !important; border: 0 !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 3px 3px 7px rgba(15,20,30,0.11), -2px -2px 5px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .live-ios-dealer-strip strong { color: #1C1C1E !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .live-ios-dealer-strip span { color: #54575F !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #honda-nm-ticker {',
          '  background: #D9DCE3 !important; border: 0 !important; color: #3A3D45 !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: inset 2px 2px 4px rgba(15,20,30,0.12), inset -1.5px -1.5px 3px rgba(255,255,255,0.65) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #honda-ps-deck {',
          '  background: #E4E6EB !important; border-top: 1px solid rgba(255,255,255,0.88) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 -8px 22px rgba(0,0,0,0.12) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-grabber {',
          '  background: #CFD3DC !important; box-shadow: inset 1.5px 1.5px 3px #B8BDC8, inset -1.5px -1.5px 3px #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-page-tabs,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-tenor-row,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-tenors,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-slide-inbox-inner {',
          '  background: #D9DCE3 !important; border: 0 !important;',
          '  box-shadow: inset 2px 2px 4px rgba(15,20,30,0.12), inset -1.5px -1.5px 3px rgba(255,255,255,0.65) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-ptab { color: #4A4D55 !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-ptab.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-tenor.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #psdFlamePromoBtn.is-active {',
          '  background: linear-gradient(145deg, #65172C 0%, #4A1120 100%) !important; color: #FFFFFF !important;',
          '  border: 0 !important;',
          '  box-shadow: 2px 3px 6px rgba(0,0,0,0.22), -2px -2px 4px #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #psdFlamePromoBtn {',
          '  background: #D9DCE3 !important; border: 0 !important; color: #54575F !important;',
          '  box-shadow: inset 2px 2px 4px rgba(15,20,30,0.12), inset -1.5px -1.5px 3px rgba(255,255,255,0.65) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #psdFlamePromoBtn.is-ready {',
          '  background: #E4E6EB !important; color: #6E182F !important;',
          '  box-shadow: 2px 2px 5px rgba(15,20,30,0.10), -1.5px -1.5px 4px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-motor-nav,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-motor-mid,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-sbox,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-scard,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qbtn,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-actions-3 > button,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-step,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-icard,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-icard-rincian,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-itab,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qmode-btn,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-iread-all {',
          '  background: #E4E6EB !important; border: 0 !important; color: #1C1C1E !important;',
          '  box-shadow: 2.5px 2.5px 6px rgba(15,20,30,0.11), -2px -2px 5px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-itab.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qmode-btn.is-on {',
          '  background: linear-gradient(145deg, #65172C 0%, #4A1120 100%) !important; color: #FFFFFF !important;',
          '  box-shadow: 2px 3px 6px rgba(0,0,0,0.22), -2px -2px 4px #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-inbox-tools {',
          '  background: #D9DCE3 !important; border-bottom: 0 !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-icard { margin: 5px 7px !important; border-radius: 12px !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-motor-nav:active,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-motor-mid:active,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qbtn:active,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-actions-3 > button:active,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-step:active {',
          '  box-shadow: inset 2px 2px 4px rgba(15,20,30,0.12), inset -1.5px -1.5px 3px rgba(255,255,255,0.65) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #dpSlider,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #cicilanSlider {',
          '  background: #D2D6DE !important;',
          '  box-shadow: inset 2px 2px 4px #B8BDC8, inset -2px -2px 4px #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #honda-slider-loupe {',
          '  background: #E4E6EB !important; border: 0 !important; color: #1C1C1E !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 7px 7px 16px rgba(0,0,0,0.16), -5px -5px 12px #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' {',
          '  background: #E4E6EB !important; border: 0 !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 -14px 36px rgba(0,0,0,0.20) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-head {',
          '  background: #E4E6EB !important; border-bottom: 1px solid #D1D5DE !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-title { color: #1C1C1E !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-name { color: #1C1C1E !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-desc { color: #54575F !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-row,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-stats {',
          '  background: #E4E6EB !important; border: 0 !important; border-radius: 14px !important; margin: 4px 0 !important;',
          '  box-shadow: 2.5px 2.5px 6px rgba(15,20,30,0.11), -2px -2px 5px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-seg {',
          '  background: #D9DCE3 !important; border: 0 !important;',
          '  box-shadow: inset 2px 2px 4px rgba(15,20,30,0.12), inset -1.5px -1.5px 3px rgba(255,255,255,0.65) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-seg-btn { color: #4A4D55 !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-seg-btn.is-on {',
          '  background: linear-gradient(145deg, #65172C 0%, #4A1120 100%) !important; color: #FFFFFF !important;',
          '  box-shadow: 2px 3px 6px rgba(0,0,0,0.22), -2px -2px 4px #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-close,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-act,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-pill-btn {',
          '  background: #E4E6EB !important; border: 0 !important; color: #1C1C1E !important;',
          '  box-shadow: 2px 2px 5px rgba(15,20,30,0.10), -1.5px -1.5px 4px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #sheet {',
          '  background: #E4E6EB !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 -14px 34px rgba(0,0,0,0.22) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #sheet .motor-item {',
          '  background: #E4E6EB !important; border: 0 !important; border-radius: 14px !important; margin: 6px 0 !important;',
          '  box-shadow: 2.5px 2.5px 6px rgba(15,20,30,0.11), -2px -2px 5px rgba(255,255,255,0.68) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #iosDealerWaBtn,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .live-ios-dealer-cta {',
          '  background: linear-gradient(145deg, #169E54 0%, #128C4A 65%, #0E703B 100%) !important; border: 0 !important;',
          '  box-shadow: 2px 3px 7px rgba(0,0,0,0.18), -2px -2px 5px #FFFFFF, inset 0 1px 0 rgba(255,255,255,0.28) !important;',
          '}',

          /* =================================================================
             2B. EMBOSS DARK — MATTE CHARCOAL OBSIDIAN (#1C1E22)
                 Fixes 100% of white-on-cream / cream-on-dark bugs from v238!
             ================================================================= */
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck {',
          '  background: #141518 !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck #psdTickerBox,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-ticker,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck #iosDealerBar {',
          '  background: #1C1E22 !important; color: #F4F5F7 !important; border: 1px solid rgba(255,255,255,0.05) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 6px 6px 14px rgba(0,0,0,0.62), -4px -4px 10px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip strong { color: #FFFFFF !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip span { color: rgba(235,235,245,0.68) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] #honda-nm-ticker {',
          '  background: #15161A !important; border: 0 !important; color: rgba(235,235,245,0.72) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: inset 3px 3px 6px rgba(0,0,0,0.70), inset -2px -2px 5px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #honda-ps-deck {',
          '  background: #1C1E22 !important; border-top: 1px solid rgba(255,255,255,0.06) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 -10px 26px rgba(0,0,0,0.58) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-grabber {',
          '  background: #2C2F36 !important; box-shadow: inset 1.5px 1.5px 3px rgba(0,0,0,0.65) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-page-tabs,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-tenor-row,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-tenors,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-slide-inbox-inner {',
          '  background: #15161A !important; border: 0 !important;',
          '  box-shadow: inset 3px 3px 6px rgba(0,0,0,0.68), inset -2px -2px 5px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-ptab { color: rgba(235,235,245,0.68) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-ptab.is-on,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-tenor.is-on,',
          'html[data-ui-style="emboss"][data-theme="dark"] #psdFlamePromoBtn.is-active {',
          '  background: linear-gradient(145deg, #6E182F 0%, #4A1120 100%) !important; color: #FFFFFF !important;',
          '  border: 0 !important;',
          '  box-shadow: 4px 4px 10px rgba(0,0,0,0.58), -2px -2px 6px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #psdFlamePromoBtn {',
          '  background: #15161A !important; border: 0 !important; color: rgba(235,235,245,0.55) !important;',
          '  box-shadow: inset 2.5px 2.5px 5px rgba(0,0,0,0.70), inset -2px -2px 4px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #psdFlamePromoBtn.is-ready {',
          '  background: #24191D !important; color: #F5B7C5 !important;',
          '  box-shadow: 4px 4px 9px rgba(0,0,0,0.58), -2px -2px 6px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-motor-nav,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-motor-mid,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-sbox,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-scard,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-qbtn,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-actions-3 > button,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-step,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-icard,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-icard-rincian,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-itab,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-qmode-btn,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-iread-all {',
          '  background: #1F2126 !important; border: 1px solid rgba(255,255,255,0.04) !important; color: #F4F5F7 !important;',
          '  box-shadow: 5px 5px 11px rgba(0,0,0,0.58), -3px -3px 8px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-itab.is-on,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-qmode-btn.is-on {',
          '  background: linear-gradient(145deg, #6E182F 0%, #4A1120 100%) !important; color: #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-inbox-tools {',
          '  background: #15161A !important; border-bottom: 0 !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-icard { margin: 5px 7px !important; border-radius: 12px !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-motor-nav:active,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-motor-mid:active,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-qbtn:active,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-actions-3 > button:active,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-step:active {',
          '  box-shadow: inset 3px 3px 6px rgba(0,0,0,0.70), inset -2px -2px 5px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #dpSlider,',
          'html[data-ui-style="emboss"][data-theme="dark"] #cicilanSlider {',
          '  background: #121316 !important;',
          '  box-shadow: inset 2px 2px 4px rgba(0,0,0,0.78), inset -1.5px -1.5px 3px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #honda-slider-loupe {',
          '  background: #1F2126 !important; border: 1px solid rgba(255,255,255,0.07) !important; color: #F4F5F7 !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 8px 8px 18px rgba(0,0,0,0.68), -4px -4px 10px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' {',
          '  background: #1A1C20 !important; border: 1px solid rgba(255,255,255,0.06) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 -14px 36px rgba(0,0,0,0.66) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-head {',
          '  background: #1A1C20 !important; border-bottom: 1px solid rgba(255,255,255,0.07) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-title,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-name { color: #F4F5F7 !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-desc { color: rgba(235,235,245,0.62) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-row,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-stats {',
          '  background: #1F2126 !important; border: 1px solid rgba(255,255,255,0.04) !important; border-radius: 14px !important; margin: 4px 0 !important;',
          '  box-shadow: 5px 5px 11px rgba(0,0,0,0.58), -3px -3px 8px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-seg {',
          '  background: #14161A !important; border: 0 !important;',
          '  box-shadow: inset 3px 3px 6px rgba(0,0,0,0.70), inset -2px -2px 5px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-seg-btn { color: rgba(235,235,245,0.66) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-seg-btn.is-on {',
          '  background: linear-gradient(145deg, #6E182F 0%, #4A1120 100%) !important; color: #FFFFFF !important;',
          '  box-shadow: 3px 3px 8px rgba(0,0,0,0.55) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-close,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-act,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-pill-btn {',
          '  background: #22242A !important; border: 1px solid rgba(255,255,255,0.06) !important; color: #F4F5F7 !important;',
          '  box-shadow: 4px 4px 9px rgba(0,0,0,0.58), -2px -2px 6px rgba(255,255,255,0.035) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #sheet {',
          '  background: #1A1C20 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 -14px 36px rgba(0,0,0,0.66) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #sheet .motor-item {',
          '  background: #1F2126 !important; border: 1px solid rgba(255,255,255,0.04) !important; border-radius: 14px !important; margin: 6px 0 !important;',
          '  box-shadow: 5px 5px 11px rgba(0,0,0,0.58), -3px -3px 8px rgba(255,255,255,0.03) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] #iosDealerWaBtn,',
          'html[data-ui-style="emboss"][data-theme="dark"] .live-ios-dealer-cta {',
          '  background: linear-gradient(145deg, #169E54 0%, #128C4A 65%, #0E703B 100%) !important; border: 0 !important;',
          '  box-shadow: 4px 4px 10px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.24) !important;',
          '}',

          /* =================================================================
             3. GLASS THEME (Clean Apple iOS Frosted Glass — Light & Dark aware!)
                No double pill, no milky glare, solid header in Pengaturan!
             ================================================================= */
          'html[data-ui-style="glass"] body.has-ps-deck .header .brand-text > strong,',
          'html[data-ui-style="glass"] body.has-ps-landscape .header .brand-text > strong {',
          '  background: rgba(255,255,255,0.12) !important; color: #FFFFFF !important;',
          '  -webkit-backdrop-filter: blur(18px) saturate(1.7) !important; backdrop-filter: blur(18px) saturate(1.7) !important;',
          '  border: 0.75px solid rgba(255,255,255,0.26) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.34), 0 6px 16px rgba(0,0,0,0.24) !important;',
          '}',
          'html[data-ui-style="glass"] #honda-dynamic-island-host {',
          '  background: rgba(255,255,255,0.12) !important;',
          '  -webkit-backdrop-filter: blur(18px) saturate(1.7) !important; backdrop-filter: blur(18px) saturate(1.7) !important;',
          '  border: 0.75px solid rgba(255,255,255,0.26) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.34), 0 6px 16px rgba(0,0,0,0.24) !important;',
          '}',
          'html[data-ui-style="glass"] body.has-ps-deck #resultCard {',
          '  background: rgba(16,16,22,0.72) !important;',
          '  -webkit-backdrop-filter: blur(22px) saturate(1.6) !important; backdrop-filter: blur(22px) saturate(1.6) !important;',
          '  border: 0.75px solid rgba(255,255,255,0.22) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 12px 28px rgba(0,0,0,0.42) !important;',
          '}',
          'html[data-ui-style="glass"] .hs-info-card,',
          'html[data-ui-style="glass"] #liveModal .live-popup-content {',
          '  background: rgba(18,19,24,0.74) !important;',
          '  -webkit-backdrop-filter: blur(24px) saturate(1.7) !important; backdrop-filter: blur(24px) saturate(1.7) !important;',
          '  border: 0.75px solid rgba(255,255,255,0.22) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 18px 42px rgba(0,0,0,0.46) !important;',
          '}',
          /* Light Glass bottom */
          'html[data-ui-style="glass"]:not([data-theme="dark"]) #honda-ps-deck {',
          '  background: rgba(246,247,251,0.82) !important;',
          '  -webkit-backdrop-filter: blur(24px) saturate(1.8) !important; backdrop-filter: blur(24px) saturate(1.8) !important;',
          '  border-top: 1px solid rgba(255,255,255,0.92) !important;',
          '  box-shadow: inset 0 1px 0 #FFFFFF, 0 -8px 26px rgba(0,0,0,0.12) !important;',
          '}',
          'html[data-ui-style="glass"]:not([data-theme="dark"]) #' + SHEET_ID + ' {',
          '  background: rgba(245,246,250,0.92) !important;',
          '  -webkit-backdrop-filter: blur(26px) saturate(1.8) !important; backdrop-filter: blur(26px) saturate(1.8) !important;',
          '  border: 1px solid rgba(255,255,255,0.95) !important;',
          '}',
          'html[data-ui-style="glass"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-head {',
          '  background: rgba(245,246,250,0.98) !important; border-bottom: 0.75px solid rgba(0,0,0,0.08) !important;',
          '}',
          'html[data-ui-style="glass"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-row {',
          '  background: rgba(255,255,255,0.78) !important; border: 0.75px solid rgba(255,255,255,0.92) !important;',
          '}',
          /* Dark Glass bottom */
          'html[data-ui-style="glass"][data-theme="dark"] #honda-ps-deck {',
          '  background: rgba(20,21,26,0.80) !important;',
          '  -webkit-backdrop-filter: blur(24px) saturate(1.7) !important; backdrop-filter: blur(24px) saturate(1.7) !important;',
          '  border-top: 1px solid rgba(255,255,255,0.14) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.14), 0 -10px 28px rgba(0,0,0,0.52) !important;',
          '}',
          'html[data-ui-style="glass"][data-theme="dark"] #' + SHEET_ID + ' {',
          '  background: rgba(22,23,28,0.92) !important;',
          '  -webkit-backdrop-filter: blur(26px) saturate(1.8) !important; backdrop-filter: blur(26px) saturate(1.8) !important;',
          '  border: 1px solid rgba(255,255,255,0.14) !important;',
          '}',
          'html[data-ui-style="glass"][data-theme="dark"] #' + SHEET_ID + ' .pss-head {',
          '  background: rgba(22,23,28,0.98) !important; border-bottom: 0.75px solid rgba(255,255,255,0.10) !important;',
          '}',
          'html[data-ui-style="glass"][data-theme="dark"] #' + SHEET_ID + ' .pss-row {',
          '  background: rgba(255,255,255,0.07) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
          '}',

          /* =================================================================
             4. ULTRA LIQUID GLASS — LIVE-WIRED TO SLIDERS (--lg-blur, --lg-card-alpha, --lg-deck-alpha, --lg-rim-alpha, --lg-top-rim)
                Drag "Intensitas Glass & Refraksi" (0-100%) or "Blur Lensa" (0-20px) for instant optical change!
             ================================================================= */
          'html[data-ui-style="glass"].is-liquid-glass body.has-ps-deck #resultCard {',
          '  background: rgba(14,15,20,var(--lg-card-alpha, 0.56)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.1)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.1)) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.32)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim, 0.44)), inset 0 -1px 0 rgba(255,255,255,calc(var(--lg-rim-alpha, 0.32) * 0.4)), 0 14px 32px rgba(0,0,0,0.38) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass .hs-info-card,',
          'html[data-ui-style="glass"].is-liquid-glass #liveModal .live-popup-content {',
          '  background: rgba(16,17,22,var(--lg-card-alpha, 0.58)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.1)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.1)) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.32)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim, 0.44)), 0 18px 42px rgba(0,0,0,0.44) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) #honda-ps-deck {',
          '  background: rgba(246,248,252,var(--lg-deck-alpha, 0.66)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  border-top: 1px solid rgba(255,255,255,calc(0.45 + var(--lg-int, 0.55) * 0.55)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,calc(0.45 + var(--lg-int, 0.55) * 0.55)), 0 -10px 28px rgba(0,0,0,0.12) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .psd-motor-nav,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .psd-motor-mid,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .psd-sbox,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .psd-qbtn,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .psd-actions-3 > button,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .psd-step,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) .live-ios-dealer-strip,',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) #psdTickerBox {',
          '  background: rgba(255,255,255,var(--lg-pill-alpha, 0.62)) !important;',
          '  border: 1px solid rgba(255,255,255,calc(0.42 + var(--lg-int, 0.55) * 0.55)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,calc(0.45 + var(--lg-int, 0.55) * 0.55)), 0 4px 12px rgba(0,0,0,0.06) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) #' + SHEET_ID + ' {',
          '  background: rgba(245,247,252,calc(var(--lg-deck-alpha, 0.66) + 0.14)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  border: 1px solid rgba(255,255,255,calc(0.45 + var(--lg-int, 0.55) * 0.55)) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-row {',
          '  background: rgba(255,255,255,var(--lg-pill-alpha, 0.62)) !important;',
          '  border: 1px solid rgba(255,255,255,calc(0.40 + var(--lg-int, 0.55) * 0.55)) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] #honda-ps-deck {',
          '  background: rgba(18,19,24,var(--lg-deck-alpha, 0.66)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  border-top: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.28)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim, 0.34)), 0 -12px 30px rgba(0,0,0,0.48) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .psd-motor-nav,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .psd-motor-mid,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .psd-sbox,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .psd-qbtn,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .psd-actions-3 > button,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .psd-step,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] .live-ios-dealer-strip,',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] #psdTickerBox {',
          '  background: rgba(255,255,255,calc(0.04 + var(--lg-int, 0.55) * 0.10)) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.24)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim, 0.30)), 0 5px 14px rgba(0,0,0,0.32) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] #' + SHEET_ID + ' {',
          '  background: rgba(20,21,26,calc(var(--lg-deck-alpha, 0.66) + 0.14)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.0)) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.26)) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass[data-theme="dark"] #' + SHEET_ID + ' .pss-row {',
          '  background: rgba(255,255,255,calc(0.04 + var(--lg-int, 0.55) * 0.09)) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.22)) !important;',
          '}',
          /* =================================================================
             5. v242 FULL TOP-STAGE, STICKMAN, REPLY TOAST, AFK BANNER & LIVE MODAL POLISH
                Sculpted studio depth in Emboss • Live frosted glass (--lg-*) in Glass/Liquid Glass
                100% Light/Dark aware • Zero blur in Emboss • Zero overflow clipping
             ================================================================= */

          /* --- 5A. Top Stage Studio Depth (Emboss = Sculpted Matte Cyclorama) --- */
          'html[data-ui-style="emboss"] body.has-ps-deck #openPicker,',
          'html[data-ui-style="emboss"] body.has-ps-landscape #openPicker {',
          '  background: radial-gradient(ellipse 88% 72% at 50% 58%, #22252C 0%, #14161A 56%, #0E0F12 100%) !important;',
          '}',
          'html[data-ui-style="emboss"] body.has-ps-deck #openPicker .hs-pedestal-shadow {',
          '  background: radial-gradient(ellipse at center, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.28) 52%, transparent 74%) !important;',
          '  opacity: 0.92 !important;',
          '}',
          'html[data-ui-style="emboss"] .hs-ic-map-wrap {',
          '  box-shadow: inset 0 2px 6px rgba(0,0,0,0.60), 0 1px 0 rgba(255,255,255,0.06) !important;',
          '}',

          /* --- 5B. Stickman Bubble (#honda-stickman-bubble), Reply Toast (#honda-ios-reply-toast), AFK Banner (#honda-afk-banner) --- */
          'html[data-ui-style="emboss"] #honda-stickman-bubble {',
          '  background: #1E2025 !important; color: #F4F5F7 !important;',
          '  border: 1px solid rgba(255,255,255,0.07) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 5px 5px 12px rgba(0,0,0,0.62), -2px -2px 6px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] #honda-ios-reply-toast {',
          '  background: #1E2025 !important; color: #F4F5F7 !important;',
          '  border: 1px solid rgba(255,255,255,0.07) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 6px 6px 15px rgba(0,0,0,0.60), -3px -3px 8px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] #honda-afk-banner {',
          '  background: #1D1F24 !important; color: #F4F5F7 !important;',
          '  border: 1px solid rgba(255,255,255,0.07) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 5px 5px 12px rgba(0,0,0,0.62), -2px -2px 6px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"] #liveModal .popup-row span { color: rgba(235,235,245,0.66) !important; }',
          'html[data-ui-style="emboss"] #liveModal .popup-row strong { color: #FFFFFF !important; }',
          'html[data-ui-style="emboss"] #liveModal .popup-wa {',
          '  background: linear-gradient(145deg, #169E54 0%, #128C4A 65%, #0E703B 100%) !important;',
          '  border: 0 !important; color: #FFFFFF !important;',
          '  box-shadow: 3px 4px 10px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.26) !important;',
          '}',

          /* --- 5C. Glass & Liquid Glass on Stickman Bubble, Edge Peek, Chat/Reply Toasts, AFK Banner, Status Badge & Chips --- */
          'html[data-ui-style="glass"] #honda-stickman-bubble,',
          'html[data-ui-style="glass"] #hsEdgePeek .hs-ep-bubble,',
          'html[data-ui-style="glass"] #honda-ios-reply-toast,',
          'html[data-ui-style="glass"] #honda-ios-chat-toast,',
          'html[data-ui-style="glass"] #honda-afk-banner {',
          '  background: rgba(18,19,24,0.68) !important; color: #FFFFFF !important;',
          '  -webkit-backdrop-filter: blur(18px) saturate(1.7) !important; backdrop-filter: blur(18px) saturate(1.7) !important;',
          '  border: 0.75px solid rgba(255,255,255,0.24) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 8px 20px rgba(0,0,0,0.34) !important;',
          '}',
          'html[data-ui-style="glass"] #hsStatusBadge,',
          'html[data-ui-style="glass"] .hs-status-badge,',
          'html[data-ui-style="glass"] .hs-vchip {',
          '  -webkit-backdrop-filter: blur(16px) saturate(1.6) !important; backdrop-filter: blur(16px) saturate(1.6) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 12px rgba(0,0,0,0.28) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass #honda-stickman-bubble,',
          'html[data-ui-style="glass"].is-liquid-glass #hsEdgePeek .hs-ep-bubble,',
          'html[data-ui-style="glass"].is-liquid-glass #honda-ios-reply-toast,',
          'html[data-ui-style="glass"].is-liquid-glass #honda-ios-chat-toast,',
          'html[data-ui-style="glass"].is-liquid-glass #honda-afk-banner,',
          'html[data-ui-style="glass"].is-liquid-glass #honda-dynamic-island-host,',
          'html[data-ui-style="glass"].is-liquid-glass body.has-ps-deck .header .brand-text > strong {',
          '  background: rgba(16,17,22,var(--lg-card-alpha, 0.54)) !important;',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.1)) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(calc(1.2 + var(--lg-int, 0.55) * 1.1)) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.32)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim, 0.44)), 0 8px 22px rgba(0,0,0,0.34) !important;',
          '}',
          'html[data-ui-style="glass"].is-liquid-glass #hsStatusBadge,',
          'html[data-ui-style="glass"].is-liquid-glass .hs-status-badge {',
          '  -webkit-backdrop-filter: blur(var(--lg-blur, 12px)) saturate(1.8) !important;',
          '  backdrop-filter: blur(var(--lg-blur, 12px)) saturate(1.8) !important;',
          '  border: 1px solid rgba(255,255,255,var(--lg-rim-alpha, 0.32)) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim, 0.44)), 0 6px 16px rgba(0,0,0,0.32) !important;',
          '}',
          /* --- 5D. Clean Komen Tab Button Alignment (Antri / Bersihkan) --- */
          'html body.has-ps-deck .psd-iread-all { min-width: 66px !important; text-align: center !important; }',
          'html[data-ui-style="glass"] #liveModal .popup-rows,',
          'html[data-ui-style="glass"] #liveModal .popup-syarat-box {',
          '  background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.14) !important;',
          '}',
          'html[data-ui-style="glass"] #liveModal .popup-row span { color: rgba(235,235,245,0.70) !important; }',
          'html[data-ui-style="glass"] #liveModal .popup-row strong { color: #FFFFFF !important; }',
          /* =================================================================
             6. v243 SCULPTED LUXURY EMBOSS + BERSIHKAN PILL FIX
                • Removes harsh wireframe 1px borders in Dark Emboss
                • Uses subtle 145deg directional light gradients + true dual shadows
                • Fixes Bersihkan (.psd-iread-all) to crisp capsule pill matching Antri
                • Zero overflow clipping • Zero color halo leak • 84px #resultCard intact
             ================================================================= */

          /* --- 6A. Fix Komen Tab Bersihkan pill shape & tools alignment --- */
          'html body.has-ps-deck .psd-iread-all {',
          '  border-radius: 999px !important; padding: 0 11px !important;',
          '  min-width: 68px !important; height: 24px !important; line-height: 24px !important;',
          '  display: inline-flex !important; align-items: center !important; justify-content: center !important;',
          '}',
          'html body.has-ps-deck .psd-inbox-tools {',
          '  border-top-left-radius: 12px !important; border-top-right-radius: 12px !important;',
          '  padding: 6px 8px !important; gap: 6px !important;',
          '}',
          'html body.has-ps-deck .psd-slide-ctrl { padding: 5px 5px 6px !important; }',

          /* --- 6B. True Soft-Neumorphic LIGHT EMBOSS (Cool Slate Pearl #DFE3EA) --- */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck {',
          '  background: linear-gradient(180deg, #0E0F12 0%, #14161A 44%, #DFE3EA 44.5%, #DFE3EA 100%) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #honda-ps-deck,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ',',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-head,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #sheet {',
          '  background: #DFE3EA !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-motor-nav,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-motor-mid,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-sbox,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qbtn,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-actions-3 > button,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-step,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-icard,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-icard-rincian,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-itab,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qmode-btn,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-iread-all,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-row,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-close,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-action-btn,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .live-ios-dealer-strip,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck #psdTickerBox {',
          '  background: linear-gradient(145deg, #EBEEF4 0%, #D5DAE3 100%) !important;',
          '  border: 0 !important;',
          '  box-shadow: 4px 4px 9px rgba(145,155,172,0.52), -3px -3px 8px rgba(255,255,255,0.92) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-page-tabs,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-tenor-row,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-tenors,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-slide-inbox-inner,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-inbox-tools,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #honda-nm-ticker,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-seg,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #dpSlider,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #cicilanSlider {',
          '  background: #D2D7E0 !important;',
          '  border: 0 !important;',
          '  box-shadow: inset 3px 3px 6px rgba(140,150,168,0.54), inset -2.5px -2.5px 5px rgba(255,255,255,0.88) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-ptab.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-tenor.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-itab.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) .psd-qmode-btn.is-on,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #psdFlamePromoBtn.is-active,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #' + SHEET_ID + ' .pss-seg-btn.is-on {',
          '  background: linear-gradient(145deg, #6A182E 0%, #430F1D 100%) !important; color: #FFFFFF !important;',
          '  border: 0 !important;',
          '  box-shadow: 3px 3px 8px rgba(0,0,0,0.24), -2px -2px 5px rgba(255,255,255,0.75) !important;',
          '}',

          /* --- 6C. True Soft-Neumorphic DARK EMBOSS (Deep Graphite #1B1D22 — ZERO wireframe borders!) --- */
          'html[data-ui-style="emboss"] body.has-ps-deck .header .brand-text > strong,',
          'html[data-ui-style="emboss"] .hs-vchip,',
          'html[data-ui-style="emboss"] #hsStatusBadge,',
          'html[data-ui-style="emboss"] .hs-status-badge {',
          '  background: linear-gradient(145deg, #24272F 0%, #17191E 100%) !important;',
          '  border: 0 !important;',
          '  box-shadow: 4px 4px 10px rgba(0,0,0,0.74), -2px -2px 6px rgba(255,255,255,0.045) !important;',
          '}',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard,',
          'html[data-ui-style="emboss"] body.has-ps-landscape #resultCard {',
          '  background: linear-gradient(145deg, #21242B 0%, #15171C 100%) !important;',
          '  border: 0 !important;',
          '  box-shadow: 7px 7px 18px rgba(0,0,0,0.78), -3px -3px 9px rgba(255,255,255,0.04) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-motor-nav,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-motor-mid,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-sbox,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-qbtn,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-actions-3 > button,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-step,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-icard,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-icard-rincian,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-itab,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-qmode-btn,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-iread-all,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-row,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-close,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-action-btn,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck #psdTickerBox {',
          '  background: linear-gradient(145deg, #252830 0%, #181A20 100%) !important;',
          '  border: 0 !important;',
          '  box-shadow: 5px 5px 11px rgba(0,0,0,0.72), -2.5px -2.5px 7px rgba(255,255,255,0.045) !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-page-tabs,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-tenor-row,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-tenors,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-slide-inbox-inner,',
          'html[data-ui-style="emboss"][data-theme="dark"] .psd-inbox-tools,',
          'html[data-ui-style="emboss"][data-theme="dark"] #honda-nm-ticker,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-seg,',
          'html[data-ui-style="emboss"][data-theme="dark"] #dpSlider,',
          'html[data-ui-style="emboss"][data-theme="dark"] #cicilanSlider {',
          '  background: #121418 !important;',
          '  border: 0 !important;',
          '  box-shadow: inset 3px 3px 7px rgba(0,0,0,0.82), inset -2px -2px 5px rgba(255,255,255,0.04) !important;',
          '}',
          /* =================================================================
             7. v245 HIGH-CONTRAST TOAST + ACTIVE MIC/BUTTON FIX (6/6 MODES)
                Beats hero-showroom.js specificity (html[attr] body.has-ps-deck #id)
             ================================================================= */
          /* --- 7A. Chat & Reply Toast — Emboss (Light & Dark) --- */
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ios-chat-toast,',
          'html[data-ui-style="emboss"] body.has-ps-landscape #honda-ios-chat-toast {',
          '  background: linear-gradient(145deg, #24272F 0%, #181A20 100%) !important;',
          '  color: #FFFFFF !important;',
          '  border: 0.75px solid rgba(255,255,255,0.12) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 10px 24px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.08) !important;',
          '}',
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-ios-reply-toast,',
          'html[data-ui-style="emboss"] body.has-ps-landscape #honda-ios-reply-toast {',
          '  background: linear-gradient(145deg, #16281E 0%, #101D16 100%) !important;',
          '  color: #FFFFFF !important;',
          '  border: 0.75px solid rgba(48,209,88,0.34) !important;',
          '  -webkit-backdrop-filter: none !important; backdrop-filter: none !important;',
          '  box-shadow: 0 10px 24px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.06) !important;',
          '}',
          /* --- 7B. Chat & Reply Toast — Glass & Liquid Glass (Light & Dark) --- */
          'html[data-ui-style="glass"] body.has-ps-deck #honda-ios-chat-toast,',
          'html[data-ui-style="glass"] body.has-ps-landscape #honda-ios-chat-toast {',
          '  background: rgba(18,19,24,0.84) !important;',
          '  color: #FFFFFF !important;',
          '  border: 0.75px solid rgba(255,255,255,0.22) !important;',
          '  -webkit-backdrop-filter: blur(18px) saturate(1.6) !important; backdrop-filter: blur(18px) saturate(1.6) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 10px 24px rgba(0,0,0,0.42) !important;',
          '}',
          'html[data-ui-style="glass"] body.has-ps-deck #honda-ios-reply-toast,',
          'html[data-ui-style="glass"] body.has-ps-landscape #honda-ios-reply-toast {',
          '  background: rgba(16,32,24,0.86) !important;',
          '  color: #FFFFFF !important;',
          '  border: 0.75px solid rgba(48,209,88,0.38) !important;',
          '  -webkit-backdrop-filter: blur(18px) saturate(1.6) !important; backdrop-filter: blur(18px) saturate(1.6) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 10px 24px rgba(0,0,0,0.42) !important;',
          '}',
          /* --- 7C. Guaranteed Crisp Inner Text & Badges (ALL 6 Modes) --- */
          'html body.has-ps-deck #honda-ios-chat-toast .h-chat-msg,',
          'html body.has-ps-landscape #honda-ios-chat-toast .h-chat-msg {',
          '  color: #FFFFFF !important; font-weight: 700 !important;',
          '}',
          'html body.has-ps-deck #honda-ios-chat-toast .h-chat-user,',
          'html body.has-ps-landscape #honda-ios-chat-toast .h-chat-user {',
          '  color: #F5C2CE !important; font-weight: 800 !important;',
          '}',
          'html body.has-ps-deck #honda-ios-chat-toast .h-chat-badge,',
          'html body.has-ps-landscape #honda-ios-chat-toast .h-chat-badge {',
          '  background: rgba(255,255,255,0.14) !important; color: #F4F5F7 !important;',
          '  border: 0.5px solid rgba(255,255,255,0.18) !important;',
          '  box-shadow: none !important;',
          '}',
          'html body.has-ps-deck #honda-ios-reply-toast .h-reply-msg,',
          'html body.has-ps-landscape #honda-ios-reply-toast .h-reply-msg {',
          '  color: #FFFFFF !important;',
          '}',
          'html body.has-ps-deck #honda-ios-reply-toast .h-reply-label,',
          'html body.has-ps-landscape #honda-ios-reply-toast .h-reply-label {',
          '  color: #86EFAC !important;',
          '}',
          'html body.has-ps-deck #honda-ios-reply-toast .h-reply-badge,',
          'html body.has-ps-landscape #honda-ios-reply-toast .h-reply-badge {',
          '  background: rgba(48,209,88,0.22) !important; color: #DCFFE8 !important;',
          '}',
          /* --- 7D. Active Mic & Promo Button — Never White-on-White! --- */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-actions-3 > button.is-mic-active,',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-actions-3 > button.is-promo-active,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-actions-3 > button.is-mic-active,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-actions-3 > button.is-promo-active,',
          'html[data-ui-style="glass"] body.has-ps-deck .psd-actions-3 > button.is-mic-active,',
          'html[data-ui-style="glass"] body.has-ps-deck .psd-actions-3 > button.is-promo-active {',
          '  background: linear-gradient(145deg, #6A182E 0%, #430F1D 100%) !important;',
          '  color: #FFFFFF !important; border: 0 !important;',
          '  box-shadow: 3px 3px 8px rgba(0,0,0,0.26), -2px -2px 5px rgba(255,255,255,0.06) !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-actions-3 > button.is-mic-active svg,',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-actions-3 > button.is-mic-active svg,',
          'html[data-ui-style="glass"] body.has-ps-deck .psd-actions-3 > button.is-mic-active svg {',
          '  stroke: #FFFFFF !important;',
          '}',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk),',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-qbtn:not(.is-afk):not(.is-on) {',
          '  color: #1C1C1E !important;',
          '}',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk),',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-qbtn:not(.is-afk):not(.is-on) {',
          '  color: #F4F5F7 !important;',
          '}',
          /* --- 7E. v246 Crisp Status Badge Above Stage & Pedestal Shadow --- */
          'html body.has-ps-deck #hsStatusBadge, html body.has-ps-landscape #hsStatusBadge { z-index: 15 !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #hsStatusBadge.is-ready, html[data-ui-style="emboss"] body.has-ps-landscape #hsStatusBadge.is-ready { background: linear-gradient(145deg, #163021 0%, #0F2117 100%) !important; border: 0.75px solid rgba(48,209,88,0.44) !important; color: #DCFFE5 !important; box-shadow: 0 4px 12px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.10) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #hsStatusBadge.is-indent, html[data-ui-style="emboss"] body.has-ps-landscape #hsStatusBadge.is-indent { background: linear-gradient(145deg, #332512 0%, #23190B 100%) !important; border: 0.75px solid rgba(255,159,10,0.48) !important; color: #FFEBBD !important; box-shadow: 0 4px 12px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.10) !important; }',
          /* --- 7F. v247 Sculpted Top-Stage Emboss (AFK Banner, Host Island, Bubbles, Info Card, #resultCard & #live-per-day) --- */
          'html[data-ui-style="emboss"] body.has-ps-deck #honda-afk-banner, html[data-ui-style="emboss"] body.has-ps-landscape #honda-afk-banner { background: linear-gradient(145deg, #2A2E38 0%, #16181E 100%) !important; color: #F4F5F7 !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 6px 8px 18px rgba(0,0,0,0.72), -3px -3px 8px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.12) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck .header #honda-dynamic-island-host, html[data-ui-style="emboss"] body.has-ps-landscape .header #honda-dynamic-island-host { background: linear-gradient(145deg, #2A2E38 0%, #171A20 100%) !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 5px 5px 12px rgba(0,0,0,0.78), -2.5px -2.5px 7px rgba(255,255,255,0.065), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 2px rgba(0,0,0,0.42) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck.afk-is-on .header #honda-dynamic-island-host { box-shadow: 5px 5px 12px rgba(0,0,0,0.78), -2.5px -2.5px 7px rgba(255,255,255,0.065), inset 0 1px 0 rgba(48,209,88,0.45), 0 0 12px rgba(48,209,88,0.14) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #hsEdgePeek .hs-ep-bubble, html[data-ui-style="emboss"] body.has-ps-deck #honda-stickman-bubble, html[data-ui-style="emboss"] body.has-ps-landscape #hsEdgePeek .hs-ep-bubble, html[data-ui-style="emboss"] body.has-ps-landscape #honda-stickman-bubble { background: linear-gradient(145deg, #2A2E38 0%, #171A20 100%) !important; color: #F4F5F7 !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 5px 6px 14px rgba(0,0,0,0.74), -2.5px -2.5px 7px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.11) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck .header .brand-text > strong, html[data-ui-style="emboss"] body.has-ps-deck .hs-vchip { background: linear-gradient(145deg, #272B34 0%, #17191E 100%) !important; border: 0 !important; box-shadow: 4px 4px 10px rgba(0,0,0,0.72), -2px -2px 6px rgba(255,255,255,0.055), inset 0 1px 0 rgba(255,255,255,0.10) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck .hs-info-card, html[data-ui-style="emboss"] body.has-ps-landscape .hs-info-card { background: linear-gradient(145deg, #272B34 0%, #15171C 100%) !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 10px 10px 24px rgba(0,0,0,0.80), -4px -4px 10px rgba(255,255,255,0.055), inset 0 1px 0 rgba(255,255,255,0.12) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard { background: linear-gradient(145deg, #2A2E38 0%, #15171D 100%) !important; border: 0 !important; box-shadow: 8px 10px 22px rgba(0,0,0,0.80), -3px -3px 10px rgba(255,255,255,0.07), inset 0 1.5px 0 rgba(255,255,255,0.13), inset 0 -1.5px 2px rgba(0,0,0,0.48) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #live-per-day, html[data-ui-style="emboss"] body.has-ps-landscape #live-per-day { background: #14161B !important; border: 0 !important; color: rgba(244,245,247,0.88) !important; box-shadow: inset 2.5px 2.5px 5px rgba(0,0,0,0.82), inset -1.5px -1.5px 3px rgba(255,255,255,0.06) !important; }',
          /* --- 7G. v248 Sculpted Emboss Sliders (.psd-range, .psd-nudge, #honda-slider-loupe) --- */
          'html[data-ui-style="emboss"] body.has-ps-deck .psd-sbox, html[data-ui-style="emboss"] body.has-ps-deck .psd-srow { overflow: visible !important; }',
          /* Light Emboss recessed groove track with live oxblood fill */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-range, html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-landscape .psd-range { -webkit-appearance: none !important; appearance: none !important; height: 10px !important; border-radius: 999px !important; border: 0 !important; outline: none !important; background: linear-gradient(90deg, #741A33 0%, #4A1120 var(--pct, 0%), #CFD5E0 var(--pct, 0%), #D8DDE6 100%) !important; box-shadow: inset 2.5px 2.5px 5px rgba(132,143,164,0.68), inset -2px -2px 4px rgba(255,255,255,0.92) !important; cursor: pointer; }',
          /* Dark Emboss recessed groove track with live oxblood fill */
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-range, html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-landscape .psd-range { -webkit-appearance: none !important; appearance: none !important; height: 10px !important; border-radius: 999px !important; border: 0 !important; outline: none !important; background: linear-gradient(90deg, #7A1B36 0%, #4A1120 var(--pct, 0%), #101216 var(--pct, 0%), #14171C 100%) !important; box-shadow: inset 2.5px 2.5px 5px rgba(0,0,0,0.88), inset -1.5px -1.5px 3px rgba(255,255,255,0.05) !important; cursor: pointer; }',
          /* 3D Dome Thumbs (Light & Dark) */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-range::-webkit-slider-thumb, html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-landscape .psd-range::-webkit-slider-thumb { -webkit-appearance: none !important; appearance: none !important; width: 22px !important; height: 22px !important; border-radius: 50% !important; background: radial-gradient(circle at 32% 28%, #8F2442 0%, #581426 56%, #340A16 100%) !important; border: 2px solid #F1F4F9 !important; box-shadow: 3px 3px 7px rgba(105,115,134,0.62), -2px -2px 5px rgba(255,255,255,0.92), inset 0 1px 2px rgba(255,255,255,0.28) !important; cursor: pointer; }',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-range::-webkit-slider-thumb, html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-landscape .psd-range::-webkit-slider-thumb { -webkit-appearance: none !important; appearance: none !important; width: 22px !important; height: 22px !important; border-radius: 50% !important; background: radial-gradient(circle at 32% 28%, #962646 0%, #5A1527 56%, #310914 100%) !important; border: 2px solid #262A33 !important; box-shadow: 3px 3px 8px rgba(0,0,0,0.85), -1.5px -1.5px 4px rgba(255,255,255,0.08), inset 0 1px 2px rgba(255,255,255,0.26) !important; cursor: pointer; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-range::-moz-range-thumb { width: 22px !important; height: 22px !important; border-radius: 50% !important; background: radial-gradient(circle at 32% 28%, #8F2442 0%, #581426 56%, #340A16 100%) !important; border: 2px solid #F1F4F9 !important; box-shadow: 3px 3px 7px rgba(105,115,134,0.62), -2px -2px 5px rgba(255,255,255,0.92) !important; cursor: pointer; }',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-range::-moz-range-thumb { width: 22px !important; height: 22px !important; border-radius: 50% !important; background: radial-gradient(circle at 32% 28%, #962646 0%, #5A1527 56%, #310914 100%) !important; border: 2px solid #262A33 !important; box-shadow: 3px 3px 8px rgba(0,0,0,0.85), -1.5px -1.5px 4px rgba(255,255,255,0.08) !important; cursor: pointer; }',
          /* Sculpted borderless - / + nudge buttons */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-nudge { background: linear-gradient(145deg, #EEF1F6 0%, #D4DAE3 100%) !important; border: 0 !important; color: #1C1C1E !important; box-shadow: 3px 3px 7px rgba(145,155,172,0.58), -2.5px -2.5px 6px rgba(255,255,255,0.94) !important; }',
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) body.has-ps-deck .psd-nudge:active { box-shadow: inset 2px 2px 4px rgba(140,150,168,0.62), inset -1.5px -1.5px 3px rgba(255,255,255,0.90) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-nudge { background: linear-gradient(145deg, #272B34 0%, #171A20 100%) !important; border: 0 !important; color: #F4F5F7 !important; box-shadow: 3.5px 3.5px 8px rgba(0,0,0,0.78), -2px -2px 5px rgba(255,255,255,0.05) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck .psd-nudge:active { box-shadow: inset 2px 2px 5px rgba(0,0,0,0.85), inset -1.5px -1.5px 3px rgba(255,255,255,0.05) !important; }',
          /* Sculpted floating loupe tooltip */
          'html[data-ui-style="emboss"]:not([data-theme="dark"]) #honda-slider-loupe { background: linear-gradient(145deg, #F0F3F8 0%, #D5DAE4 100%) !important; border: 0 !important; color: #1C1C1E !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 6px 8px 18px rgba(130,140,160,0.58), -3px -3px 8px rgba(255,255,255,0.96) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] #honda-slider-loupe { background: linear-gradient(145deg, #2B2F39 0%, #171A20 100%) !important; border: 0 !important; color: #F4F5F7 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 6px 8px 20px rgba(0,0,0,0.82), -3px -3px 8px rgba(255,255,255,0.055) !important; }',
          /* --- 7H. v249 Unmistakable Sculpted Emboss on #resultCard (Zero Glass Sheen, Recessed Groove Divider, 84px Locked) --- */
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard::before, html[data-ui-style="emboss"] body.has-ps-deck #resultCard::after, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard::before, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard::after { display: none !important; opacity: 0 !important; background: none !important; content: none !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard { background: linear-gradient(145deg, #323742 0%, #1C1F26 52%, #13151A 100%) !important; border: 0 !important; box-shadow: 0 12px 24px rgba(0,0,0,0.48), -3px -3px 10px rgba(255,255,255,0.08), inset 2px 2px 4px rgba(255,255,255,0.16), inset -3px -3px 7px rgba(0,0,0,0.72) !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-deck #resultCard, html[data-ui-style="emboss"][data-theme="dark"] body.has-ps-landscape #resultCard { background: linear-gradient(145deg, #313641 0%, #1B1E25 52%, #121419 100%) !important; border: 0 !important; box-shadow: 8px 10px 24px rgba(0,0,0,0.88), -3px -3px 10px rgba(255,255,255,0.085), inset 2px 2px 4px rgba(255,255,255,0.15), inset -3px -3px 7px rgba(0,0,0,0.74) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard .hs-hero-div, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard .hs-hero-div { background: rgba(0,0,0,0.62) !important; box-shadow: 1px 0 0 rgba(255,255,255,0.10) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard .live-per-day, html[data-ui-style="emboss"] body.has-ps-deck #live-per-day, html[data-ui-style="emboss"] body.has-ps-landscape #live-per-day { background: #14161C !important; border: 0 !important; color: rgba(244,245,247,0.90) !important; box-shadow: inset 2.5px 2.5px 5px rgba(0,0,0,0.86), inset -1.5px -1.5px 3px rgba(255,255,255,0.08) !important; }',
          /* --- 7I. v250 Emboss-Only Lock (Hide Glass, Liquid Glass & Dark Mode) + Ticker & Deck Frame Sculpt --- */
          '#themeStyleRow, #lgToggleRow, #lgControlsPanel, #darkModeRow { display: none !important; }',
          'html body.has-ps-deck #psdStageMeta #psdTickerBox, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck #psdStageMeta #psdServingPill { background: linear-gradient(145deg, #EBEEF4 0%, #D5DAE3 100%) !important; border: 0 !important; color: #1C1C1E !important; box-shadow: 4px 4px 9px rgba(145,155,172,0.58), -3px -3px 8px rgba(255,255,255,0.95) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
          'html body.has-ps-deck #honda-ps-deck { background: #DFE3EA !important; border: 0 !important; box-shadow: 0 -6px 18px rgba(145,155,172,0.28), inset 0 2px 3px rgba(255,255,255,0.82) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
          'html body.has-ps-deck .psd-actions-3 > button, html body.has-ps-deck #psdOpenSettings, html body.has-ps-deck .psd-qbtn.is-gear { border: 0 !important; outline: none !important; }',
          'html body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk), html body.has-ps-deck #psdOpenSettings, html body.has-ps-deck .psd-qbtn.is-gear { background: linear-gradient(145deg, #EBEEF4 0%, #D5DAE3 100%) !important; color: #1C1C1E !important; box-shadow: 4px 4px 9px rgba(145,155,172,0.56), -3px -3px 8px rgba(255,255,255,0.94) !important; }',
          /* --- 7J. v251 Zero-Leak Seamless Emboss Polish (Fix Clipped Shadows, #resultCard Corner Line, & Side Edges) --- */
          /* 1) Seamless borderless deck + generous inner padding so NO button shadow ever clips into a vertical line! */
          'html body.has-ps-deck #honda-ps-deck { background: #DFE3EA !important; border: 0 !important; outline: none !important; box-shadow: none !important; padding-left: 6px !important; padding-right: 6px !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-slides-vp { overflow: hidden !important; border: 0 !important; box-shadow: none !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-slide-ctrl { padding: 7px 10px 8px !important; border: 0 !important; box-shadow: none !important; }',
          'html body.has-ps-deck #honda-ps-deck .psd-handle { background: #C8CED9 !important; box-shadow: inset 1px 1px 2px rgba(135,145,165,0.58), inset -1px -1px 2px rgba(255,255,255,0.85) !important; border: 0 !important; }',
          /* 2) Silky matte #resultCard — removes white inner corner stripe while keeping strong 3D depth & 84px height */
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard { background: linear-gradient(145deg, #272B33 0%, #191C22 56%, #111317 100%) !important; border: 0 !important; outline: none !important; box-shadow: 0 12px 28px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,255,255,0.08), inset 0 -1px 0 rgba(0,0,0,0.55) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard .hs-hero-div, html[data-ui-style="emboss"] body.has-ps-landscape #resultCard .hs-hero-div { background: rgba(0,0,0,0.52) !important; box-shadow: 1px 0 0 rgba(255,255,255,0.065) !important; }',
          'html[data-ui-style="emboss"] body.has-ps-deck #resultCard .live-per-day, html[data-ui-style="emboss"] body.has-ps-deck #live-per-day { background: #13151A !important; border: 0 !important; box-shadow: inset 2px 2px 4px rgba(0,0,0,0.82), inset -1px -1px 2px rgba(255,255,255,0.06) !important; }',
          /* 3) Unified softer borderless Emboss shadows on ALL deck buttons & strips (zero halo bleed / zero hard hairline) */
          'html body.has-ps-deck .psd-motor-nav, html body.has-ps-deck .psd-motor-mid, html body.has-ps-deck .psd-sbox, html body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk), html body.has-ps-deck #psdOpenSettings, html body.has-ps-deck .psd-qbtn.is-gear, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck #psdServingPill, html body.has-ps-deck .live-ios-dealer-strip, html body.has-ps-deck #psdFlamePromoBtn:not(.is-active) { background: linear-gradient(145deg, #EBEEF4 0%, #D5DAE3 100%) !important; border: 0 !important; outline: none !important; box-shadow: 3.5px 3.5px 8px rgba(140,150,168,0.46), -2.5px -2.5px 7px rgba(255,255,255,0.82) !important; }',
          'html body.has-ps-deck .psd-motor-nav:active, html body.has-ps-deck .psd-motor-mid:active, html body.has-ps-deck .psd-actions-3 > button:active, html body.has-ps-deck #psdOpenSettings:active { box-shadow: inset 2.5px 2.5px 5px rgba(140,150,168,0.52), inset -2px -2px 4px rgba(255,255,255,0.84) !important; }',
          'html body.has-ps-deck #honda-nm-ticker, html body.has-ps-deck .psd-page-tabs, html body.has-ps-deck .psd-tenors { background: #D2D7E0 !important; border: 0 !important; outline: none !important; box-shadow: inset 2.5px 2.5px 5px rgba(140,150,168,0.50), inset -2px -2px 4px rgba(255,255,255,0.84) !important; }',
          'html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-logo { border: 0 !important; box-shadow: 2px 2px 6px rgba(0,0,0,0.28), -1px -1px 3px rgba(255,255,255,0.45) !important; }',
          /* --- 7K. v252 Complete Remaining Buttons Emboss (WA CTA, Info Card Internals, Active Oxblood Pills) --- */
          'html body.has-ps-deck #iosDealerWaBtn, html body.has-ps-landscape #iosDealerWaBtn, html body.has-ps-deck #liveModal .popup-wa { background: linear-gradient(145deg, #16A358 0%, #0E703B 100%) !important; border: 0 !important; color: #FFFFFF !important; box-shadow: 3.5px 3.5px 8px rgba(14,80,45,0.34), -2.5px -2.5px 6px rgba(255,255,255,0.88), inset 0 1px 0 rgba(255,255,255,0.22) !important; }',
          'html body.has-ps-deck #iosDealerWaBtn:active { box-shadow: inset 2.5px 2.5px 5px rgba(8,50,28,0.52), inset -1.5px -1.5px 3px rgba(255,255,255,0.14) !important; }',
          'html body.has-ps-deck .hs-ic-step, html body.has-ps-deck .hs-ic-pill, html body.has-ps-deck .hs-ic-bchip { background: linear-gradient(145deg, #252932 0%, #16181E 100%) !important; border: 0 !important; box-shadow: 3.5px 3.5px 8px rgba(0,0,0,0.72), -2px -2px 5px rgba(255,255,255,0.045), inset 0 1px 0 rgba(255,255,255,0.07) !important; }',
          'html body.has-ps-deck .hs-ic-num { background: linear-gradient(145deg, #6E182F 0%, #410E1C 100%) !important; border: 0 !important; box-shadow: 3px 3px 7px rgba(0,0,0,0.72), -1.5px -1.5px 4px rgba(255,255,255,0.08), inset 0 1px 0 rgba(255,255,255,0.16) !important; }',
          'html body.has-ps-deck .hs-ic-ox { background: linear-gradient(145deg, #5F1629 0%, #3A0C18 100%) !important; border: 0 !important; box-shadow: 3px 3px 8px rgba(0,0,0,0.70), -1.5px -1.5px 4px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.12) !important; }',
          'html body.has-ps-deck .hs-ic-wa { background: linear-gradient(145deg, #163322 0%, #0E2216 100%) !important; border: 0 !important; box-shadow: 3px 3px 7px rgba(0,0,0,0.72), -1.5px -1.5px 4px rgba(255,255,255,0.06), inset 0 1px 0 rgba(72,216,132,0.22) !important; }',
          'html body.has-ps-deck .psd-actions-3 > button.is-mic-active, html body.has-ps-deck .psd-actions-3 > button.is-promo-active, html body.has-ps-deck .psd-tenor.is-on, html body.has-ps-deck .psd-ptab.is-on, html body.has-ps-deck .psd-itab.is-on, html body.has-ps-deck .psd-qmode-btn.is-on, html body.has-ps-deck #psdFlamePromoBtn.is-active { background: linear-gradient(145deg, #6E182F 0%, #430F1D 100%) !important; border: 0 !important; color: #FFFFFF !important; box-shadow: 3.5px 3.5px 8px rgba(0,0,0,0.26), -2px -2px 5px rgba(255,255,255,0.72), inset 0 1px 0 rgba(255,255,255,0.16) !important; }',
          /* --- 7L. v253 Zero White-Halo Clean Emboss (Slider Thumbs, Loupe Tooltip, & Komen Toolbar) --- */
          'html body.has-ps-deck .psd-range::-webkit-slider-thumb, html body.has-ps-landscape .psd-range::-webkit-slider-thumb { background: radial-gradient(circle at 32% 28%, #8F2442 0%, #581426 56%, #340A16 100%) !important; border: 2px solid #E5E9F0 !important; box-shadow: 0 2.5px 6px rgba(20,25,38,0.42), inset 0 1px 1.5px rgba(255,255,255,0.28) !important; }',
          'html body.has-ps-deck .psd-range::-moz-range-thumb, html body.has-ps-landscape .psd-range::-moz-range-thumb { background: radial-gradient(circle at 32% 28%, #8F2442 0%, #581426 56%, #340A16 100%) !important; border: 2px solid #E5E9F0 !important; box-shadow: 0 2.5px 6px rgba(20,25,38,0.42) !important; }',
          'html #honda-slider-loupe { background: linear-gradient(145deg, #EEF1F6 0%, #D9DEE7 100%) !important; border: 0 !important; color: #1C1C1E !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 0 6px 16px rgba(45,55,75,0.26), inset 0 1px 0 rgba(255,255,255,0.68) !important; }',
          'html body.has-ps-deck .psd-slide-inbox-inner { background: #D6DBE4 !important; border: 0 !important; box-shadow: inset 2px 2px 5px rgba(140,150,168,0.44), inset -1.5px -1.5px 4px rgba(255,255,255,0.48) !important; }',
          'html body.has-ps-deck .psd-inbox-tools { padding: 7px 9px !important; gap: 6px !important; background: #D2D7E0 !important; border: 0 !important; border-bottom: 0 !important; box-shadow: none !important; }',
          'html body.has-ps-deck .psd-itab:not(.is-on), html body.has-ps-deck .psd-qmode-btn:not(.is-on), html body.has-ps-deck .psd-iread-all { background: linear-gradient(145deg, #EAEEF4 0%, #D6DCE5 100%) !important; border: 0 !important; color: #1C1C1E !important; box-shadow: 2px 2px 5px rgba(130,140,158,0.42), -1.5px -1.5px 4px rgba(255,255,255,0.46) !important; }',
          'html body.has-ps-deck .psd-itab.is-on, html body.has-ps-deck .psd-qmode-btn.is-on { box-shadow: 2px 3px 6px rgba(0,0,0,0.26), inset 0 1px 0 rgba(255,255,255,0.16) !important; }',
          /* --- 7M. v254 SIGNATURE LIQUID EMBOSS (Solid-Liquid Cushion, Jelly Touch Physics, Engraved Typography & Flowing Sliders) --- */
          /* 1) Engraved Emboss Typography inside #resultCard (milled aluminum inlay look on Obsidian) */
          'html body.has-ps-deck #resultCard, html body.has-ps-landscape #resultCard { background: linear-gradient(155deg, #2D323D 0%, #1C1F26 52%, #111318 100%) !important; border: 0 !important; box-shadow: 0 12px 26px rgba(0,0,0,0.46), inset 0 2px 3px rgba(255,255,255,0.11), inset 0 -3px 6px rgba(0,0,0,0.68) !important; }',
          'html body.has-ps-deck #resultCard #resultValue { color: #F7F8FA !important; text-shadow: 0 2px 4px rgba(0,0,0,0.85), 0 -0.7px 0 rgba(255,255,255,0.20) !important; letter-spacing: -0.025em !important; }',
          'html body.has-ps-deck #resultCard .hs-hm-v { color: #F2F4F8 !important; text-shadow: 0 1.5px 3px rgba(0,0,0,0.82), 0 -0.6px 0 rgba(255,255,255,0.18) !important; }',
          'html body.has-ps-deck #resultCard .hs-hm-k, html body.has-ps-deck #resultCard .result-label { color: rgba(232,236,244,0.62) !important; text-shadow: 0 1px 2px rgba(0,0,0,0.75) !important; }',
          /* 2) Solid-Liquid Gel Cushion on Emerald WA CTA & Deep Oxblood Active Pills */
          'html body.has-ps-deck #iosDealerWaBtn, html body.has-ps-landscape #iosDealerWaBtn, html body.has-ps-deck #liveModal .popup-wa { background: linear-gradient(165deg, #1DB964 0%, #128C4A 54%, #0C6534 100%) !important; border: 0 !important; color: #FFFFFF !important; text-shadow: 0 1px 2px rgba(0,0,0,0.32) !important; box-shadow: 0 5px 12px rgba(14,82,45,0.36), inset 0 2px 3px rgba(255,255,255,0.32), inset 0 -2.5px 5px rgba(5,42,22,0.45) !important; transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease !important; }',
          'html body.has-ps-deck .psd-actions-3 > button.is-mic-active, html body.has-ps-deck .psd-actions-3 > button.is-promo-active, html body.has-ps-deck .psd-tenor.is-on, html body.has-ps-deck .psd-ptab.is-on, html body.has-ps-deck .psd-itab.is-on, html body.has-ps-deck .psd-qmode-btn.is-on, html body.has-ps-deck #psdFlamePromoBtn.is-active { background: linear-gradient(165deg, #83203B 0%, #561426 55%, #370B17 100%) !important; border: 0 !important; color: #FFFFFF !important; text-shadow: 0 1px 2px rgba(0,0,0,0.42) !important; box-shadow: 0 5px 12px rgba(55,10,22,0.34), inset 0 2px 3px rgba(255,255,255,0.24), inset 0 -2.5px 5px rgba(20,2,8,0.52) !important; transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease !important; }',
          /* 3) Solid-Liquid Pearl Cushion + Jelly Touch Physics on Neutral Buttons & Komen Pills */
          'html body.has-ps-deck .psd-motor-nav, html body.has-ps-deck .psd-motor-mid, html body.has-ps-deck .psd-nudge, html body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk), html body.has-ps-deck #psdOpenSettings, html body.has-ps-deck .psd-qbtn.is-gear, html body.has-ps-deck .psd-itab:not(.is-on), html body.has-ps-deck .psd-qmode-btn:not(.is-on), html body.has-ps-deck .psd-iread-all, html body.has-ps-deck #psdFlamePromoBtn:not(.is-active) { background: linear-gradient(165deg, #F3F5F9 0%, #E2E6EE 56%, #CFD5E0 100%) !important; border: 0 !important; color: #1C1C1E !important; box-shadow: 0 4px 10px rgba(125,136,156,0.34), inset 0 2px 2.5px rgba(255,255,255,0.78), inset 0 -2px 4px rgba(130,142,162,0.34) !important; transition: transform 0.30s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease !important; }',
          'html body.has-ps-deck .psd-motor-nav:active, html body.has-ps-deck .psd-motor-mid:active, html body.has-ps-deck .psd-nudge:active, html body.has-ps-deck .psd-actions-3 > button:active, html body.has-ps-deck #psdOpenSettings:active, html body.has-ps-deck #iosDealerWaBtn:active, html body.has-ps-deck .psd-tenor:active, html body.has-ps-deck .psd-ptab:active, html body.has-ps-deck .psd-itab:active, html body.has-ps-deck .psd-qmode-btn:active, html body.has-ps-deck .psd-iread-all:active { transform: scale3d(0.955, 0.915, 1) !important; transition: transform 0.08s ease-out !important; }',
          /* 4) Flowing Liquid DP & Cicilan Sliders (Meniscus Gloss + Elastic Jelly Dome Thumb) */
          'html body.has-ps-deck .psd-range, html body.has-ps-landscape .psd-range { height: 11px !important; border-radius: 999px !important; background: linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 48%, rgba(0,0,0,0.18) 100%), linear-gradient(90deg, #8A213D 0%, #521324 var(--pct, 0%), #CBD2DD var(--pct, 0%), #D8DEE7 100%) !important; box-shadow: inset 0 2px 4px rgba(105,116,138,0.52), inset 0 -1.5px 2px rgba(255,255,255,0.62) !important; }',
          'html body.has-ps-deck .psd-range::-webkit-slider-thumb, html body.has-ps-landscape .psd-range::-webkit-slider-thumb { width: 24px !important; height: 22px !important; border-radius: 999px !important; background: radial-gradient(circle at 34% 26%, #B13256 0%, #6A182F 54%, #360B17 100%) !important; border: 1.5px solid rgba(255,255,255,0.58) !important; box-shadow: 0 3.5px 8px rgba(32,12,20,0.44), inset 0 2px 3px rgba(255,255,255,0.46), inset 0 -2px 4px rgba(18,2,8,0.48) !important; transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1) !important; }',
          'html body.has-ps-deck .psd-range.is-flowing::-webkit-slider-thumb, html body.has-ps-deck .psd-range:active::-webkit-slider-thumb { transform: scale3d(1.18, 0.88, 1) !important; }',
          'html body.has-ps-deck .psd-range::-moz-range-thumb { width: 24px !important; height: 22px !important; border-radius: 999px !important; background: radial-gradient(circle at 34% 26%, #B13256 0%, #6A182F 54%, #360B17 100%) !important; border: 1.5px solid rgba(255,255,255,0.58) !important; box-shadow: 0 3.5px 8px rgba(32,12,20,0.44), inset 0 2px 3px rgba(255,255,255,0.46) !important; transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1) !important; }',
          'html body.has-ps-deck .psd-range.is-flowing::-moz-range-thumb { transform: scale3d(1.18, 0.88, 1) !important; }',
          /* 5) Clean Solid-Liquid Cushion on #psdTickerBox & .live-ios-dealer-strip */
          'html body.has-ps-deck #psdStageMeta #psdTickerBox, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .live-ios-dealer-strip { background: linear-gradient(165deg, #F2F4F8 0%, #E0E4EC 58%, #CDD3DF 100%) !important; border: 0 !important; box-shadow: 0 4px 10px rgba(125,136,156,0.30), inset 0 1.5px 2px rgba(255,255,255,0.72), inset 0 -1.5px 3px rgba(130,142,162,0.28) !important; }',
          /* 6) Zero white light bar on Komen toolbar */
          'html body.has-ps-deck .psd-slide-inbox-inner { background: #D8DCE5 !important; box-shadow: inset 0 2px 5px rgba(125,136,156,0.36) !important; }',
          'html body.has-ps-deck .psd-inbox-tools { background: #D3D8E1 !important; border: 0 !important; box-shadow: none !important; padding: 7px 9px !important; }',
          /* --- 7N. v255 UNMISTAKABLE LIQUID EMBOSS (Glossy Solid-Gel Dome, Strong Engraved Numbers, Thick Flowing Tube Sliders) --- */
          /* 1) Strong sculpted obsidian resin #resultCard + deeply engraved numbers */
          'html body.has-ps-deck #resultCard, html body.has-ps-landscape #resultCard { background: linear-gradient(180deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.02) 44%, rgba(0,0,0,0) 45%), linear-gradient(155deg, #323845 0%, #1E222A 54%, #101216 100%) !important; border: 0 !important; box-shadow: 0 14px 28px rgba(0,0,0,0.52), inset 0 2px 3px rgba(255,255,255,0.22), inset 0 -4px 8px rgba(0,0,0,0.72) !important; }',
          'html body.has-ps-deck #resultCard #resultValue { color: #FFFFFF !important; text-shadow: 0 3px 6px rgba(0,0,0,0.92), 0 -1px 0 rgba(255,255,255,0.34) !important; }',
          'html body.has-ps-deck #resultCard .hs-hm-v { color: #F7F9FC !important; text-shadow: 0 2.5px 5px rgba(0,0,0,0.88), 0 -0.9px 0 rgba(255,255,255,0.28) !important; }',
          /* 2) Glossy Poured-Gel Emerald WA Button */
          'html body.has-ps-deck #iosDealerWaBtn, html body.has-ps-landscape #iosDealerWaBtn, html body.has-ps-deck #liveModal .popup-wa { background: linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.08) 46%, rgba(0,0,0,0) 47%), linear-gradient(165deg, #22C86D 0%, #128C4A 56%, #0B5E31 100%) !important; border: 0 !important; color: #FFFFFF !important; text-shadow: 0 1.5px 2px rgba(0,0,0,0.38) !important; box-shadow: 0 6px 14px rgba(10,72,38,0.42), inset 0 2px 3px rgba(255,255,255,0.48), inset 0 -3px 6px rgba(4,36,18,0.52) !important; }',
          /* 3) Glossy Poured-Gel Deep Oxblood Active Pills (Mic, Tenor, Kontrol, Antri, Flame) */
          'html body.has-ps-deck .psd-actions-3 > button.is-mic-active, html body.has-ps-deck .psd-actions-3 > button.is-promo-active, html body.has-ps-deck .psd-tenor.is-on, html body.has-ps-deck .psd-ptab.is-on, html body.has-ps-deck .psd-itab.is-on, html body.has-ps-deck .psd-qmode-btn.is-on, html body.has-ps-deck #psdFlamePromoBtn.is-active { background: linear-gradient(180deg, rgba(255,255,255,0.30) 0%, rgba(255,255,255,0.05) 45%, rgba(0,0,0,0) 46%), linear-gradient(165deg, #8F2442 0%, #581426 56%, #310914 100%) !important; border: 0 !important; color: #FFFFFF !important; text-shadow: 0 1.5px 2px rgba(0,0,0,0.48) !important; box-shadow: 0 6px 14px rgba(48,8,18,0.40), inset 0 2px 3px rgba(255,255,255,0.38), inset 0 -3px 6px rgba(18,2,8,0.58) !important; }',
          /* 4) Glossy Poured-Gel Cool Pearl Buttons (Neutral Actions, Nav, Nudge, Komen Pills, Ticker & Dealer Strip) */
          'html body.has-ps-deck .psd-motor-nav, html body.has-ps-deck .psd-motor-mid, html body.has-ps-deck .psd-nudge, html body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk), html body.has-ps-deck #psdOpenSettings, html body.has-ps-deck .psd-qbtn.is-gear, html body.has-ps-deck .psd-itab:not(.is-on), html body.has-ps-deck .psd-qmode-btn:not(.is-on), html body.has-ps-deck .psd-iread-all, html body.has-ps-deck #psdFlamePromoBtn:not(.is-active), html body.has-ps-deck #psdStageMeta #psdTickerBox, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .live-ios-dealer-strip { background: linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.18) 44%, rgba(0,0,0,0) 45%), linear-gradient(165deg, #F6F8FB 0%, #E3E7EF 56%, #CBD2DF 100%) !important; border: 0 !important; color: #1C1C1E !important; box-shadow: 0 5px 12px rgba(118,130,152,0.38), inset 0 2px 3px rgba(255,255,255,0.92), inset 0 -2.5px 5px rgba(118,130,152,0.42) !important; }',
          /* 5) Thick Liquid-Tube DP & Cicilan Sliders + Specular Jelly-Drop Thumb */
          'html body.has-ps-deck .psd-range, html body.has-ps-landscape .psd-range { height: 13px !important; border-radius: 999px !important; background: linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.06) 44%, rgba(0,0,0,0.22) 100%), linear-gradient(90deg, #A32A4B 0%, #68172E calc(var(--pct, 0%) * 0.6), #430F1D var(--pct, 0%), #C7CEDB var(--pct, 0%), #D8DEE8 100%) !important; box-shadow: inset 0 2.5px 5px rgba(95,108,132,0.58), inset 0 -1.5px 2px rgba(255,255,255,0.72) !important; }',
          'html body.has-ps-deck .psd-range::-webkit-slider-thumb, html body.has-ps-landscape .psd-range::-webkit-slider-thumb { width: 26px !important; height: 24px !important; border-radius: 999px !important; background: radial-gradient(circle at 34% 28%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.18) 20%, rgba(255,255,255,0) 36%), radial-gradient(circle at 36% 32%, #B9355B 0%, #6D1930 56%, #310914 100%) !important; border: 1.5px solid rgba(255,255,255,0.72) !important; box-shadow: 0 4px 10px rgba(28,8,16,0.48), inset 0 2px 3px rgba(255,255,255,0.56), inset 0 -2.5px 5px rgba(14,2,6,0.55) !important; }',
          'html body.has-ps-deck .psd-range.is-flowing::-webkit-slider-thumb, html body.has-ps-deck .psd-range:active::-webkit-slider-thumb { transform: scale3d(1.22, 0.84, 1) !important; }',
          'html body.has-ps-deck .psd-range::-moz-range-thumb { width: 26px !important; height: 24px !important; border-radius: 999px !important; background: radial-gradient(circle at 34% 28%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.18) 20%, rgba(255,255,255,0) 36%), radial-gradient(circle at 36% 32%, #B9355B 0%, #6D1930 56%, #310914 100%) !important; border: 1.5px solid rgba(255,255,255,0.72) !important; box-shadow: 0 4px 10px rgba(28,8,16,0.48) !important; }',
          'html body.has-ps-deck .psd-range.is-flowing::-moz-range-thumb { transform: scale3d(1.22, 0.84, 1) !important; }',
          /* 6) Deeper bouncy jelly press squish */
          'html body.has-ps-deck .psd-motor-nav:active, html body.has-ps-deck .psd-motor-mid:active, html body.has-ps-deck .psd-nudge:active, html body.has-ps-deck .psd-actions-3 > button:active, html body.has-ps-deck #psdOpenSettings:active, html body.has-ps-deck #iosDealerWaBtn:active, html body.has-ps-deck .psd-tenor:active, html body.has-ps-deck .psd-ptab:active, html body.has-ps-deck .psd-itab:active, html body.has-ps-deck .psd-qmode-btn:active, html body.has-ps-deck .psd-iread-all:active { transform: scale3d(0.94, 0.88, 1) !important; transition: transform 0.07s ease-out !important; }',
          /* --- 7O. v256 Refined Perfect-Circle Slider Thumb & Subtle Uniform Press (No Oval/Lonjong Stretch!) --- */
          'html body.has-ps-deck .psd-range::-webkit-slider-thumb, html body.has-ps-landscape .psd-range::-webkit-slider-thumb { width: 22px !important; height: 22px !important; border-radius: 50% !important; background: radial-gradient(circle at 34% 28%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.16) 22%, rgba(255,255,255,0) 38%), radial-gradient(circle at 36% 32%, #B13256 0%, #68172E 56%, #310914 100%) !important; border: 1.5px solid rgba(255,255,255,0.68) !important; box-shadow: 0 3px 7px rgba(28,8,16,0.44), inset 0 1.5px 2px rgba(255,255,255,0.48), inset 0 -2px 4px rgba(14,2,6,0.48) !important; transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1) !important; }',
          'html body.has-ps-deck .psd-range.is-flowing::-webkit-slider-thumb, html body.has-ps-deck .psd-range:active::-webkit-slider-thumb { transform: scale(1.08) !important; }',
          'html body.has-ps-deck .psd-range::-moz-range-thumb { width: 22px !important; height: 22px !important; border-radius: 50% !important; background: radial-gradient(circle at 34% 28%, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.16) 22%, rgba(255,255,255,0) 38%), radial-gradient(circle at 36% 32%, #B13256 0%, #68172E 56%, #310914 100%) !important; border: 1.5px solid rgba(255,255,255,0.68) !important; box-shadow: 0 3px 7px rgba(28,8,16,0.44) !important; transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1) !important; }',
          'html body.has-ps-deck .psd-range.is-flowing::-moz-range-thumb { transform: scale(1.08) !important; }',
          'html body.has-ps-deck .psd-motor-nav:active, html body.has-ps-deck .psd-motor-mid:active, html body.has-ps-deck .psd-nudge:active, html body.has-ps-deck .psd-actions-3 > button:active, html body.has-ps-deck #psdOpenSettings:active, html body.has-ps-deck #iosDealerWaBtn:active, html body.has-ps-deck .psd-tenor:active, html body.has-ps-deck .psd-ptab:active, html body.has-ps-deck .psd-itab:active, html body.has-ps-deck .psd-qmode-btn:active, html body.has-ps-deck .psd-iread-all:active { transform: scale(0.965) !important; transition: transform 0.10s cubic-bezier(0.22, 1, 0.36, 1) !important; }',
          /* --- 7P. v257 Seamless Continuous Liquid Sheen (Zero Hard Gloss Band, Crisp Ticker Text, Flush Slider Bead) --- */
          /* 1) Smooth continuous gloss (no 45% hard line!) on #resultCard */
          'html body.has-ps-deck #resultCard, html body.has-ps-landscape #resultCard { background: linear-gradient(165deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 62%), linear-gradient(155deg, #2E333E 0%, #1C2027 56%, #111317 100%) !important; box-shadow: 0 12px 26px rgba(0,0,0,0.48), inset 0 1.5px 2px rgba(255,255,255,0.14), inset 0 -3px 6px rgba(0,0,0,0.68) !important; }',
          /* 2) Smooth continuous gloss on Emerald WA CTA */
          'html body.has-ps-deck #iosDealerWaBtn, html body.has-ps-landscape #iosDealerWaBtn, html body.has-ps-deck #liveModal .popup-wa { background: linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 44%, rgba(255,255,255,0) 76%), linear-gradient(165deg, #1EBA65 0%, #128C4A 56%, #0B5E31 100%) !important; box-shadow: 0 5px 12px rgba(10,72,38,0.38), inset 0 1.5px 2px rgba(255,255,255,0.34), inset 0 -2.5px 5px rgba(4,36,18,0.48) !important; }',
          /* 3) Smooth continuous gloss on Deep Oxblood Active Pills (23 bln, Kontrol, Mic, Antri, Flame) */
          'html body.has-ps-deck .psd-actions-3 > button.is-mic-active, html body.has-ps-deck .psd-actions-3 > button.is-promo-active, html body.has-ps-deck .psd-tenor.is-on, html body.has-ps-deck .psd-ptab.is-on, html body.has-ps-deck .psd-itab.is-on, html body.has-ps-deck .psd-qmode-btn.is-on, html body.has-ps-deck #psdFlamePromoBtn.is-active { background: linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 48%, rgba(255,255,255,0) 80%), linear-gradient(165deg, #83203B 0%, #551325 56%, #310914 100%) !important; box-shadow: 0 5px 12px rgba(48,8,18,0.34), inset 0 1.5px 2px rgba(255,255,255,0.24), inset 0 -2.5px 5px rgba(18,2,8,0.52) !important; }',
          /* 4) Silky soft Pearl Cushion (no harsh white top seam on Dealer Strip / Ticker / Neutral Buttons!) */
          'html body.has-ps-deck .psd-motor-nav, html body.has-ps-deck .psd-motor-mid, html body.has-ps-deck .psd-nudge, html body.has-ps-deck .psd-actions-3 > button:not(.is-mic-active):not(.is-promo-active):not(.is-afk), html body.has-ps-deck #psdOpenSettings, html body.has-ps-deck .psd-qbtn.is-gear, html body.has-ps-deck .psd-itab:not(.is-on), html body.has-ps-deck .psd-qmode-btn:not(.is-on), html body.has-ps-deck .psd-iread-all, html body.has-ps-deck #psdFlamePromoBtn:not(.is-active), html body.has-ps-deck #psdStageMeta #psdTickerBox, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .live-ios-dealer-strip { background: linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.08) 52%, rgba(255,255,255,0) 82%), linear-gradient(165deg, #EFF2F7 0%, #E1E5ED 56%, #CED4E0 100%) !important; border: 0 !important; box-shadow: 0 4px 10px rgba(120,132,154,0.32), inset 0 1.5px 2px rgba(255,255,255,0.58), inset 0 -2px 4px rgba(120,132,154,0.32) !important; }',
          /* 5) Flush perfect-circle slider bead (softer border so it never cuts a bright white ring across the track) */
          'html body.has-ps-deck .psd-range::-webkit-slider-thumb, html body.has-ps-landscape .psd-range::-webkit-slider-thumb { border: 1px solid rgba(255,255,255,0.42) !important; box-shadow: 0 2.5px 6px rgba(28,8,16,0.42), inset 0 1.5px 2px rgba(255,255,255,0.42), inset 0 -2px 3.5px rgba(14,2,6,0.46) !important; }',
          'html body.has-ps-deck .psd-range::-moz-range-thumb { border: 1px solid rgba(255,255,255,0.42) !important; box-shadow: 0 2.5px 6px rgba(28,8,16,0.42) !important; }',
          /* 6) Crisp non-motor ticker text from the very first letter */
          'html body.has-ps-deck #honda-nm-ticker .nm-idle, html body.has-ps-deck #honda-nm-ticker .nm-txt, html body.has-ps-deck #honda-nm-ticker span { color: #24262B !important; opacity: 0.88 !important; }',
          'html body.has-ps-deck #honda-nm-ticker::before, html body.has-ps-deck #honda-nm-ticker::after { display: none !important; }',
          'html[data-ui-style="emboss"][data-theme="dark"] #honda-ps-deck,',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ',',
          'html[data-ui-style="emboss"][data-theme="dark"] #' + SHEET_ID + ' .pss-head,',
          'html[data-ui-style="emboss"][data-theme="dark"] #sheet {',
          '  background: #1B1D22 !important; border: 0 !important;',
          '}',
          /* Crisp neutral shadow for dark glass dealer/ticker strips (no grey fog leak!) */
          'html[data-ui-style="glass"][data-theme="dark"] body.has-ps-deck #psdTickerBox,',
          'html[data-ui-style="glass"][data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
          '  background: rgba(26,28,34,0.72) !important;',
          '  border: 0.75px solid rgba(255,255,255,0.12) !important;',
          '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), 0 4px 12px rgba(0,0,0,0.36) !important;',
          '}'
        ].join('\n');
      }
      document.head.appendChild(st);
    }
    ensureThemeEngineV243();
    window.addEventListener('load', ensureThemeEngineV243);
    setTimeout(ensureThemeEngineV243, 120);

    var UI_STYLE_KEY = 'hondaUiStyle';
    function applyUiStyle() {
      var m = 'emboss';
      document.documentElement.setAttribute('data-ui-style', m);
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('is-liquid-glass');
      try { localStorage.setItem('theme', 'light'); localStorage.setItem('honda-liquid-glass-v1', '0'); } catch (e) {}
      var btns = sheetEl.querySelectorAll('.pss-seg-btn[data-uistyle]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('is-on', btns[i].getAttribute('data-uistyle') === m);
      }
      if (typeof ensureThemeEngineV243 === 'function') ensureThemeEngineV243();
      try { localStorage.setItem(UI_STYLE_KEY, m); } catch (e) {}
    }
    applyUiStyle('emboss');
    var uiStyleBtns = sheetEl.querySelectorAll('.pss-seg-btn[data-uistyle]');
    for (var _u = 0; _u < uiStyleBtns.length; _u++) {
      uiStyleBtns[_u].addEventListener('click', function () {
        applyUiStyle(this.getAttribute('data-uistyle'));
      });
    }
    var LIQUID_GLASS_KEY = 'honda-liquid-glass-v1';
    var LG_INT_KEY = 'honda-lg-intensity-v1';
    var LG_BLUR_KEY = 'honda-lg-blur-v1';
    var lgIntRange = sheetEl.querySelector('#lgIntRange');
    var lgBlurRange = sheetEl.querySelector('#lgBlurRange');
    var lgIntVal = sheetEl.querySelector('#lgIntVal');
    var lgBlurVal = sheetEl.querySelector('#lgBlurVal');
    var lgPanel = sheetEl.querySelector('#lgControlsPanel');
    var lgResetBtn = sheetEl.querySelector('#lgResetBtn');
    var curLgInt = 55;
    var curLgBlur = 8;
    try {
      var sInt = Number(localStorage.getItem(LG_INT_KEY));
      if (isFinite(sInt) && sInt >= 0 && sInt <= 100) curLgInt = Math.round(sInt);
      var sBlur = Number(localStorage.getItem(LG_BLUR_KEY));
      if (isFinite(sBlur) && sBlur >= 0 && sBlur <= 20) curLgBlur = Math.round(sBlur);
    } catch (e) {}
    function pushLgValues() {
      if (lgIntRange) lgIntRange.value = String(curLgInt);
      if (lgBlurRange) lgBlurRange.value = String(curLgBlur);
      if (lgIntVal) lgIntVal.textContent = curLgInt + '%';
      if (lgBlurVal) lgBlurVal.textContent = curLgBlur + 'px';
      var isOn = document.documentElement.classList.contains('is-liquid-glass');
      if (window.HondaLiquidGlassSync) window.HondaLiquidGlassSync(isOn, curLgInt, curLgBlur);
    }
    function applyLiquidGlass(on) {
      var isOn = !!on;
      document.documentElement.classList.toggle('is-liquid-glass', isOn);
      var swlg = sheetEl.querySelector('#swLiquidGlass');
      if (swlg) swlg.classList.toggle('is-on', isOn);
      if (lgPanel) lgPanel.classList.toggle('is-open', isOn);
      pushLgValues();
      if (typeof ensureThemeEngineV243 === 'function') ensureThemeEngineV243();
      try { localStorage.setItem(LIQUID_GLASS_KEY, isOn ? '1' : '0'); } catch (e) {}
    }
    try { applyLiquidGlass(localStorage.getItem(LIQUID_GLASS_KEY) === '1'); } catch (e) {}
    var swLiquidGlassEl = sheetEl.querySelector('#swLiquidGlass');
    if (swLiquidGlassEl) {
      swLiquidGlassEl.addEventListener('click', function () {
        applyLiquidGlass(!document.documentElement.classList.contains('is-liquid-glass'));
      });
    }
    if (lgIntRange) {
      lgIntRange.addEventListener('input', function () {
        curLgInt = Math.max(0, Math.min(100, Number(lgIntRange.value) || 0));
        try { localStorage.setItem(LG_INT_KEY, String(curLgInt)); } catch (e) {}
        pushLgValues();
      });
    }
    if (lgBlurRange) {
      lgBlurRange.addEventListener('input', function () {
        curLgBlur = Math.max(0, Math.min(20, Number(lgBlurRange.value) || 0));
        try { localStorage.setItem(LG_BLUR_KEY, String(curLgBlur)); } catch (e) {}
        pushLgValues();
      });
    }
    if (lgResetBtn) {
      lgResetBtn.addEventListener('click', function () {
        curLgInt = 55; curLgBlur = 8;
        try { localStorage.setItem(LG_INT_KEY, '55'); localStorage.setItem(LG_BLUR_KEY, '8'); } catch (e) {}
        pushLgValues();
      });
    }
    sheetEl.querySelector('#swAutoShowcase').addEventListener('click', function () {
      if (window.HondaLiveBoost) {
        window.HondaLiveBoost.setShowcaseEnabled(!window.HondaLiveBoost.isShowcaseEnabled());
      }
      syncUtils();
    });
    sheetEl.querySelector('#swSfx').addEventListener('click', function () {
      if (window.HondaSoundFX) {
        window.HondaSoundFX.unlock();
        window.HondaSoundFX.setEnabled(!window.HondaSoundFX.isEnabled());
        if (window.HondaSoundFX.isEnabled()) window.HondaSoundFX.play('toggleOn');
      }
      syncUtils();
    });
    sheetEl.querySelector('#swDark').addEventListener('click', function () {
      var t = document.getElementById('themeToggle');
      if (t) t.click();
      syncUtils();
    });
    sheetEl.querySelector('#btnOpenLog').addEventListener('click', function () {
      setSettingsOpen(false);
      if (window.HondaDebugLog) window.HondaDebugLog.openPanel();
    });

    // v184 2-Slide Host Deck (Slide 1: Kontrol | Slide 2: Rangkuman Komentar Rincian) — ZERO extra vertical height!
    var inboxItems = [];
    var inboxFilter = 'all';
    var curPage = 0;
    var inboxWrap = deckEl.querySelector('#psdInboxWrap');
    var inboxCnt = deckEl.querySelector('#psdInboxCnt');
    var inboxList = deckEl.querySelector('#psdInboxList');
    var inboxReadAll = deckEl.querySelector('#psdInboxReadAll');
    var pageTabs = deckEl.querySelectorAll('.psd-ptab');
    var slidesVp = deckEl.querySelector('#psdSlidesVp');
    var queueLen = 0;

    function setDeckPage(p) {
      curPage = p === 1 ? 1 : 0;
      deckEl.classList.toggle('is-inbox-page', curPage === 1);
      Array.prototype.forEach.call(pageTabs, function (tb) {
        tb.classList.toggle('is-on', Number(tb.dataset.page) === curPage);
      });
      if (curPage === 1) renderInbox();
    }
    Array.prototype.forEach.call(pageTabs, function (tb) {
      tb.addEventListener('click', function () {
        setDeckPage(Number(tb.dataset.page) || 0);
      });
    });
    // v195 Real-time 1:1 finger-tracking swipe between Kontrol & Komen (ignores range slider drags!)
    var slidesTrack = deckEl.querySelector('#psdSlidesTrack');
    if (slidesVp && slidesTrack) {
      var sx = 0, sy = 0, dragging = false, lockedAxis = null, lastDx = 0;
      slidesVp.addEventListener('touchstart', function (ev) {
        if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.closest('.psd-sbox'))) { dragging = false; return; }
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        sx = t.clientX; sy = t.clientY; lastDx = 0; lockedAxis = null; dragging = true;
      }, { passive: true });
      slidesVp.addEventListener('touchmove', function (ev) {
        if (!dragging) return;
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        var dx = t.clientX - sx;
        var dy = t.clientY - sy;
        if (!lockedAxis) {
          if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
            lockedAxis = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
            if (lockedAxis === 'x') slidesTrack.style.transition = 'none';
          }
        }
        if (lockedAxis === 'x') {
          lastDx = dx;
          var vw = slidesVp.clientWidth || 320;
          var base = curPage === 1 ? -vw : 0;
          var nextX = Math.max(-vw * 1.08, Math.min(vw * 0.08, base + dx));
          slidesTrack.style.transform = 'translate3d(' + nextX + 'px, 0, 0)';
        }
      }, { passive: true });
      slidesVp.addEventListener('touchend', function () {
        if (!dragging) return;
        dragging = false;
        slidesTrack.style.transition = '';
        slidesTrack.style.transform = '';
        if (lockedAxis === 'x') {
          var vw = slidesVp.clientWidth || 320;
          var thresh = Math.max(44, vw * 0.16);
          if (Math.abs(lastDx) > thresh) {
            var nextPage = lastDx < 0 ? 1 : 0;
            if (nextPage !== curPage && navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
            setDeckPage(nextPage);
          }
        }
        lockedAxis = null;
      }, { passive: true });
    }
    // v195 Auto / Antri toggle synced with window.setHondaAutoSim & #psdQuickSim
    var qModeBtn = deckEl.querySelector('#psdQueueModeBtn');
    var qModeIsAuto = true;
    function renderQModeBtn() {
      if (!qModeBtn) return;
      qModeBtn.textContent = qModeIsAuto ? 'Auto' : 'Antri';
      qModeBtn.classList.toggle('is-queue', !qModeIsAuto);
      qModeBtn.title = qModeIsAuto ? 'Otomatis ganti layar saat komentar masuk' : 'Antri di daftar Komen (tap untuk tampilkan)';
    }
    try {
      var savedQm = localStorage.getItem('hondaLiveQueueMode');
      if (savedQm === 'antri') qModeIsAuto = false;
    } catch (e) {}
    if (qModeBtn) {
      qModeBtn.addEventListener('click', function () {
        qModeIsAuto = !qModeIsAuto;
        try { localStorage.setItem('hondaLiveQueueMode', qModeIsAuto ? 'auto' : 'antri'); } catch (e) {}
        if (typeof window.setHondaAutoSim === 'function') window.setHondaAutoSim(qModeIsAuto);
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
        renderQModeBtn();
      });
      renderQModeBtn();
      setTimeout(function () {
        if (!qModeIsAuto && typeof window.setHondaAutoSim === 'function') window.setHondaAutoSim(false);
      }, 900);
    }

    function escHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function fmtRp(n) {
      var v = Math.round(Number(n) || 0);
      return v > 0 ? 'Rp ' + v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
    }
    function fmtJt(n) {
      var v = Number(n) || 0;
      if (v <= 0) return '';
      var jt = v / 1000000;
      return 'DP ' + (jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1).replace('.', ',')) + 'jt';
    }
    function shortMotor(name) {
      return String(name || '').replace(/^(All New|New|NEW)\s+/i, '').replace(/\s+STANDAR\s+/i, ' ').trim();
    }
    function buildSummaryLine(it) {
      if (!it.motorName) return escHtml(it.comment);
      if (it.isCash) return 'CASH OTR → ' + (fmtRp(it.otr) || 'Cek pricelist');
      var parts = [];
      if (it.dp) parts.push('DP sistem ' + fmtJt(it.dp).replace(/^DP\s+/i, ''));
      if (it.tenor) parts.push(it.tenor + ' bln');
      var head = parts.length ? parts.join(' · ') + ' → ' : '';
      var tail = it.isDpClamped && it.requestedDp ? ' <span style="opacity:0.62;font-weight:600;">(req ' + fmtJt(it.requestedDp) + ' · blm diskon)</span>' : ' <span style="opacity:0.55;font-weight:600;">(blm diskon)</span>';
      return head + (it.cicilan ? '<strong>' + fmtRp(it.cicilan) + '/bln</strong>' + tail : escHtml(it.comment));
    }
    function updateBadge() {
      if (!inboxCnt) return;
      var unread = inboxItems.filter(function (x) { return !x.read; }).length;
      if (queueLen > 0) {
        inboxCnt.textContent = '+' + queueLen;
        inboxCnt.classList.add('has-n');
      } else if (unread > 0) {
        inboxCnt.textContent = String(unread);
        inboxCnt.classList.add('has-n');
      } else {
        inboxCnt.classList.remove('has-n');
      }
    }
    function renderInbox() {
      if (!inboxList) return;
      updateBadge();
      if (!inboxItems.length) {
        inboxList.innerHTML = '<div style="padding:18px 10px;text-align:center;font-size:11px;opacity:0.55;">Belum ada komentar masuk · ketuk Kontrol untuk kembali</div>';
        return;
      }
      var rows = inboxItems.map(function (it, idx) {
        return { it: it, idx: idx };
      }).filter(function (r) {
        return inboxFilter === 'all' ? true : !r.it.read;
      });
      if (!rows.length) {
        inboxList.innerHTML = '<div style="padding:18px 10px;text-align:center;font-size:11px;opacity:0.55;">Semua komentar sudah dicek ✓</div>';
        return;
      }
      inboxList.innerHTML = rows.map(function (r) {
        var it = r.it;
        var bCls = it.status === 'duplikat' ? ' is-dup' : (it.status === 'manual' ? ' is-wait' : '');
        var bTxt = it.status === 'duplikat' ? 'Sama' : (it.status === 'manual' ? 'Menunggu' : 'Tampil');
        var mTxt = it.motorName ? shortMotor(it.motorName) : 'Komentar';
        return '<div class="psd-icard' + (it.read ? ' is-read' : '') + '">' +
          '<button type="button" class="psd-icard-main" data-idx="' + r.idx + '">' +
          '  <div class="psd-icard-top"><strong>@' + escHtml(it.user) + '</strong><span class="psd-icard-motor">' + escHtml(mTxt) + '</span></div>' +
          '  <div class="psd-icard-res">' + buildSummaryLine(it) + '</div>' +
          '</button>' +
          '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:0 0 auto;">' +
          '  <div style="display:flex;align-items:center;gap:4px;"><span class="psd-icard-badge' + bCls + '">' + bTxt + '</span><span class="psd-icard-done" aria-hidden="true" style="width:auto;">' + (it.read ? '✓' : '') + '</span></div>' +
          (it.motorName ? '  <button type="button" class="psd-icard-rincian" data-rincian="' + r.idx + '" title="Tampilkan &amp; buka Rincian (SS)">Rincian</button>' : ((typeof window.detectHondaInfoTopic === 'function' && typeof window.normalizeHondaInfoCardTopic === 'function' && window.normalizeHondaInfoCardTopic((window.detectHondaInfoTopic(it.comment || '') || {}).topic)) ? '  <button type="button" class="psd-icard-rincian" data-infokind="' + window.normalizeHondaInfoCardTopic((window.detectHondaInfoTopic(it.comment || '') || {}).topic) + '" title="Tampilkan Kartu Info di Panggung">Kartu</button>' : '')) +
          '</div>' +
          '</div>';
      }).join('');
    }
    if (inboxWrap) {
      inboxWrap.querySelectorAll('.psd-itab').forEach(function (tb) {
        tb.addEventListener('click', function () {
          inboxFilter = tb.dataset.filter || 'all';
          inboxWrap.querySelectorAll('.psd-itab').forEach(function (x) { x.classList.toggle('is-on', x === tb); });
          renderInbox();
        });
      });
    }
    if (inboxReadAll) {
      inboxReadAll.addEventListener('click', function () {
        inboxItems.forEach(function (x) { x.read = true; });
        renderInbox();
      });
    }
    if (inboxList) {
      inboxList.addEventListener('click', function (ev) {
        var chk = ev.target && ev.target.closest && ev.target.closest('[data-chk]');
        if (chk) {
          var ci = inboxItems[Number(chk.dataset.chk)];
          if (ci) { ci.read = !ci.read; renderInbox(); }
          return;
        }
        var kBtn = ev.target && ev.target.closest && ev.target.closest('[data-infokind]');
        if (kBtn) {
          var kk = kBtn.getAttribute('data-infokind');
          if (kk && typeof window.showHondaInfoCard === 'function') window.showHondaInfoCard(kk, 8000);
          return;
        }
        var rBtn = ev.target && ev.target.closest && ev.target.closest('[data-rincian]');
        if (rBtn) {
          var ri = inboxItems[Number(rBtn.dataset.rincian)];
          if (!ri) return;
          ri.read = true;
          window.__hondaActiveViewerName = ri.user || '';
          if (navigator.vibrate) try { navigator.vibrate(14); } catch (e) {}
          if (ri.status !== 'umum' && window.HondaLiveSimulateManual) window.HondaLiveSimulateManual(ri.comment, ri.user);
          setTimeout(function () {
            var b = document.querySelector('[data-live-rincian="1"]');
            if (b) b.click();
          }, 220);
          renderInbox();
          return;
        }
        var btn = ev.target && ev.target.closest && ev.target.closest('.psd-icard-main');
        if (!btn) return;
        var it = inboxItems[Number(btn.dataset.idx)];
        if (!it) return;
        it.read = true;
        window.__hondaActiveViewerName = (it.status !== 'umum' && it.user) ? it.user : '';
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
        if (it.status !== 'umum' && window.HondaLiveSimulateManual) window.HondaLiveSimulateManual(it.comment, it.user);
        renderInbox();
      });
    }
    window.addEventListener('honda:inbox-comment', function (ev) {
      var d = ev && ev.detail;
      if (!d || !d.comment) return;
      inboxItems.unshift({
        user: d.user || 'penonton',
        comment: d.comment,
        status: d.status || 'masuk',
        motorName: d.motorName || '',
        dp: d.dp || null,
        requestedDp: d.requestedDp || null,
        isDpClamped: !!d.isDpClamped,
        tenor: d.tenor || null,
        cicilan: d.cicilan || null,
        otr: d.otr || 0,
        isCash: !!d.isCash,
        read: false
      });
      if (inboxItems.length > 80) inboxItems.length = 80;
      renderInbox();
    });
    window.addEventListener('honda:queue-update', function (ev) {
      queueLen = (ev && ev.detail && Number(ev.detail.queueLength)) || 0;
      updateBadge();
    });
    renderInbox();
  }

  function syncTenors() {
    var srcWrap = document.getElementById('tenorChips');
    var dstWrap = deckEl ? deckEl.querySelector('#psdTenors') : null;
    if (!srcWrap || !dstWrap) return;
    var chips = srcWrap.querySelectorAll('.tenor-chip');
    if (!chips.length) return;
    var listSig = Array.prototype.map.call(chips, function (c) {
      return c.dataset.tenor || c.textContent.trim();
    }).join('|');
    var activeIdx = -1;
    Array.prototype.forEach.call(chips, function (c, idx) {
      if (c.classList.contains('is-active')) activeIdx = idx;
    });
    if (dstWrap.dataset.listSig !== listSig) {
      dstWrap.dataset.listSig = listSig;
      dstWrap.style.gridTemplateColumns = 'repeat(' + chips.length + ', 1fr)';
      dstWrap.innerHTML = '';
      var lens = document.createElement('div');
      lens.className = 'psd-tenor-lens';
      lens.setAttribute('aria-hidden', 'true');
      lens.style.width = 'calc((100% - 6px) / ' + chips.length + ')';
      dstWrap.appendChild(lens);
      Array.prototype.forEach.call(chips, function (c) {
        var val = c.dataset.tenor || (c.textContent.match(/\d+/) || [''])[0];
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.tenor = val;
        b.className = 'psd-tenor' + (c.classList.contains('is-active') ? ' is-active' : '');
        b.innerHTML = val + '<span>bln</span>';
        dstWrap.appendChild(b);
      });
    } else {
      var btns = dstWrap.querySelectorAll('.psd-tenor');
      Array.prototype.forEach.call(btns, function (b, idx) {
        b.classList.toggle('is-active', idx === activeIdx);
      });
    }
    var lensEl = dstWrap.querySelector('.psd-tenor-lens');
    if (lensEl) {
      if (activeIdx >= 0) {
        lensEl.style.opacity = '1';
        lensEl.style.transform = 'translate3d(' + (activeIdx * 100) + '%, 0, 0)';
      } else {
        lensEl.style.opacity = '0';
      }
    }
  }

  function syncActionsState() {
    if (!deckEl) return;
    var pSrc = document.getElementById('promo-btn-float');
    var pDst = deckEl.querySelector('#psdBtnPromo') || null;
    var pTxt = deckEl.querySelector('#psdPromoTxt');
    if (pSrc && pDst && pDst.classList) {
      var active = pSrc.classList.contains('active');
      var muted = pSrc.classList.contains('is-muted');
      pDst.classList.toggle('is-promo-active', active);
      pDst.classList.toggle('is-promo-muted', muted && !active);
      if (pTxt) pTxt.textContent = active ? 'Aktif' : 'Promo';
    }
    var mDst = deckEl.querySelector('#psdBtnSuara');
    if (mDst) mDst.classList.toggle('is-mic-active', !!window.__hondaVoiceListening);
  }

  function syncUtils() {
    if (!deckEl || !sheetEl) return;
    var afkOn = !!(window.HondaAfkMode && window.HondaAfkMode.isEnabled());
    var ttsOn = !!(window.HondaAfkMode && window.HondaAfkMode.isTtsEnabled());
    var scOn = !!(window.HondaLiveBoost && window.HondaLiveBoost.isShowcaseEnabled());
    var sfxOn = !!(window.HondaSoundFX && window.HondaSoundFX.isEnabled());
    var sBtn = document.getElementById('honda-auto-sim-btn');
    var simOn = !!(sBtn && (sBtn.textContent || '').trim() === 'ON');
    var darkOn = document.documentElement.getAttribute('data-theme') === 'dark';

    deckEl.querySelector('#psdQuickAfk').classList.toggle('is-afk', afkOn);
    var _qSim = deckEl.querySelector('#psdQuickSim'); if (_qSim) _qSim.classList.toggle('is-on', simOn);

    var _swAk = sheetEl.querySelector('#swAutoKomen'); if (_swAk) _swAk.classList.toggle('is-on', simOn);
    var _swAf = sheetEl.querySelector('#swAfk'); if (_swAf) _swAf.classList.toggle('is-on', afkOn);
    sheetEl.querySelector('#swSuaraAfk').classList.toggle('is-on', ttsOn);
    sheetEl.querySelector('#swAutoShowcase').classList.toggle('is-on', scOn);
    sheetEl.querySelector('#swSfx').classList.toggle('is-on', sfxOn);
    sheetEl.querySelector('#swDark').classList.toggle('is-on', darkOn);
  }

  function syncFromReal() {
    if (!deckEl || dpSyncing) return;
    var mName = ((document.getElementById('motorName') || {}).textContent || 'Motor').trim();
    var midBtn = deckEl.querySelector('#psdOpenPicker');
    if (midBtn && midBtn.textContent !== mName) midBtn.textContent = mName;
    if (lastMotorTxt && lastMotorTxt !== mName) {
      triggerAnim(document.getElementById('openPicker'), 'psd-swap');
      triggerAnim(document.getElementById('resultCard'), 'psd-swap');
    }
    lastMotorTxt = mName;
    var rValEl = document.getElementById('resultValue');
    var rTxt = rValEl ? (rValEl.textContent || '').trim() : '';
    if (lastResultTxt && lastResultTxt !== rTxt) {
      triggerAnim(rValEl, 'psd-tick');
    }
    lastResultTxt = rTxt;

    var dpR = document.getElementById('dpSlider');
    var ciR = document.getElementById('cicilanSlider');
    var dpD = deckEl.querySelector('#psdDpRange');
    var ciD = deckEl.querySelector('#psdCicilRange');
    if (dpR && dpD) { dpD.min = dpR.min; dpD.max = dpR.max; dpD.step = dpR.step; dpD.value = dpR.value; var _dpMin = Number(dpR.min) || 0, _dpMax = Number(dpR.max) || 100; dpD.style.setProperty('--pct', (_dpMax > _dpMin ? (((Number(dpR.value) - _dpMin) / (_dpMax - _dpMin)) * 100) : 0).toFixed(2) + '%'); }
    if (ciR && ciD) { ciD.min = ciR.min; ciD.max = ciR.max; ciD.step = ciR.step; ciD.value = ciR.value; var _ciMin = Number(ciR.min) || 0, _ciMax = Number(ciR.max) || 100; ciD.style.setProperty('--pct', (_ciMax > _ciMin ? (((Number(ciR.value) - _ciMin) / (_ciMax - _ciMin)) * 100) : 0).toFixed(2) + '%'); }
    deckEl.querySelector('#psdDpVal').textContent = ((document.getElementById('dpValue') || {}).textContent || '—').trim();
    deckEl.querySelector('#psdCicilVal').textContent = ((document.getElementById('cicilanValueSmall') || {}).textContent || '—').trim();

    syncTenors();
    syncActionsState();
    syncUtils();
  }

  function applyMode() {
    var p = isPortraitMobile();
    var l = isLandscapeMobile();
    var active = p || l;
    document.body.classList.toggle('has-ps-deck', p);
    document.body.classList.toggle('has-ps-landscape', l);
    if (!active) setSettingsOpen(false);
    if (active) { buildUI(); ensureStageMeta(); syncFromReal(); }
  }

  var TICKER_LINES = [
    'Ketik: PCX DP 10jt 3th — langsung dihitung',
    'Syarat cukup KTP & KK · Proses 1–2 hari',
    'Bonus helm, jas hujan, toolkit, cairan ban & cover plat',
    'Free ongkir Bandung Raya (Kota, Kab. Bandung & KBB)',
    'DP & cicilan sistem belum termasuk diskon',
    'Stok rata-rata ready · Stylo inden 3–7 minggu',
    'Minat unit ini? Langsung klik link di bio ya!'
  ];
  var tickerIdx = 0;
  var tickerTimer = null;
  var servingHideTimer = null;
  var sessionStats = { comments: 0, motors: {} };
  function updateStatsBox() {
    var box = document.getElementById('pssStatsBox');
    if (!box) return;
    var topName = '', topCount = 0;
    Object.keys(sessionStats.motors).forEach(function (k) {
      if (sessionStats.motors[k] > topCount) { topCount = sessionStats.motors[k]; topName = k; }
    });
    box.textContent = 'Sesi ini: ' + sessionStats.comments + ' komentar' + (topName ? ' · Paling dicari: ' + topName + ' (' + topCount + '×)' : ' · Belum ada motor ditanya');
  }
  function ensureStageMeta() {
    if (document.getElementById('psdStageMeta')) return;
    var strip = document.querySelector('.live-ios-dealer-strip, .ios-dealer-strip');
    if (!strip || !strip.parentNode) return;
    var meta = document.createElement('div');
    meta.id = 'psdStageMeta';
    meta.innerHTML = '<div class="psd-serving" id="psdServingPill"></div><div class="psd-ticker" id="psdTickerBox"></div>';
    var target = strip.parentNode || document.querySelector('.stack');
    if (target && target.parentNode && target.id === 'resultCard') { target.after(meta); } else { strip.after(meta); }
    var tBox = meta.querySelector('#psdTickerBox');
    if (tBox) tBox.textContent = TICKER_LINES[0];
    if (!tickerTimer) {
      tickerTimer = setInterval(function () {
        var el = document.getElementById('psdTickerBox');
        if (!el || !isDualZoneActive()) return;
        el.classList.add('is-fade');
        setTimeout(function () {
          tickerIdx = (tickerIdx + 1) % TICKER_LINES.length;
          el.textContent = TICKER_LINES[tickerIdx];
          el.classList.remove('is-fade');
        }, 280);
      }, 4500);
    }
  }
  function bindLiveMetaEvents() {
    window.addEventListener('honda:tts-state', function (e) {
      var d = e.detail || {};
      var tb = document.getElementById('psdTtsBadge');
      var tt = document.getElementById('psdTtsTxt');
      var eng = String(d.engine || '').toLowerCase();
      var isOnline = !!d.online;
      var isClip = eng === 'clip:zephyr';
      var isBrowser = eng === 'browser-tts';
      var isAiZephyr = eng === 'gemini:zephyr' || eng.indexOf('gemini') === 0;
      var isGoogle = eng === 'google-id';
      var isReadyAi = eng.indexOf('ready:gemini') === 0;
      var isReadyGoogle = eng.indexOf('ready:google') === 0;
      if (tb) {
        tb.classList.toggle('is-zephyr', isAiZephyr || isReadyAi);
        tb.classList.toggle('is-google', isGoogle || isReadyGoogle);
        tb.classList.toggle('is-clip', isClip);
        tb.classList.toggle('is-browser', isBrowser);
      }
      if (tt) {
        if (isClip) tt.textContent = 'Klip Zephyr';
        else if (isAiZephyr) tt.textContent = 'AI Zephyr';
        else if (isGoogle) tt.textContent = 'Google ID';
        else if (isBrowser) tt.textContent = 'TTS HP';
        else if (isReadyAi) tt.textContent = 'AI Siap';
        else if (isReadyGoogle) tt.textContent = 'Google Siap';
        else tt.textContent = isOnline ? 'Server TTS' : 'Klip Lokal';
      }
    });
    window.addEventListener('honda:ws-state', function (e) {
      var d = e.detail || {};
      var wsOk = !!d.connected;
      var ttOk = !!(wsOk && d.tiktokConnected);
      var b = document.getElementById('psdWsBadge');
      var t = document.getElementById('psdWsTxt');
      if (b) {
        b.classList.toggle('is-live', ttOk);
        b.classList.toggle('is-standby', wsOk && !ttOk);
      }
      if (t) t.textContent = ttOk ? 'Live Terhubung' : (wsOk ? 'Menunggu TikTok' : 'Live Offline');
    });
    window.addEventListener('honda:queue-update', function (e) {
      ensureStageMeta();
      var d = e.detail || {};
      var pill = document.getElementById('psdServingPill');
      if (!pill) return;
      var parts = [];
      if (d.servingUser) parts.push('Melayani @' + String(d.servingUser).replace(/^@/, ''));
      if (d.queueLength > 0) parts.push('Antrian ' + d.queueLength);
      if (parts.length) {
        pill.textContent = parts.join(' · ');
        pill.classList.add('is-show');
        clearTimeout(servingHideTimer);
        servingHideTimer = setTimeout(function () { pill.classList.remove('is-show'); }, 7000);
      }
    });
    window.addEventListener('honda:live-chat', function (e) {
      var d = e.detail || {};
      sessionStats.comments += 1;
      if (d.motorName) sessionStats.motors[d.motorName] = (sessionStats.motors[d.motorName] || 0) + 1;
      updateStatsBox();
    });
  }
  function init() {
    buildUI();
    applyMode();
    window.addEventListener('resize', applyMode);
    window.addEventListener('orientationchange', applyMode);
    window.addEventListener('honda:afk-change', syncUtils);
    bindLiveMetaEvents();
    initSliderLoupe();
    initNonMotorTicker();
    if (isDualZoneActive()) setTimeout(ensureStageMeta, 400);
    syncTimer = setInterval(function () { if (isDualZoneActive() && !document.body.classList.contains('has-settings-open')) syncFromReal(); }, 700);

    var nameEl = document.getElementById('motorName');
    if (nameEl && typeof MutationObserver === 'function' && !motorObs) {
      motorObs = new MutationObserver(syncFromReal);
      motorObs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
  }

  // v212 Filtered Non-Motor Comment Marquee Ticker (FIFO 8, 20s cooldown, spam/URL/phone/profanity filter)
  var nmQueue = [];
  var nmRecentMap = Object.create(null);
  var nmEnabled = true;
  try {
    var savedNm = localStorage.getItem('hondaNmTickerOn');
    if (savedNm === '0') nmEnabled = false;
  } catch (e) {}
  var NM_MAX_ITEMS = 8;
  var NM_COOLDOWN_MS = 20000;
  var NM_MAX_LEN = 65;
  var NM_BAD_WORDS = /\b(slot|gacor|maxwin|togel|judol|judi|pinjol|bokep|anjing|bangsat|kontol|memek|ngentot|tolol|bego|goblok)\b/i;
  var NM_URL_RE = /(https?:\/\/|www\.|\.(com|id|net|org|xyz|info|vip|cc|io)\b|bit\.ly|linktr|t\.me|wa\.me)/i;
  var NM_NOISE_RE = /^(p|pp|ppp|tes|test|testing|ok|oke|okay|up|y|ya|sip|siap|gas|min|bang|kang|kak|bg|bro|halo|hello|hai|hi|hadir|absen|nyimak)$/i;

  function filterNonMotorText(user, raw) {
    var text = String(raw || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
    if (!text) return null;
    if (NM_URL_RE.test(text)) return null;
    var digitsOnly = text.replace(/[^0-9]/g, '');
    if (digitsOnly.length >= 8) return null;
    if (NM_BAD_WORDS.test(text)) return null;
    var clean = text.replace(/[^a-zA-Z0-9\s]/g, '').trim();
    if (clean.length < 3) return null;
    if (/^(.)\1{3,}$/i.test(clean.replace(/\s+/g, ''))) return null;
    if (NM_NOISE_RE.test(clean)) return null;
    var uKey = String(user || 'penonton').toLowerCase().trim() || 'penonton';
    var now = Date.now();
    var prev = nmRecentMap[uKey];
    if (prev && (now - prev.ts) < NM_COOLDOWN_MS && prev.text === clean.toLowerCase()) return null;
    if (prev && (now - prev.ts) < 6000) return null;
    nmRecentMap[uKey] = { ts: now, text: clean.toLowerCase() };
    if (text.length > NM_MAX_LEN) text = text.slice(0, NM_MAX_LEN - 1).trim() + '…';
    return text;
  }

  function renderNonMotorTicker() {
    var el = document.getElementById('honda-nm-ticker');
    if (!el) return;
    document.body.classList.toggle('nm-ticker-off', !nmEnabled);
    var track = el.querySelector('.nm-track');
    if (!track) return;
    if (!nmQueue.length) {
      track.classList.remove('is-running');
      track.style.removeProperty('--nm-dur');
      track.innerHTML = '<span class="nm-idle">Tanya lokasi, ongkir & syarat di komen…</span>';
      return;
    }
    var html = nmQueue.map(function (it) {
      var u = String(it.user || 'penonton').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      var t = String(it.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return '<span class="nm-item"><span class="nm-user">@' + u + '</span>' + t + '</span>';
    }).join('<span class="nm-idle">·</span>');
    track.innerHTML = html;
    var totalChars = nmQueue.reduce(function (s, x) { return s + x.user.length + x.text.length + 4; }, 0);
    var dur = Math.max(12, Math.min(38, Math.round(totalChars * 0.22 + 8)));
    track.style.setProperty('--nm-dur', dur + 's');
    if (!track.classList.contains('is-running')) {
      void track.offsetWidth;
      track.classList.add('is-running');
    }
  }

  function pushNonMotorComment(user, raw) {
    var safe = filterNonMotorText(user, raw);
    if (!safe) return false;
    var u = String(user || 'penonton').trim() || 'penonton';
    nmQueue.push({ user: u.slice(0, 18), text: safe, ts: Date.now() });
    if (nmQueue.length > NM_MAX_ITEMS) nmQueue = nmQueue.slice(-NM_MAX_ITEMS);
    renderNonMotorTicker();
    return true;
  }

  function initNonMotorTicker() {
    if (!document.getElementById('honda-nm-ticker')) {
      var bar = document.createElement('div');
      bar.id = 'honda-nm-ticker';
      bar.setAttribute('aria-live', 'polite');
      bar.innerHTML = '<span class="nm-dot" aria-hidden="true"></span><div class="nm-vp"><div class="nm-track"></div></div>';
      var stackHost = document.querySelector('.main .stack') || document.body;
      stackHost.appendChild(bar);
    }
    var tg = document.getElementById('nmTickerToggle');
    function syncTg() {
      if (!tg) return;
      tg.textContent = nmEnabled ? 'Aktif' : 'Nonaktif';
      tg.style.background = nmEnabled ? '#4A1120' : '';
      tg.style.color = nmEnabled ? '#FFFFFF' : '';
    }
    if (tg && !tg.__nmBound) {
      tg.__nmBound = true;
      tg.addEventListener('click', function () {
        nmEnabled = !nmEnabled;
        try { localStorage.setItem('hondaNmTickerOn', nmEnabled ? '1' : '0'); } catch (e) {}
        syncTg();
        renderNonMotorTicker();
      });
    }
    syncTg();
    renderNonMotorTicker();
  }

  window.pushHondaNonMotorComment = pushNonMotorComment;
  window.testHondaNonMotorComment = function (user, text) {
    return pushNonMotorComment(user || 'penonton', text || 'Bang lokasi dealernya sebelah mana ya?');
  };
  window.HondaNonMotorFilter = filterNonMotorText;

  // v223 Liquid Glass Slider Magnifier Lens (frosted convex lens, Light/Dark adaptive, 120fps pure GPU)
  function initSliderLoupe() {
    var oldSt = document.getElementById('honda-loupe-css');
    if (oldSt) oldSt.remove();
    var st = document.createElement('style');
    st.id = 'honda-loupe-css';
    st.textContent = [
      '#honda-slider-loupe {',
      '  position: fixed; left: 0; top: 0; z-index: 9990;',
      '  pointer-events: none; user-select: none; -webkit-user-select: none;',
      '  display: inline-flex; align-items: baseline; gap: 7px;',
      '  padding: 8px 15px; border-radius: 999px;',
      '  background: rgba(255,255,255,0.62);',
      '  -webkit-backdrop-filter: blur(18px) saturate(165%);',
      '  backdrop-filter: blur(18px) saturate(165%);',
      '  border: 0.75px solid rgba(255,255,255,0.88);',
      '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(0,0,0,0.06), 0 10px 28px rgba(0,0,0,0.14);',
      '  opacity: 0; will-change: transform, opacity;',
      '  transform: translate3d(-999px, -999px, 0) scale(0.84);',
      '  transition: opacity 0.14s ease;',
      '  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif;',
      '}',
      'html[data-theme="dark"] #honda-slider-loupe {',
      '  background: rgba(24,24,28,0.62);',
      '  border-color: rgba(255,255,255,0.24);',
      '  box-shadow: inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1px 0 rgba(0,0,0,0.28), 0 12px 30px rgba(0,0,0,0.52);',
      '}',
      '#honda-slider-loupe.is-on { opacity: 1; }',
      '#honda-slider-loupe .hl-k {',
      '  font-size: 9.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;',
      '  color: #4A1120; opacity: 0.92; white-space: nowrap;',
      '}',
      'html[data-theme="dark"] #honda-slider-loupe .hl-k { color: rgba(255,255,255,0.72); }',
      '#honda-slider-loupe .hl-main {',
      '  font-size: 16.5px; font-weight: 900; line-height: 1.1; letter-spacing: -0.03em;',
      '  color: #111113; font-variant-numeric: tabular-nums; white-space: nowrap;',
      '}',
      'html[data-theme="dark"] #honda-slider-loupe .hl-main { color: #FFFFFF; }',
      '#honda-slider-loupe .hl-sub {',
      '  font-size: 10.5px; font-weight: 700; line-height: 1.1;',
      '  color: rgba(17,17,19,0.56); font-variant-numeric: tabular-nums; white-space: nowrap;',
      '}',
      'html[data-theme="dark"] #honda-slider-loupe .hl-sub { color: rgba(244,244,246,0.62); }'
    ].join('\n');
    document.head.appendChild(st);

    var loupe = document.getElementById('honda-slider-loupe');
    if (!loupe) {
      loupe = document.createElement('div');
      loupe.id = 'honda-slider-loupe';
      document.body.appendChild(loupe);
    }
    loupe.innerHTML = '<span class="hl-k">DP</span><span class="hl-main">—</span><span class="hl-sub">—</span>';
    var kEl = loupe.querySelector('.hl-k');
    var mainEl = loupe.querySelector('.hl-main');
    var subEl = loupe.querySelector('.hl-sub');
    var hideTimer = null;
    var lastHapticVal = null;

    function fmtShort(raw) {
      var n = parseInt(String(raw || '0').replace(/[^0-9]/g, ''), 10) || 0;
      if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace('.', ',') + 'jt';
      if (n >= 1000) return Math.round(n / 1000) + 'rb';
      return raw || '—';
    }

    function getValues() {
      var dp = ((document.getElementById('dpValue') || document.getElementById('psdDpVal') || {}).textContent || '—').trim();
      var ci = ((document.getElementById('cicilanValueSmall') || document.getElementById('psdCicilVal') || {}).textContent || '—').trim();
      return { dp: dp, ci: ci };
    }

    function showFor(inp, mode, haptic) {
      if (!inp) return;
      clearTimeout(hideTimer);
      var vals = getValues();
      if (mode === 'dp') {
        kEl.textContent = 'DP';
        mainEl.textContent = vals.dp;
        subEl.textContent = '· ' + fmtShort(vals.ci) + '/bln';
      } else {
        kEl.textContent = 'BLN';
        mainEl.textContent = vals.ci;
        subEl.textContent = '· DP ' + fmtShort(vals.dp);
      }
      var r = inp.getBoundingClientRect();
      var min = parseFloat(inp.min || '0');
      var max = parseFloat(inp.max || '100');
      var v = parseFloat(inp.value || '0');
      var pct = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
      var thumbPad = 11;
      var thumbX = r.left + thumbPad + pct * Math.max(1, r.width - thumbPad * 2);
      var lw = loupe.offsetWidth || 184;
      var lh = loupe.offsetHeight || 36;
      var x = Math.max(10, Math.min(window.innerWidth - lw - 10, thumbX - lw / 2));
      var y = Math.max(8, r.top - lh - 14);
      loupe.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(1)';
      loupe.classList.add('is-on');
      if (haptic && lastHapticVal !== String(v)) {
        lastHapticVal = String(v);
        if (navigator.vibrate) try { navigator.vibrate(5); } catch (e) {}
      }
    }

    function forceHide() {
      clearTimeout(hideTimer);
      loupe.classList.remove('is-on');
      lastHapticVal = null;
    }
    window.__hideSliderLoupe = forceHide;

    function scheduleHide() {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(forceHide, 140);
    }
    window.addEventListener('blur', forceHide, { passive: true });
    document.addEventListener('visibilitychange', forceHide, { passive: true });

    function bindLoupe(id, mode) {
      var inp = document.getElementById(id);
      if (!inp || inp.__loupeBound) return;
      inp.__loupeBound = true;
      inp.addEventListener('pointerdown', function () { showFor(inp, mode, false); }, { passive: true });
      inp.addEventListener('touchstart', function () { showFor(inp, mode, false); }, { passive: true });
      inp.addEventListener('input', function () {
        requestAnimationFrame(function () { showFor(inp, mode, true); });
      }, { passive: true });
      inp.addEventListener('pointerup', scheduleHide, { passive: true });
      inp.addEventListener('pointercancel', scheduleHide, { passive: true });
      inp.addEventListener('touchend', scheduleHide, { passive: true });
      inp.addEventListener('touchcancel', scheduleHide, { passive: true });
      inp.addEventListener('mouseup', scheduleHide, { passive: true });
    }

    bindLoupe('psdDpRange', 'dp');
    bindLoupe('psdCicilRange', 'cicil');
  }

  window.HondaPortraitDeck = {
    sync: syncFromReal,
    isActive: isDualZoneActive,
    isLandscape: isLandscapeMobile,
    stepMotor: stepMotor,
    openSettings: function () { setSettingsOpen(true); },
    closeSettings: function () { setSettingsOpen(false); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
