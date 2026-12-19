/* =========================================================
   hero-showroom.js — 3D Break-Out Hero Showroom (v133)
   Dibangun 1:1 mengikuti blueprint disetujui user (1000028539.jpg):
   - Header iOS simetris: Logo Honda (kiri) | Dynamic Island (tengah) | Judul (kanan)
   - Hero Stage besar (#openPicker) dengan watermark raksasa, 4 chip vertikal kiri,
     judul + OTR kiri-bawah, dan motor BESAR hadap kanan menembus tipis atas stage
     + roda depan menembus ke tepi kanan kartu hasil cicilan (#resultCard)
   - #resultCard compact 2-baris rata kiri (Rp X /bln + pill /hari, DP · Tenor)
     sehingga roda depan motor 0% menutupi angka
   - Mendukung Light (Satin Dusty Rose) & Dark (Royal Wine Cinema)
   - Zero nested backdrop-filter (tetap 60fps di Android)
   ========================================================= */
(function () {
  'use strict';

  var STYLE_ID = 'honda-hero-showroom-css';
  var HERO_VER = '133';

  var HERO_CUTOUTS = [
    { rx: /stylo\s*160.*cbs/i, src: 'hero-stylo-cbs.png?v=' + HERO_VER },
    { rx: /stylo\s*160/i, src: 'hero-stylo-160.png?v=' + HERO_VER },
    { rx: /pcx\s*160.*cbs/i, src: 'hero-pcx-cbs.png?v=' + HERO_VER },
    { rx: /pcx\s*160/i, src: 'hero-pcx-160.png?v=' + HERO_VER },
    { rx: /adv\s*160.*cbs/i, src: 'hero-adv-cbs.png?v=' + HERO_VER },
    { rx: /adv\s*160/i, src: 'hero-adv-abs.png?v=' + HERO_VER },
    { rx: /vario\s*160.*abs/i, src: 'hero-vario-evo-abs.png?v=' + HERO_VER },
    { rx: /vario\s*160/i, src: 'hero-vario-evo-cbs.png?v=' + HERO_VER },
    { rx: /vario\s*125/i, src: 'hero-vario-125.png?v=' + HERO_VER },
    { rx: /scoopy/i, src: 'hero-scoopy-ps.png?v=' + HERO_VER },
    { rx: /genio/i, src: 'hero-genio-iss.png?v=' + HERO_VER },
    { rx: /beat.*street/i, src: 'hero-beat-street.png?v=' + HERO_VER },
    { rx: /beat.*(deluxe|iss|smart\s*key)/i, src: 'hero-beat-iss.png?v=' + HERO_VER },
    { rx: /beat/i, src: 'hero-beat-cbs.png?v=' + HERO_VER }
  ];

  function findCutout(name) {
    var s = String(name || '');
    for (var i = 0; i < HERO_CUTOUTS.length; i++) {
      if (HERO_CUTOUTS[i].rx.test(s)) return HERO_CUTOUTS[i].src;
    }
    return null;
  }

  function makeWatermark(name) {
    var s = String(name || '').replace(/^(all\s+new|new)\s+/i, '').trim();
    if (/pcx\s*160/i.test(s)) return 'PCX 160';
    if (/stylo\s*160/i.test(s)) return 'STYLO 160';
    if (/adv\s*160/i.test(s)) return 'ADV 160';
    if (/vario\s*160/i.test(s)) return 'VARIO 160';
    if (/vario\s*125/i.test(s)) return 'VARIO 125';
    if (/beat/i.test(s)) return 'BEAT';
    if (/scoopy/i.test(s)) return 'SCOOPY';
    if (/genio/i.test(s)) return 'GENIO';
    if (/crf\s*150/i.test(s)) return 'CRF 150L';
    if (/crf\s*250/i.test(s)) return 'CRF 250';
    if (/cb\s*150\s*x/i.test(s)) return 'CB150X';
    if (/cb\s*150\s*r/i.test(s)) return 'CB150R';
    if (/cbr\s*150/i.test(s)) return 'CBR 150';
    if (/cbr\s*250/i.test(s)) return 'CBR 250';
    return s.split(/\s+/).slice(0, 2).join(' ').toUpperCase() || 'HONDA';
  }

  function makeSpecs(name) {
    var low = String(name || '').toLowerCase();
    var out = [];
    if (/160/.test(low)) out.push({ icon: 'engine', label: '160cc eSP+' });
    else if (/250/.test(low)) out.push({ icon: 'engine', label: '250cc' });
    else if (/150/.test(low)) out.push({ icon: 'engine', label: '150cc' });
    else if (/125/.test(low)) out.push({ icon: 'engine', label: '125cc eSP' });
    else if (/110|beat|genio|scoopy/.test(low)) out.push({ icon: 'engine', label: '110cc eSP' });

    if (/\babs\b/.test(low)) out.push({ icon: 'brake', label: 'ABS' });
    else if (/\bcbs\b/.test(low)) out.push({ icon: 'brake', label: 'CBS' });

    if (/smart\s*key|keyless|prestige|stylish|abs|roadsync/.test(low)) out.push({ icon: 'key', label: 'Smart Key' });
    else if (/\biss\b/.test(low)) out.push({ icon: 'key', label: 'ISS' });

    if (/stylo/.test(low)) out.push({ icon: 'clock', label: 'INDEN 3–7 MGG', cls: 'is-indent' });
    else out.push({ icon: 'check', label: 'READY', cls: 'is-ready' });

    return out.slice(0, 4);
  }

  function specSvg(kind) {
    if (kind === 'brake') return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="5.5"/><path d="M5.5 8h5"/></svg>';
    if (kind === 'key') return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="5.5" cy="8" r="2.6"/><path d="M8.1 8H14M11.5 8v2.2"/></svg>';
    if (kind === 'check') return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="5.8"/><path d="M5.4 8.2l1.8 1.8 3.5-3.6"/></svg>';
    if (kind === 'clock') return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="8" cy="8" r="5.8"/><path d="M8 4.8v3.5l2.2 1.4"/></svg>';
    return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="5" width="11" height="6.5" rx="1.5"/><path d="M5.5 5V3.5M10.5 5V3.5"/></svg>';
  }

  function injectStyles() {
    var old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '/* === HERO SHOWROOM 1:1 BLUEPRINT (v133) === */',
      /* Light Mode: Satin Dusty Rose */
      'html:has(body.has-ps-deck), body.has-ps-deck {',
      '  background-color: #B48490 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 85% 42% at 18% 4%, rgba(255,240,243,0.44) 0%, transparent 56%),',
      '    radial-gradient(ellipse 70% 45% at 88% 20%, rgba(112,43,64,0.34) 0%, transparent 60%),',
      '    radial-gradient(ellipse 78% 44% at 16% 74%, rgba(128,50,72,0.28) 0%, transparent 64%),',
      '    linear-gradient(160deg, #D5B3BC 0%, #B48490 48%, #7F4F5C 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',
      /* Dark Mode: Royal Wine Cinema */
      'html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck {',
      '  background-color: #160B10 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 76% 40% at 16% 6%, rgba(210,139,150,0.22) 0%, transparent 56%),',
      '    radial-gradient(ellipse 68% 46% at 86% 20%, rgba(112,43,64,0.44) 0%, transparent 60%),',
      '    radial-gradient(ellipse 72% 42% at 20% 70%, rgba(56,22,35,0.74) 0%, transparent 62%),',
      '    linear-gradient(158deg, #2A111B 0%, #160B10 52%, #0C0508 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',

      '@media (orientation: portrait) and (max-width: 768px) {',
      '  body.has-ps-deck .main .stack {',
      '    overflow: visible !important;',
      '    background: transparent !important;',
      '    border: none !important;',
      '    box-shadow: none !important;',
      '    backdrop-filter: none !important;',
      '    -webkit-backdrop-filter: none !important;',
      '    padding: 0 4px !important;',
      '    gap: 8px !important;',
      '  }',

      /* 1. HEADER iOS SIMETRIS: Honda (kiri) | Dynamic Island (tengah) | Judul (kanan) */
      '  html body.has-ps-deck .header {',
      '    position: relative !important;',
      '    z-index: 12 !important;',
      '    display: grid !important;',
      '    grid-template-columns: 1fr auto 1fr !important;',
      '    align-items: center !important;',
      '    gap: 8px !important;',
      '    padding: 7px 14px !important;',
      '    min-height: 48px !important;',
      '    border-radius: 18px !important;',
      '    background: linear-gradient(160deg, rgba(255,246,248,0.52) 0%, rgba(220,182,192,0.34) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.68) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.78), 0 8px 20px -12px rgba(34,12,20,0.32) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .header {',
      '    background: linear-gradient(160deg, rgba(96,36,54,0.42) 0%, rgba(36,16,24,0.64) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.18) !important;',
      '  }',
      '  html body.has-ps-deck .header .brand {',
      '    display: contents !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-logo {',
      '    grid-column: 1 !important; justify-self: start !important;',
      '    width: 42px !important; height: 32px !important; padding: 0 !important;',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-logo img {',
      '    filter: brightness(0.28) sepia(0.55) hue-rotate(305deg) saturate(2.1) drop-shadow(0 1px 1px rgba(255,255,255,0.45)) !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text {',
      '    grid-column: 3 !important; justify-self: end !important; text-align: right !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text strong {',
      '    font-size: 11px !important; line-height: 1.15 !important; font-weight: 800 !important;',
      '    color: #2D111C !important; white-space: normal !important; max-width: 96px !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .header .brand-text strong { color: #F5E6E9 !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .header .brand-logo img { filter: brightness(1) drop-shadow(0 1px 2px rgba(0,0,0,0.45)) !important; }',
      '  html body.has-ps-deck .header .brand-text span { display: none !important; }',
      '  html body.has-ps-deck .header #liveToastHost, html body.has-ps-deck .header .island-wrap, html body.has-ps-deck .header > .status-pill, html body.has-ps-deck .header > *:not(.brand) {',
      '    grid-column: 2 !important; justify-self: center !important;',
      '  }',

      /* 2. HERO STAGE CARD (#openPicker) — Panggung raksasa tempat motor tampil bintang utama! */
      '  html body.has-ps-deck #openPicker {',
      '    position: relative !important;',
      '    overflow: visible !important;',
      '    height: 212px !important; min-height: 212px !important;',
      '    margin-top: 2px !important;',
      '    margin-bottom: 4px !important;',
      '    padding: 14px 16px !important;',
      '    border-radius: 24px !important;',
      '    display: flex !important;',
      '    align-items: flex-end !important;',
      '    justify-content: flex-start !important;',
      '    background: linear-gradient(155deg, rgba(255,247,249,0.52) 0%, rgba(228,194,204,0.34) 55%, rgba(190,138,152,0.30) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.72) !important;',
      '    box-shadow: inset 0 1.5px 1px rgba(255,255,255,0.80), inset 0 -2px 12px rgba(66,27,41,0.12), 0 16px 32px -14px rgba(34,12,20,0.36) !important;',
      '    z-index: 6 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker {',
      '    background: linear-gradient(155deg, rgba(102,38,57,0.46) 0%, rgba(54,22,33,0.62) 56%, rgba(22,10,15,0.80) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.22) !important;',
      '    box-shadow: inset 0 1.5px 1px rgba(241,221,224,0.24), inset 0 -2px 14px rgba(0,0,0,0.48), 0 18px 36px -12px rgba(0,0,0,0.62) !important;',
      '  }',

      /* Background terkunci rapi di dalam radius 24px (spotlight + watermark raksasa) */
      '  .hs-bg-layer {',
      '    position: absolute; inset: 0; border-radius: 24px; overflow: hidden; pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-spotlight {',
      '    position: absolute; top: -20%; left: 10%; width: 85%; height: 140%;',
      '    background: radial-gradient(ellipse at 65% 42%, rgba(255,244,246,0.48) 0%, transparent 66%);',
      '    transform: translate3d(var(--hs-px, 0px), var(--hs-py, 0px), 0);',
      '    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-spotlight {',
      '    background: radial-gradient(ellipse at 65% 42%, rgba(218,148,160,0.26) 0%, transparent 66%);',
      '  }',
      /* Watermark raksasa persis blueprint (PCX 160 / STYLO 160 melintang di belakang motor) */
      '  .hs-watermark {',
      '    position: absolute; top: 10px; left: 12px; right: 12px; text-align: center;',
      '    font-size: 62px; font-weight: 900; letter-spacing: -0.05em; line-height: 0.9;',
      '    background: linear-gradient(180deg, rgba(112,43,64,0.82) 0%, rgba(166,76,97,0.34) 100%);',
      '    -webkit-background-clip: text; background-clip: text; color: transparent;',
      '    white-space: nowrap; overflow: hidden;',
      '    transform: translate3d(var(--hs-wx, 0px), 0, 0);',
      '    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-watermark {',
      '    background: linear-gradient(180deg, rgba(241,221,224,0.40) 0%, rgba(210,139,150,0.10) 100%);',
      '    -webkit-background-clip: text; background-clip: text; color: transparent;',
      '  }',

      /* 4 Chip spesifikasi vertikal di kiri */
      '  .hs-specs-col {',
      '    position: absolute; left: 14px; top: 54px; z-index: 5;',
      '    display: flex; flex-direction: column; align-items: flex-start; gap: 5px; pointer-events: none;',
      '  }',
      '  .hs-vchip {',
      '    display: inline-flex; align-items: center; gap: 4px;',
      '    padding: 3.5px 9px 3.5px 7px; border-radius: 999px;',
      '    font-size: 9px; font-weight: 700; letter-spacing: 0.01em; color: #FFFFFF;',
      '    background: rgba(118,62,78,0.68);',
      '    border: 0.6px solid rgba(255,244,246,0.38);',
      '    box-shadow: 0 3px 10px -4px rgba(30,10,18,0.32);',
      '    white-space: nowrap;',
      '  }',
      '  .hs-vchip svg { width: 10px; height: 10px; flex-shrink: 0; opacity: 0.92; }',
      '  .hs-vchip.is-ready { background: rgba(74,116,86,0.78); border-color: rgba(215,255,225,0.40); }',
      '  .hs-vchip.is-indent { background: rgba(168,94,22,0.82); border-color: rgba(255,232,196,0.42); }',
      '  html[data-theme="dark"] .hs-vchip { background: rgba(241,221,224,0.16); color: #F5E6E9; border-color: rgba(241,221,224,0.22); }',
      '  html[data-theme="dark"] .hs-vchip.is-ready { background: rgba(48,209,88,0.24); color: #8EF5A8; border-color: rgba(48,209,88,0.40); }',
      '  html[data-theme="dark"] .hs-vchip.is-indent { background: rgba(255,159,10,0.26); color: #FFD480; border-color: rgba(255,159,10,0.42); }',

      /* Judul & OTR di kiri-bawah stage */
      '  html body.has-ps-deck #openPicker .picker-body {',
      '    position: relative; z-index: 6; max-width: 58%; text-align: left; gap: 1px !important;',
      '  }',
      '  html body.has-ps-deck #openPicker .picker-label, html body.has-ps-deck #openPicker .picker-arrow { display: none !important; }',
      '  html body.has-ps-deck #openPicker #motorName {',
      '    font-size: 17px !important; font-weight: 900 !important; letter-spacing: -0.025em; line-height: 1.08;',
      '    color: #FFFFFF !important;',
      '    text-shadow: 0 2px 10px rgba(34,12,20,0.58) !important;',
      '  }',
      '  html body.has-ps-deck #openPicker #motorPrice {',
      '    font-size: 11px !important; font-weight: 700 !important;',
      '    color: rgba(255,246,248,0.92) !important;',
      '    text-shadow: 0 1px 6px rgba(34,12,20,0.48) !important;',
      '  }',
      '  html body.has-ps-deck #openPicker #motorEmoji { display: none !important; }',
  '  html body.has-ps-deck #openPicker #honda-stock-badge { display: none !important; }',

      /* Motor BESAR Break-Out 3D:
         - Spion nembus super tipis ke atas tepi stage (zero nabrak Header!)
         - Roda depan menembus keluar bawah-kanan MELAYANG di atas tepi kanan #resultCard! */
      '  .hs-bike-wrap {',
      '    position: absolute; right: -6px; bottom: -26px; width: 238px; height: 228px;',
      '    display: flex; align-items: flex-end; justify-content: flex-end;',
      '    pointer-events: none; z-index: 9;',
      '    transform: translate3d(var(--hs-bx, 0px), var(--hs-by, 0px), 0);',
      '    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);',
      '    will-change: transform;',
      '  }',
      '  .hs-ground-shadow {',
      '    position: absolute; left: 20%; right: 6%; bottom: 18px; height: 18px; border-radius: 50%;',
      '    background: radial-gradient(ellipse at center, rgba(24,8,14,0.42) 0%, transparent 74%);',
      '    pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-bike-img {',
      '    position: relative; z-index: 1;',
      '    max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block;',
      '    filter: drop-shadow(0 14px 18px rgba(24,8,14,0.46));',
      '  }',
      '  .hs-bike-img.is-fallback {',
      '    width: 162px; height: 162px; border-radius: 22px; margin: 0 18px 46px 0; padding: 8px; box-sizing: border-box;',
      '    background: #F7ECEE; border: 1px solid rgba(255,255,255,0.85);',
      '  }',

      /* 3. KARTU HASIL CICILAN COMPACT (#resultCard) — Rata Kiri! Area kanan lega untuk roda depan motor */
      '  html body.has-ps-deck #resultCard {',
      '    position: relative !important;',
      '    z-index: 4 !important;',
      '    padding: 12px 104px 12px 16px !important;',
      '    border-radius: 18px !important;',
      '    text-align: left !important;',
      '    background: linear-gradient(110deg, #5B1E33 0%, #481728 58%, #36101E 100%) !important;',
      '    border: 0.75px solid rgba(255,222,230,0.22) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.20), 0 12px 26px -12px rgba(28,8,16,0.52) !important;',
      '    display: flex !important; flex-direction: column !important; align-items: flex-start !important; gap: 3px !important;',
      '  }',
      '  html body.has-ps-deck #resultCard .result-label { display: none !important; }',
      '  html body.has-ps-deck #resultCard .result-main {',
      '    display: flex !important; align-items: baseline !important; flex-wrap: nowrap !important; gap: 4px !important;',
      '    justify-content: flex-start !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue {',
      '    font-size: 26px !important; font-weight: 900 !important; letter-spacing: -0.03em !important; line-height: 1.05 !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue small { font-size: 13px !important; font-weight: 700 !important; }',
      '  html body.has-ps-deck #resultCard .result-daily, html body.has-ps-deck #resultCard #resDaily {',
      '    font-size: 9.5px !important; padding: 2px 8px !important; margin: 2px 0 0 0 !important;',
      '    background: rgba(255,255,255,0.14) !important; border: 0.6px solid rgba(255,255,255,0.22) !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resMeta {',
      '    width: auto !important; border-top: none !important; padding-top: 2px !important; margin-top: 1px !important;',
      '    display: flex !important; gap: 10px !important; justify-content: flex-start !important;',
      '    font-size: 10.5px !important; opacity: 0.90 !important; flex-direction: row !important; align-items: center !important;',
      '  }',

      /* 4. SLIDER & DEALER STRIP — iOS frosted dusty rose / dark wine glass */
      '  html body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(180deg, rgba(255,247,249,0.44) 0%, rgba(220,182,192,0.28) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.58) !important;',
      '    border-radius: 16px !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(180deg, rgba(96,36,54,0.32) 0%, rgba(34,15,22,0.58) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.16) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(180deg, rgba(255,247,249,0.48) 0%, rgba(220,182,192,0.30) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.62) !important;',
      '    border-radius: 15px !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(180deg, rgba(96,36,54,0.32) 0%, rgba(34,15,22,0.58) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.16) !important;',
      '  }',
      '}',

      /* Sembunyikan layer hero portrait saat Landscape atau Desktop */
      '@media not all and (orientation: portrait) and (max-width: 768px) {',
      '  .hs-bg-layer, .hs-specs-col, .hs-bike-wrap { display: none !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureHeroDom() {
    var picker = document.getElementById('openPicker');
    if (!picker) return null;
    var bg = picker.querySelector('.hs-bg-layer');
    if (!bg) {
      bg = document.createElement('div');
      bg.className = 'hs-bg-layer';
      bg.innerHTML = '<div class="hs-spotlight"></div><div class="hs-watermark" id="hsWatermark">HONDA</div>';
      picker.insertBefore(bg, picker.firstChild);
    }
    var specs = picker.querySelector('.hs-specs-col');
    if (!specs) {
      specs = document.createElement('div');
      specs.className = 'hs-specs-col';
      specs.id = 'hsSpecs';
      picker.appendChild(specs);
    }
    var bikeWrap = picker.querySelector('.hs-bike-wrap');
    if (!bikeWrap) {
      bikeWrap = document.createElement('div');
      bikeWrap.className = 'hs-bike-wrap';
      bikeWrap.innerHTML = '<div class="hs-ground-shadow"></div><img class="hs-bike-img" id="hsBikeImg" alt="Honda">';
      picker.appendChild(bikeWrap);
    }
    return {
      picker: picker,
      wm: document.getElementById('hsWatermark'),
      specs: document.getElementById('hsSpecs'),
      img: document.getElementById('hsBikeImg')
    };
  }

  var lastMotor = '';
  function syncHero() {
    var dom = ensureHeroDom();
    if (!dom) return;
    var nameEl = document.getElementById('motorName');
    var motorName = nameEl ? String(nameEl.textContent || '').trim() : '';
    if (!motorName) return;

    if (dom.wm) dom.wm.textContent = makeWatermark(motorName);
    if (dom.specs) {
      var list = makeSpecs(motorName);
      dom.specs.innerHTML = list.map(function (it) {
        return '<span class="hs-vchip ' + (it.cls || '') + '">' + specSvg(it.icon) + '<span>' + it.label + '</span></span>';
      }).join('');
    }
    if (dom.img) {
      var cut = findCutout(motorName);
      if (cut) {
        if (dom.img.getAttribute('data-src') !== cut) {
          dom.img.src = cut;
          dom.img.setAttribute('data-src', cut);
        }
        dom.img.classList.remove('is-fallback');
      } else {
        var origImg = document.querySelector('#motorEmoji img');
        var src = origImg ? origImg.getAttribute('src') : '';
        if (src && dom.img.getAttribute('data-src') !== src) {
          dom.img.src = src;
          dom.img.setAttribute('data-src', src);
        }
        dom.img.classList.add('is-fallback');
      }
      dom.img.alt = motorName;
    }
    if (motorName !== lastMotor) {
      lastMotor = motorName;
      pulseParallax(6);
    }
  }

  function pulseParallax(offset) {
    var picker = document.getElementById('openPicker');
    if (!picker) return;
    var o = Number(offset) || 5;
    picker.style.setProperty('--hs-bx', o + 'px');
    picker.style.setProperty('--hs-by', (-Math.abs(o) * 0.25) + 'px');
    picker.style.setProperty('--hs-wx', (-o * 0.9) + 'px');
    picker.style.setProperty('--hs-px', (o * 1.1) + 'px');
    clearTimeout(picker.__hsTimer);
    picker.__hsTimer = setTimeout(function () {
      picker.style.setProperty('--hs-bx', '0px');
      picker.style.setProperty('--hs-by', '0px');
      picker.style.setProperty('--hs-wx', '0px');
      picker.style.setProperty('--hs-px', '0px');
    }, 320);
  }

  function bindObservers() {
    var nameEl = document.getElementById('motorName');
    if (nameEl && typeof MutationObserver === 'function') {
      new MutationObserver(syncHero).observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
    var emojiEl = document.getElementById('motorEmoji');
    if (emojiEl && typeof MutationObserver === 'function') {
      new MutationObserver(syncHero).observe(emojiEl, { childList: true, subtree: true });
    }
    document.addEventListener('input', function (ev) {
      var t = ev && ev.target;
      if (!t || !t.id) return;
      if (t.id === 'psdDpRange' || t.id === 'psdCicilRange' || t.id === 'dpSlider' || t.id === 'cicilanSlider') {
        var v = Number(t.value || 0);
        var max = Number(t.max || 100) || 100;
        var norm = (v / max) * 2 - 1;
        var picker = document.getElementById('openPicker');
        if (picker) {
          picker.style.setProperty('--hs-bx', (norm * -6).toFixed(1) + 'px');
          picker.style.setProperty('--hs-by', (Math.abs(norm) * -2).toFixed(1) + 'px');
          picker.style.setProperty('--hs-wx', (norm * 9).toFixed(1) + 'px');
          picker.style.setProperty('--hs-px', (norm * 10).toFixed(1) + 'px');
        }
      }
    }, { passive: true });
  }

  function init() {
    injectStyles();
    ensureHeroDom();
    syncHero();
    bindObservers();
  }

  window.HondaHeroShowroom = { sync: syncHero, pulseParallax: pulseParallax };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', syncHero);
})();
