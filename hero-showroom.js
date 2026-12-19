/* =========================================================
   hero-showroom.js — True iOS Liquid Glass Hero Showroom (v140)
   - Referensi kaca: 1000028610.jpg (ultra-bening, hairline 1px, inner glow)
   - 18 cut-out ULTRA-HD dari motor hd.zip (pelek & jari-jari 100% utuh)
   - Fix logo Honda kepotong, regex VARIO EVO 160 / RoadSync / Deluxe SK / Nitro
   - Zero kotak putih fallback (unit tanpa foto tampil emblem Honda transparan)
   - #resultCard 100% rata kiri lurus, roda depan motor 0% nutupin angka
   - Animasi halus 60fps: hsFloat + hsShadowBreath + parallax 3D
   - Zero nested backdrop-filter (ringan di Android)
   ========================================================= */
(function () {
  'use strict';

  var STYLE_ID = 'honda-hero-showroom-css';
  var HERO_VER = '136'; // Base PNGs v136; stylo-cbs updated v140

  var HERO_CUTOUTS = [
    { rx: /stylo\s*160.*cbs/i, src: 'hero-stylo-cbs.png?v=140' },
    { rx: /stylo\s*160/i, src: 'hero-stylo-160.png?v=' + HERO_VER },
    { rx: /pcx\s*160.*road\s*sync/i, src: 'hero-pcx-roadsync.png?v=' + HERO_VER },
    { rx: /pcx\s*160.*cbs/i, src: 'hero-pcx-cbs.png?v=' + HERO_VER },
    { rx: /pcx\s*160/i, src: 'hero-pcx-160.png?v=' + HERO_VER },
    { rx: /adv\s*160.*cbs/i, src: 'hero-adv-cbs.png?v=' + HERO_VER },
    { rx: /adv\s*160/i, src: 'hero-adv-abs.png?v=' + HERO_VER },
    { rx: /vario\s*(?:evo\s*)?160.*nitro/i, src: 'hero-vario-evo-nitro.png?v=' + HERO_VER },
    { rx: /vario\s*(?:evo\s*)?160.*abs/i, src: 'hero-vario-evo-abs.png?v=' + HERO_VER },
    { rx: /vario\s*(?:evo\s*)?160/i, src: 'hero-vario-evo-cbs.png?v=' + HERO_VER },
    { rx: /vario\s*125/i, src: 'hero-vario-125.png?v=' + HERO_VER },
    { rx: /scoopy.*(fashion|energetic)/i, src: 'hero-scoopy-fashion.png?v=' + HERO_VER, flip: true },
    { rx: /scoopy/i, src: 'hero-scoopy-ps.png?v=' + HERO_VER, flip: true },
    { rx: /genio/i, src: 'hero-genio-iss.png?v=' + HERO_VER },
    { rx: /beat.*street/i, src: 'hero-beat-street.png?v=' + HERO_VER },
    { rx: /beat.*(deluxe|smart\s*key)/i, src: 'hero-beat-deluxe-sk.png?v=' + HERO_VER },
    { rx: /beat.*iss/i, src: 'hero-beat-iss.png?v=' + HERO_VER },
    { rx: /beat/i, src: 'hero-beat-cbs.png?v=' + HERO_VER }
  ];

  function findCutout(name) {
    var s = String(name || '');
    for (var i = 0; i < HERO_CUTOUTS.length; i++) {
      if (HERO_CUTOUTS[i].rx.test(s)) return HERO_CUTOUTS[i];
    }
    return null;
  }

  function makeWatermark(name) {
    var s = String(name || '').replace(/^(all\s+new|new)\s+/i, '').trim();
    if (/pcx\s*160/i.test(s)) return 'PCX 160';
    if (/stylo\s*160/i.test(s)) return 'STYLO 160';
    if (/adv\s*160/i.test(s)) return 'ADV 160';
    if (/vario\s*(?:evo\s*)?160/i.test(s)) return 'VARIO 160';
    if (/vario\s*125/i.test(s)) return 'VARIO 125';
    if (/beat/i.test(s)) return 'BEAT';
    if (/scoopy/i.test(s)) return 'SCOOPY';
    if (/genio/i.test(s)) return 'GENIO';
    if (/cuv\s*e/i.test(s)) return 'CUV e:';
    if (/supra\s*gtr/i.test(s)) return 'SUPRA GTR';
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
    if (/cuv|em1|icon/.test(low)) out.push({ icon: 'engine', label: 'Electric' });
    else if (/160/.test(low)) out.push({ icon: 'engine', label: '160cc eSP+' });
    else if (/250/.test(low)) out.push({ icon: 'engine', label: '250cc' });
    else if (/150/.test(low)) out.push({ icon: 'engine', label: '150cc' });
    else if (/125/.test(low)) out.push({ icon: 'engine', label: '125cc eSP' });
    else if (/110|beat|genio|scoopy/.test(low)) out.push({ icon: 'engine', label: '110cc eSP' });

    if (/\babs\b/.test(low)) out.push({ icon: 'brake', label: 'ABS' });
    else if (/\bcbs\b/.test(low)) out.push({ icon: 'brake', label: 'CBS' });

    if (/smart\s*key|keyless|prestige|stylish|abs|road\s*sync/.test(low)) out.push({ icon: 'key', label: 'Smart Key' });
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
      '/* === TRUE iOS LIQUID GLASS HERO SHOWROOM (v140) === */',
      '@keyframes hsFloat {',
      '  0%, 100% { transform: translate3d(0, 0, 0); }',
      '  50% { transform: translate3d(0, -3px, 0); }',
      '}',
      '@keyframes hsShadowBreath {',
      '  0%, 100% { transform: scaleX(1); opacity: 0.42; }',
      '  50% { transform: scaleX(0.92); opacity: 0.28; }',
      '}',

      /* Light Mode: Rich Satin Dusty Rose backdrop so thin transparent glass pops! */
      'html:has(body.has-ps-deck), body.has-ps-deck {',
      '  background-color: #9E6E7B !important;',
      '  background-image:',
      '    radial-gradient(ellipse 82% 42% at 14% 4%, rgba(255,228,234,0.42) 0%, transparent 56%),',
      '    radial-gradient(ellipse 72% 46% at 88% 20%, rgba(86,28,46,0.44) 0%, transparent 60%),',
      '    radial-gradient(ellipse 78% 46% at 16% 74%, rgba(112,43,64,0.36) 0%, transparent 64%),',
      '    linear-gradient(158deg, #A97785 0%, #7D4C5A 48%, #47222E 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',
      /* Dark Mode: Royal Wine Cinema */
      'html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck {',
      '  background-color: #160B10 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 76% 40% at 16% 6%, rgba(210,139,150,0.24) 0%, transparent 56%),',
      '    radial-gradient(ellipse 68% 46% at 86% 20%, rgba(112,43,64,0.46) 0%, transparent 60%),',
      '    radial-gradient(ellipse 72% 42% at 20% 70%, rgba(56,22,35,0.74) 0%, transparent 62%),',
      '    linear-gradient(158deg, #2A111B 0%, #160B10 52%, #0C0508 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',

      '@media (orientation: portrait) and (max-width: 768px) {',
      '  html body.has-ps-deck .main .stack {',
      '    overflow: visible !important;',
      '    background: transparent !important;',
      '    border: none !important;',
      '    box-shadow: none !important;',
      '    backdrop-filter: none !important;',
      '    -webkit-backdrop-filter: none !important;',
      '    padding: 0 !important;',
      '    gap: 4px !important;',
      '  }',

      /* 1. HEADER TRUE LIQUID GLASS (logo Honda tidak kepotong, Dynamic Island presisi tengah) */
      '  html body.has-ps-deck .header {',
      '    position: relative !important;',
      '    z-index: 20 !important;',
      '    width: calc(100% - 16px) !important;',
      '    max-width: 464px !important;',
      '    margin: 4px auto 0 !important;',
      '    display: grid !important;',
      '    grid-template-columns: 1fr auto 1fr !important;',
      '    grid-template-rows: auto !important;',
      '    align-items: center !important;',
      '    gap: 8px !important;',
      '    padding: 6px 12px !important;',
      '    min-height: 46px !important;',
      '    height: 46px !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 18px !important;',
      '    background: linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.50) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.72), inset 0 -1px 0 rgba(255,255,255,0.14), 0 8px 20px -12px rgba(24,8,14,0.34) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .header {',
      '    background: linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.18) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.24), 0 10px 24px -12px rgba(0,0,0,0.56) !important;',
      '  }',
      '  html body.has-ps-deck .header .brand { display: contents !important; }',
      '  html body.has-ps-deck .header .brand-logo {',
      '    grid-column: 1 !important; grid-row: 1 !important; justify-self: start !important; align-self: center !important;',
      '    width: auto !important; min-width: 52px !important; height: 34px !important; padding: 2px 0 !important; overflow: visible !important;',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '    display: flex !important; align-items: center !important; justify-content: flex-start !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-logo img {',
      '    width: auto !important; height: 30px !important; max-width: none !important; object-fit: contain !important;',
      '    filter: drop-shadow(0 1px 2px rgba(34,12,20,0.38)) !important;',
      '  }',
      '  html body.has-ps-deck .header #honda-dynamic-island-host {',
      '    grid-column: 2 !important; grid-row: 1 !important; justify-self: center !important; align-self: center !important;',
      '    position: relative !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important;',
      '    transform: none !important; margin: 0 !important; z-index: 22 !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text {',
      '    grid-column: 3 !important; grid-row: 1 !important; justify-self: end !important; align-self: center !important;',
      '    text-align: right !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text strong {',
      '    display: block !important; font-size: 10.5px !important; line-height: 1.12 !important; font-weight: 800 !important;',
      '    color: #FFFFFF !important; text-shadow: 0 1px 4px rgba(30,10,18,0.32) !important;',
      '    white-space: normal !important; max-width: 96px !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text span { display: none !important; }',
      '  html body.has-ps-deck .header #themeToggle { display: none !important; }',

      /* 2. HERO STAGE (#openPicker) — True Ultra-Clear Liquid Glass */
      '  html body.has-ps-deck #openPicker {',
      '    position: relative !important;',
      '    overflow: visible !important;',
      '    height: 174px !important;',
      '    min-height: 174px !important;',
      '    margin: 0 !important;',
      '    padding: 10px 14px 12px 14px !important;',
      '    border-radius: 22px !important;',
      '    display: flex !important;',
      '    align-items: flex-end !important;',
      '    justify-content: flex-start !important;',
      '    background: linear-gradient(142deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 54%, rgba(255,255,255,0.05) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.52) !important;',
      '    box-shadow: inset 0 1.5px 0 rgba(255,255,255,0.74), inset 0 -1px 0 rgba(255,255,255,0.14), 0 16px 30px -14px rgba(24,8,14,0.38) !important;',
      '    z-index: 6 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker {',
      '    background: linear-gradient(142deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 56%, rgba(18,8,12,0.18) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.19) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.26), inset 0 -1px 0 rgba(255,255,255,0.05), 0 18px 34px -12px rgba(0,0,0,0.62) !important;',
      '  }',

      /* Background layer terkunci rapi di dalam border-radius 22px */
      '  .hs-bg-layer {',
      '    position: absolute; inset: 0; border-radius: 22px; overflow: hidden; pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-spotlight {',
      '    position: absolute; top: -18%; left: 16%; width: 82%; height: 140%;',
      '    background: radial-gradient(ellipse at 64% 46%, rgba(255,246,248,0.32) 0%, transparent 66%);',
      '    transform: translate3d(var(--hs-px, 0px), var(--hs-py, 0px), 0);',
      '    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-spotlight {',
      '    background: radial-gradient(ellipse at 64% 46%, rgba(220,152,164,0.22) 0%, transparent 66%);',
      '  }',
      /* Studio Spotlight Cone + Rim Backlight di belakang motor */
      '  .hs-backlight {',
      '    position: absolute; right: -4%; bottom: -8%; width: 70%; height: 118%; pointer-events: none; z-index: 1;',
      '    background:',
      '      radial-gradient(ellipse 56% 52% at 62% 58%, rgba(255,244,246,0.44) 0%, rgba(255,220,228,0.16) 44%, transparent 74%),',
      '      radial-gradient(ellipse 40% 34% at 68% 36%, rgba(255,255,255,0.28) 0%, transparent 70%);',
      '    transform: translate3d(var(--hs-px, 0px), var(--hs-py, 0px), 0);',
      '    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-backlight {',
      '    background:',
      '      radial-gradient(ellipse 58% 54% at 62% 58%, rgba(235,175,188,0.34) 0%, rgba(168,78,100,0.16) 46%, transparent 74%),',
      '      radial-gradient(ellipse 42% 36% at 68% 34%, rgba(255,236,240,0.20) 0%, transparent 70%);',
      '  }',
      '  .hs-floor-beam {',
      '    position: absolute; right: -2%; bottom: 0; width: 64%; height: 26%; pointer-events: none; z-index: 1;',
      '    background: radial-gradient(ellipse at 54% 100%, rgba(255,245,247,0.36) 0%, transparent 72%);',
      '  }',
      '  html[data-theme="dark"] .hs-floor-beam {',
      '    background: radial-gradient(ellipse at 54% 100%, rgba(226,158,172,0.24) 0%, transparent 72%);',
      '  }',
      '  .hs-watermark {',
      '    position: absolute; top: 8px; left: 12px; right: 12px; text-align: center;',
      '    font-size: 52px; font-weight: 900; letter-spacing: -0.05em; line-height: 0.9;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.05) 100%);',
      '    -webkit-background-clip: text; background-clip: text; color: transparent;',
      '    white-space: nowrap; overflow: hidden;',
      '    transform: translate3d(var(--hs-wx, 0px), 0, 0);',
      '    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-watermark {',
      '    background: linear-gradient(180deg, rgba(241,221,224,0.28) 0%, rgba(210,139,150,0.05) 100%);',
      '    -webkit-background-clip: text; background-clip: text; color: transparent;',
      '  }',

      /* 4 Chip spesifikasi vertikal di kiri — kaca bening hairline */
      '  .hs-specs-col {',
      '    position: absolute; left: 12px; top: 38px; z-index: 5;',
      '    display: flex; flex-direction: column; align-items: flex-start; gap: 4px; pointer-events: none;',
      '  }',
      '  .hs-vchip {',
      '    display: inline-flex; align-items: center; gap: 4px;',
      '    padding: 2.5px 8px 2.5px 6px; border-radius: 999px;',
      '    font-size: 9px; font-weight: 800; letter-spacing: 0.01em; color: #FFFFFF;',
      '    background: rgba(92,30,48,0.46);',
      '    border: 0.75px solid rgba(255,255,255,0.42);',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.34);',
      '    white-space: nowrap;',
      '  }',
      '  .hs-vchip svg { width: 9px; height: 9px; flex-shrink: 0; opacity: 0.94; }',
      '  .hs-vchip.is-ready { background: rgba(48,209,88,0.28); border-color: rgba(180,255,200,0.52); }',
      '  .hs-vchip.is-indent { background: rgba(255,159,10,0.32); border-color: rgba(255,224,160,0.56); }',
      '  html[data-theme="dark"] .hs-vchip { background: rgba(255,255,255,0.09); border-color: rgba(255,255,255,0.20); }',
      '  html[data-theme="dark"] .hs-vchip.is-ready { background: rgba(48,209,88,0.22); color: #8EF5A8; border-color: rgba(48,209,88,0.40); }',
      '  html[data-theme="dark"] .hs-vchip.is-indent { background: rgba(255,159,10,0.24); color: #FFD480; border-color: rgba(255,159,10,0.42); }',

      /* Judul & OTR kiri-bawah */
      '  html body.has-ps-deck #openPicker .picker-body {',
      '    position: relative; z-index: 6; max-width: 51%; padding-right: 4px; text-align: left; gap: 1px !important;',
      '  }',
      '  html body.has-ps-deck #openPicker .picker-label, html body.has-ps-deck #openPicker .picker-arrow { display: none !important; }',
      '  html body.has-ps-deck #openPicker #motorEmoji { display: none !important; }',
      '  html body.has-ps-deck #openPicker #honda-stock-badge { display: none !important; }',
      '  html body.has-ps-deck #openPicker #motorName {',
      '    font-size: 12.5px !important; font-weight: 900 !important; letter-spacing: -0.02em; line-height: 1.12;',
      '    color: #FFFFFF !important; white-space: normal !important;',
      '    text-shadow: 0 2px 8px rgba(34,12,20,0.50) !important;',
      '  }',
      '  html body.has-ps-deck #openPicker #motorPrice {',
      '    font-size: 10.5px !important; font-weight: 700 !important;',
      '    color: rgba(255,246,248,0.92) !important;',
      '    text-shadow: 0 1px 6px rgba(34,12,20,0.42) !important;',
      '  }',

      /* Motor ULTRA-HD Break-Out 3D dengan floating breath halus */
      '  .hs-bike-wrap {',
      '    position: absolute; right: -2px; bottom: -10px; width: 172px; height: 158px;',
      '    display: flex; align-items: flex-end; justify-content: flex-end;',
      '    pointer-events: none; z-index: 9;',
      '    transform: translate3d(var(--hs-bx, 0px), var(--hs-by, 0px), 0);',
      '    transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);',
      '    will-change: transform;',
      '  }',
      '  .hs-ground-shadow {',
      '    position: absolute; left: 10%; right: 2%; bottom: 6px; height: 22px; border-radius: 50%;',
      '    background: radial-gradient(ellipse at center, rgba(14,4,9,0.68) 0%, rgba(24,8,16,0.34) 48%, transparent 76%);',
      '    animation: hsShadowBreath 4.8s ease-in-out infinite;',
      '    pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-rear-shadow {',
      '    position: absolute; left: 14%; right: 10%; bottom: 18%; height: 68%; border-radius: 50%;',
      '    background: radial-gradient(ellipse at 48% 58%, rgba(22,7,14,0.38) 0%, transparent 70%);',
      '    filter: blur(8px); pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-bike-orient {',
      '    position: relative; z-index: 1; display: flex; align-items: flex-end; justify-content: flex-end;',
      '    width: 100%; height: 100%; transition: transform 0.2s ease;',
      '  }',
      '  .hs-bike-orient.is-flip { transform: scaleX(-1); }',
      '  .hs-bike-img {',
      '    position: relative; z-index: 1;',
      '    max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block;',
      '    filter: drop-shadow(0 14px 16px rgba(16,5,10,0.52)) drop-shadow(-8px -2px 18px rgba(255,240,244,0.16));',
      '    animation: hsFloat 4.8s ease-in-out infinite;',
      '  }',
      /* Emblem minimalis transparan untuk unit yang belum punya cut-out (ZERO kotak putih salah foto!) */
      '  .hs-bike-img.is-emblem {',
      '    width: 96px; height: 96px; margin: 0 34px 48px 0; opacity: 0.42;',
      '    filter: drop-shadow(0 6px 12px rgba(20,6,12,0.28));',
      '  }',

      /* 3. KARTU HASIL CICILAN (#resultCard) — 100% Rata Kiri Lurus! */
      '  html body.has-ps-deck #resultCard {',
      '    position: relative !important;',
      '    z-index: 4 !important;',
      '    padding: 8px 104px 8px 16px !important;',
      '    border-radius: 18px !important;',
      '    text-align: left !important;',
      '    background: linear-gradient(125deg, rgba(94,28,50,0.82) 0%, rgba(56,16,31,0.88) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.26) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.30), 0 12px 24px -12px rgba(22,6,12,0.52) !important;',
      '    display: flex !important; flex-direction: column !important; align-items: flex-start !important; gap: 2px !important;',
      '  }',
      '  html body.has-ps-deck #resultCard .result-label { display: none !important; }',
      '  html body.has-ps-deck #resultCard #resultValue {',
      '    width: auto !important; text-align: left !important; align-self: flex-start !important;',
      '    font-size: 24px !important; font-weight: 900 !important; letter-spacing: -0.03em !important; line-height: 1.05 !important;',
      '    margin: 0 !important; justify-content: flex-start !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue small { font-size: 12px !important; font-weight: 700 !important; }',
      '  html body.has-ps-deck #resultCard .live-per-day {',
      '    align-self: flex-start !important; text-align: left !important;',
      '    font-size: 9px !important; padding: 1.5px 8px !important; margin: 2px 0 0 0 !important;',
      '    background: rgba(255,255,255,0.14) !important; border: 0.75px solid rgba(255,255,255,0.28) !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resMeta {',
      '    width: auto !important; border-top: none !important; padding-top: 2px !important; margin-top: 1px !important;',
      '    display: flex !important; flex-direction: row !important; align-items: center !important; justify-content: flex-start !important;',
      '    gap: 10px !important; font-size: 10px !important; opacity: 0.90 !important;',
      '  }',

      /* 4. SLIDER & DEALER STRIP — True Transparent Liquid Glass */
      '  html body.has-ps-deck .stack > .card.d2 {',
      '    padding: 6px 9px !important;',
      '    background: linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.07) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.44) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.62) !important;',
      '    border-radius: 15px !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.16) !important;',
      '  }',
      '  html body.has-ps-deck .stack > .card.d2 .card-label,',
      '  html body.has-ps-deck .stack > .card.d2 .card-value,',
      '  html body.has-ps-deck .stack > .card.d2 .range-labels span {',
      '    color: #FFFFFF !important; text-shadow: 0 1px 3px rgba(30,10,18,0.28) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip {',
      '    padding: 5px 10px !important;',
      '    background: linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.46) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.62) !important;',
      '    border-radius: 15px !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(135deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%) !important;',
      '    border: 1px solid rgba(255,255,255,0.16) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip strong,',
      '  html body.has-ps-deck .live-ios-dealer-strip span {',
      '    color: #FFFFFF !important;',
      '  }',
      '  html body.has-ps-deck .stack > .card.d2 .card-sub, html body.has-ps-deck .live-ios-dealer-strip span, html body.has-ps-deck #psdTickerBox {',
  '    color: rgba(255,255,255,0.96) !important; text-shadow: 0 1px 4px rgba(18,5,10,0.52) !important;',
  '  }',
  '  html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .psd-ticker {',
  '    color: #FFFFFF !important; font-weight: 700 !important; font-size: 10.5px !important;',
  '    background: rgba(255,255,255,0.16) !important; border: 0.75px solid rgba(255,255,255,0.34) !important;',
  '    padding: 4px 10px !important; text-shadow: 0 1px 3px rgba(30,10,18,0.35) !important;',
  '  }',
  '  html body.has-ps-deck #iosDealerWaBtn {',
  '    background: rgba(48,209,88,0.34) !important;',
  '    border: 0.75px solid rgba(190,255,212,0.58) !important;',
  '    color: #FFFFFF !important;',
  '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.32) !important;',
  '  }',
  '  html body.has-ps-deck #iosDealerWaBtn::after {',
  '    color: #FFFFFF !important;',
  '    text-shadow: 0 1px 3px rgba(8,42,18,0.55) !important;',
  '  }',
  '  html body.has-ps-deck .live-info-bar, html body.has-ps-deck .syarat-bar {',
      '    padding: 4px 10px !important; font-size: 10px !important;',
      '    background: rgba(255,255,255,0.14) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.34) !important;',
      '    color: #FFFFFF !important;',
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
      bg.innerHTML = '<div class="hs-spotlight"></div><div class="hs-backlight"></div><div class="hs-floor-beam"></div><div class="hs-watermark" id="hsWatermark">HONDA</div>';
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
      bikeWrap.innerHTML = '<div class="hs-rear-shadow"></div><div class="hs-ground-shadow"></div><div class="hs-bike-orient" id="hsBikeOrient"><img class="hs-bike-img" id="hsBikeImg" alt="Honda"></div>';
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
      var orient = document.getElementById('hsBikeOrient');
      if (cut && cut.src) {
        if (dom.img.getAttribute('data-src') !== cut.src) {
          dom.img.src = cut.src;
          dom.img.setAttribute('data-src', cut.src);
        }
        dom.img.classList.remove('is-emblem');
        if (orient) orient.classList.toggle('is-flip', !!cut.flip);
      } else {
        var emblem = 'logo-honda-wing.png?v=' + HERO_VER;
        if (dom.img.getAttribute('data-src') !== emblem) {
          dom.img.src = emblem;
          dom.img.setAttribute('data-src', emblem);
        }
        dom.img.classList.add('is-emblem');
        if (orient) orient.classList.remove('is-flip');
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
    }, 340);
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
