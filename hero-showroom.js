/* =========================================================
   hero-showroom.js — Dual-Tone Monochrome Studio Showroom (v151)
   - Palet dual-tone eksklusif: #0B0B0B / #1A1A1A / #333333 (top studio)
     + #D9D9D9 / #FFFFFF / frosted iOS glass (lower cards)
   - 23 cut-out studio seragam 640x460 (semua hadap kanan, ground line sama)
   - Hero Stage TANPA kotak (immersive borderless + studio rim spotlight)
   - Ghosted carousel kiri/kanan (model sebelum & sesudah siap tampil)
   - Animasi roll/odometer mewah saat angka cicilan berubah
   - Kartu ringkasan minimal 3-kolom (OTR Cash · DP · Tenor)
     menggantikan 2 slider atas yang redundan -> Clarity beats persuasion
   - Zero nested backdrop-filter (60fps di Android)
   ========================================================= */
(function () {
  'use strict';

  var STYLE_ID = 'honda-hero-showroom-css';
  var HERO_VER = '141';

  var HERO_CUTOUTS = [
    { rx: /beat.*street/i,                    src: 'hero-beat-street.png?v=' + HERO_VER },
    { rx: /beat.*(deluxe|smart\s*key|\bsk\b)/i, src: 'hero-beat-sk.png?v=' + HERO_VER },
    { rx: /beat.*iss/i,                       src: 'hero-beat-iss.png?v=' + HERO_VER },
    { rx: /beat/i,                            src: 'hero-beat-cbs.png?v=' + HERO_VER },
    { rx: /genio.*iss/i,                      src: 'hero-genio-iss.png?v=' + HERO_VER },
    { rx: /genio/i,                           src: 'hero-genio-cbs.png?v=' + HERO_VER },
    { rx: /scoopy.*(fashion|energetic)/i,     src: 'hero-scoopy-fashion.png?v=' + HERO_VER },
    { rx: /scoopy/i,                          src: 'hero-scoopy-ps.png?v=' + HERO_VER },
    { rx: /vario.*street/i,                   src: 'hero-vario-street.png?v=' + HERO_VER },
    { rx: /vario.*125.*iss/i,                 src: 'hero-vario-iss.png?v=' + HERO_VER },
    { rx: /vario.*125/i,                      src: 'hero-vario-125.png?v=' + HERO_VER },
    { rx: /vario.*nitro/i,                    src: 'hero-vario-evo-nitro.png?v=' + HERO_VER },
    { rx: /vario.*160.*abs/i,                 src: 'hero-vario-evo-abs.png?v=' + HERO_VER },
    { rx: /vario.*160/i,                      src: 'hero-vario-evo-cbs.png?v=' + HERO_VER },
    { rx: /stylo.*cbs/i,                      src: 'hero-stylo-cbs.png?v=' + HERO_VER },
    { rx: /stylo.*\bse\b/i,                   src: 'hero-stylo-se.png?v=' + HERO_VER },
    { rx: /stylo/i,                           src: 'hero-stylo-160.png?v=' + HERO_VER },
    { rx: /pcx.*road\s*sync/i,                src: 'hero-pcx-roadsync.png?v=' + HERO_VER },
    { rx: /pcx.*cbs/i,                        src: 'hero-pcx-cbs.png?v=' + HERO_VER },
    { rx: /pcx/i,                             src: 'hero-pcx-160.png?v=' + HERO_VER },
    { rx: /adv.*road\s*sync/i,                src: 'hero-adv-roadsync.png?v=' + HERO_VER },
    { rx: /adv.*cbs/i,                        src: 'hero-adv-cbs.png?v=' + HERO_VER },
    { rx: /adv/i,                             src: 'hero-adv-abs.png?v=' + HERO_VER }
  ];

  // Urutan bersih untuk bayangan carousel kiri/kanan (1 per unit utama)
  var CAROUSEL_POOL = [
    'hero-beat-cbs.png?v=' + HERO_VER,
    'hero-beat-sk.png?v=' + HERO_VER,
    'hero-beat-street.png?v=' + HERO_VER,
    'hero-genio-cbs.png?v=' + HERO_VER,
    'hero-scoopy-fashion.png?v=' + HERO_VER,
    'hero-scoopy-ps.png?v=' + HERO_VER,
    'hero-vario-125.png?v=' + HERO_VER,
    'hero-vario-street.png?v=' + HERO_VER,
    'hero-vario-evo-abs.png?v=' + HERO_VER,
    'hero-stylo-cbs.png?v=' + HERO_VER,
    'hero-stylo-se.png?v=' + HERO_VER,
    'hero-pcx-cbs.png?v=' + HERO_VER,
    'hero-pcx-roadsync.png?v=' + HERO_VER,
    'hero-adv-cbs.png?v=' + HERO_VER,
    'hero-adv-roadsync.png?v=' + HERO_VER
  ];

  function findCutoutIdx(name) {
    var s = String(name || '');
    for (var i = 0; i < HERO_CUTOUTS.length; i++) {
      if (HERO_CUTOUTS[i].rx.test(s)) return i;
    }
    return -1;
  }

  function makeWatermark(name) {
    var s = String(name || '').replace(/^(all\s+new|new)\s+/i, '').trim();
    if (/pcx\s*160/i.test(s)) return 'PCX 160';
    if (/stylo\s*160/i.test(s)) return 'STYLO 160';
    if (/adv\s*160/i.test(s)) return 'ADV 160';
    if (/vario.*street/i.test(s)) return 'VARIO STREET';
    if (/vario.*160/i.test(s)) return 'VARIO 160';
    if (/vario.*125/i.test(s)) return 'VARIO 125';
    if (/beat/i.test(s)) return 'BEAT';
    if (/scoopy/i.test(s)) return 'SCOOPY';
    if (/genio/i.test(s)) return 'GENIO';
    if (/cuv\s*e/i.test(s)) return 'CUV e:';
    if (/supra\s*gtr/i.test(s)) return 'SUPRA GTR';
    if (/crf/i.test(s)) return 'CRF';
    if (/cb150|cbr/i.test(s)) return s.split(/\s+/).slice(0, 2).join(' ').toUpperCase();
    return s.split(/\s+/).slice(0, 2).join(' ').toUpperCase() || 'HONDA';
  }

  function makeSpecs(name) {
    var low = String(name || '').toLowerCase();
    var out = [];
    if (/cuv|em1|icon/.test(low)) out.push({ label: 'Electric' });
    else if (/160/.test(low)) out.push({ label: '160cc' });
    else if (/250/.test(low)) out.push({ label: '250cc' });
    else if (/150/.test(low)) out.push({ label: '150cc' });
    else if (/125/.test(low)) out.push({ label: '125cc' });
    else if (/110|beat|genio|scoopy/.test(low)) out.push({ label: '110cc' });

    if (/\babs\b/.test(low)) out.push({ label: 'ABS' });
    else if (/\bcbs\b/.test(low)) out.push({ label: 'CBS' });

    if (/smart\s*key|keyless|prestige|stylish|abs|road\s*sync/.test(low)) out.push({ label: 'Smart Key' });
    else if (/\biss\b/.test(low)) out.push({ label: 'ISS' });

    var hasPhoto = findCutoutIdx(name) >= 0;
    if (/stylo/.test(low) || !hasPhoto) out.push({ label: 'INDEN', cls: 'is-indent' });
    else out.push({ label: 'READY', cls: 'is-ready' });
    return out.slice(0, 4);
  }

  // Format angka ringkas agar bersih & tidak terasa "mahal" (prinsip clarity beats persuasion)
  function formatCompactRp(text) {
    var num = parseInt(String(text || '').replace(/[^\d]/g, ''), 10);
    if (!isFinite(num) || num <= 0) return String(text || '-').replace(/^OTR\s*/i, '').trim() || '-';
    if (num >= 1000000) {
      var jt = num / 1000000;
      var s = (Math.round(jt * 10) / 10).toFixed(jt % 1 === 0 ? 0 : 1).replace('.', ',');
      return 'Rp ' + s + ' jt';
    }
    if (num >= 1000) {
      return 'Rp ' + Math.round(num / 1000) + ' rb';
    }
    return 'Rp ' + num;
  }

  function injectStyles() {
    var old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '/* === DUAL-TONE MONOCHROME STUDIO SHOWROOM (v151) === */',
      '@keyframes hsFloat {',
      '  0%, 100% { transform: translate3d(0, 0, 0); }',
      '  50% { transform: translate3d(0, -3px, 0); }',
      '}',
      '@keyframes hsRollIn {',
      '  0%   { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.96); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '}',
      '@keyframes hsBikeIn {',
      '  0%   { opacity: 0; transform: translate3d(18px, 4px, 0) scale(0.95); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '}',

      /* DUAL-TONE BACKDROP: Dark Studio Top (0–46%) -> Crisp Light Surface (Light Mode) */
      'html:has(body.has-ps-deck), body.has-ps-deck {',
      '  background-color: #EBEBED !important;',
      '  background-image:',
      '    radial-gradient(ellipse 90% 34% at 50% 18%, rgba(255,255,255,0.14) 0%, transparent 62%),',
      '    linear-gradient(180deg, #0B0B0B 0%, #171717 28%, #28282A 43%, #E8E8EC 43.3%, #F4F4F6 68%, #DFDFE4 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',
      /* Dark Mode: Full Obsidian Studio (#0B0B0B -> #1A1A1A) */
      'html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck {',
      '  background-color: #0B0B0B !important;',
      '  background-image:',
      '    radial-gradient(ellipse 84% 34% at 50% 20%, rgba(255,255,255,0.09) 0%, transparent 62%),',
      '    linear-gradient(180deg, #0B0B0B 0%, #141414 48%, #1A1A1A 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',

      '@media (orientation: portrait) and (max-width: 768px) {',
      /* HAPUS TOTAL double layout box di belakang konten! */
      '  html body.has-ps-deck .main {',
      '    padding: max(68px, calc(env(safe-area-inset-top, 0px) + 54px)) 12px calc(38dvh + env(safe-area-inset-bottom) + 6px) !important;',
      '    max-width: 480px !important;',
      '    margin: 0 auto !important;',
      '    box-sizing: border-box !important;',
      '  }',
      '  html body.has-ps-deck .main .stack,',
      '  html[data-theme="dark"] body.has-ps-deck .main .stack {',
      '    background: transparent !important;',
      '    border: none !important;',
      '    box-shadow: none !important;',
      '    backdrop-filter: none !important;',
      '    -webkit-backdrop-filter: none !important;',
      '    border-radius: 0 !important;',
      '    padding: 0 !important;',
      '    gap: 8px !important;',
      '  }',

      /* 1. HEADER — Lebar 100% sejajar persis dengan kartu bawah (margin 12px kiri-kanan) */
      '  html body.has-ps-deck .header,',
      '  html[data-theme="dark"] body.has-ps-deck .header {',
      '    position: relative !important;',
      '    z-index: 25 !important;',
      '    width: calc(100% - 24px) !important;',
      '    max-width: 456px !important;',
      '    margin: 6px auto 0 !important;',
      '    padding: 6px 12px !important;',
      '    height: 44px !important;',
      '    min-height: 44px !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 999px !important;',
      '    display: grid !important;',
      '    grid-template-columns: 1fr auto 1fr !important;',
      '    align-items: center !important;',
      '    gap: 6px !important;',
      '    background: rgba(255,255,255,0.08) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.18) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.22) !important;',
      '  }',
      '  html body.has-ps-deck .header .brand { display: contents !important; }',
      '  html body.has-ps-deck .header .brand-logo {',
      '    grid-column: 1 !important; grid-row: 1 !important; justify-self: start !important; align-self: center !important;',
      '    width: auto !important; height: 28px !important; padding: 0 !important; overflow: visible !important;',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '    display: flex !important; align-items: center !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-logo img {',
      '    width: auto !important; height: 26px !important; max-width: none !important; object-fit: contain !important;',
      '    filter: brightness(1.08) drop-shadow(0 1px 2px rgba(0,0,0,0.45)) !important;',
      '  }',
      '  html body.has-ps-deck .header #honda-dynamic-island-host {',
      '    grid-column: 2 !important; grid-row: 1 !important; justify-self: center !important; align-self: center !important;',
      '    position: relative !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important;',
      '    transform: none !important; margin: 0 !important;',
      '    background: rgba(255,255,255,0.09) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.20) !important;',
      '    box-shadow: none !important;',
      '    height: 22px !important; min-width: 48px !important;',
      '  }',
      /* Hilangkan pipi pink anime pada Dynamic Island agar dewasa & menyatu */
      '  html body.has-ps-deck .di-eyes-wrap::before,',
      '  html body.has-ps-deck .di-eyes-wrap::after { display: none !important; }',
      '  html body.has-ps-deck .di-eye {',
      '    width: 5px !important; height: 5px !important; border-radius: 50% !important;',
      '    background: rgba(255,255,255,0.88) !important; box-shadow: none !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text {',
      '    grid-column: 3 !important; grid-row: 1 !important; justify-self: end !important; text-align: right !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text strong {',
      '    font-size: 10.5px !important; font-weight: 700 !important; letter-spacing: 0.01em !important;',
      '    color: rgba(255,255,255,0.92) !important; text-shadow: none !important; white-space: nowrap !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text span,',
      '  html body.has-ps-deck .header #themeToggle { display: none !important; }',

      /* 2. IMMERSIVE BORDERLESS HERO STAGE (#openPicker) — TANPA kotak, full panggung studio! */
      '  html body.has-ps-deck #openPicker, html body.has-ps-deck #resultCard, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .live-ios-dealer-strip { grid-column: 1 / -1 !important; width: 100% !important; box-sizing: border-box !important; }',
      '  html body.has-ps-deck #openPicker,',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker {',
      '    position: relative !important;',
      '    overflow: visible !important;',
      '    height: 234px !important;',
      '    min-height: 234px !important;',
      '    margin: 0 !important;',
      '    padding: 0 !important;',
      '    border-radius: 0 !important;',
      '    background: transparent !important;',
      '    border: none !important;',
      '    box-shadow: none !important;',
      '    backdrop-filter: none !important;',
      '    -webkit-backdrop-filter: none !important;',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    align-items: center !important;',
      '    justify-content: flex-end !important;',
      '    z-index: 8 !important;',
      '  }',

      /* Watermark arsitektural besar di belakang motor */
      '  .hs-bg-layer {',
      '    position: absolute; inset: -6px -12px 0 -12px; overflow: hidden; pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-spotlight {',
      '    position: absolute; top: 4%; left: 50%; transform: translateX(-50%);',
      '    width: 310px; height: 210px; border-radius: 50%;',
      '    background: radial-gradient(ellipse at center, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 44%, transparent 72%);',
      '  }',
      '  .hs-watermark {',
      '    position: absolute; top: 20px; left: 0; right: 0; text-align: center;',
      '    font-size: 56px; font-weight: 900; letter-spacing: -0.04em; line-height: 0.9;',
      '    color: rgba(255,255,255,0.08); white-space: nowrap; overflow: hidden;',
      '    transform: translate3d(var(--hs-wx, 0px), 0, 0);',
      '    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',

      /* 4 Chip spesifikasi horizontal di KIRI ATAS — 0% tabrakan dengan judul / motor! */
      '  .hs-specs-row {',
      '    position: absolute; top: 2px; left: 0; right: 0; z-index: 12;',
      '    display: flex; align-items: center; justify-content: center; gap: 5px; flex-wrap: nowrap;',
      '    pointer-events: none;',
      '  }',
      '  .hs-vchip {',
      '    display: inline-flex; align-items: center; gap: 4px;',
      '    padding: 3px 8px; border-radius: 999px;',
      '    font-size: 9px; font-weight: 700; letter-spacing: 0.02em; text-transform: uppercase;',
      '    color: rgba(255,255,255,0.88);',
      '    background: rgba(255,255,255,0.10);',
      '    border: 0.75px solid rgba(255,255,255,0.20);',
      '    white-space: nowrap;',
      '  }',
      '  .hs-vchip.is-ready { background: rgba(52,199,89,0.22); border-color: rgba(130,255,165,0.44); color: #C9FFD7; }',
      '  .hs-vchip.is-indent { background: rgba(255,159,10,0.22); border-color: rgba(255,212,130,0.44); color: #FFE3AE; }',

      /* Ghosted Prev / Next Motorcycles di sisi kiri & kanan (memberi kesan showroom hidup!) */
      '  .hs-ghost {',
      '    position: absolute; bottom: 26px; width: 138px; height: 100px;',
      '    object-fit: contain; pointer-events: none; z-index: 2;',
      '    opacity: 0.22; filter: blur(1.4px) saturate(0.2) brightness(0.72);',
      '    transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  .hs-ghost-prev { left: -46px; }',
      '  .hs-ghost-next { right: -46px; }',

      /* Main Hero Motorcycle — BESAR, tegak, menapak kuat di atas bayangan lantai studio */
      '  .hs-bike-stage {',
      '    position: relative; z-index: 9; width: 308px; height: 192px;',
      '    display: flex; align-items: flex-end; justify-content: center;',
      '    margin-bottom: -14px; pointer-events: none;',
      '    transform: translate3d(var(--hs-bx, 0px), 0, 0);',
      '    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  .hs-pedestal-shadow {',
      '    position: absolute; left: 8%; right: 8%; bottom: 8px; height: 20px; border-radius: 50%;',
      '    background: radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.34) 50%, transparent 76%);',
      '    z-index: 0;',
      '  }',
      '  .hs-bike-img {',
      '    position: relative; z-index: 1;',
      '    width: 100%; height: 100%; object-fit: contain; display: block;',
      '    filter: drop-shadow(0 12px 18px rgba(0,0,0,0.62));',
      '    animation: hsFloat 5s ease-in-out infinite;',
      '  }',
      '  .hs-bike-img.is-switching { animation: hsBikeIn 0.36s cubic-bezier(0.22, 1, 0.36, 1); }',
      '  .hs-bike-img.is-emblem { width: 88px; height: 88px; margin-bottom: 34px; opacity: 0.45; }',

      /* Sembunyikan elemen picker bawaan yang bertabrakan */
      '  html body.has-ps-deck #openPicker .picker-label,',
      '  html body.has-ps-deck #openPicker .picker-arrow,',
      '  html body.has-ps-deck #openPicker #motorEmoji,',
      '  html body.has-ps-deck #openPicker #honda-stock-badge { display: none !important; }',
      '  html body.has-ps-deck #openPicker .picker-body {',
      '    position: absolute; top: 26px; left: 0; right: 0; z-index: 11;',
      '    text-align: center !important; align-items: center !important; gap: 0 !important;',
      '  }',
      '  html body.has-ps-deck #openPicker #motorName {',
      '    font-size: 16px !important; font-weight: 800 !important; letter-spacing: -0.025em !important;',
      '    color: #FFFFFF !important; text-shadow: 0 2px 10px rgba(0,0,0,0.55) !important;',
      '    white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;',
      '    max-width: 96% !important; margin: 0 auto !important;',
      '  }',
      '  html body.has-ps-deck #openPicker #motorPrice { display: none !important; }',

      /* 3. KARTU HASIL CICILAN (#resultCard) — Focal point nomor 1 (pijakan motor!) */
      '  html body.has-ps-deck #resultCard {',
      '    position: relative !important; z-index: 6 !important;',
      '    margin: 0 !important; padding: 14px 16px 10px !important;',
      '    border-radius: 20px !important;',
      '    background: linear-gradient(180deg, #1F1F22 0%, #0D0D0F 100%) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.16) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 14px 28px -12px rgba(0,0,0,0.45) !important;',
      '    display: flex !important; flex-direction: column !important; align-items: center !important;',
      '    text-align: center !important; gap: 2px !important;',
      '  }',
      '  html body.has-ps-deck #resultCard .result-label {',
      '    display: block !important; font-size: 9px !important; font-weight: 700 !important;',
      '    letter-spacing: 0.08em !important; text-transform: uppercase !important;',
      '    color: rgba(255,255,255,0.54) !important; margin: 0 !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue {',
      '    font-size: 30px !important; font-weight: 900 !important; letter-spacing: -0.035em !important;',
      '    line-height: 1.05 !important; color: #FFFFFF !important; margin: 0 !important;',
      '    justify-content: center !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue.is-rolling { animation: hsRollIn 0.34s cubic-bezier(0.22, 1, 0.36, 1); }',
      '  html body.has-ps-deck #resultCard #resultValue small {',
      '    font-size: 13px !important; font-weight: 600 !important; color: rgba(255,255,255,0.62) !important;',
      '  }',
      '  html body.has-ps-deck #resultCard .live-per-day {',
      '    font-size: 10px !important; font-weight: 600 !important; padding: 2px 9px !important;',
      '    margin: 2px 0 0 !important; border-radius: 999px !important;',
      '    background: #702B40 !important; border: 0.5px solid #8A3A53 !important;',
      '    color: rgba(255,255,255,0.82) !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resMeta { display: none !important; }',

      /* 4. SEMBUNYIKAN 2 SLIDER ATAS REDUNDAN -> Ganti Summary Strip 3-kolom Minimalis! */
      '  html body.has-ps-deck .stack > .card.d2 { display: none !important; }',
      '  .hs-summary-strip {',
      '    grid-column: 1 / -1 !important; display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 6px !important; width: 100% !important; box-sizing: border-box !important;',
      '  }',
      '  .hs-sum-cell {',
      '    padding: 8px 6px; border-radius: 14px; text-align: center;',
      '    background: rgba(255,255,255,0.78);',
      '    border: 0.75px solid rgba(0,0,0,0.08);',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.95), 0 4px 12px -8px rgba(0,0,0,0.16);',
      '  }',
      '  .hs-sum-k {',
      '    font-size: 9px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;',
      '    color: #6B6B6B; line-height: 1.1;',
      '  }',
      '  .hs-sum-v {',
      '    font-size: 13.5px; font-weight: 800; letter-spacing: -0.025em; color: #0B0B0B; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
      '  }',
      '  html[data-theme="dark"] .hs-sum-cell {',
      '    background: rgba(255,255,255,0.06);',
      '    border: 0.75px solid rgba(255,255,255,0.12);',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.10);',
      '  }',
      '  html[data-theme="dark"] .hs-sum-k { color: rgba(255,255,255,0.52); }',
      '  html[data-theme="dark"] .hs-sum-v { color: #FFFFFF; }',

      /* 5. TICKER & DEALER STRIP — iOS Monochrome Frosted Glass */
      '  html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .psd-ticker {',
      '    padding: 5px 10px !important; border-radius: 12px !important; font-size: 10px !important; font-weight: 600 !important;',
      '    background: rgba(255,255,255,0.68) !important; border: 0.75px solid rgba(0,0,0,0.07) !important;',
      '    color: #333333 !important; text-shadow: none !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #psdTickerBox, html[data-theme="dark"] body.has-ps-deck .psd-ticker {',
      '    background: rgba(255,255,255,0.05) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
      '    color: rgba(255,255,255,0.82) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip {',
      '    padding: 6px 10px !important; border-radius: 15px !important;',
      '    background: rgba(255,255,255,0.84) !important; border: 0.75px solid rgba(0,0,0,0.08) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.96), 0 4px 12px -8px rgba(0,0,0,0.14) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip strong { color: #0B0B0B !important; }',
      '  html body.has-ps-deck .live-ios-dealer-strip span { color: #555555 !important; text-shadow: none !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.12) !important;',
      '    box-shadow: none !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip strong { color: #FFFFFF !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip span { color: rgba(255,255,255,0.68) !important; }',

      /* Tombol Klik Link di Bio — Kontras AAA di Light & Dark Mode! */
      '  html body.has-ps-deck #iosDealerWaBtn,',
      '  html[data-theme="dark"] body.has-ps-deck #iosDealerWaBtn,',
      '  html body.has-ps-landscape #iosDealerWaBtn {',
      '    background: #702B40 !important; border: 0.75px solid #8A3A53 !important;',
      '    color: #FFFFFF !important; box-shadow: 0 4px 12px rgba(112,43,64,0.38) !important;',
      '  }',
      '  html body.has-ps-deck #iosDealerWaBtn::after,',
      '  html[data-theme="dark"] body.has-ps-deck #iosDealerWaBtn::after,',
      '  html body.has-ps-landscape #iosDealerWaBtn::after { color: #FFFFFF !important; text-shadow: none !important; }',

      /* 6. HOST DECK — Monochrome iOS Glass & Asas Clickable (nyaman ditekan) */
      '  html body.has-ps-deck #honda-ps-deck {',
      '    background: rgba(255,255,255,0.88) !important;',
      '    border-top: 0.75px solid rgba(0,0,0,0.10) !important;',
      '    box-shadow: 0 -10px 30px rgba(0,0,0,0.10) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #honda-ps-deck {',
      '    background: rgba(18,18,20,0.92) !important;',
      '    border-top: 0.75px solid rgba(255,255,255,0.14) !important;',
      '    box-shadow: 0 -12px 32px rgba(0,0,0,0.55) !important;',
      '  }',
      '  html body.has-ps-deck #honda-ps-deck button {',
      '    min-height: 36px !important; transition: transform 0.12s ease, background 0.15s ease !important;',
      '  }',
      '  html body.has-ps-deck #honda-ps-deck button:active { transform: scale(0.95) !important; }',
      '  html body.has-ps-deck .psd-tenor-btn.is-active {',
      '    background: #111111 !important; color: #FFFFFF !important; border-color: #111111 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-tenor-btn.is-active {',
      '    background: #FFFFFF !important; color: #0B0B0B !important; border-color: #FFFFFF !important;',
      '  }',
      /* 7. FULL MONOCHROME OVERRIDE: Sliders, Tenor, Buttons, Blur & Settings Sheet (hapus total sisa burgundy!) */
      '  html body.has-ps-deck, html body.has-ps-deck * {',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif !important;',
      '  }',
      '  html body.has-ps-deck .psd-sval { color: #111111 !important; font-weight: 800 !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-sval { color: #FFFFFF !important; }',
      '  html body.has-ps-deck .psd-range { accent-color: #702B40 !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-range { accent-color: #9E3F5B !important; }',
      '  html body.has-ps-deck .psd-tenor.is-active {',
      '    background: #702B40 !important; color: #FFFFFF !important; border-color: #8A3A53 !important;',
      '    box-shadow: 0 3px 10px rgba(112,43,64,0.34) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-tenor.is-active {',
      '    background: #702B40 !important; color: #FFFFFF !important; border-color: #8A3A53 !important;',
      '  }',
      '  html body.has-ps-deck .psd-act.is-promo-active, html body.has-ps-deck .psd-act.is-mic-active {',
      '    background: #702B40 !important; color: #FFFFFF !important; border-color: #8A3A53 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-act.is-promo-active, html[data-theme="dark"] body.has-ps-deck .psd-act.is-mic-active {',
      '    background: #702B40 !important; color: #FFFFFF !important; border-color: #8A3A53 !important;',
      '  }',
      '  html body.has-ps-deck #psdBlurBtn { background: rgba(0,0,0,0.08) !important; color: #111111 !important; }',
      '  html body.has-ps-deck #psdBlurBtn.is-on { background: #111111 !important; color: #FFFFFF !important; }',
      '  html[data-theme="dark"] body.has-ps-deck #psdBlurBtn { background: rgba(255,255,255,0.14) !important; color: #FFFFFF !important; }',
      /* Pure Neutral White-Silver Controls (LIGHT MODE) — hapus 100% gradasi pink showroom-polish.js! */
      '  html body.has-ps-deck .psd-btn,',
      '  html body.has-ps-deck .psd-sbox,',
      '  html body.has-ps-deck .psd-sbtn,',
      '  html body.has-ps-deck .psd-qbtn,',
      '  html body.has-ps-deck .psd-act,',
      '  html body.has-ps-deck .psd-motor-nav,',
      '  html body.has-ps-deck .psd-motor-mid {',
      '    background: #F4F4F6 !important;',
      '    background-image: none !important;',
      '    border: 0.75px solid rgba(0,0,0,0.08) !important;',
      '    color: #111111 !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.90), 0 2px 6px -2px rgba(0,0,0,0.08) !important;',
      '  }',
      '  html body.has-ps-deck .psd-tenors {',
      '    background: #EAEAEF !important; background-image: none !important;',
      '    border: 0.75px solid rgba(0,0,0,0.07) !important; box-shadow: none !important;',
      '  }',
      '  html body.has-ps-deck .psd-qbtn.is-on {',
      '    background: #FFFFFF !important; background-image: none !important;',
      '    border: 0.75px solid rgba(0,0,0,0.12) !important;',
      '    box-shadow: 0 2px 8px rgba(0,0,0,0.08) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-sbtn,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-act,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-motor-nav,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-motor-mid {',
      '    background: rgba(255,255,255,0.07) !important; background-image: none !important;',
      '    border: 0.75px solid rgba(255,255,255,0.12) !important; color: #FFFFFF !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.09) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-btn,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-sbox,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-qbtn {',
      '    background-image: none !important;',
      '  }',
      /* Pure Neutral Graphite Controls — hapus 100% sisa tint burgundy di tombol deck! */
      '  html[data-theme="dark"] body.has-ps-deck .psd-btn,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-sbox,',
      '  html[data-theme="dark"] body.has-ps-deck .psd-qbtn,',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-btn,',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-sbox,',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-qbtn {',
      '    background: rgba(255,255,255,0.07) !important;',
      '    border-color: rgba(255,255,255,0.12) !important;',
      '    color: rgba(255,255,255,0.92) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.09) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-tenors,',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-tenors {',
      '    background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-qbtn.is-on,',
      '  html[data-theme="dark"] body.has-ps-landscape .psd-qbtn.is-on {',
      '    background: rgba(255,255,255,0.14) !important; border-color: rgba(255,255,255,0.22) !important;',
      '  }',
      '  html body.has-ps-deck .psd-qbtn.is-gear, html[data-theme="dark"] body.has-ps-deck .psd-qbtn.is-gear {',
      '    background: rgba(128,128,136,0.14) !important; color: inherit !important; border-color: rgba(128,128,136,0.26) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip .ios-dealer-logo {',
      '    background: #702B40 !important; border: 0.5px solid rgba(255,255,255,0.22) !important;',
      '  }',
      /* Settings Sheet (#honda-ps-settings) -> Matte Obsidian Monochrome */
      '  html body.has-ps-deck #honda-ps-settings {',
      '    background: rgba(248,248,250,0.96) !important; border-top: 0.75px solid rgba(0,0,0,0.10) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #honda-ps-settings {',
      '    background: rgba(16,16,18,0.96) !important; border-top: 0.75px solid rgba(255,255,255,0.14) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .pss-row {',
      '    background: rgba(255,255,255,0.06) !important; border-color: rgba(255,255,255,0.10) !important;',
      '  }',
      /* Notification Toasts selalu di atas host agar tidak tertutup */
      '  html body.has-ps-deck #honda-ios-chat-toast, html body.has-ps-deck #honda-ios-reply-toast {',
      '    z-index: 2147483645 !important;',
      '  }',
      /* AFK host pulse subtle saat mode AFK aktif */
      '  html body.has-ps-deck.afk-is-on #honda-dynamic-island-host {',
      '    border-color: rgba(255,255,255,0.48) !important;',
      '    box-shadow: 0 0 12px rgba(255,255,255,0.16) !important;',
      '  }',
      '}',

      /* 8. 120fps GPU Compositing + Toast Placement & Monochrome Styling */
      '  .hs-bike-stage, .hs-bike-img, #resultValue, #honda-ios-chat-toast, #honda-ios-reply-toast, #honda-stickman-actor {',
      '    will-change: transform, opacity; backface-visibility: hidden; -webkit-backface-visibility: hidden;',
      '  }',
      '  html body.has-ps-deck #honda-ios-chat-toast, html body.has-ps-deck #honda-ios-reply-toast {',
      '    z-index: 2147483645 !important;',
      '    background: rgba(255,255,255,0.92) !important; color: #111111 !important;',
      '    border: 0.75px solid rgba(0,0,0,0.10) !important;',
      '    box-shadow: 0 10px 26px rgba(0,0,0,0.18) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #honda-ios-chat-toast, html[data-theme="dark"] body.has-ps-deck #honda-ios-reply-toast {',
      '    background: rgba(20,20,22,0.94) !important; color: #FFFFFF !important;',
      '    border: 0.75px solid rgba(255,255,255,0.14) !important;',
      '    box-shadow: 0 12px 28px rgba(0,0,0,0.52) !important;',
      '  }',

      /* 9. LANDSCAPE OBSIDIAN STUDIO (100% serasi kiri-kanan + safe-zone 54px!) */
      '@media (orientation: landscape) {',
      '  html:has(body.has-ps-landscape), body.has-ps-landscape {',
      '    background-color: #0E0E10 !important;',
      '    background-image: linear-gradient(180deg, #0B0B0B 0%, #141416 55%, #1A1A1D 100%) !important;',
      '    background-attachment: fixed !important;',
      '  }',
      '  html body.has-ps-landscape, html body.has-ps-landscape * {',
      '    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif !important;',
      '  }',
      '  html body.has-ps-landscape .main {',
      '    padding-left: max(54px, calc(env(safe-area-inset-left, 0px) + 12px)) !important;',
      '    padding-right: max(54px, calc(env(safe-area-inset-right, 0px) + 12px)) !important;',
      '  }',
      '  /* Header Landscape: Logo Honda transparan utuh + teks putih tajam */',
      '  html body.has-ps-landscape .header {',
      '    background: rgba(255,255,255,0.07) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.16) !important;',
      '    box-shadow: none !important;',
      '  }',
      '  html body.has-ps-landscape .header .brand-logo {',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '    width: auto !important; height: 28px !important; padding: 0 !important; overflow: visible !important;',
      '  }',
      '  html body.has-ps-landscape .header .brand-logo img {',
      '    height: 24px !important; width: auto !important; object-fit: contain !important;',
      '    filter: brightness(1.1) drop-shadow(0 1px 2px rgba(0,0,0,0.4)) !important;',
      '  }',
      '  html body.has-ps-landscape .header .brand-text strong { color: #FFFFFF !important; }',
      '  html body.has-ps-landscape .header .brand-text span { color: rgba(255,255,255,0.64) !important; }',
      '  html body.has-ps-landscape .di-eyes-wrap::before, html body.has-ps-landscape .di-eyes-wrap::after { display: none !important; }',
      '  html body.has-ps-landscape .di-eye { width: 5px !important; height: 5px !important; border-radius: 50% !important; background: rgba(255,255,255,0.90) !important; box-shadow: none !important; }',
      '  /* Left Viewer Zone: SEMUA teks putih kontras tinggi (0% teks gelap hilang!) */',
      '  html body.has-ps-landscape .main .stack { background: transparent !important; border: none !important; box-shadow: none !important; }',
      /* Landscape LEFT Viewer Zone: 1:1 ikut model PORTRAIT (borderless hero + ghost carousel + 3-col strip!) */
      '  html body.has-ps-landscape .main .stack { display: flex !important; flex-direction: column !important; gap: 5px !important; align-items: stretch !important; }',
      '  html body.has-ps-landscape #openPicker {',
      '    position: relative !important; overflow: visible !important;',
      '    height: 148px !important; min-height: 148px !important; padding: 0 !important; margin: 0 !important;',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '    display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: flex-end !important;',
      '  }',
      '  html body.has-ps-landscape #openPicker #motorEmoji,',
      '  html body.has-ps-landscape #openPicker .picker-label,',
      '  html body.has-ps-landscape #openPicker .picker-arrow,',
      '  html body.has-ps-landscape #openPicker #motorPrice,',
      '  html body.has-ps-landscape #openPicker #honda-stock-badge { display: none !important; }',
      '  html body.has-ps-landscape #openPicker .picker-body {',
      '    position: absolute !important; top: 20px !important; left: 0 !important; right: 0 !important; z-index: 11 !important;',
      '    text-align: center !important; align-items: center !important; gap: 0 !important;',
      '  }',
      '  html body.has-ps-landscape #openPicker #motorName {',
      '    color: #FFFFFF !important; font-size: 13.5px !important; font-weight: 800 !important;',
      '    text-shadow: 0 2px 8px rgba(0,0,0,0.6) !important; white-space: nowrap !important;',
      '  }',
      '  html body.has-ps-landscape .hs-specs-row { top: 0 !important; gap: 4px !important; }',
      '  html body.has-ps-landscape .hs-vchip { font-size: 7.5px !important; padding: 2px 6px !important; }',
      '  html body.has-ps-landscape .hs-watermark { top: 10px !important; font-size: 38px !important; }',
      '  html body.has-ps-landscape .hs-spotlight { width: 220px !important; height: 140px !important; top: 8% !important; }',
      '  html body.has-ps-landscape .hs-ghost { width: 92px !important; height: 68px !important; bottom: 16px !important; }',
      '  html body.has-ps-landscape .hs-ghost-prev { left: -24px !important; }',
      '  html body.has-ps-landscape .hs-ghost-next { right: -24px !important; }',
      '  html body.has-ps-landscape .hs-bike-stage { width: 206px !important; height: 122px !important; margin-bottom: -10px !important; }',
      '  html body.has-ps-landscape .hs-bike-img.is-emblem { width: 62px !important; height: 62px !important; margin-bottom: 22px !important; }',
      '  html body.has-ps-landscape .hs-pedestal-shadow { height: 14px !important; bottom: 5px !important; }',
      /* Result card & hide redundant upper DP/Cicilan sliders */
      '  html body.has-ps-landscape #resultCard {',
      '    padding: 8px 14px 7px !important; border-radius: 16px !important;',
      '    background: linear-gradient(180deg, #1E1E22 0%, #0E0E10 100%) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.18) !important;',
      '    display: flex !important; flex-direction: column !important; align-items: center !important; text-align: center !important;',
      '  }',
      '  html body.has-ps-landscape #resultCard .result-label { color: rgba(255,255,255,0.58) !important; font-size: 8px !important; }',
      '  html body.has-ps-landscape #resultCard #resultValue { color: #FFFFFF !important; font-size: 24px !important; justify-content: center !important; }',
      '  html body.has-ps-landscape #resultCard #resMeta { display: none !important; }',
      '  html body.has-ps-landscape #resultCard .live-per-day {',
      '    background: #702B40 !important; border: 0.5px solid #8A3A53 !important; color: #FFFFFF !important;',
      '    font-size: 8.5px !important; padding: 1.5px 8px !important; margin: 2px 0 0 !important;',
      '  }',
      '  html body.has-ps-landscape .stack > .card.d2 { display: none !important; }',
      /* 3-Column Summary Strip (OTR Cash · DP · Tenor) in Landscape dark obsidian */
      '  html body.has-ps-landscape .hs-summary-strip { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 5px !important; width: 100% !important; }',
      '  html body.has-ps-landscape .hs-sum-cell { padding: 5px 4px !important; border-radius: 11px !important; background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.12) !important; box-shadow: none !important; }',
      '  html body.has-ps-landscape .hs-sum-k { font-size: 7.5px !important; color: rgba(255,255,255,0.55) !important; }',
      '  html body.has-ps-landscape .hs-sum-v { font-size: 11px !important; color: #FFFFFF !important; }',
      '  html body.has-ps-landscape .live-ios-dealer-strip {',
      '    background: rgba(255,255,255,0.07) !important; background-image: none !important;',
      '    border: 0.75px solid rgba(255,255,255,0.14) !important; box-shadow: none !important;',
      '  }',
      '  html body.has-ps-landscape #psdTickerBox, html body.has-ps-landscape .psd-ticker {',
      '    background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.12) !important;',
      '    color: rgba(255,255,255,0.86) !important; text-shadow: none !important;',
      '  }',
      '  html body.has-ps-landscape .live-ios-dealer-strip strong { color: #FFFFFF !important; }',
      '  html body.has-ps-landscape .live-ios-dealer-strip span { color: rgba(255,255,255,0.68) !important; }',
      '  html body.has-ps-landscape .live-ios-dealer-strip .ios-dealer-logo {',
      '    background: #702B40 !important; border: 0.5px solid rgba(255,255,255,0.22) !important;',
      '  }',
      '  html body.has-ps-landscape #iosDealerWaBtn {',
      '    background: #702B40 !important; border: 0.75px solid #8A3A53 !important; color: #FFFFFF !important;',
      '    box-shadow: 0 4px 12px rgba(112,43,64,0.40) !important;',
      '  }',
      '  html body.has-ps-landscape #iosDealerWaBtn::after { color: #FFFFFF !important; text-shadow: none !important; }',
      '  /* Right Host Control Deck: 100% serasi Obsidian Gelap (0% pink/abu pucat!) */',
      '  html body.has-ps-landscape #honda-ps-deck {',
      '    background: rgba(18,18,21,0.92) !important; background-image: none !important;',
      '    border: 0.75px solid rgba(255,255,255,0.14) !important;',
      '    box-shadow: 0 12px 32px rgba(0,0,0,0.48) !important;',
      '  }',
      '  html body.has-ps-landscape .psd-btn,',
      '  html body.has-ps-landscape .psd-sbox,',
      '  html body.has-ps-landscape .psd-sbtn,',
      '  html body.has-ps-landscape .psd-qbtn,',
      '  html body.has-ps-landscape .psd-act,',
      '  html body.has-ps-landscape .psd-motor-nav,',
      '  html body.has-ps-landscape .psd-motor-mid {',
      '    background: rgba(255,255,255,0.08) !important; background-image: none !important;',
      '    border: 0.75px solid rgba(255,255,255,0.14) !important;',
      '    color: #FFFFFF !important; box-shadow: none !important;',
      '  }',
      '  html body.has-ps-landscape .psd-slabel { color: rgba(255,255,255,0.62) !important; }',
      '  html body.has-ps-landscape .psd-sval { color: #FFFFFF !important; font-weight: 800 !important; }',
      '  html body.has-ps-landscape .psd-range { accent-color: #9E3F5B !important; }',
      '  html body.has-ps-landscape .psd-tenors {',
      '    background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.12) !important;',
      '  }',
      '  html body.has-ps-landscape .psd-tenor { color: rgba(255,255,255,0.78) !important; }',
      '  html body.has-ps-landscape .psd-tenor.is-active,',
      '  html body.has-ps-landscape .psd-act.is-promo-active,',
      '  html body.has-ps-landscape .psd-act.is-mic-active {',
      '    background: #702B40 !important; color: #FFFFFF !important; border-color: #8A3A53 !important;',
      '  }',
      '  html body.has-ps-landscape .psd-qbtn.is-gear {',
      '    background: rgba(255,255,255,0.10) !important; color: #FFFFFF !important; border-color: rgba(255,255,255,0.18) !important;',
      '  }',
      '  html body.has-ps-landscape #psdBlurBtn { background: rgba(255,255,255,0.12) !important; color: #FFFFFF !important; }',
      '  html body.has-ps-landscape #honda-ps-settings {',
      '    background: rgba(16,16,18,0.96) !important; border-top: 0.75px solid rgba(255,255,255,0.14) !important;',
      '  }',
      '  html body.has-ps-landscape #honda-ios-chat-toast, html body.has-ps-landscape #honda-ios-reply-toast {',
      '    z-index: 2147483645 !important; margin-left: 54px !important; margin-right: 54px !important;',
      '  }',
      '}',

      /* 10. MODAL RINCIAN (#liveModal) & PILIH MOTOR (#sheet) — ZERO warna bocor! */
      '  #liveModal .popup-card {',
      '    background: #FFFFFF !important; color: #111111 !important;',
      '    border: 0.75px solid rgba(0,0,0,0.10) !important;',
      '    box-shadow: 0 24px 56px rgba(0,0,0,0.28) !important;',
      '  }',
      '  html[data-theme="dark"] #liveModal .popup-card {',
      '    background: #141416 !important; color: #FFFFFF !important;',
      '    border: 0.75px solid rgba(255,255,255,0.14) !important;',
      '  }',
      '  #liveModal .popup-brand { color: #702B40 !important; letter-spacing: 0.08em !important; }',
      '  html[data-theme="dark"] #liveModal .popup-brand { color: #D9D9D9 !important; }',
      '  #liveModal .popup-cicilan {',
      '    background: #111111 !important; color: #FFFFFF !important;',
      '    border: 0.75px solid #2A2A2E !important; border-radius: 16px !important;',
      '  }',
      '  #liveModal .popup-cicilan *, html[data-theme="dark"] #liveModal .popup-cicilan * { color: #FFFFFF !important; }',
      '  #liveModal .popup-syarat-box {',
      '    background: #F4F4F6 !important; border: 0.75px solid rgba(0,0,0,0.07) !important; border-radius: 14px !important;',
      '  }',
      '  html[data-theme="dark"] #liveModal .popup-syarat-box {',
      '    background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
      '  }',
      '  #liveModal .popup-syarat-title { color: #702B40 !important; font-weight: 800 !important; }',
      '  html[data-theme="dark"] #liveModal .popup-syarat-title { color: #FFFFFF !important; }',
      '  #liveModal .popup-wa {',
      '    background: #702B40 !important; border: 0.75px solid #8A3A53 !important;',
      '    color: #FFFFFF !important; border-radius: 14px !important;',
      '    box-shadow: 0 6px 16px rgba(112,43,64,0.34) !important;',
      '  }',
      '  #liveModal .popup-wa * { color: #FFFFFF !important; }',

      /* #sheet (Pilih Motor) -> Monochrome Obsidian/White + solid #702B40 active */
      '  #sheet {',
      '    background: #FFFFFF !important; border-top: 0.75px solid rgba(0,0,0,0.10) !important;',
      '  }',
      '  html[data-theme="dark"] #sheet {',
      '    background: #141416 !important; border-top: 0.75px solid rgba(255,255,255,0.14) !important;',
      '  }',
      '  #sheet .sheet-search {',
      '    background: #F2F2F4 !important; border: 0.75px solid rgba(0,0,0,0.08) !important; color: #111111 !important;',
      '  }',
      '  html[data-theme="dark"] #sheet .sheet-search {',
      '    background: rgba(255,255,255,0.08) !important; border: 0.75px solid rgba(255,255,255,0.12) !important; color: #FFFFFF !important;',
      '  }',
      '  #sheet .cat-chip, #sheet .sheet-chip {',
      '    background: #F2F2F4 !important; color: #333333 !important; border: 0.75px solid rgba(0,0,0,0.08) !important;',
      '  }',
      '  html[data-theme="dark"] #sheet .cat-chip, html[data-theme="dark"] #sheet .sheet-chip {',
      '    background: rgba(255,255,255,0.08) !important; color: #E5E5EA !important; border-color: rgba(255,255,255,0.12) !important;',
      '  }',
      '  #sheet .cat-chip.is-active, #sheet .sheet-chip.is-active {',
      '    background: #702B40 !important; color: #FFFFFF !important; border-color: #8A3A53 !important;',
      '  }',
      '  #sheet .motor-card, #sheet .sheet-item {',
      '    background: #F8F8FA !important; border: 0.75px solid rgba(0,0,0,0.08) !important;',
      '  }',
      '  html[data-theme="dark"] #sheet .motor-card, html[data-theme="dark"] #sheet .sheet-item {',
      '    background: rgba(255,255,255,0.05) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
      '  }',
      '  #sheet .motor-card.is-selected, #sheet .sheet-item.is-selected {',
      '    border: 1.5px solid #702B40 !important; background: #FFFFFF !important;',
      '  }',
      '  html[data-theme="dark"] #sheet .motor-card.is-selected, html[data-theme="dark"] #sheet .sheet-item.is-selected {',
      '    border: 1.5px solid #9E3F5B !important; background: rgba(112,43,64,0.18) !important;',
      '  }',
      '  /* Clean top event pill styling so it pops cleanly below header */',
      '  #honda-live-event-pill {',
      '    z-index: 2147483645 !important;',
      '    background: rgba(20,20,22,0.92) !important; color: #FFFFFF !important;',
      '    border: 0.75px solid rgba(255,255,255,0.18) !important;',
      '  }',
      /* 11. EXCLUSIVE 4-SPOT EDGE-PEEK CONCIERGE (v151) — 0% ganggu tengah layar! */
      '@media (orientation: portrait) and (max-width: 768px) {',
      '  html body.has-ps-deck #honda-stickman-layer { display: none !important; }',
      '}',
      '  #hsEdgePeek {',
      '    position: fixed; z-index: 2147483640; pointer-events: none;',
      '    display: flex; align-items: center; gap: 5px;',
      '    will-change: transform, opacity; opacity: 0;',
      '    transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease;',
      '  }',
      '  #hsEdgePeek.side-left { left: 0; flex-direction: row; transform: translate3d(-110%, 0, 0); }',
      '  #hsEdgePeek.side-right { right: 0; flex-direction: row-reverse; transform: translate3d(110%, 0, 0); }',
      '  #hsEdgePeek.is-showing.side-left { opacity: 1; transform: translate3d(4px, 0, 0); }',
      '  #hsEdgePeek.is-showing.side-right { opacity: 1; transform: translate3d(-4px, 0, 0); }',
      '  .hs-ep-icon {',
      '    width: 26px; height: 32px; display: block; flex-shrink: 0;',
      '    filter: drop-shadow(0 3px 6px rgba(0,0,0,0.28));',
      '  }',
      '  .hs-ep-bubble {',
      '    padding: 4px 9px; border-radius: 999px; font-size: 9.5px; font-weight: 700;',
      '    white-space: nowrap; letter-spacing: -0.01em;',
      '    background: rgba(17,17,19,0.92); color: #FFFFFF;',
      '    border: 0.75px solid rgba(255,255,255,0.18);',
      '    box-shadow: 0 4px 12px rgba(0,0,0,0.26);',
      '  }',
      '  html[data-theme="dark"] .hs-ep-bubble {',
      '    background: #FFFFFF; color: #0B0B0B; border-color: rgba(255,255,255,0.3);',
      '  }',
      /* Sembunyikan hanya pada desktop lebar tanpa deck portrait/landscape */
      'body:not(.has-ps-deck):not(.has-ps-landscape) .hs-bg-layer,',
      'body:not(.has-ps-deck):not(.has-ps-landscape) .hs-specs-row,',
      'body:not(.has-ps-deck):not(.has-ps-landscape) .hs-bike-stage,',
      'body:not(.has-ps-deck):not(.has-ps-landscape) .hs-ghost,',
      'body:not(.has-ps-deck):not(.has-ps-landscape) .hs-summary-strip { display: none !important; }'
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
    var specs = picker.querySelector('.hs-specs-row');
    if (!specs) {
      specs = document.createElement('div');
      specs.className = 'hs-specs-row';
      specs.id = 'hsSpecs';
      picker.appendChild(specs);
    }
    var gPrev = picker.querySelector('.hs-ghost-prev');
    if (!gPrev) {
      gPrev = document.createElement('img');
      gPrev.className = 'hs-ghost hs-ghost-prev';
      gPrev.id = 'hsGhostPrev';
      gPrev.alt = '';
      picker.appendChild(gPrev);
    }
    var gNext = picker.querySelector('.hs-ghost-next');
    if (!gNext) {
      gNext = document.createElement('img');
      gNext.className = 'hs-ghost hs-ghost-next';
      gNext.id = 'hsGhostNext';
      gNext.alt = '';
      picker.appendChild(gNext);
    }
    var stage = picker.querySelector('.hs-bike-stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.className = 'hs-bike-stage';
      stage.innerHTML = '<div class="hs-pedestal-shadow"></div><img class="hs-bike-img" id="hsBikeImg" alt="Honda">';
      picker.appendChild(stage);
    }

    // Minimalist 3-column summary strip right below #resultCard
    var resCard = document.getElementById('resultCard');
    var sum = document.getElementById('hsSummaryStrip');
    if (resCard && !sum && resCard.parentNode) {
      sum = document.createElement('div');
      sum.className = 'hs-summary-strip';
      sum.id = 'hsSummaryStrip';
      sum.innerHTML =
        '<div class="hs-sum-cell"><div class="hs-sum-k">OTR Cash</div><div class="hs-sum-v" id="hsSumOtr">-</div></div>' +
        '<div class="hs-sum-cell"><div class="hs-sum-k">DP</div><div class="hs-sum-v" id="hsSumDp">-</div></div>' +
        '<div class="hs-sum-cell"><div class="hs-sum-k">Tenor</div><div class="hs-sum-v" id="hsSumTenor">-</div></div>';
      resCard.parentNode.insertBefore(sum, resCard.nextSibling);
    }

    return {
      picker: picker,
      wm: document.getElementById('hsWatermark'),
      specs: document.getElementById('hsSpecs'),
      img: document.getElementById('hsBikeImg'),
      gPrev: document.getElementById('hsGhostPrev'),
      gNext: document.getElementById('hsGhostNext')
    };
  }

  var lastMotor = '';
  var lastResultVal = '';

  function syncSummary() {
    var otrEl = document.getElementById('motorPrice');
    var dpEl = document.getElementById('resultDp');
    var tnEl = document.getElementById('resultTenor');
    var sOtr = document.getElementById('hsSumOtr');
    var sDp = document.getElementById('hsSumDp');
    var sTn = document.getElementById('hsSumTenor');
    if (sOtr && otrEl) sOtr.textContent = formatCompactRp(otrEl.textContent);
    if (sDp && dpEl) sDp.textContent = formatCompactRp(dpEl.textContent);
    if (sTn && tnEl) sTn.textContent = String(tnEl.textContent || '-').trim().replace(/bulan/i, 'bln');

    // Trigger roll animation when installment number changes
    var rv = document.getElementById('resultValue');
    if (rv) {
      var cur = String(rv.textContent || '').trim();
      if (cur && cur !== lastResultVal) {
        lastResultVal = cur;
        rv.classList.remove('is-rolling');
        void rv.offsetWidth;
        rv.classList.add('is-rolling');
      }
    }
  }

  function syncHero() {
    var dom = ensureHeroDom();
    if (!dom) return;
    syncSummary();

    var nameEl = document.getElementById('motorName');
    var motorName = nameEl ? String(nameEl.textContent || '').trim() : '';
    if (!motorName) return;

    if (dom.wm) dom.wm.textContent = makeWatermark(motorName);
    if (dom.specs) {
      var list = makeSpecs(motorName);
      dom.specs.innerHTML = list.map(function (it) {
        return '<span class="hs-vchip ' + (it.cls || '') + '">' + it.label + '</span>';
      }).join('');
    }

    var idx = findCutoutIdx(motorName);
    var src = idx >= 0 ? HERO_CUTOUTS[idx].src : ('logo-honda-wing.png?v=' + HERO_VER);
    if (dom.img) {
      var changed = dom.img.getAttribute('data-src') !== src;
      if (changed) {
        dom.img.src = src;
        dom.img.setAttribute('data-src', src);
        dom.img.classList.remove('is-switching');
        void dom.img.offsetWidth;
        dom.img.classList.add('is-switching');
      }
      dom.img.classList.toggle('is-emblem', idx < 0);
      dom.img.alt = motorName;
    }

    // Ghost prev/next carousel silhouettes
    var poolPos = CAROUSEL_POOL.indexOf(src);
    if (poolPos < 0) poolPos = Math.max(0, idx % CAROUSEL_POOL.length);
    var prevSrc = CAROUSEL_POOL[(poolPos - 1 + CAROUSEL_POOL.length) % CAROUSEL_POOL.length];
    var nextSrc = CAROUSEL_POOL[(poolPos + 1) % CAROUSEL_POOL.length];
    if (dom.gPrev && dom.gPrev.getAttribute('data-src') !== prevSrc) {
      dom.gPrev.src = prevSrc;
      dom.gPrev.setAttribute('data-src', prevSrc);
    }
    if (dom.gNext && dom.gNext.getAttribute('data-src') !== nextSrc) {
      dom.gNext.src = nextSrc;
      dom.gNext.setAttribute('data-src', nextSrc);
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
    picker.style.setProperty('--hs-wx', (-o * 0.9) + 'px');
    clearTimeout(picker.__hsTimer);
    picker.__hsTimer = setTimeout(function () {
      picker.style.setProperty('--hs-bx', '0px');
      picker.style.setProperty('--hs-wx', '0px');
    }, 340);
  }

  function bindObservers() {
    var ids = ['motorName', 'motorPrice', 'resultValue', 'resultDp', 'resultTenor'];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && typeof MutationObserver === 'function') {
        new MutationObserver(syncHero).observe(el, { childList: true, characterData: true, subtree: true });
      }
    });
  }

  var epTimer = null;
  var epIdx = 0;
  var EP_LINES = ['Siap bantu!', 'Cek cicilan!', 'Gas Honda!', 'Tanya aja ya!'];

  function ensureEdgePeek() {
    var el = document.getElementById('hsEdgePeek');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'hsEdgePeek';
    el.className = 'side-left';
    el.innerHTML =
      '<svg class="hs-ep-icon" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<circle cx="14" cy="9" r="6" fill="#18181B" stroke="#FFFFFF" stroke-width="1.6"/>' +
        '<circle cx="12" cy="9" r="1.1" fill="#FFFFFF"/><circle cx="16" cy="9" r="1.1" fill="#FFFFFF"/>' +
        '<path d="M8 22C8 17.5 10.6 15.5 14 15.5C17.4 15.5 20 17.5 20 22V26H8V22Z" fill="#702B40" stroke="#FFFFFF" stroke-width="1.4"/>' +
        '<path d="M11 26V33M17 26V33" stroke="#18181B" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>' +
      '<span class="hs-ep-bubble" id="hsEpBubble">Siap bantu!</span>';
    document.body.appendChild(el);
    return el;
  }

  function triggerEdgePeek(text, spotForce) {
    if (!window.matchMedia('(orientation: portrait) and (max-width: 768px)').matches) return;
    var el = ensureEdgePeek();
    var bubble = document.getElementById('hsEpBubble');
    if (!el || !bubble) return;

    // 4 exact spots circled by user: top-left (header), top-right (hero), mid-left (result), mid-right (summary strip)
    var hdr = document.querySelector('.header');
    var hero = document.getElementById('openPicker');
    var res = document.getElementById('resultCard');
    var sum = document.getElementById('hsSummaryStrip');
    var spots = [
      { side: 'left',  top: hdr ? Math.round(hdr.getBoundingClientRect().top + 8) : 96 },
      { side: 'right', top: hero ? Math.round(hero.getBoundingClientRect().top + 28) : 164 },
      { side: 'left',  top: res ? Math.round(res.getBoundingClientRect().top + 14) : 395 },
      { side: 'right', top: sum ? Math.round(sum.getBoundingClientRect().top + 4) : 482 }
    ];
    var pick = spots[(typeof spotForce === 'number' ? spotForce : epIdx) % spots.length];
    epIdx++;

    el.classList.remove('is-showing', 'side-left', 'side-right');
    el.classList.add(pick.side === 'right' ? 'side-right' : 'side-left');
    el.style.top = Math.max(68, Math.min(window.innerHeight - 260, pick.top)) + 'px';
    bubble.textContent = text || EP_LINES[epIdx % EP_LINES.length];

    clearTimeout(epTimer);
    requestAnimationFrame(function () {
      el.classList.add('is-showing');
    });
    epTimer = setTimeout(function () {
      el.classList.remove('is-showing');
    }, 3200);
  }

  function bindEdgePeek() {
    window.addEventListener('honda:afk-speak', function (ev) {
      var txt = String((ev && ev.detail && ev.detail.text) || '').toLowerCase();
      var msg = 'Siap bantu!';
      var spot;
      if (/bio|wa|chat|pesan|hubungi/.test(txt)) { msg = 'Link di bio!'; spot = 3; }
      else if (/promo|diskon|hemat|subsidi/.test(txt)) { msg = 'Ada promo!'; spot = 2; }
      else if (/cicil|dp|tenor|angsur/.test(txt)) { msg = 'Cek cicilan!'; spot = 2; }
      else if (/inden|ready|stok/.test(txt)) { msg = 'Cek stok!'; spot = 1; }
      triggerEdgePeek(msg, spot);
    });
    window.addEventListener('honda:virtual-host', function (ev) {
      var st = ev && ev.detail && ev.detail.state;
      if (st === 'promo') triggerEdgePeek('Ada promo!', 2);
      else if (st === 'reading') triggerEdgePeek('Cek komentar!', 0);
      else if (st === 'simulating') triggerEdgePeek('Hitung cicilan!', 1);
    });
    // Gentle periodic edge-peek every 18s when idle
    setInterval(function () {
      if (document.hidden) return;
      triggerEdgePeek();
    }, 18000);
    setTimeout(function () { triggerEdgePeek('Halo kak!', 0); }, 2500);
  }

  function init() {
    injectStyles();
    ensureHeroDom();
    syncHero();
    bindObservers();
    bindEdgePeek();
  }

  window.HondaHeroShowroom = { sync: syncHero, pulseParallax: pulseParallax };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', syncHero);
})();
