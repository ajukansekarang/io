/* =========================================================
   portrait-deck.js — Dual-Zone Broadcast + iOS Frosted Glass Deck (v81)
   Khusus PORTRAIT (@media orientation: portrait & max-width: 768px)
   • Zona Atas  : Visual bersih read-only untuk penonton (frosted glass iOS)
   • Zona Bawah : Area kontrol jempol host bergaya iOS 18 frosted glass blur
   • Mode Landscape & Desktop: 100% tidak disentuh
   ========================================================= */
(function () {
  'use strict';

  var DECK_ID = 'honda-ps-deck';
  var STYLE_ID = 'honda-ps-deck-style';
  var deckEl = null;
  var syncTimer = null;
  var dpSyncing = false;
  var motorObs = null;

  function isPortraitMobile() {
    return window.matchMedia && window.matchMedia('(orientation: portrait) and (max-width: 768px)').matches;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      /* Default hidden di landscape & desktop */
      '#' + DECK_ID + ' { display: none; }',

      '@media (orientation: portrait) and (max-width: 768px) {',
      '  /* ---- ZONA ATAS: Visual Penonton (Read-Only + iOS Glass) ---- */',
      '  body.has-ps-deck {',
      '    background: radial-gradient(circle at 12% 10%, rgba(255,59,48,0.08), transparent 42%),',
      '                radial-gradient(circle at 88% 22%, rgba(0,122,255,0.06), transparent 44%),',
      '                #F2F2F7 !important;',
      '  }',
      '  [data-theme="dark"] body.has-ps-deck,',
      '  html[data-theme="dark"] body.has-ps-deck {',
      '    background: radial-gradient(circle at 15% 12%, rgba(255,59,48,0.14), transparent 45%),',
      '                radial-gradient(circle at 85% 24%, rgba(10,132,255,0.10), transparent 48%),',
      '                #0B0B0F !important;',
      '  }',
      '  body.has-ps-deck .main {',
      '    padding-bottom: calc(44dvh + env(safe-area-inset-bottom) + 8px) !important;',
      '  }',
      '  body.has-ps-deck .topbar,',
      '  body.has-ps-deck #openPicker,',
      '  body.has-ps-deck .stack > .card.d2,',
      '  body.has-ps-deck .live-ios-dealer-strip {',
      '    background: rgba(255, 255, 255, 0.72) !important;',
      '    backdrop-filter: blur(24px) saturate(180%) !important;',
      '    -webkit-backdrop-filter: blur(24px) saturate(180%) !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.75) !important;',
      '    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.85) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .topbar,',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker,',
      '  html[data-theme="dark"] body.has-ps-deck .stack > .card.d2,',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: rgba(28, 28, 32, 0.68) !important;',
      '    border: 0.5px solid rgba(255, 255, 255, 0.12) !important;',
      '    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08) !important;',
      '  }',
      '  body.has-ps-deck #openPicker {',
      '    pointer-events: none !important;',
      '    cursor: default !important;',
      '  }',
      '  body.has-ps-deck #openPicker .picker-arrow { display: none !important; }',
      '  body.has-ps-deck #dpSlider,',
      '  body.has-ps-deck #cicilanSlider {',
      '    pointer-events: none !important;',
      '    height: 6px !important;',
      '    border-radius: 999px !important;',
      '  }',
      '  body.has-ps-deck #dpSlider::-webkit-slider-thumb,',
      '  body.has-ps-deck #cicilanSlider::-webkit-slider-thumb {',
      '    width: 0 !important; height: 0 !important; opacity: 0 !important; box-shadow: none !important; border: none !important;',
      '  }',
      '  body.has-ps-deck #dpSlider::-moz-range-thumb,',
      '  body.has-ps-deck #cicilanSlider::-moz-range-thumb {',
      '    width: 0 !important; height: 0 !important; opacity: 0 !important; border: none !important;',
      '  }',

      '  /* Sembunyikan kontrol duplikat di zona atas (dipindah ke Control Deck bawah) */',
      '  body.has-ps-deck .stack > .card.d3 { display: none !important; }',
      '  body.has-ps-deck .live-bottom-actions,',
      '  body.has-ps-deck .live-actions-bar,',
      '  body.has-ps-deck .live-assist-bar,',
      '  body.has-ps-deck .la-actions,',
      '  body.has-ps-deck #liveAssistBar,',
      '  body.has-ps-deck #themeToggle,',
      '  body.has-ps-deck #honda-auto-sim-btn,',
      '  body.has-ps-deck .disclaimer { display: none !important; }',
      '  /* Nol tombol klik di seluruh zona visual atas */',
      '  body.has-ps-deck .topbar,',
      '  body.has-ps-deck .topbar *,',
      '  body.has-ps-deck #resultCard,',
      '  body.has-ps-deck #resultCard *,',
      '  body.has-ps-deck .live-ios-dealer-strip,',
      '  body.has-ps-deck .live-ios-dealer-strip *,',
      '  body.has-ps-deck #iosDealerWaBtn,',
      '  body.has-ps-deck .stack > .card.d2,',
      '  body.has-ps-deck .stack > .card.d2 * { pointer-events: none !important; cursor: default !important; }',
      '  body.has-ps-deck .topbar { padding-right: 12px !important; }',

      '  /* Sheet pilih motor dipindah rapi ke setengah bawah layar */',
      '  body.has-ps-deck .backdrop.is-open { background: rgba(0,0,0,0.08) !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; pointer-events: none !important; }',
      '  body.has-ps-deck .sheet {',
      '    top: auto !important;',
      '    bottom: 0 !important;',
      '    max-height: 46dvh !important;',
      '    height: 46dvh !important;',
      '    border-radius: 24px 24px 0 0 !important;',
      '    background: rgba(255, 255, 255, 0.84) !important;',
      '    backdrop-filter: blur(30px) saturate(190%) !important;',
      '    -webkit-backdrop-filter: blur(30px) saturate(190%) !important;',
      '    box-shadow: 0 -12px 36px rgba(0,0,0,0.14) !important;',
      '    padding-bottom: calc(10px + env(safe-area-inset-bottom)) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .sheet {',
      '    background: rgba(24, 24, 28, 0.86) !important;',
      '  }',
      '  body.has-ps-deck.has-picker-open #' + DECK_ID + ' { opacity: 0; pointer-events: none; transform: translateY(16px); }',

      '  /* ---- ZONA BAWAH: iOS 18 Frosted Glass Control Deck ---- */',
      '  #' + DECK_ID + ' {',
      '    position: fixed; left: 8px; right: 8px; bottom: calc(6px + env(safe-area-inset-bottom));',
      '    z-index: 900;',
      '    display: flex; flex-direction: column; gap: 7px;',
      '    padding: 9px 11px 10px;',
      '    border-radius: 26px;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(246,246,250,0.62) 100%);',
      '    backdrop-filter: blur(32px) saturate(195%);',
      '    -webkit-backdrop-filter: blur(32px) saturate(195%);',
      '    border: 0.5px solid rgba(255,255,255,0.82);',
      '    box-shadow: 0 12px 38px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.92);',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", sans-serif;',
      '    transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.22,1,0.36,1);',
      '  }',
      '  html[data-theme="dark"] #' + DECK_ID + ' {',
      '    background: linear-gradient(180deg, rgba(36,36,40,0.72) 0%, rgba(22,22,26,0.70) 100%);',
      '    border: 0.5px solid rgba(255,255,255,0.14);',
      '    box-shadow: 0 16px 42px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.12);',
      '  }',
      '  .psd-grabber {',
      '    width: 34px; height: 4px; border-radius: 999px; margin: 0 auto 1px;',
      '    background: rgba(60,60,67,0.22);',
      '  }',
      '  html[data-theme="dark"] .psd-grabber { background: rgba(235,235,245,0.24); }',
      '  .psd-label {',
      '    display: flex; align-items: center; justify-content: center; gap: 8px;',
      '    font-size: 9px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;',
      '    color: rgba(60,60,67,0.52); margin-top: -1px;',
      '  }',
      '  html[data-theme="dark"] .psd-label { color: rgba(235,235,245,0.48); }',

      '  /* Surface tombol iOS Frosted Glass */',
      '  .psd-btn {',
      '    border: 0.5px solid rgba(255,255,255,0.75);',
      '    background: rgba(255,255,255,0.58);',
      '    color: #1C1C1E;',
      '    border-radius: 13px; font-weight: 600; font-size: 12px;',
      '    display: flex; align-items: center; justify-content: center; gap: 5px;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.75);',
      '    cursor: pointer; -webkit-tap-highlight-color: transparent;',
      '    transition: transform 0.12s ease, background 0.18s ease, color 0.18s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-btn {',
      '    background: rgba(255,255,255,0.08); color: #F5F5F7;',
      '    border-color: rgba(255,255,255,0.10);',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.08);',
      '  }',
      '  .psd-btn:active { transform: scale(0.95); }',

      '  /* Baris 1: Motor Switcher */',
      '  .psd-motor-row { display: grid; grid-template-columns: 38px 1fr 38px; gap: 6px; }',
      '  .psd-motor-mid { height: 36px; padding: 0 10px; font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
      '  .psd-motor-nav { height: 36px; font-size: 18px; font-weight: 500; padding: 0; color: rgba(28,28,30,0.72); }',
      '  html[data-theme="dark"] .psd-motor-nav { color: rgba(245,245,247,0.76); }',

      '  /* Baris 2: Slider DP & Cicilan */',
      '  .psd-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }',
      '  .psd-sbox {',
      '    background: rgba(255,255,255,0.54);',
      '    border: 0.5px solid rgba(255,255,255,0.72);',
      '    border-radius: 14px; padding: 6px 8px 7px;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.72);',
      '  }',
      '  html[data-theme="dark"] .psd-sbox {',
      '    background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.10);',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);',
      '  }',
      '  .psd-shead { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; margin-bottom: 4px; }',
      '  .psd-sname { font-size: 9.5px; font-weight: 600; color: rgba(60,60,67,0.62); }',
      '  html[data-theme="dark"] .psd-sname { color: rgba(235,235,245,0.58); }',
      '  .psd-sval { font-size: 10.5px; font-weight: 700; color: #D70015; white-space: nowrap; }',
      '  html[data-theme="dark"] .psd-sval { color: #FF453A; }',
      '  .psd-srow { display: grid; grid-template-columns: 24px 1fr 24px; align-items: center; gap: 4px; }',
      '  .psd-nudge {',
      '    width: 24px; height: 24px; border-radius: 999px;',
      '    border: 0.5px solid rgba(0,0,0,0.06);',
      '    background: rgba(120,120,128,0.12); color: inherit; font-size: 14px; font-weight: 600;',
      '    display: grid; place-items: center; padding: 0; cursor: pointer;',
      '  }',
      '  html[data-theme="dark"] .psd-nudge { background: rgba(255,255,255,0.12); border-color: rgba(255,255,255,0.08); }',
      '  .psd-nudge:active { transform: scale(0.90); }',
      '  .psd-range { width: 100%; margin: 0; accent-color: #E60012; height: 22px; }',
      '  html[data-theme="dark"] .psd-range { accent-color: #FF453A; }',

      '  /* Baris 3: Segmented Tenor Control (iOS Style) */',
      '  .psd-tenors {',
      '    display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px;',
      '    padding: 3px; border-radius: 13px;',
      '    background: rgba(118,118,128,0.12);',
      '  }',
      '  html[data-theme="dark"] .psd-tenors { background: rgba(118,118,128,0.22); }',
      '  .psd-tenor {',
      '    height: 32px; border-radius: 10px; border: none;',
      '    background: transparent; color: #1C1C1E; font-weight: 700; font-size: 12px; line-height: 1.05;',
      '    display: flex; flex-direction: column; align-items: center; justify-content: center;',
      '    cursor: pointer; padding: 0; transition: all 0.16s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-tenor { color: rgba(245,245,247,0.88); }',
      '  .psd-tenor span { font-size: 8px; font-weight: 500; opacity: 0.62; }',
      '  .psd-tenor.is-active {',
      '    background: #FFFFFF; color: #D70015;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.10), 0 0.5px 1px rgba(0,0,0,0.06);',
      '  }',
      '  html[data-theme="dark"] .psd-tenor.is-active {',
      '    background: rgba(255,255,255,0.18); color: #FF453A;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.35), inset 0 0.5px 0 rgba(255,255,255,0.16);',
      '  }',
      '  .psd-tenor.is-active span { opacity: 0.85; }',
      '  .psd-tenor:active { transform: scale(0.95); }',

      '  /* Baris 4: 3 Aksi Utama */',
      '  .psd-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }',
      '  .psd-act { height: 37px; font-size: 12px; font-weight: 600; }',
      '  .psd-act.is-promo-active {',
      '    background: rgba(255,59,48,0.14); color: #D70015; border-color: rgba(255,59,48,0.28);',
      '  }',
      '  html[data-theme="dark"] .psd-act.is-promo-active {',
      '    background: rgba(255,69,58,0.22); color: #FF6961; border-color: rgba(255,69,58,0.32);',
      '  }',
      '  .psd-act.is-promo-muted { opacity: 0.58; }',
      '  .psd-act.is-mic-active {',
      '    background: rgba(255,59,48,0.16); color: #D70015; border-color: rgba(255,59,48,0.32);',
      '  }',

      '  /* Baris 5: Utilitas Host iOS Subtle Pills (titik indikator status, bukan blok neon!) */',
      '  .psd-utils { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }',
      '  .psd-utils-2 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-top: -1px; }',
      '  .psd-util {',
      '    height: 29px; border-radius: 10px;',
      '    border: 0.5px solid rgba(0,0,0,0.06);',
      '    background: rgba(120,120,128,0.10);',
      '    color: rgba(28,28,30,0.72);',
      '    font-size: 9.5px; font-weight: 600;',
      '    display: flex; align-items: center; justify-content: center; gap: 4px;',
      '    cursor: pointer; white-space: nowrap; padding: 0 3px;',
      '    transition: all 0.16s ease;',
      '  }',
      '  html[data-theme="dark"] .psd-util {',
      '    background: rgba(255,255,255,0.07); color: rgba(235,235,245,0.70);',
      '    border-color: rgba(255,255,255,0.08);',
      '  }',
      '  .psd-util:active { transform: scale(0.95); }',
      '  .psd-dot {',
      '    width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0;',
      '    background: rgba(142,142,147,0.48);',
      '    transition: background 0.16s ease, box-shadow 0.16s ease;',
      '  }',
      '  .psd-util.is-on {',
      '    background: rgba(255,255,255,0.78); color: #1C1C1E;',
      '    border-color: rgba(0,0,0,0.07);',
      '    box-shadow: 0 2px 6px rgba(0,0,0,0.05);',
      '  }',
      '  html[data-theme="dark"] .psd-util.is-on {',
      '    background: rgba(255,255,255,0.16); color: #FFFFFF;',
      '    border-color: rgba(255,255,255,0.14);',
      '  }',
      '  .psd-util.is-on .psd-dot { background: #30D158; box-shadow: 0 0 6px rgba(48,209,88,0.65); }',
      '  .psd-util.is-afk {',
      '    background: rgba(255,159,10,0.16); color: #B25000;',
      '    border-color: rgba(255,159,10,0.30);',
      '  }',
      '  html[data-theme="dark"] .psd-util.is-afk { background: rgba(255,159,10,0.22); color: #FFD60A; }',
      '  .psd-util.is-afk .psd-dot { background: #FF9F0A; box-shadow: 0 0 6px rgba(255,159,10,0.7); }',
      '  .psd-util.is-log {',
      '    background: rgba(0,122,255,0.10); color: #007AFF;',
      '    border-color: rgba(0,122,255,0.18);',
      '  }',
      '  html[data-theme="dark"] .psd-util.is-log { background: rgba(10,132,255,0.18); color: #64D2FF; border-color: rgba(10,132,255,0.24); }',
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
    var nextIdx = (idx + delta + names.length) % names.length;
    var target = names[nextIdx];

    if (window.HondaSoundFX && window.HondaSoundFX.play) {
      try { window.HondaSoundFX.play('chip'); } catch (e) {}
    }

    var items = document.querySelectorAll('#motorList .motor-item');
    for (var i = 0; i < items.length; i++) {
      if ((items[i].textContent || '').indexOf(target) !== -1) {
        items[i].click();
        return;
      }
    }
    var opener = document.getElementById('openPicker');
    if (opener) {
      opener.click();
      setTimeout(function () {
        var list = document.querySelectorAll('#motorList .motor-item');
        for (var j = 0; j < list.length; j++) {
          if ((list[j].textContent || '').indexOf(target) !== -1) {
            list[j].click();
            return;
          }
        }
        var cls = document.getElementById('closePicker');
        if (cls) cls.click();
      }, 60);
    }
  }

  function buildDeck() {
    if (deckEl) return deckEl;
    injectStyles();
    deckEl = document.createElement('div');
    deckEl.id = DECK_ID;
    deckEl.setAttribute('aria-label', 'Area Kontrol Host');
    deckEl.innerHTML = [
      '<div class="psd-grabber"></div>',
      '<div class="psd-label">Area Kontrol Host</div>',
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
      '<div class="psd-actions">',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnPromo"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg><span id="psdPromoTxt">Promo</span></button>',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnRincian"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg><span>Rincian</span></button>',
      '  <button type="button" class="psd-btn psd-act" id="psdBtnSuara"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg><span>Mic</span></button>',
      '</div>',
      '<div class="psd-utils">',
      '  <button type="button" class="psd-util" id="psdUtilAfk" title="Mode Asisten AFK"><span class="psd-dot"></span><span>AFK</span></button>',
      '  <button type="button" class="psd-util" id="psdUtilTts" title="Suara Klip Asisten AFK"><span class="psd-dot"></span><span>Suara AFK</span></button>',
      '  <button type="button" class="psd-util" id="psdUtilAuto" title="Auto-Showcase Ganti Motor"><span class="psd-dot"></span><span>Auto</span></button>',
      '  <button type="button" class="psd-util" id="psdUtilSim" title="Auto-Simulasi Komentar"><span class="psd-dot"></span><span>Simulasi</span></button>',
      '</div>',
      '<div class="psd-utils-2">',
      '  <button type="button" class="psd-util" id="psdUtilSfx" title="Efek Suara Tombol"><span class="psd-dot"></span><span>SFX</span></button>',
      '  <button type="button" class="psd-util" id="psdUtilTheme" title="Ganti Tema Gelap/Terang"><span id="psdThemeTxt">Tema</span></button>',
      '  <button type="button" class="psd-util is-log" id="psdUtilLog" title="Pengaturan & Log Sistem"><span>Log</span></button>',
      '</div>'
    ].join('');
    document.body.appendChild(deckEl);
    bindDeckEvents();
    return deckEl;
  }

  function bindDeckEvents() {
    deckEl.querySelector('#psdOpenPicker').addEventListener('click', function () {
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
      dr.addEventListener('input', function () { pushVal(dr.value); });
      deckEl.querySelector('#' + minusId).addEventListener('click', function () {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        var st = Number(real.step) || 1;
        var mn = Number(real.min) || 0;
        pushVal(Math.max(mn, Number(real.value) - st));
      });
      deckEl.querySelector('#' + plusId).addEventListener('click', function () {
        var real = document.getElementById(realSliderId);
        if (!real) return;
        var st = Number(real.step) || 1;
        var mx = Number(real.max) || 100;
        pushVal(Math.min(mx, Number(real.value) + st));
      });
    }
    wireSlider('psdDpRange', 'dpSlider', 'psdDpMinus', 'psdDpPlus');
    wireSlider('psdCicilRange', 'cicilanSlider', 'psdCicilMinus', 'psdCicilPlus');

    // Klik delegated untuk Tenor agar tidak pernah pegang DOM node lama
    deckEl.querySelector('#psdTenors').addEventListener('click', function (e) {
      var btn = e.target.closest('.psd-tenor');
      if (!btn) return;
      var tVal = btn.dataset.tenor;
      var liveChip = document.querySelector('#tenorChips .tenor-chip[data-tenor="' + tVal + '"]');
      if (liveChip) {
        liveChip.click();
        setTimeout(syncFromReal, 30);
      }
    });

    // Promo — langsung tembak #promo-btn-float asli
    deckEl.querySelector('#psdBtnPromo').addEventListener('click', function () {
      var b = document.getElementById('promo-btn-float');
      if (b) {
        b.click();
        setTimeout(syncActionsState, 50);
      }
    });

    // Rincian — langsung tembak [data-live-rincian="1"]
    deckEl.querySelector('#psdBtnRincian').addEventListener('click', function () {
      var b = document.querySelector('[data-live-rincian="1"]');
      if (b) b.click();
    });

    // Mic Perintah Suara Host — langsung tembak #voice-btn-float
    deckEl.querySelector('#psdBtnSuara').addEventListener('click', function () {
      var b = document.getElementById('voice-btn-float');
      if (b) {
        b.click();
        setTimeout(syncActionsState, 80);
      }
    });

    deckEl.querySelector('#psdUtilAfk').addEventListener('click', function () {
      if (window.HondaAfkMode) {
        if (window.HondaAfkMode.unlockAudio) window.HondaAfkMode.unlockAudio();
        window.HondaAfkMode.toggle();
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilTts').addEventListener('click', function () {
      if (window.HondaAfkMode) {
        if (window.HondaAfkMode.unlockAudio) window.HondaAfkMode.unlockAudio();
        window.HondaAfkMode.setTtsEnabled(!window.HondaAfkMode.isTtsEnabled());
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilSfx').addEventListener('click', function () {
      if (window.HondaSoundFX) {
        window.HondaSoundFX.unlock();
        window.HondaSoundFX.setEnabled(!window.HondaSoundFX.isEnabled());
        if (window.HondaSoundFX.isEnabled()) window.HondaSoundFX.play('toggleOn');
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilAuto').addEventListener('click', function () {
      if (window.HondaLiveBoost) {
        window.HondaLiveBoost.setShowcaseEnabled(!window.HondaLiveBoost.isShowcaseEnabled());
      }
      syncUtils();
    });
    deckEl.querySelector('#psdUtilSim').addEventListener('click', function () {
      var s = document.getElementById('honda-auto-sim-btn');
      if (s) s.click();
      setTimeout(syncUtils, 40);
    });
    deckEl.querySelector('#psdUtilTheme').addEventListener('click', function () {
      var t = document.getElementById('themeToggle');
      if (t) t.click();
      setTimeout(syncUtils, 40);
    });
    deckEl.querySelector('#psdUtilLog').addEventListener('click', function () {
      if (window.HondaDebugLog) window.HondaDebugLog.openPanel();
    });
  }

  function syncTenors() {
    var srcWrap = document.getElementById('tenorChips');
    var dstWrap = deckEl ? deckEl.querySelector('#psdTenors') : null;
    if (!srcWrap || !dstWrap) return;
    var chips = srcWrap.querySelectorAll('.tenor-chip');
    if (!chips.length) return;
    var sig = Array.prototype.map.call(chips, function (c) {
      return (c.dataset.tenor || c.textContent.trim()) + ':' + (c.classList.contains('is-active') ? '1' : '0');
    }).join('|');
    if (dstWrap.dataset.sig === sig) return;
    dstWrap.dataset.sig = sig;
    dstWrap.style.gridTemplateColumns = 'repeat(' + chips.length + ', 1fr)';
    dstWrap.innerHTML = '';
    Array.prototype.forEach.call(chips, function (c) {
      var val = c.dataset.tenor || (c.textContent.match(/\d+/) || [''])[0];
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.tenor = val;
      b.className = 'psd-tenor' + (c.classList.contains('is-active') ? ' is-active' : '');
      b.innerHTML = val + '<span>bln</span>';
      dstWrap.appendChild(b);
    });
  }

  function syncActionsState() {
    if (!deckEl) return;
    var pSrc = document.getElementById('promo-btn-float');
    var pDst = deckEl.querySelector('#psdBtnPromo');
    var pTxt = deckEl.querySelector('#psdPromoTxt');
    if (pSrc && pDst) {
      var active = pSrc.classList.contains('active');
      var muted = pSrc.classList.contains('is-muted');
      pDst.classList.toggle('is-promo-active', active);
      pDst.classList.toggle('is-promo-muted', muted && !active);
      if (pTxt) pTxt.textContent = active ? 'Aktif' : 'Promo';
    }
    var mDst = deckEl.querySelector('#psdBtnSuara');
    if (mDst) {
      mDst.classList.toggle('is-mic-active', !!window.__hondaVoiceListening);
    }
  }

  function syncUtils() {
    if (!deckEl) return;
    var uAfk = deckEl.querySelector('#psdUtilAfk');
    var uTts = deckEl.querySelector('#psdUtilTts');
    var uSfx = deckEl.querySelector('#psdUtilSfx');
    var uAuto = deckEl.querySelector('#psdUtilAuto');
    if (window.HondaAfkMode) {
      uAfk.classList.toggle('is-afk', window.HondaAfkMode.isEnabled());
      uTts.classList.toggle('is-on', window.HondaAfkMode.isTtsEnabled());
    }
    if (window.HondaSoundFX) {
      uSfx.classList.toggle('is-on', window.HondaSoundFX.isEnabled());
    }
    if (window.HondaLiveBoost) {
      uAuto.classList.toggle('is-on', window.HondaLiveBoost.isShowcaseEnabled());
    }
    var uSim = deckEl.querySelector('#psdUtilSim');
    var sBtn = document.getElementById('honda-auto-sim-btn');
    if (uSim && sBtn) {
      uSim.classList.toggle('is-on', (sBtn.textContent || '').trim() === 'ON');
    }
    var tTxt = deckEl.querySelector('#psdThemeTxt');
    if (tTxt) {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      tTxt.textContent = isDark ? 'Mode Terang' : 'Mode Gelap';
    }
  }

  function syncFromReal() {
    if (!deckEl || dpSyncing) return;
    var mName = (document.getElementById('motorName') || {}).textContent || 'Motor';
    var midBtn = deckEl.querySelector('#psdOpenPicker');
    if (midBtn) midBtn.textContent = mName.trim();

    var dpR = document.getElementById('dpSlider');
    var ciR = document.getElementById('cicilanSlider');
    var dpD = deckEl.querySelector('#psdDpRange');
    var ciD = deckEl.querySelector('#psdCicilRange');
    if (dpR && dpD) {
      dpD.min = dpR.min; dpD.max = dpR.max; dpD.step = dpR.step; dpD.value = dpR.value;
    }
    if (ciR && ciD) {
      ciD.min = ciR.min; ciD.max = ciR.max; ciD.step = ciR.step; ciD.value = ciR.value;
    }
    var dpVal = (document.getElementById('dpValue') || {}).textContent || '—';
    var ciVal = (document.getElementById('cicilanValueSmall') || {}).textContent || '—';
    deckEl.querySelector('#psdDpVal').textContent = dpVal.trim();
    deckEl.querySelector('#psdCicilVal').textContent = ciVal.trim();

    syncTenors();
    syncActionsState();
    syncUtils();
  }

  function applyMode() {
    var active = isPortraitMobile();
    document.body.classList.toggle('has-ps-deck', active);
    if (active) {
      buildDeck();
      syncFromReal();
    }
  }

  function init() {
    buildDeck();
    applyMode();
    window.addEventListener('resize', applyMode);
    window.addEventListener('orientationchange', applyMode);
    window.addEventListener('honda:afk-change', syncUtils);
    syncTimer = setInterval(function () {
      if (isPortraitMobile()) syncFromReal();
    }, 350);

    var nameEl = document.getElementById('motorName');
    if (nameEl && typeof MutationObserver === 'function' && !motorObs) {
      motorObs = new MutationObserver(syncFromReal);
      motorObs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
  }

  window.HondaPortraitDeck = {
    sync: syncFromReal,
    isActive: isPortraitMobile,
    stepMotor: stepMotor
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
