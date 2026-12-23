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
  var HERO_VER = '312';

  var HERO_CUTOUTS = [
    { rx: /beat.*street/i,                    src: 'hero-beat-street.png?v=' + HERO_VER },
    { rx: /beat.*(smart\s*key|\bsk\b)/i,       src: 'hero-beat-sk.png?v=' + HERO_VER },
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
    { rx: /adv/i,                             src: 'hero-adv-abs.png?v=' + HERO_VER },
    { rx: /cbr\s*250/i,                       src: 'hero-cbr-250.png?v=' + HERO_VER },
    { rx: /cbr\s*150.*abs/i,                 src: 'hero-cbr-150-abs.png?v=' + HERO_VER },
    { rx: /cbr\s*150|\bcbr\b/i,              src: 'hero-cbr-150.png?v=' + HERO_VER },
    { rx: /supra.*gtr/i,                      src: 'hero-supra-gtr.png?v=' + HERO_VER },
    { rx: /supra/i,                           src: 'hero-supra-x.png?v=' + HERO_VER },
    { rx: /sonic/i,                           src: 'hero-sonic-150.png?v=' + HERO_VER },
    { rx: /verza/i,                           src: 'hero-verza.png?v=' + HERO_VER },
    { rx: /icon\s*e|\bicon\b/i,              src: 'hero-icon-e.png?v=' + HERO_VER },
    { rx: /\bcuv\b/i,                         src: 'hero-cuv-e.png?v=' + HERO_VER },
    { rx: /crf/i,                         src: 'hero-crf-150.png?v=' + HERO_VER }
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
    'hero-adv-roadsync.png?v=' + HERO_VER,
    'hero-cbr-150.png?v=' + HERO_VER,
    'hero-cbr-250.png?v=' + HERO_VER,
    'hero-supra-x.png?v=' + HERO_VER,
    'hero-supra-gtr.png?v=' + HERO_VER,
    'hero-sonic-150.png?v=' + HERO_VER,
    'hero-verza.png?v=' + HERO_VER,
    'hero-icon-e.png?v=' + HERO_VER,
    'hero-cuv-e.png?v=' + HERO_VER,
    'hero-crf-150.png?v=' + HERO_VER
  ];

  function findCutoutIdx(name) {
    var s = String(name || '');
    if (/genio.*red\s*blue/i.test(s)) return -1; // foto Genio merah-biru-putih belum tersedia
    for (var i = 0; i < HERO_CUTOUTS.length; i++) {
      if (HERO_CUTOUTS[i].rx.test(s)) return i;
    }
    return -1;
  }


  // Skala proporsional showroom dunia nyata (ban tetap menapak 1 garis lantai!)
  function getBikeScale(name) {
    var s = String(name || '').toLowerCase();
    if (/\badv\b/.test(s)) return 1.04;     // Maxi Adventure 160 (terbesar/tertinggi)
    if (/\bpcx\b/.test(s)) return 1.02;     // Maxi Cruiser 160 (lebar & panjang)
    if (/stylo/.test(s)) return 0.96;        // Classic Premium 160
    if (/vario.*160|evo/.test(s)) return 0.95; // Sporty 160
    if (/vario/.test(s)) return 0.91;        // Mid-size 125
    if (/scoopy/.test(s)) return 0.88;       // Compact Retro 110 (bodi bulat)
    if (/genio/.test(s)) return 0.85;        // Compact Entry 110
    if (/beat/.test(s)) return 0.84;         // Compact Ringan 110 (terkecil)
    return 0.92;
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

    return out.slice(0, 3);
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
      '  0%, 100% { transform: translate3d(0, 0, 0) scale(var(--hs-scale, 1)); }',
      '  50% { transform: translate3d(0, 0, 0) scale(calc(var(--hs-scale, 1) * 1.008)); }',
      '}',
      '@keyframes hsRollIn {',
      '  0% { opacity: 0.22; transform: translate3d(0, 7px, 0) scale(0.96); }',
      '  60% { opacity: 1; transform: translate3d(0, -1px, 0) scale(1.012); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '},',,
      '@keyframes hsBikeIn {',
      '  0% { opacity: 0; transform: translate3d(24px, 4px, 0) scale(calc(var(--hs-scale, 1) * 0.955)); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(var(--hs-scale, 1)); }',
      '},',,
      '@keyframes hsSpotBreathe {',
      '  0%, 100% { opacity: 0.72; transform: translate3d(-50%, 0, 0) scale(1); }',
      '  50%      { opacity: 1;    transform: translate3d(-50%, 0, 0) scale(1.10); }',
      '}',
      '@keyframes hsWmDrift {',
      '  0%, 100% { transform: translate3d(-8px, 0, 0); }',
      '  50%      { transform: translate3d(8px, 0, 0); }',
      '}',
      '@keyframes hsGhostSwayL {',
      '  0%, 100% { transform: translate3d(0, 0, 0); }',
      '  50%      { transform: translate3d(5px, 0, 0); }',
      '}',
      '@keyframes hsGhostSwayR {',
      '  0%, 100% { transform: translate3d(0, 0, 0); }',
      '  50%      { transform: translate3d(-5px, 0, 0); }',
      '}',
      '@keyframes hsCardSheen {',
      '  0%   { transform: translate3d(-130%, 0, 0) skewX(-18deg); opacity: 0; }',
      '  12%  { opacity: 1; }',
      '  38%  { transform: translate3d(280%, 0, 0) skewX(-18deg); opacity: 0; }',
      '  100% { transform: translate3d(280%, 0, 0) skewX(-18deg); opacity: 0; }',
      '}',
      '@keyframes hsCtaPulse {',
      '  0%   { transform: scale(1);    opacity: 0.55; }',
      '  70%  { transform: scale(1.09, 1.24); opacity: 0; }',
      '  100% { transform: scale(1.09, 1.24); opacity: 0; }',
      '}',
      '@keyframes hsShadowBreathe {',
      '  0%, 100% { opacity: 0.85; transform: scaleX(var(--hs-shadow-scale, 1)); }',
      '  50%      { opacity: 1;    transform: scaleX(calc(var(--hs-shadow-scale, 1) * 1.03)); }',
      '}',
      '@keyframes hsReadyDot {',
      '  0%, 100% { opacity: 1; transform: scale(1); }',
      '  50%      { opacity: 0.45; transform: scale(1.32); }',
      '}',
      '@keyframes hsChipIn {',
      '  0%   { opacity: 0; transform: translate3d(0, 6px, 0) scale(0.94); }',
      '  100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }',
      '}',

      /* DUAL-TONE BACKDROP: Dark Studio Top (0–46%) -> Crisp Light Surface (Light Mode) */
      'html:has(body.has-ps-deck), body.has-ps-deck { background-repeat: no-repeat !important;',
      '  background-color: #EBEBED !important;',
      '  background-image:',
      '    radial-gradient(ellipse 90% 34% at 50% 18%, rgba(255,255,255,0.14) 0%, transparent 62%),',
      '    linear-gradient(180deg, #0B0B0B 0%, #171717 28%, #242428 44%, #EBEBEF 44.3%, #F4F4F6 72%, #E4E4E9 100%) !important;',
      '  background-attachment: scroll !important;',
      '}',
      /* Dark Mode: Full Obsidian Studio (#0B0B0B -> #1A1A1A) */
      'html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck {',
      '  background-color: #0B0B0B !important;',
      '  background-image:',
      '    radial-gradient(ellipse 84% 34% at 50% 20%, rgba(255,255,255,0.09) 0%, transparent 62%),',
      '    linear-gradient(180deg, #0B0B0B 0%, #141414 48%, #1A1A1A 100%) !important;',
      '  background-attachment: scroll !important;',
      '}',

      '@media (orientation: portrait) and (max-width: 768px) {',
      /* HAPUS TOTAL double layout box di belakang konten! */
      '  html body.has-ps-deck .main {',
      '    padding: max(78px, calc(env(safe-area-inset-top, 0px) + 64px)) 12px calc(36.2dvh + env(safe-area-inset-bottom) + 12px) !important;',
      '    max-width: 100% !important; width: 100% !important;',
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
      '    display: flex !important; flex-direction: column !important;',
      '    justify-content: flex-start !important; gap: 4px !important;',
      '  }',
      '  /* Explicit Portrait vertical order matching reference 1000029162.jpg 1:1 */',
      '  html body.has-ps-deck .main .stack > #openPicker { order: 1 !important; }',
      '  html body.has-ps-deck .main .stack > #resultCard { order: 2 !important; }',
      '  html body.has-ps-deck .main .stack > #psdStageMeta, html body.has-ps-deck .main .stack > #psdTickerBox { order: 3 !important; }',
      '  html body.has-ps-deck .main .stack > #hsSummaryStrip { order: 4 !important; }',
      '  html body.has-ps-deck .main .stack > #iosDealerBar, html body.has-ps-deck .main .stack > .live-ios-dealer-strip { order: 5 !important; }',
      '  html body.has-ps-deck .main .stack > #honda-qa-strip { order: 6 !important; }',

      /* 1. HEADER — Lebar 100% sejajar persis dengan kartu bawah (margin 12px kiri-kanan) */
      '  html body.has-ps-deck .header,',
      '  html[data-theme="dark"] body.has-ps-deck .header {',
      '    position: relative !important;',
      '    z-index: 25 !important;',
      '    width: calc(100% - 24px) !important;',
      '    max-width: calc(100% - 24px) !important;',
      '    margin: 2px auto 8px !important;',
      '    padding: 0 2px !important;',
      '    height: 36px !important;',
      '    min-height: 36px !important;',
      '    box-sizing: border-box !important;',
      '    border-radius: 0 !important;',
      '    display: grid !important;',
      '    grid-template-columns: 1fr auto 1fr !important;',
      '    align-items: center !important;',
      '    gap: 6px !important;',
      '    background: transparent !important;',
      '    border: none !important;',
      '    box-shadow: none !important;',
      '  }',
      '  html body.has-ps-deck .header .brand { display: contents !important; }',
      '  html body.has-ps-deck .header .brand-logo {',
      '    grid-column: 1 !important; grid-row: 1 !important; justify-self: start !important; align-self: center !important;',
      '    width: auto !important; height: 28px !important; padding: 0 !important; overflow: visible !important;',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '    display: flex !important; align-items: center !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-logo img {',
      '    width: auto !important; height: 30px !important; max-width: none !important; object-fit: contain !important;',
      '    filter: brightness(1.08) drop-shadow(0 1px 2px rgba(0,0,0,0.45)) !important;',
      '  }',
      '  html body.has-ps-deck .header #honda-dynamic-island-host {',
      '    grid-column: 2 !important; grid-row: 1 !important; justify-self: center !important; align-self: center !important;',
      '    position: relative !important; top: 42px !important; left: 0 !important; right: auto !important; bottom: auto !important; z-index: 30 !important;',
      '    transform: none !important; margin: 0 !important;',
      '    background: rgba(255,255,255,0.08) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.16) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.12) !important;',
      '    height: 24px !important; min-width: 52px !important; padding: 0 10px !important; border-radius: 999px !important;',
      '  }',
      /* Hilangkan pipi pink anime pada Dynamic Island agar dewasa & menyatu */
      '  html body.has-ps-deck .di-eyes-wrap::before,',
      '  html body.has-ps-deck .di-eyes-wrap::after { display: none !important; }',
      '  html body.has-ps-deck .di-eye {',
      '    width: 5px !important; height: 5px !important; border-radius: 50% !important;',
      '    background: rgba(255,255,255,0.88) !important; box-shadow: none !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text {',
      '    grid-column: 3 !important; grid-row: 1 !important; justify-self: end !important; align-self: center !important;',
      '    display: flex !important; align-items: center !important; justify-content: flex-end !important; height: 24px !important; margin: 0 !important; padding: 0 !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text > strong {',
      '    display: inline-flex !important; align-items: center !important; justify-content: center !important;',
      '    height: 24px !important; line-height: 24px !important; padding: 0 9px !important; box-sizing: border-box !important;',
      '    border-radius: 999px !important; background: rgba(255,255,255,0.14) !important; border: 0.75px solid rgba(255,255,255,0.28) !important;',
      '    font-size: 9px !important; font-weight: 700 !important; letter-spacing: 0.01em !important;',
      '    color: #FFFFFF !important; text-shadow: none !important; white-space: nowrap !important;',
      '    max-width: 136px !important; overflow: hidden !important; text-overflow: ellipsis !important; margin: 0 !important;',
      '  }',
      '  html body.has-ps-deck .header .brand-text span,',
      '  html body.has-ps-deck .header #themeToggle { display: none !important; }',

      /* 2. IMMERSIVE BORDERLESS HERO STAGE (#openPicker) — TANPA kotak, full panggung studio! */
      '  html body.has-ps-deck #openPicker, html body.has-ps-deck #resultCard, html body.has-ps-deck #psdTickerBox, html body.has-ps-deck .live-ios-dealer-strip { grid-column: 1 / -1 !important; width: 100% !important; box-sizing: border-box !important; }',
      '  html body.has-ps-deck #openPicker,',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker {',
      '    position: relative !important;',
      '    overflow: visible !important;',
      '    height: 256px !important;',
      '    min-height: 256px !important;',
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
      /* v260 Ultra-Subtle Dual Overhead Showroom Spotlights (pure GPU gradients, zero harsh edges) */
      '  #hsDualSpotlights { display: none; position: fixed; top: 0; left: 0; right: 0; height: 47vh; max-height: 455px; overflow: hidden; pointer-events: none; z-index: 1; }',
      '  html body.has-ps-deck #hsDualSpotlights { display: block; }',
      '  #hsDualSpotlights .hs-beam {',
      '    position: absolute; top: -36px; width: 176px; height: 112%;',
      '    background: linear-gradient(180deg, rgba(255,255,255,0.125) 0%, rgba(255,255,255,0.068) 34%, rgba(255,255,255,0.022) 68%, transparent 96%);',
      '    -webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.55) 26%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.55) 74%, transparent 100%);',
      '    mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.55) 26%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.55) 74%, transparent 100%);',
      '    will-change: opacity;',
      '    opacity: 0.92;',
      '    animation: hsDualBeamBreathe 11s ease-in-out infinite;',
      '  }',
      '  #hsDualSpotlights .hs-beam-l { left: -34px; transform-origin: 36% 0%; transform: rotate(-23deg); }',
      '  #hsDualSpotlights .hs-beam-r { right: -34px; transform-origin: 64% 0%; transform: rotate(23deg); animation-delay: -5.5s; }',
      '  #hsDualSpotlights .hs-beam-src {',
      '    position: absolute; top: -26px; width: 130px; height: 82px; border-radius: 50%;',
      '    background: radial-gradient(ellipse at center, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.05) 45%, transparent 74%);',
      '  }',
      '  #hsDualSpotlights .hs-beam-src-l { left: -32px; }',
      '  #hsDualSpotlights .hs-beam-src-r { right: -32px; }',
      '  #hsDualSpotlights.is-flare .hs-beam { animation: hsDualBeamFlare 0.72s cubic-bezier(0.22,1,0.36,1) !important; }',
      '  @keyframes hsDualBeamBreathe { 0%, 100% { opacity: 0.84; } 50% { opacity: 1; } }',
      '  @keyframes hsDualBeamFlare { 0% { opacity: 0.88; } 38% { opacity: 1; } 100% { opacity: 0.92; } }',
      '  .hs-beam-floor {',
      '    position: absolute; left: 50%; bottom: -4px; transform: translateX(-50%);',
      '    width: 88%; height: 68px; border-radius: 50%; pointer-events: none;',
      '    background: radial-gradient(ellipse at 50% 78%, rgba(255,255,255,0.115) 0%, rgba(255,255,255,0.042) 44%, transparent 74%);',
      '  }',
      '  @media (prefers-reduced-motion: reduce) { #hsDualSpotlights .hs-beam { animation: none !important; } }',
      '  .hs-watermark {',
      '    position: absolute; top: 20px; left: 0; right: 0; text-align: center;',
      '    font-size: 56px; font-weight: 900; letter-spacing: -0.04em; line-height: 0.9;',
      '    color: rgba(255,255,255,0.08); white-space: nowrap; overflow: hidden;',
      '    transform: translate3d(var(--hs-wx, 0px), 0, 0);',
      '    will-change: transform;',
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
      '    opacity: 0.19; filter: saturate(0.18) brightness(0.72);',
      '    transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  .hs-ghost-prev { left: -46px; }',
      '  .hs-ghost-next { right: -46px; }',

      /* Main Hero Motorcycle — BESAR, tegak, menapak kuat di atas bayangan lantai studio */
      '  .hs-bike-stage {',
      '    position: relative; z-index: 9; width: min(88vw, 356px); height: 224px;',
      '    display: flex; align-items: flex-end; justify-content: center;',
      '    margin-bottom: 10px; pointer-events: none;',
      '    transform: translate3d(var(--hs-bx, 0px), 0, 0);',
      '    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  .hs-pedestal-shadow {',
      '    position: absolute; left: 12%; width: 76%; bottom: 0; height: 22px; border-radius: 50%; transform-origin: center center;',
      '    background: radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.52) 48%, transparent 78%);',
      '    filter: blur(4px); z-index: 0;',
      '  }',
      '  .hs-bike-img {',
      '    position: relative; z-index: 1;',
      '    width: 100%; height: 100%; object-fit: contain; display: block;',
      '    /* grounded pedestal shadow used instead of live drop-shadow for 120fps */',
      '    transform-origin: center bottom; animation: hsFloat 5s ease-in-out infinite;',
      '  }',
      '  .hs-bike-img.is-switching { animation: hsBikeIn 0.36s cubic-bezier(0.22, 1, 0.36, 1); }',
      '  .hs-bike-img.is-emblem { --hs-scale: 1 !important; width: 88px; height: 88px; margin-bottom: 34px; opacity: 0.45; }',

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
      '    margin: 0 !important; padding: 6px 14px !important; box-sizing: border-box !important;',
      '    border-radius: 18px !important;',
      '    background: linear-gradient(180deg, #1F1F22 0%, #0D0D0F 100%) !important;',
      '    border: 0.75px solid rgba(255,255,255,0.16) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.18), 0 12px 24px -12px rgba(0,0,0,0.45) !important;',
      '    display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important;',
      '    text-align: center !important; gap: 1px !important;',
      '  }',
      '  html body.has-ps-deck #resultCard.bump-result { transform: none !important; }',
      '  html body.has-ps-deck #resultCard .result-label {',
      '    display: block !important; font-size: 8.5px !important; font-weight: 700 !important; line-height: 1.1 !important;',
      '    letter-spacing: 0.08em !important; text-transform: uppercase !important;',
      '    color: rgba(255,255,255,0.58) !important; margin: 0 !important; padding: 0 !important; flex-shrink: 0 !important; transform: none !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue {',
      '    font-size: 25px !important; font-weight: 900 !important; letter-spacing: -0.035em !important; font-variant-numeric: tabular-nums !important;',
      '    line-height: 1.06 !important; color: #FFFFFF !important; margin: 0 !important; padding: 0 !important; flex-shrink: 0 !important;',
      '    justify-content: center !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resultValue.is-rolling { animation: hsRollIn 0.46s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      '  html body.has-ps-deck #resultCard #resultValue small {',
      '    font-size: 13px !important; font-weight: 600 !important; color: rgba(255,255,255,0.62) !important;',
      '  }',
      '  html body.has-ps-deck #resultCard .live-per-day {',
      '    font-size: 9.5px !important; font-weight: 600 !important; padding: 2px 9px !important;',
      '    margin: 1px 0 0 !important; border-radius: 999px !important; letter-spacing: 0.01em !important; flex-shrink: 0 !important; line-height: 1.2 !important;',
      '    background: rgba(255,255,255,0.08) !important; border: 0.75px solid rgba(255,255,255,0.16) !important;',
      '    color: rgba(255,255,255,0.88) !important; font-variant-numeric: tabular-nums !important;',
      '  }',
      '  html body.has-ps-deck #resultCard #resMeta { display: none !important; }',
      '  html body.has-ps-deck #hsSummaryStrip { display: none !important; }',
      '  html body.has-ps-deck #resultCard { display: grid !important; grid-template-columns: minmax(0, 1.12fr) 1px minmax(0, 1.18fr) !important; grid-template-rows: auto auto auto !important; align-items: center !important; column-gap: 11px !important; row-gap: 1px !important; text-align: left !important; padding: 7px 14px !important; }',
      '  html body.has-ps-deck #resultCard .result-label { grid-column: 1 !important; grid-row: 1 !important; text-align: left !important; justify-self: start !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; max-width: 100% !important; min-height: 11px !important; max-height: 11px !important; }',
      '  html body.has-ps-deck #resultCard #resultValue { grid-column: 1 !important; grid-row: 2 !important; justify-content: flex-start !important; text-align: left !important; font-size: 21px !important; line-height: 1.06 !important; }',
      '  html body.has-ps-deck #resultCard .live-per-day { grid-column: 1 !important; grid-row: 3 !important; justify-self: start !important; margin: 1px 0 0 !important; padding: 1.5px 8px !important; font-size: 9px !important; }',
      '  .hs-hero-div { display: none; }',
      '  .hs-hero-meta { display: none; }',
      '  html body.has-ps-deck #resultCard .hs-hero-div { display: block !important; grid-column: 2 !important; grid-row: 1 / 4 !important; width: 1px !important; height: 54px !important; background: rgba(255,255,255,0.18) !important; align-self: center !important; }',
      '  html body.has-ps-deck #resultCard .hs-hero-meta { display: flex !important; flex-direction: column !important; justify-content: center !important; gap: 6px !important; grid-column: 3 !important; grid-row: 1 / 4 !important; min-width: 0 !important; text-align: right !important; }',
      '  .hs-hm-row { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.12; gap: 1px; }',
      '  .hs-hm-k { font-size: 9px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(255,255,255,0.60); }',
      '  .hs-hm-v { font-size: 16.5px; font-weight: 800; letter-spacing: -0.025em; color: #FFFFFF; font-variant-numeric: tabular-nums; white-space: nowrap; }',
      '  .hs-hm-v.is-cash { font-size: 13.5px; font-weight: 700; color: rgba(255,255,255,0.92); letter-spacing: -0.02em; }',
      '  .hs-status-badge { display: none; }',
      '  html body.has-ps-deck .hs-status-badge, html body.has-ps-landscape .hs-status-badge { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 15; display: inline-flex; align-items: center; gap: 6px; padding: 3.5px 12px; border-radius: 999px; font-size: 10px; font-weight: 700; letter-spacing: 0.03em; white-space: nowrap; pointer-events: none; -webkit-backdrop-filter: blur(12px) saturate(150%); backdrop-filter: blur(12px) saturate(150%); box-shadow: 0 4px 12px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.16); transition: opacity 0.25s ease, transform 0.25s ease; }',
      '  .hs-status-badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }',
      '  .hs-status-badge.is-ready { background: rgba(18,140,74,0.20); border: 0.75px solid rgba(110,245,155,0.38); color: #DCFFE5; }',
      '  .hs-status-badge.is-ready::before { background: #30D158; box-shadow: 0 0 8px rgba(48,209,88,0.65); animation: hsReadyDot 3.4s ease-in-out infinite; }',
      '  .hs-status-badge.is-indent { background: rgba(255,159,10,0.20); border: 0.75px solid rgba(255,212,130,0.40); color: #FFEBBD; }',
      '  .hs-status-badge.is-indent::before { background: #FF9F0A; box-shadow: 0 0 8px rgba(255,159,10,0.55); }',
      '  .hs-info-ov { position: absolute; inset: 28px 10px 8px; z-index: 30; display: flex; align-items: center; justify-content: center; opacity: 0; transform: translate3d(0, 10px, 0) scale(0.96); pointer-events: none; transition: opacity 0.28s cubic-bezier(0.22,1,0.36,1), transform 0.34s cubic-bezier(0.22,1,0.36,1); }',
      '  .hs-info-ov.is-show { opacity: 1; transform: translate3d(0, 0, 0) scale(1); pointer-events: auto; }',
      '  .hs-info-card { width: 100%; max-width: 396px; border-radius: 20px; overflow: hidden; background: rgba(16,16,20,0.92); -webkit-backdrop-filter: blur(22px) saturate(160%); backdrop-filter: blur(22px) saturate(160%); border: 0.75px solid rgba(255,255,255,0.16); box-shadow: 0 18px 42px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.14); color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; }',
      '  .hs-ic-map-wrap { position: relative; width: 100%; aspect-ratio: 1080 / 324; background: #0D1420; overflow: hidden; }',
      '  .hs-ic-map-img { width: 100%; height: 100%; object-fit: cover; display: block; }',
      '  .hs-ic-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 13px; background: rgba(16,16,20,0.92); border-top: 0.5px solid rgba(255,255,255,0.10); }',
      '  .hs-ic-t1 { font-size: 13px; font-weight: 800; letter-spacing: -0.015em; color: #FFFFFF; line-height: 1.15; }',
      '  .hs-ic-t2 { font-size: 10px; font-weight: 500; color: rgba(255,255,255,0.62); margin-top: 1px; }',
      '  .hs-ic-wa { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; background: rgba(18,140,74,0.22); border: 0.75px solid rgba(72,216,132,0.40); color: #DCFFE8; font-size: 10.5px; font-weight: 700; white-space: nowrap; font-variant-numeric: tabular-nums; }',
      '  .hs-ic-wa::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #30D158; }',
      '  .hs-ic-body { padding: 14px 16px 12px; }',
      '  .hs-ic-kicker { font-size: 9px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.52); }',
      '  .hs-ic-head { font-size: 17px; font-weight: 800; letter-spacing: -0.025em; color: #FFFFFF; margin: 2px 0 10px; }',
      '  .hs-ic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }',
      '  .hs-ic-pill { display: flex; align-items: center; gap: 6px; padding: 6px 9px; border-radius: 10px; background: rgba(255,255,255,0.06); border: 0.75px solid rgba(255,255,255,0.10); font-size: 11px; font-weight: 600; color: rgba(255,255,255,0.92); }',
      '  .hs-ic-chk { width: 14px; height: 14px; border-radius: 50%; background: #18A158; color: #FFFFFF; font-size: 9px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }',
      '  .hs-ic-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; text-align: center; }',
      '  .hs-ic-step { padding: 6px 4px; border-radius: 11px; background: rgba(255,255,255,0.04); border: 0.75px solid rgba(255,255,255,0.08); }',
      '  .hs-ic-num { width: 22px; height: 22px; border-radius: 50%; background: #4A1120; border: 0.75px solid rgba(255,214,224,0.30); color: #FFFFFF; font-size: 9.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 4px; }',
      '  .hs-ic-st { font-size: 10.5px; font-weight: 700; color: #FFFFFF; line-height: 1.15; }',
      '  .hs-ic-sd { font-size: 9px; color: rgba(255,255,255,0.56); margin-top: 2px; line-height: 1.15; }',
      '  .hs-ic-bonus { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; }',
      '  .hs-ic-bchip { padding: 5px 10px; border-radius: 999px; background: rgba(255,255,255,0.07); border: 0.75px solid rgba(255,255,255,0.12); font-size: 10.5px; font-weight: 600; color: #FFFFFF; }',
      '  .hs-ic-ox { margin-top: 9px; padding: 6px 10px; border-radius: 10px; background: rgba(74,17,32,0.58); border: 0.75px solid rgba(255,158,181,0.22); text-align: center; font-size: 10.5px; font-weight: 700; color: #FFFFFF; }',
      '  .hs-ic-sub { margin-top: 9px; padding-top: 7px; border-top: 0.5px solid rgba(255,255,255,0.09); text-align: center; font-size: 9.5px; color: rgba(255,255,255,0.56); }',
      '  #openPicker.has-info-card .hs-bike-stage, #openPicker.has-info-card .hs-status-badge, #openPicker.has-info-card #hsSpecs { opacity: 0.14; transition: opacity 0.28s ease; }',
      '  body.has-info-card #hsEdgePeek, body:has(#openPicker.has-info-card) #hsEdgePeek { opacity: 0 !important; pointer-events: none !important; transition: opacity 0.18s ease; }',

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
      '    padding: 5px 12px !important; min-height: 26px !important; line-height: 1.25 !important; overflow: visible !important;',
      '    display: flex !important; align-items: center !important; justify-content: center !important; border-radius: 12px !important; font-size: 10px !important; font-weight: 600 !important;',
      '    background: #FFFFFF !important; border: 0.75px solid rgba(0,0,0,0.08) !important;',
      '    color: #333333 !important; text-shadow: none !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #psdTickerBox, html[data-theme="dark"] body.has-ps-deck .psd-ticker {',
      '    background: rgba(255,255,255,0.05) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
      '    color: rgba(255,255,255,0.82) !important;',
      '  }',
      '  html body.has-ps-deck .live-ios-dealer-strip {',
      '    width: 100% !important; max-width: 100% !important; box-sizing: border-box !important;',
      '    justify-content: space-between !important; align-items: center !important;',
      '    padding: 8px 12px !important; border-radius: 15px !important;',
      '    background: #FFFFFF !important; border: 0.75px solid rgba(0,0,0,0.08) !important;',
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
      '    background: #128C4A !important; border: 0.75px solid #0F723C !important;',
      '    color: #FFFFFF !important; box-shadow: 0 4px 12px rgba(18,140,74,0.34) !important;',
      '  }',
      '  html body.has-ps-deck #iosDealerWaBtn::after,',
      '  html[data-theme="dark"] body.has-ps-deck #iosDealerWaBtn::after,',
      '  html body.has-ps-landscape #iosDealerWaBtn::after { color: #FFFFFF !important; text-shadow: none !important; }',

      /* 6. HOST DECK — Monochrome iOS Glass & Asas Clickable (nyaman ditekan) */
      '  html body.has-ps-deck #honda-ps-deck {',
      '    background: rgba(255,255,255,0.88) !important;',
      '    border-top: 0.75px solid rgba(0,0,0,0.10) !important;',
      '    box-shadow: 0 -10px 30px rgba(0,0,0,0.10) !important;',
      '    padding: 7px 10px calc(8px + env(safe-area-inset-bottom)) !important;',
      '    gap: 6px !important;',
      '    border-radius: 22px !important;',
      '    height: 36.2dvh !important; max-height: 36.2dvh !important; box-sizing: border-box !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #honda-ps-deck {',
      '    background: rgba(18,18,20,0.92) !important;',
      '    border-top: 0.75px solid rgba(255,255,255,0.14) !important;',
      '    box-shadow: 0 -12px 32px rgba(0,0,0,0.55) !important;',
      '  }',
      '  html body.has-ps-deck #honda-ps-deck button:not(.psd-ptab):not(.psd-itab):not(.psd-qmode-btn):not(.psd-iread-all):not(#psdBlurBtn):not(#psdFlamePromoBtn):not(.psd-icard-main) {',
      '    min-height: 32px !important; transition: transform 0.12s ease, background 0.15s ease !important;',
      '  }',
      '  html body.has-ps-deck #honda-ps-deck .psd-label-row { min-height: 26px !important; padding: 0 2px !important; margin: 0 !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-ptab { min-height: 24px !important; height: 24px !important; padding: 0 11px !important; font-size: 10px !important; line-height: 24px !important; }',
      '  html body.has-ps-deck #honda-ps-deck #psdBlurBtn { min-height: 24px !important; height: 24px !important; width: 28px !important; padding: 0 !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-itab, html body.has-ps-deck #honda-ps-deck .psd-qmode-btn, html body.has-ps-deck #honda-ps-deck .psd-iread-all { min-height: 24px !important; height: 24px !important; padding: 0 9px !important; font-size: 9.5px !important; line-height: 24px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-inbox-tools { padding: 4px 7px !important; min-height: 32px !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-slides-vp { display: block !important; overflow: hidden !important; flex: 1 1 auto !important; min-height: 0 !important; width: 100% !important; position: relative !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-slides-track { display: flex !important; width: 200% !important; flex-shrink: 0 !important; height: 100% !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-slide { width: 50% !important; flex: 0 0 50% !important; height: 100% !important; box-sizing: border-box !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-slide-ctrl { justify-content: space-between !important; }',
      '  /* v212 Pita Running Text Komentar Non-Motor (120fps pure GPU, zero layout shift) */',
      '  html body.has-ps-deck #honda-nm-ticker { order: 6 !important; grid-column: 1 / -1 !important; position: relative !important; width: 100% !important; margin-top: 2px !important; height: 24px !important; z-index: 12 !important; border-radius: 10px !important; background: rgba(244,244,246,0.92) !important; border: 0.75px solid rgba(74,17,32,0.16) !important; box-shadow: 0 2px 8px rgba(0,0,0,0.05) !important; overflow: hidden !important; display: flex !important; align-items: center !important; padding: 0 9px !important; box-sizing: border-box !important; pointer-events: none !important; flex: 0 0 auto !important; }',
      '  html[data-theme="dark"] body.has-ps-deck #honda-nm-ticker { background: rgba(20,20,22,0.90) !important; border-color: rgba(255,255,255,0.14) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.45) !important; }',
      '  html body.has-ps-deck.nm-ticker-off #honda-nm-ticker { display: none !important; }',
      '  html body.has-ps-deck.nm-ticker-off .main { padding-bottom: calc(36.2dvh + env(safe-area-inset-bottom) + 10px) !important; }',
      '  html body.has-ps-landscape #honda-nm-ticker { display: none !important; }',
      '  #honda-nm-ticker .nm-dot { width: 5px; height: 5px; border-radius: 99px; background: #4A1120; flex: 0 0 auto; margin-right: 6px; opacity: 0.9; }',
      '  html[data-theme="dark"] #honda-nm-ticker .nm-dot { background: #FFFFFF; }',
      '  #honda-nm-ticker .nm-vp { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%); mask-image: linear-gradient(90deg, transparent 0%, #000 4%, #000 96%, transparent 100%); }',
      '  #honda-nm-ticker .nm-track { display: inline-flex; align-items: center; gap: 18px; white-space: nowrap; will-change: transform; transform: translate3d(0,0,0); }',
      '  #honda-nm-ticker .nm-track.is-running { animation: hondaNmScroll var(--nm-dur, 18s) linear infinite; }',
      '  #honda-nm-ticker .nm-item { font-size: 10.5px; line-height: 24px; color: #1D1D1F; font-weight: 500; letter-spacing: -0.01em; }',
      '  html[data-theme="dark"] #honda-nm-ticker .nm-item { color: rgba(244,244,246,0.92); }',
      '  #honda-nm-ticker .nm-user { color: #4A1120; font-weight: 800; margin-right: 4px; }',
      '  html[data-theme="dark"] #honda-nm-ticker .nm-user { color: #FFFFFF; }',
      '  #honda-nm-ticker .nm-idle { font-size: 10px; line-height: 24px; color: #1D1D1F; opacity: 0.45; font-weight: 500; }',
      '  html[data-theme="dark"] #honda-nm-ticker .nm-idle { color: #F4F4F6; opacity: 0.42; }',
      '  @keyframes hondaNmScroll { 0% { transform: translate3d(100%, 0, 0); } 100% { transform: translate3d(-100%, 0, 0); } }',
      '  .hp-sparkle-dot, #honda-card-shimmer-beam, .h-sparkle-particle, #resultCard.hp-shimmer::after, #resultCard::after { display: none !important; animation: none !important; opacity: 0 !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-icard-rincian { min-height: 22px !important; height: 22px !important; min-width: auto !important; width: auto !important; padding: 0 8px !important; border-radius: 7px !important; border: 0.75px solid rgba(74,17,32,0.28) !important; background: rgba(74,17,32,0.08) !important; color: #4A1120 !important; font-size: 9px !important; font-weight: 800 !important; line-height: 22px !important; flex: 0 0 auto !important; cursor: pointer !important; white-space: nowrap !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-icard-badge { font-size: 8.5px !important; font-weight: 800 !important; padding: 2px 6px !important; border-radius: 6px !important; line-height: 1.15 !important; letter-spacing: 0.02em !important; white-space: nowrap !important; flex: 0 0 auto !important; }',
      '  html body.has-ps-deck #honda-ps-deck .psd-itab { white-space: nowrap !important; }',
      '  html[data-theme="dark"] body.has-ps-deck #honda-ps-deck .psd-icard-rincian { background: rgba(255,255,255,0.12) !important; border-color: rgba(255,255,255,0.20) !important; color: #FFFFFF !important; }',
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
      '  html body.has-ps-deck .psd-range { accent-color: #4A1120 !important; }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-range { accent-color: #6E1F34 !important; }',
      '  html body.has-ps-deck .psd-tenor.is-active {',
      '    background: #4A1120 !important; color: #FFFFFF !important; border-color: #631B2E !important;',
      '    box-shadow: 0 3px 10px rgba(74,17,32,0.34) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-tenor.is-active {',
      '    background: #4A1120 !important; color: #FFFFFF !important; border-color: #631B2E !important;',
      '  }',
      '  html body.has-ps-deck .psd-act.is-promo-active, html body.has-ps-deck .psd-act.is-mic-active {',
      '    background: #4A1120 !important; color: #FFFFFF !important; border-color: #631B2E !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .psd-act.is-promo-active, html[data-theme="dark"] body.has-ps-deck .psd-act.is-mic-active {',
      '    background: #4A1120 !important; color: #FFFFFF !important; border-color: #631B2E !important;',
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
      '    background: #4A1120 !important; border: 0.5px solid rgba(255,255,255,0.22) !important;',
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
      '    background-attachment: scroll !important;',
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
      /* Explicit vertical order: 1:1 mirror of Portrait Viewer Zone */
      '  html body.has-ps-landscape .main .stack > #openPicker { order: 1 !important; }',
      '  html body.has-ps-landscape .main .stack > #resultCard { order: 2 !important; }',
      '  html body.has-ps-landscape .main .stack > #psdStageMeta, html body.has-ps-landscape .main .stack > #psdTickerBox { order: 3 !important; }',
      '  html body.has-ps-landscape .main .stack > #hsSummaryStrip { order: 4 !important; }',
      '  html body.has-ps-landscape .main .stack > #iosDealerBar, html body.has-ps-landscape .main .stack > .live-ios-dealer-strip { order: 5 !important; }',
      '  html body.has-ps-landscape #openPicker {',
      '    position: relative !important; overflow: hidden !important;',
      '    height: 164px !important; min-height: 164px !important; padding: 0 !important; margin: 0 !important;',
      '    background: transparent !important; border: none !important; box-shadow: none !important;',
      '    display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: flex-end !important;',
      '    z-index: 8 !important;',
      '  }',
      /* Complete base positioning for Landscape (previously trapped inside @media portrait!) */
      '  html body.has-ps-landscape .hs-bg-layer {',
      '    position: absolute !important; inset: 0 !important; overflow: hidden !important; pointer-events: none !important; z-index: 0 !important;',
      '  }',
      '  html body.has-ps-landscape .hs-spotlight {',
      '    position: absolute !important; top: 8% !important; left: 50% !important; transform: translateX(-50%) !important;',
      '    width: 220px !important; height: 140px !important; border-radius: 50% !important;',
      '    background: radial-gradient(ellipse at center, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.05) 44%, transparent 72%) !important;',
      '  }',
      '  html body.has-ps-landscape .hs-watermark {',
      '    position: absolute !important; top: 10px !important; left: 0 !important; right: 0 !important; text-align: center !important;',
      '    font-size: 38px !important; font-weight: 900 !important; letter-spacing: -0.04em !important; line-height: 0.9 !important;',
      '    color: rgba(255,255,255,0.07) !important; white-space: nowrap !important; overflow: hidden !important;',
      '    pointer-events: none !important; z-index: 0 !important;',
      '  }',
      '  html body.has-ps-landscape .hs-specs-row {',
      '    position: absolute !important; top: 2px !important; left: 0 !important; right: 0 !important; z-index: 12 !important;',
      '    display: flex !important; align-items: center !important; justify-content: center !important; gap: 4px !important; flex-wrap: nowrap !important;',
      '    pointer-events: none !important;',
      '  }',
      '  html body.has-ps-landscape .hs-vchip {',
      '    display: inline-flex !important; align-items: center !important; gap: 3px !important;',
      '    font-size: 7.5px !important; font-weight: 700 !important; letter-spacing: 0.02em !important; text-transform: uppercase !important;',
      '    padding: 2px 6px !important; border-radius: 999px !important; white-space: nowrap !important;',
      '    color: rgba(255,255,255,0.88) !important; background: rgba(255,255,255,0.10) !important; border: 0.75px solid rgba(255,255,255,0.20) !important;',
      '  }',
      '  html body.has-ps-landscape .hs-vchip.is-ready { background: rgba(52,199,89,0.22) !important; border-color: rgba(130,255,165,0.44) !important; color: #C9FFD7 !important; }',
      '  html body.has-ps-landscape .hs-vchip.is-indent { background: rgba(255,159,10,0.22) !important; border-color: rgba(255,212,130,0.44) !important; color: #FFE3AE !important; }',
      '  html body.has-ps-landscape .hs-ghost {',
      '    position: absolute !important; bottom: 16px !important; width: 92px !important; height: 68px !important;',
      '    object-fit: contain !important; pointer-events: none !important; z-index: 2 !important;',
      '    opacity: 0.20 !important; filter: saturate(0.2) brightness(0.72) !important;',
      '  }',
      '  html body.has-ps-landscape .hs-ghost-prev { left: -18px !important; }',
      '  html body.has-ps-landscape .hs-ghost-next { right: -18px !important; }',
      '  html body.has-ps-landscape .hs-bike-stage {',
      '    position: relative !important; z-index: 9 !important; width: 248px !important; height: 142px !important;',
      '    display: flex !important; align-items: flex-end !important; justify-content: center !important;',
      '    margin: 0 auto 6px !important; pointer-events: none !important;',
      '  }',
      '  html body.has-ps-landscape .hs-pedestal-shadow {',
      '    position: absolute !important; left: 10% !important; right: 10% !important; bottom: 3px !important; height: 14px !important; border-radius: 50% !important;',
      '    background: radial-gradient(ellipse at center, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.34) 50%, transparent 76%) !important; z-index: 0 !important;',
      '  }',
      '  html body.has-ps-landscape .hs-bike-img {',
      '    position: relative !important; z-index: 1 !important; width: 100% !important; height: 100% !important;',
      '    object-fit: contain !important; display: block !important;',
      '    transform-origin: center bottom !important; animation: hsFloat 5s ease-in-out infinite !important;',
      '  }',
      '  html body.has-ps-landscape .hs-bike-img.is-emblem { --hs-scale: 1 !important; width: 62px !important; height: 62px !important; margin-bottom: 22px !important; opacity: 0.45 !important; }',
      '  html body.has-ps-landscape .hs-sum-cell { display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important; text-align: center !important; }',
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
      '    background: rgba(255,255,255,0.08) !important; border: 0.75px solid rgba(255,255,255,0.16) !important;',
      '    color: rgba(255,255,255,0.88) !important; font-variant-numeric: tabular-nums !important;',
      '    font-size: 8.5px !important; padding: 2px 9px !important; margin: 3px 0 0 !important;',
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
      '    background: #4A1120 !important; border: 0.5px solid rgba(255,255,255,0.22) !important;',
      '  }',
      '  html body.has-ps-landscape #iosDealerWaBtn {',
      '    background: #4A1120 !important; border: 0.75px solid #631B2E !important; color: #FFFFFF !important;',
      '    box-shadow: 0 4px 12px rgba(74,17,32,0.40) !important;',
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
      '  html body.has-ps-landscape .psd-range { accent-color: #6E1F34 !important; }',
      '  html body.has-ps-landscape .psd-tenors {',
      '    background: rgba(255,255,255,0.06) !important; border: 0.75px solid rgba(255,255,255,0.12) !important;',
      '  }',
      '  html body.has-ps-landscape .psd-tenor { color: rgba(255,255,255,0.78) !important; }',
      '  html body.has-ps-landscape .psd-tenor.is-active,',
      '  html body.has-ps-landscape .psd-act.is-promo-active,',
      '  html body.has-ps-landscape .psd-act.is-mic-active {',
      '    background: #4A1120 !important; color: #FFFFFF !important; border-color: #631B2E !important;',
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

      /* 10. MODAL RINCIAN (#liveModal) dikelola penuh oleh live-assist.js (frosted glass Obsidian + promo live + WA #128C4A) */

      /* #sheet (Pilih Motor) -> Monochrome Obsidian/White + solid #4A1120 active */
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
      '    background: #4A1120 !important; color: #FFFFFF !important; border-color: #631B2E !important;',
      '  }',
      '  /* v225 Clean 2-Column Frameless Pilih Motor Grid */',
      '  #sheet .series-row { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px !important; overflow: visible !important; padding: 2px 0 8px !important; }',
      '  #sheet .series-row .motor-item { width: auto !important; flex: none !important; min-width: 0 !important; padding: 10px 8px 9px !important; border-radius: 16px !important; display: flex !important; flex-direction: column !important; align-items: center !important; text-align: center !important; gap: 5px !important; position: relative !important; border: 1px solid rgba(0,0,0,0.08) !important; background: rgba(245,245,247,0.92) !important; }',
      '  html[data-theme="dark"] #sheet .series-row .motor-item { background: rgba(30,30,34,0.92) !important; border-color: rgba(255,255,255,0.10) !important; }',
      '  #sheet .series-row .motor-item.is-selected { border: 1.5px solid #4A1120 !important; background: rgba(74,17,32,0.06) !important; }',
      '  html[data-theme="dark"] #sheet .series-row .motor-item.is-selected { border: 1.5px solid #FFFFFF !important; background: rgba(74,17,32,0.34) !important; }',
      '  #sheet .series-row .motor-item-emoji { width: 92px !important; height: 58px !important; background: transparent !important; border: none !important; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; margin: 0 auto !important; }',
      '  #sheet .series-row .motor-item-name { font-size: 11.5px !important; font-weight: 800 !important; line-height: 1.24 !important; white-space: normal !important; overflow: visible !important; text-overflow: unset !important; }',
      '  #sheet .series-row .motor-item-price { font-size: 11px !important; font-weight: 700 !important; font-variant-numeric: tabular-nums !important; color: #4A1120 !important; }',
      '  html[data-theme="dark"] #sheet .series-row .motor-item-price { color: rgba(244,244,246,0.82) !important; }',
      '  #sheet .series-count, #sheet .series-hint { display: none !important; }',
      '  #sheet .motor-card, #sheet .sheet-item {',
      '    background: #F8F8FA !important; border: 0.75px solid rgba(0,0,0,0.08) !important;',
      '  }',
      '  html[data-theme="dark"] #sheet .motor-card, html[data-theme="dark"] #sheet .sheet-item {',
      '    background: rgba(255,255,255,0.05) !important; border: 0.75px solid rgba(255,255,255,0.10) !important;',
      '  }',
      '  #sheet .motor-card.is-selected, #sheet .sheet-item.is-selected {',
      '    border: 1.5px solid #4A1120 !important; background: #FFFFFF !important;',
      '  }',
      '  html[data-theme="dark"] #sheet .motor-card.is-selected, html[data-theme="dark"] #sheet .sheet-item.is-selected {',
      '    border: 1.5px solid #6E1F34 !important; background: rgba(74,17,32,0.18) !important;',
      '  }',
      '  /* Clean top event pill styling so it pops cleanly below header */',
      '  #honda-live-event-pill {',
      '    z-index: 2147483645 !important;',
      '    background: rgba(20,20,22,0.92) !important; color: #FFFFFF !important;',
      '    border: 0.75px solid rgba(255,255,255,0.18) !important;',
      '  }',
      '      /* 11. EXCLUSIVE LIVE MINI-HOST CONCIERGE (v152) — hidup, kontras, 0% nutup header! */',
      '      @media (orientation: portrait) and (max-width: 768px) {',
      '        html body.has-ps-deck #honda-stickman-layer { display: none !important; }',
      '      }',
      '      @keyframes hsEpBreathe {',
      '        0%, 100% { transform: translate3d(0, 0, 0) scale(1); }',
      '        50% { transform: translate3d(0, -2px, 0) scale(1.02); }',
      '      }',
      '      @keyframes hsEpHeadTilt {',
      '        0%, 100% { transform: rotate(0deg); }',
      '        30% { transform: rotate(-5deg); }',
      '        70% { transform: rotate(4deg); }',
      '      }',
      '      @keyframes hsEpBlink {',
      '        0%, 44%, 48%, 100% { transform: scaleY(1); }',
      '        46% { transform: scaleY(0.12); }',
      '      }',
      '      @keyframes hsEpTalkMouth {',
      '        0%, 100% { transform: scaleY(0.35); opacity: 0.9; }',
      '        50% { transform: scaleY(1.25); opacity: 1; }',
      '      }',
      '      @keyframes hsEpWave {',
      '        0%, 100% { transform: rotate(0deg); }',
      '        25% { transform: rotate(-28deg); }',
      '        50% { transform: rotate(10deg); }',
      '        75% { transform: rotate(-24deg); }',
      '      }',
      '      @keyframes hsEpCheer {',
      '        0%, 100% { transform: rotate(0deg); }',
      '        50% { transform: rotate(-38deg); }',
      '      }',
      '      @keyframes hsEpCheerR {',
      '        0%, 100% { transform: rotate(0deg); }',
      '        50% { transform: rotate(38deg); }',
      '      }',
      '      @keyframes hsEpPoint {',
      '        0%, 100% { transform: rotate(-16deg); }',
      '        50% { transform: rotate(-32deg); }',
      '      }',
      '      @keyframes hsEpBounce {',
      '        0%, 100% { transform: translate3d(0, 0, 0); }',
      '        40% { transform: translate3d(0, -6px, 0); }',
      '        70% { transform: translate3d(0, -1px, 0); }',
      '      }',
      '      @keyframes hsEpEqBar {',
      '        0%, 100% { transform: scaleY(0.35); }',
      '        50% { transform: scaleY(1); }',
      '      }',
      '      @keyframes hsEpLiveDot {',
      '        0%, 100% { opacity: 1; transform: scale(1); }',
      '        50% { opacity: 0.45; transform: scale(1.28); }',
      '      }',
      '@keyframes hsEpHover {',
      '  0%, 100% { transform: translate3d(0, 0, 0) rotate(-1deg); }',
      '  50%      { transform: translate3d(0, -5px, 0) rotate(1.2deg); }',
      '}',
      '@keyframes hsEpRing {',
      '  0%, 100% { transform: scaleX(1); opacity: 0.72; }',
      '  50%      { transform: scaleX(0.76); opacity: 0.38; }',
      '}',
      '@keyframes hsEpCore {',
      '  0%, 100% { opacity: 0.72; transform: scale(1); }',
      '  50%      { opacity: 1;    transform: scale(1.18); }',
      '}',
      '@keyframes hsEpTapPop {',
      '  0%   { transform: scale(1) rotate(0deg); }',
      '  40%  { transform: scale(1.22) rotate(-8deg); }',
      '  75%  { transform: scale(0.96) rotate(4deg); }',
      '  100% { transform: scale(1) rotate(0deg); }',
      '}',
      '.hs-ep-hover-ring { transform-origin: 28px 56px; animation: hsEpRing 2.6s ease-in-out infinite; }',
      '.hs-ep-core { transform-origin: 28px 41px; animation: hsEpCore 1.8s ease-in-out infinite; }',
      '#hsEdgePeek[data-talking="1"] .hs-ep-core { animation: hsEpCore 0.55s ease-in-out infinite; }',
      '#hsEdgePeek .hs-ep-actor.is-pop { animation: hsEpTapPop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1) !important; }',
      '.hs-ep-bubble { position: relative; overflow: hidden; }',
      '.hs-ep-bubble::after { content: ""; position: absolute; inset: 0; width: 46%; background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent); animation: hsCardSheen 4.4s ease-in-out infinite; pointer-events: none; }',
      '      #hsEdgePeek {',
      '        position: fixed; z-index: 2147483640; pointer-events: none;',
      '        display: flex; flex-direction: column-reverse; gap: 4px;',
      '        will-change: transform, opacity; opacity: 0;',
      '        transition: transform 0.52s cubic-bezier(0.34, 1.48, 0.64, 1), opacity 0.26s ease;',
      '        backface-visibility: hidden;',
      '      }',
      '      body:has(.live-popup-modal.show) #hsEdgePeek { opacity: 0 !important; pointer-events: none !important; }',
      '      #hsEdgePeek.side-left { left: 0; align-items: flex-start; transform: translate3d(-115%, 0, 0); }',
      '      #hsEdgePeek.side-right { right: 0; align-items: flex-end; transform: translate3d(115%, 0, 0); }',
      '      #hsEdgePeek.is-showing.side-left { opacity: 1; transform: translate3d(6px, 0, 0); }',
      '      #hsEdgePeek.is-showing.side-right { opacity: 1; transform: translate3d(-6px, 0, 0); }',
      '      body.has-ps-landscape #hsEdgePeek.is-showing.side-left {',
      '        transform: translate3d(max(56px, calc(env(safe-area-inset-left, 0px) + 14px)), 0, 0);',
      '      }',
      '      body.has-ps-landscape #hsEdgePeek.is-showing.side-right {',
      '        transform: translate3d(calc(-1 * max(56px, calc(env(safe-area-inset-right, 0px) + 14px))), 0, 0);',
      '      }',
      '      #hsEdgePeek .hs-ep-actor {',
      '        pointer-events: auto; cursor: pointer;',
      '        display: flex; align-items: center; justify-content: center;',
      '        will-change: transform;',
      '        animation: hsEpHover 2.6s ease-in-out infinite;',
      '        -webkit-tap-highlight-color: transparent;',
      '      }',
      '      #hsEdgePeek.side-right .hs-ep-icon { transform: scaleX(-1); }',
      '      .hs-ep-icon {',
      '        width: 44px; height: 50px; display: block; flex-shrink: 0; overflow: visible;',
      '        will-change: transform;',
      '      }',
      '      .hs-ep-head { transform-origin: 28px 20px; animation: hsEpHeadTilt 4s ease-in-out infinite; }',
      '      .hs-ep-eyes { transform-origin: 28px 18.5px; animation: hsEpBlink 3.4s ease-in-out infinite; }',
      '      .hs-ep-mouth-talk { display: none; transform-origin: 21px 21px; }',
      '      #hsEdgePeek[data-talking="1"] .hs-ep-mouth-idle { display: none; }',
      '      #hsEdgePeek[data-talking="1"] .hs-ep-mouth-talk { display: block; animation: hsEpTalkMouth 0.24s ease-in-out infinite; }',
      '      .hs-ep-arm-l { transform-origin: 16px 36px; }',
      '      .hs-ep-arm-r { transform-origin: 40px 36px; }',
      '      .hs-ep-live-dot { transform-origin: center; animation: hsEpLiveDot 1.1s ease-in-out infinite; }',
      '      /* Variasi gesture interaktif */',
      '      #hsEdgePeek[data-pose="wave"] .hs-ep-arm-r { animation: hsEpWave 0.65s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="cheer"] .hs-ep-actor { animation: hsEpBounce 0.52s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="cheer"] .hs-ep-arm-l { animation: hsEpCheer 0.45s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="cheer"] .hs-ep-arm-r { animation: hsEpCheerR 0.45s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="point"] .hs-ep-arm-r { animation: hsEpPoint 0.7s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="talk"] .hs-ep-arm-l { animation: hsEpWave 0.9s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="talk"] .hs-ep-head { animation: hsEpHeadTilt 1.6s ease-in-out infinite; }',
      '      #hsEdgePeek[data-pose="think"] .hs-ep-arm-r { transform: rotate(-118deg) translate(-2px, -3px); }',
      '      #hsEdgePeek[data-pose="bounce"] .hs-ep-actor { animation: hsEpBounce 0.72s ease-in-out infinite; }',
      '      .hs-ep-bubble {',
      '        display: inline-flex; align-items: center; gap: 4px; max-width: 112px;',
      '        padding: 4px 8px; border-radius: 10px; font-size: 9px; font-weight: 700;',
      '        white-space: normal; text-align: center; letter-spacing: -0.01em; line-height: 1.15;',
      '        background: rgba(15,15,18,0.95); color: #FFFFFF;',
      '        border: 1px solid rgba(255,255,255,0.24);',
      '        box-shadow: 0 6px 16px rgba(0,0,0,0.34);',
      '      }',
      '      html[data-theme="dark"] .hs-ep-bubble {',
      '        background: #FFFFFF; color: #0B0B0B; border-color: rgba(255,255,255,0.55);',
      '      }',
      '      .hs-ep-eq {',
      '        display: none; align-items: flex-end; gap: 1.5px; height: 9px; flex-shrink: 0;',
      '      }',
      '      #hsEdgePeek[data-talking="1"] .hs-ep-eq { display: inline-flex; }',
      '      .hs-ep-eq i {',
      '        display: block; width: 2px; height: 9px; border-radius: 2px;',
      '        background: #30D158; transform-origin: bottom center;',
      '        animation: hsEpEqBar 0.45s ease-in-out infinite;',
      '      }',
      '      .hs-ep-eq i:nth-child(2) { animation-delay: 0.12s; background: #FFFFFF; }',
      '      .hs-ep-eq i:nth-child(3) { animation-delay: 0.24s; background: #4A1120; }',
      '      html[data-theme="dark"] .hs-ep-eq i:nth-child(2) { background: #0B0B0B; }',
      '      .hs-ep-tag {',
      '        width: 5px; height: 5px; border-radius: 50%; background: #30D158; flex-shrink: 0;',
      '        box-shadow: 0 0 0 2px rgba(48,209,88,0.22);',
      '      }',
      '      #hsEdgePeek[data-talking="1"] .hs-ep-tag { display: none; }',
      /* Sembunyikan hanya pada desktop lebar tanpa deck portrait/landscape */
      /* === v173 SINGLE SOURCE OF TRUTH: LUXURY SHOWROOM MOTION ENGINE (120fps pure GPU) === */
      '@keyframes hsTitleGlide { 0% { opacity: 0.45; } 100% { opacity: 1; } }',
      '@keyframes hsWmFade { 0% { opacity: 0.3; } 100% { opacity: 1; } }',
      '@keyframes hsSubFade { 0% { opacity: 0.58; } 100% { opacity: 1; } }',
      /* 1. Living Studio Atmosphere (subtle, deep, zero clutter) */
      'html body.has-ps-deck .hs-spotlight, html body.has-ps-landscape .hs-spotlight { animation: hsSpotBreathe 14s ease-in-out infinite; }',
      'html body.has-ps-deck .hs-watermark, html body.has-ps-landscape .hs-watermark { animation: none !important; }',
      'html body.has-ps-deck .hs-ghost-prev, html body.has-ps-landscape .hs-ghost-prev { animation: none !important; }',
      'html body.has-ps-deck .hs-ghost-next, html body.has-ps-landscape .hs-ghost-next { animation: none !important; }',
      'html body.has-ps-deck .hs-pedestal-shadow, html body.has-ps-landscape .hs-pedestal-shadow { animation: none !important; }',
      /* 2. Signature Metallic Obsidian Sheen on #resultCard (no mask bugs, WebView-safe!) */
      'html body.has-ps-deck #resultCard, html body.has-ps-landscape #resultCard { position: relative !important; overflow: hidden !important; isolation: isolate !important; backface-visibility: hidden !important; }',
      'html body.has-ps-deck #resultCard::after, html body.has-ps-landscape #resultCard::after {',
      '  content: ""; position: absolute; top: 0; bottom: 0; left: 0; width: 42%; pointer-events: none; z-index: 0;',
      '  background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.055) 50%, transparent 100%);',
      '  animation: hsCardSheen 11s cubic-bezier(0.4, 0, 0.2, 1) infinite;',
      '}',
      'html body.has-ps-deck #resultCard > *:not(#honda-card-shimmer-beam), html body.has-ps-landscape #resultCard > *:not(#honda-card-shimmer-beam) { position: relative; z-index: 2; flex-shrink: 0; }',
      'html body.has-ps-deck #honda-card-shimmer-beam, html body.has-ps-landscape #honda-card-shimmer-beam { position: absolute !important; top: 0 !important; bottom: 0 !important; left: 0 !important; width: 46% !important; height: 100% !important; pointer-events: none !important; z-index: 1 !important; }',
      /* 3. Choreographed Motor Swap (grounded tire baseline, zero bounce) */
      'html body.has-ps-deck .hs-bike-img, html body.has-ps-landscape .hs-bike-img { transform-origin: center bottom; animation: none !important; }',
      'html body.has-ps-deck .hs-bike-img.is-switching, html body.has-ps-landscape .hs-bike-img.is-switching { animation: hsBikeIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both !important; }',
      'html body.has-ps-deck #motorName.is-gliding, html body.has-ps-landscape #motorName.is-gliding { animation: hsTitleGlide 0.30s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      'html body.has-ps-deck .hs-watermark.is-wm-fade, html body.has-ps-landscape .hs-watermark.is-wm-fade { animation: hsWmFade 0.44s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      /* 4. Calm Spec Chip & Price Sync (never overwrites Rp text!) */
      'html body.has-ps-deck .hs-specs-row.is-pop .hs-vchip, html body.has-ps-landscape .hs-specs-row.is-pop .hs-vchip { animation: hsSubFade 0.28s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      'html body.has-ps-deck .hs-specs-row.is-pop .hs-vchip:nth-child(2) { animation-delay: 0.035s; }',
      'html body.has-ps-deck .hs-specs-row.is-pop .hs-vchip:nth-child(3) { animation-delay: 0.070s; }',
      'html body.has-ps-deck .hs-specs-row.is-pop .hs-vchip:nth-child(4) { animation-delay: 0.105s; }',
      '.hs-vchip.is-ready::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: #30D158; display: inline-block; animation: hsReadyDot 3.4s ease-in-out infinite; }',
      'html body.has-ps-deck #resultCard #resultValue.is-rolling, html body.has-ps-landscape #resultCard #resultValue.is-rolling { animation: hsSubFade 0.22s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      'html body.has-ps-deck .h-result-float-target.is-floating, html body.has-ps-deck .h-result-float-target.is-reacting { animation: none !important; transform: none !important; }',
      'html body.has-ps-deck .hs-sum-v.is-rolling, html body.has-ps-landscape .hs-sum-v.is-rolling { animation: hsSubFade 0.26s cubic-bezier(0.22, 1, 0.36, 1) both; }',
      /* 5. Silky Tactile Controls & Native Rincian Sheet */
      '.psd-tenor, .psd-act, .psd-qbtn, .psd-motor-nav, #iosDealerWaBtn { transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.20s cubic-bezier(0.22, 1, 0.36, 1), color 0.20s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.20s cubic-bezier(0.22, 1, 0.36, 1); }',
      '.psd-tenor:active, .psd-act:active, .psd-qbtn:active, .psd-motor-nav:active, #iosDealerWaBtn:active { transform: scale(0.96); }',
      '.live-popup-modal.show .live-popup-content { transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease !important; }',
      /* 6. Clean Hide Unused Experimental Layers */
      '.hs-motes, .hs-floor-laser, .hs-ripple-dot { display: none !important; animation: none !important; }',
      /* 7. Concierge Bot neatly tucked inside safe margins */
      '#hsEdgePeek.is-showing.side-left { transform: translate3d(8px, 0, 0) !important; }',
      '#hsEdgePeek.is-showing.side-right { transform: translate3d(-8px, 0, 0) !important; }',
      '@media (prefers-reduced-motion: reduce) { .hs-spotlight, .hs-watermark, .hs-ghost-prev, .hs-ghost-next, .hs-pedestal-shadow, .hs-bike-img, #resultCard::after, .hs-vchip.is-ready::before, .hs-ep-hover-ring, .hs-ep-core { animation: none !important; } }',
      '/* === v205 RETINA / HD iOS TYPOGRAPHY & SHARPNESS === */',
      'html, body, #honda-ps-deck, #resultCard, .header { -webkit-font-smoothing: antialiased !important; -moz-osx-font-smoothing: grayscale !important; text-rendering: optimizeLegibility !important; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif !important; }',
      '#resultValue, #hsHeroDp, #hsHeroOtr, .psd-sval, .psd-icard-res strong, .live-per-day { font-variant-numeric: tabular-nums !important; }',
      '.hs-bike-img { image-rendering: auto !important; -webkit-backface-visibility: hidden !important; backface-visibility: hidden !important; }',
      'html body.has-ps-deck #resultCard { box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 12px 26px -12px rgba(0,0,0,0.48) !important; border: 0.5px solid rgba(255,255,255,0.20) !important; }',
      /* === v175 LIVE COLLISION GUARDS === */
      'html body.has-ps-deck #resultCard { height: 84px !important; min-height: 84px !important; max-height: 84px !important; flex: 0 0 84px !important; justify-content: center !important; overflow: hidden !important; box-sizing: border-box !important; }',
      'html body.has-ps-deck #resultCard > .live-bottom-actions, html body.has-ps-deck #resultCard > .live-ios-dealer-strip, html body.has-ps-deck #resultCard > .live-info-bar { display: none !important; }',
      'html body.has-ps-deck .header .brand-text, html body.has-ps-landscape .header .brand-text { max-width: 148px !important; overflow: hidden !important; }',
      'html body.has-ps-deck .header .brand-text strong, html body.has-ps-deck .header .brand-text span, html body.has-ps-landscape .header .brand-text strong, html body.has-ps-landscape .header .brand-text span { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }',
      'html body.has-ps-deck #psdStageMeta { align-items: center !important; gap: 5px !important; }',
      'html body.has-ps-deck .psd-ticker { width: 100% !important; box-sizing: border-box !important; }',
      /* === v179 LUXURY SMOKED-CRYSTAL LIQUID GLASS (Zero Stripes, Zero Muddy Gradient, Pure Obsidian + Crisp Rim) === */
      ':root { --lg-blur: 8px; --lg-int: 0.55; --lg-card-alpha: 0.84; --lg-pill-alpha: 0.62; --lg-rim-alpha: 0.36; --lg-top-rim: 0.52; }',
      '#lgOpticalSvg { position: fixed; width: 0; height: 0; pointer-events: none; visibility: hidden; }',
      '.psd-tenor-lens { display: none; position: absolute; top: 3px; bottom: 3px; left: 3px; border-radius: 10px; pointer-events: none; z-index: 0; opacity: 0; transform: translate3d(0, 0, 0); transition: transform 0.34s cubic-bezier(0.34, 1.45, 0.50, 1), opacity 0.18s ease; }',
      'html.is-liquid-glass .psd-tenors { position: relative !important; background: rgba(255,255,255,0.72) !important; border: 0.75px solid rgba(255,255,255,0.94) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,0.98), inset 0 -1px 2px rgba(0,0,0,0.06), 0 4px 12px rgba(0,0,0,0.06) !important; }',
      'html.is-liquid-glass .psd-tenor { position: relative !important; z-index: 1 !important; background: transparent !important; box-shadow: none !important; }',
      'html.is-liquid-glass .psd-tenor.is-active { background: transparent !important; box-shadow: none !important; color: #FFFFFF !important; }',
      'html.is-liquid-glass .psd-tenor-lens { display: block !important; -webkit-backdrop-filter: blur(calc(var(--lg-blur) * 0.55)) saturate(1.38) !important; backdrop-filter: blur(calc(var(--lg-blur) * 0.55)) saturate(1.38) !important; background: linear-gradient(180deg, rgba(99,27,46,0.92) 0%, rgba(74,17,32,0.90) 60%, rgba(50,9,20,0.95) 100%) !important; border: 0.75px solid rgba(255,255,255,0.40) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,0.48), inset 0 -1px 1px rgba(0,0,0,0.36), 0 4px 12px rgba(74,17,32,0.34) !important; }',
      'html.is-liquid-glass body.has-ps-deck .header { background: transparent !important; border: none !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
      'html.is-liquid-glass body.has-ps-landscape .header { -webkit-backdrop-filter: blur(calc(var(--lg-blur) * 0.85)) saturate(1.35) !important; backdrop-filter: blur(calc(var(--lg-blur) * 0.85)) saturate(1.35) !important; background: rgba(18,18,20,var(--lg-pill-alpha)) !important; border: 0.75px solid rgba(255,255,255,var(--lg-rim-alpha)) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,var(--lg-top-rim)), inset 0 -1px 0 rgba(255,255,255,0.08), 0 10px 26px rgba(0,0,0,0.34) !important; }',
      'html.is-liquid-glass body.has-ps-deck #resultCard, html.is-liquid-glass body.has-ps-landscape #resultCard { -webkit-backdrop-filter: blur(calc(var(--lg-blur) * 0.90)) saturate(1.32) !important; backdrop-filter: blur(calc(var(--lg-blur) * 0.90)) saturate(1.32) !important; background: rgba(11,11,13,var(--lg-card-alpha)) !important; border: 0.75px solid rgba(255,255,255,var(--lg-rim-alpha)) !important; box-shadow: inset 0 1.25px 0 rgba(255,255,255,var(--lg-top-rim)), inset 0 -1px 0 rgba(255,255,255,0.10), inset 1px 0 0 rgba(255,255,255,0.14), inset -1px 0 0 rgba(255,255,255,0.14), 0 16px 36px rgba(0,0,0,0.44) !important; }',
      'html.is-liquid-glass body.has-ps-deck #resultCard::after, html.is-liquid-glass body.has-ps-landscape #resultCard::after { background: linear-gradient(108deg, transparent 0%, rgba(255,255,255,0.14) 46%, rgba(255,255,255,0.03) 54%, transparent 100%) !important; }',
      'html.is-liquid-glass body.has-ps-deck .psd-ticker, html.is-liquid-glass body.has-ps-deck .hs-sum-card, html.is-liquid-glass body.has-ps-deck .live-ios-dealer-strip, html.is-liquid-glass body.has-ps-deck #iosDealerBar, html.is-liquid-glass body.has-ps-landscape .psd-ticker, html.is-liquid-glass body.has-ps-landscape .hs-sum-card, html.is-liquid-glass body.has-ps-landscape .live-ios-dealer-strip, html.is-liquid-glass body.has-ps-landscape #iosDealerBar { -webkit-backdrop-filter: blur(calc(var(--lg-blur) * 0.75)) saturate(1.18) !important; backdrop-filter: blur(calc(var(--lg-blur) * 0.75)) saturate(1.18) !important; background: rgba(255,255,255,0.92) !important; border: 0.75px solid rgba(255,255,255,0.98) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 2px rgba(0,0,0,0.04), 0 6px 18px rgba(0,0,0,0.07) !important; }',
      'html.is-liquid-glass #iosDealerWaBtn, html.is-liquid-glass .live-ios-dealer-cta { background: linear-gradient(180deg, #18A158 0%, #128C4A 62%, #0D6B38 100%) !important; border: 0.75px solid rgba(255,255,255,0.34) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,0.36), 0 4px 12px rgba(18,140,74,0.30) !important; }',
      '#iosDealerWaBtn .ios-dealer-dot, .ios-dealer-wa .ios-dealer-dot { background: transparent url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22%23FFFFFF%22%3E%3Cpath d=%22M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.42 1.3-1.96 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.38-.14-.2-1.17-1.56-1.17-2.98 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.18 0 .41-.07.64.49.24.58.81 1.98.88 2.12.07.14.12.31.02.5-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.14-.3.3-.13.59.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.14.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38z%22/%3E%3C/svg%3E") center/contain no-repeat !important; width: 14px !important; height: 14px !important; border-radius: 0 !important; box-shadow: none !important; animation: none !important; flex: 0 0 14px !important; display: inline-block !important; } #iosDealerWaBtn::before { display: none !important; content: none !important; }',
      '.psd-qbtn span:not(.psd-dot) { display: inline !important; font-size: 9.5px !important; font-weight: 700 !important; opacity: 0.88 !important; }',
      '.psd-actions-3 { display: grid !important; grid-template-columns: repeat(3, 1fr) !important; gap: 7px !important; }',
      '.psd-actions-3 > button { min-height: 36px !important; height: 36px !important; padding: 0 8px !important; display: flex !important; align-items: center !important; justify-content: center !important; gap: 5px !important; border-radius: 12px !important; font-size: 11px !important; font-weight: 700 !important; }',
      'html body.has-ps-deck .psd-actions-3 .psd-qbtn span:not(.psd-dot) { display: inline !important; font-size: 11px !important; font-weight: 700 !important; opacity: 1 !important; }',
      'html.is-liquid-glass body.has-ps-deck #resultCard, html.is-liquid-glass .psd-tenors, html.is-liquid-glass #honda-ps-deck { transform: translateZ(0); }',

      '#hsPromoChip { display: none !important; }',
      'html.is-liquid-glass #honda-ps-deck { -webkit-backdrop-filter: blur(calc(var(--lg-blur) + 6px)) saturate(1.18) !important; backdrop-filter: blur(calc(var(--lg-blur) + 6px)) saturate(1.18) !important; background: rgba(248,248,250,0.90) !important; border-top: 0.75px solid rgba(255,255,255,1) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,1), 0 -10px 26px rgba(0,0,0,0.08) !important; }',
      'html.is-liquid-glass .psd-act, html.is-liquid-glass .psd-qbtn, html.is-liquid-glass .psd-motor-nav { background: rgba(255,255,255,0.92) !important; border: 0.75px solid rgba(255,255,255,0.98) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 1px rgba(0,0,0,0.04), 0 3px 8px rgba(0,0,0,0.05) !important; }',
      'html.is-liquid-glass .hs-vchip { border: 0.75px solid rgba(255,255,255,0.30) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,0.34), 0 2px 6px rgba(0,0,0,0.22) !important; }',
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

    if (!document.getElementById('hsDualSpotlights')) {
      var ds = document.createElement('div');
      ds.id = 'hsDualSpotlights';
      ds.setAttribute('aria-hidden', 'true');
      ds.innerHTML = '<div class="hs-beam-src hs-beam-src-l"></div><div class="hs-beam-src hs-beam-src-r"></div><div class="hs-beam hs-beam-l"></div><div class="hs-beam hs-beam-r"></div>';
      document.body.insertBefore(ds, document.body.firstChild);
    }
    var bg = picker.querySelector('.hs-bg-layer');
    if (!bg) {
      bg = document.createElement('div');
      bg.className = 'hs-bg-layer';
      bg.innerHTML = '<div class="hs-spotlight"></div><div class="hs-beam-floor"></div><div class="hs-watermark" id="hsWatermark">HONDA</div>';
      picker.insertBefore(bg, picker.firstChild);
    } else if (!bg.querySelector('.hs-beam-floor')) {
      var fl = document.createElement('div');
      fl.className = 'hs-beam-floor';
      bg.insertBefore(fl, bg.querySelector('.hs-watermark') || null);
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
    var motes = picker.querySelector('.hs-motes');
    if (!motes) {
      motes = document.createElement('div');
      motes.className = 'hs-motes';
      var specsM = [
        { l: '18%', d: '8.5s', dl: '0s', mx: '12px', ox: false },
        { l: '34%', d: '10.2s', dl: '-3s', mx: '-10px', ox: true },
        { l: '52%', d: '9.4s', dl: '-5.5s', mx: '8px', ox: false },
        { l: '69%', d: '11.0s', dl: '-2s', mx: '-14px', ox: false },
        { l: '82%', d: '8.8s', dl: '-6.5s', mx: '9px', ox: true }
      ];
      motes.innerHTML = specsM.map(function (m) {
        return '<span class="hs-mote' + (m.ox ? ' is-ox' : '') + '" style="left:' + m.l + ';--md:' + m.d + ';--ml:' + m.dl + ';--mx:' + m.mx + '"></span>';
      }).join('');
      picker.appendChild(motes);
    }
    var laser = picker.querySelector('.hs-floor-laser');
    if (!laser) {
      laser = document.createElement('div');
      laser.className = 'hs-floor-laser';
      laser.id = 'hsFloorLaser';
      picker.appendChild(laser);
    }
    var stBadge = document.getElementById('hsStatusBadge');
    if (!stBadge) {
      stBadge = document.createElement('div');
      stBadge.id = 'hsStatusBadge';
      stBadge.className = 'hs-status-badge is-ready';
      stBadge.textContent = 'Ready Stok';
      picker.appendChild(stBadge);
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
    if (resCard && !document.getElementById('hsHeroMeta')) {
      var hDiv = document.createElement('div');
      hDiv.className = 'hs-hero-div';
      hDiv.id = 'hsHeroDiv';
      hDiv.setAttribute('aria-hidden', 'true');
      var hMeta = document.createElement('div');
      hMeta.className = 'hs-hero-meta';
      hMeta.id = 'hsHeroMeta';
      hMeta.innerHTML =
        '<div class="hs-hm-row"><span class="hs-hm-k">DP Sistem</span><span class="hs-hm-v" id="hsHeroDp">-</span></div>' +
        '<div class="hs-hm-row"><span class="hs-hm-k">Cash OTR</span><span class="hs-hm-v is-cash" id="hsHeroOtr">-</span></div>';
      resCard.appendChild(hDiv);
      resCard.appendChild(hMeta);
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
    var otrTxt = otrEl ? formatCompactRp(otrEl.textContent) : '-';
    var dpTxt = dpEl ? formatCompactRp(dpEl.textContent) : '-';
    var tnTxt = tnEl ? String(tnEl.textContent || '-').trim().replace(/bulan/i, 'bln') : '-';
    if (sOtr && otrEl) sOtr.textContent = otrTxt;
    if (sDp && dpEl) sDp.textContent = dpTxt;
    if (sTn && tnEl) sTn.textContent = tnTxt;
    var hDp = document.getElementById('hsHeroDp');
    var hOtr = document.getElementById('hsHeroOtr');
    var promoSt = (typeof window.__getHondaPromoState === 'function') ? window.__getHondaPromoState() : null;
    var isPrOn = !!(promoSt && promoSt.active);
    var hDpLbl = hDp && hDp.parentNode ? hDp.parentNode.querySelector('.hs-hm-k') : null;
    var hOtrLbl = hOtr && hOtr.parentNode ? hOtr.parentNode.querySelector('.hs-hm-k') : null;
    if (hDpLbl) hDpLbl.textContent = (isPrOn && !promoSt.isCash) ? 'DP Promo' : 'DP Bayar';
    if (hOtrLbl) hOtrLbl.textContent = (isPrOn && promoSt.isCash) ? 'Cash Promo' : 'Cash OTR';
    if (hDp) hDp.textContent = dpTxt;
    if (hOtr) hOtr.textContent = otrEl ? String(otrEl.textContent || '-').trim().replace(/^OTR\s*/i, '').replace(/\s+/g, ' ') : '-';

    if (document.body.classList.contains('has-ps-deck')) {
      var rLbl = document.querySelector('#resultCard .result-label');
      var vwName = window.__hondaActiveViewerName ? (' · @' + String(window.__hondaActiveViewerName).replace(/^@+/, '').slice(0, 14)) : '';
      if (rLbl && tnTxt && tnTxt !== '-') {
        rLbl.textContent = (isPrOn ? (promoSt.isCash ? 'CASH PROMO' : 'CICILAN PROMO · ' + tnTxt.toUpperCase()) : ('CICILAN · ' + tnTxt.toUpperCase())) + vwName;
      }
    }

    // Pure GPU roll animation (NEVER overwrite rv.textContent so Rupiah ALWAYS matches slider 100%!)
    var rv = document.getElementById('resultValue');
    if (rv) {
      var cur = String(rv.textContent || '').trim();
      if (cur && cur !== lastResultVal) {
        lastResultVal = cur;
        rv.classList.remove('is-rolling');
        void rv.offsetWidth;
        rv.classList.add('is-rolling');
        var strip = document.getElementById('hsSummaryStrip');
        if (strip) {
          strip.classList.remove('is-stagger');
          void strip.offsetWidth;
          strip.classList.add('is-stagger');
        }
        [sOtr, sDp, sTn].forEach(function (el) {
          if (!el) return;
          el.classList.remove('is-rolling');
          void el.offsetWidth;
          el.classList.add('is-rolling');
        });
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
    var stBadgeEl = document.getElementById('hsStatusBadge');
    if (stBadgeEl) {
      var lowNm = String(motorName || '').toLowerCase();
      var hasImg = findCutoutIdx(motorName) >= 0;
      var isIndenUnit = /stylo/.test(lowNm) || !hasImg;
      stBadgeEl.classList.toggle('is-indent', isIndenUnit);
      stBadgeEl.classList.toggle('is-ready', !isIndenUnit);
      stBadgeEl.textContent = /stylo/.test(lowNm)
        ? 'Inden · Est. 3–7 Minggu'
        : (isIndenUnit ? 'Inden' : 'Ready Stok');
    }

    var idx = findCutoutIdx(motorName);
    var src = idx >= 0 ? HERO_CUTOUTS[idx].src : ('logo-honda-wing.png?v=' + HERO_VER);
    if (dom.img) {
      var bScale = idx >= 0 ? getBikeScale(motorName) : 1;
      var changed = dom.img.getAttribute('data-src') !== src || !dom.img.dataset.hsEntered;
      if (changed) dom.img.dataset.hsEntered = '1';
      if (changed) {
        var curRawSrc = dom.img.getAttribute('src') || '';
        var wasEmblem = dom.img.classList.contains('is-emblem') || /logo-honda-wing/i.test(curRawSrc);
        var swapTok = (dom.img._hsSwapTok = (dom.img._hsSwapTok || 0) + 1);
        dom.img.setAttribute('data-src', src);

        if (idx >= 0 && wasEmblem) {
          // Preload real cutout before removing .is-emblem so the fallback wing logo never flashes full-stage
          dom.img._hsPendingSwap = src;
          dom.img.style.visibility = 'hidden';
          dom.img.classList.remove('is-switching');
          var pre = new Image();
          var commitSwap = function () {
            if (!dom.img || dom.img._hsSwapTok !== swapTok) return;
            dom.img._hsPendingSwap = '';
            dom.img.classList.remove('is-emblem');
            dom.img.style.setProperty('--hs-scale', String(bScale));
            dom.img.src = src;
            dom.img.style.visibility = '';
            dom.img._lastSwAt = Date.now();
            dom.img.classList.remove('is-switching');
            void dom.img.offsetWidth;
            dom.img.classList.add('is-switching');
          };
          pre.onload = function () {
            if (typeof pre.decode === 'function') {
              pre.decode().then(commitSwap, commitSwap);
            } else {
              commitSwap();
            }
          };
          pre.onerror = function () {
            if (!dom.img || dom.img._hsSwapTok !== swapTok) return;
            dom.img._hsPendingSwap = '';
            dom.img.classList.add('is-emblem');
            dom.img.style.setProperty('--hs-scale', '1');
            dom.img.style.visibility = '';
          };
          pre.src = src;
        } else {
          dom.img._hsPendingSwap = '';
          if (idx < 0) {
            dom.img.classList.add('is-emblem');
            dom.img.style.setProperty('--hs-scale', '1');
          } else {
            dom.img.classList.remove('is-emblem');
          }
          dom.img.style.visibility = '';
          dom.img.src = src;
          var nowSw = Date.now();
          if (!dom.img._lastSwAt || (nowSw - dom.img._lastSwAt) > 180) {
            dom.img._lastSwAt = nowSw;
            dom.img.classList.remove('is-switching');
            void dom.img.offsetWidth;
            dom.img.classList.add('is-switching');
          }
        }
        if (dom.specs) {
          dom.specs.classList.remove('is-pop');
          void dom.specs.offsetWidth;
          dom.specs.classList.add('is-pop');
        }
        var nmEl = document.getElementById('motorName');
        if (nmEl) {
          nmEl.classList.remove('is-gliding');
          void nmEl.offsetWidth;
          nmEl.classList.add('is-gliding');
        }
        if (dom.wm) {
          dom.wm.classList.remove('is-wm-fade');
          void dom.wm.offsetWidth;
          dom.wm.classList.add('is-wm-fade');
        }
        var laserEl = document.getElementById('hsFloorLaser');
        if (laserEl) {
          laserEl.classList.remove('is-fire');
          void laserEl.offsetWidth;
          laserEl.classList.add('is-fire');
        }
        var spotEl = dom.picker && dom.picker.querySelector('.hs-spotlight');
        if (spotEl) {
          spotEl.classList.remove('is-flare');
          void spotEl.offsetWidth;
          spotEl.classList.add('is-flare');
        }
        var dualSpotEl = document.getElementById('hsDualSpotlights');
        if (dualSpotEl) {
          dualSpotEl.classList.remove('is-flare');
          void dualSpotEl.offsetWidth;
          dualSpotEl.classList.add('is-flare');
        }
      }
      if (!dom.img._hsPendingSwap) {
        dom.img.style.setProperty('--hs-scale', String(bScale));
      }
      if (dom.img.parentNode) {
        dom.img.parentNode.style.setProperty('--hs-shadow-scale', String(Math.max(0.76, Math.min(1.06, bScale))));
        var sh = dom.img.parentNode.querySelector('.hs-pedestal-shadow');
        if (sh) {
          var SH_MAP = {"hero-adv-abs.png": [4.89, 2.7, 63.2, 51.2], "hero-adv-cbs.png": [4.89, 2.7, 63.2, 51.0], "hero-adv-roadsync.png": [4.24, 2.7, 63.0, 51.1], "hero-beat-cbs.png": [6.74, 7.1, 63.9, 50.2], "hero-beat-iss.png": [6.74, 7.1, 63.8, 50.2], "hero-beat-sk.png": [6.85, 7.2, 62.4, 50.3], "hero-beat-street.png": [6.41, 6.6, 63.6, 50.6], "hero-genio-cbs.png": [2.61, 0.0, 76.7, 52.7], "hero-genio-iss.png": [2.61, 0.0, 76.7, 52.7], "hero-pcx-160.png": [6.74, 6.5, 63.6, 51.1], "hero-pcx-cbs.png": [6.63, 6.3, 63.4, 51.1], "hero-pcx-roadsync.png": [6.63, 6.4, 62.6, 51.2], "hero-scoopy-fashion.png": [2.39, 0.0, 77.1, 52.8], "hero-scoopy-ps.png": [2.5, 0.1, 77.0, 52.9], "hero-stylo-160.png": [8.04, 9.8, 61.0, 52.7], "hero-stylo-cbs.png": [8.26, 9.7, 59.6, 52.5], "hero-stylo-se.png": [8.37, 9.8, 59.9, 52.7], "hero-vario-125.png": [8.91, 10.3, 62.0, 50.7], "hero-vario-evo-abs.png": [7.28, 7.6, 62.3, 51.3], "hero-vario-evo-cbs.png": [7.28, 7.5, 62.4, 51.2], "hero-vario-evo-nitro.png": [7.39, 7.7, 62.4, 51.2], "hero-vario-iss.png": [9.02, 10.2, 62.0, 50.7], "hero-vario-street.png": [3.04, 0.6, 75.9, 52.8]};
          var baseFile = String(src || '').split('?')[0].split('/').pop();
          var sp = (idx >= 0 && SH_MAP[baseFile]) ? SH_MAP[baseFile] : [3.5, 0, 68, 50];
          var sc = Math.max(0.76, Math.min(1.06, bScale));
          // Adjust vertical seat for bScale with transform-origin: center bottom
          var botPct = Math.max(0.4, (sp[0] * sc) - 2.0);
          var wPct = Math.min(96, sp[2] * 0.875 * sc);
          var cxPct = 50 + (sp[3] - 50) * 0.875 * sc;
          sh.style.left = (cxPct - wPct / 2).toFixed(1) + '%';
          sh.style.right = 'auto';
          sh.style.width = wPct.toFixed(1) + '%';
          sh.style.bottom = botPct.toFixed(2) + '%';
          sh.style.height = (idx >= 0 ? Math.max(12, Math.round(16 * sc)) : 12) + 'px';
          sh.style.transition = 'opacity 0.38s ease, transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)';
          sh.style.opacity = idx >= 0 ? '0.92' : '0.45';
          sh.style.transform = 'rotate(' + sp[1].toFixed(1) + 'deg)';
        }
      }
      if (!dom.img._hsPendingSwap) dom.img.classList.toggle('is-emblem', idx < 0);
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
  var epTalkTimer = null;
  var epIdx = 0;
  var epLastMotor = '';
  var EP_IDLE_SCRIPT = [
    { text: 'Halo kak! Cek cicilan yuk', pose: 'wave', spot: 0 },
    { text: 'Ketik unit & DP di komen', pose: 'point', spot: 1 },
    { text: 'Proses cepat cukup KTP+KK', pose: 'bounce', spot: 2 },
    { text: 'Chat WA? Klik link di bio', pose: 'cheer', spot: 3 },
    { text: 'BeAT CBS ada promo nih!', pose: 'cheer', spot: 2 },
    { text: 'Mau hitung ulang tenor?', pose: 'think', spot: 1 }
  ];

  function ensureEdgePeek() {
    var el = document.getElementById('hsEdgePeek');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'hsEdgePeek';
    el.className = 'side-left';
    el.setAttribute('data-pose', 'wave');
    el.setAttribute('data-talking', '0');
    el.innerHTML =
      '<div class="hs-ep-actor" id="hsEpActor" title="Tap untuk sapa host">' +
        '<svg class="hs-ep-icon" viewBox="0 0 56 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<linearGradient id="hcShell" x1="12" y1="6" x2="44" y2="34" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="#FFFFFF"/>' +
              '<stop offset="55%" stop-color="#E4E4EA"/>' +
              '<stop offset="100%" stop-color="#B8B8C2"/>' +
            '</linearGradient>' +
            '<linearGradient id="hcSuit" x1="16" y1="30" x2="40" y2="52" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="#6E1F34"/>' +
              '<stop offset="52%" stop-color="#4A1120"/>' +
              '<stop offset="100%" stop-color="#2A0812"/>' +
            '</linearGradient>' +
            '<linearGradient id="hcVisor" x1="15" y1="13" x2="41" y2="27" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="#1E1E24"/>' +
              '<stop offset="100%" stop-color="#09090B"/>' +
            '</linearGradient>' +
            '<linearGradient id="hcRing" x1="14" y1="56" x2="42" y2="56" gradientUnits="userSpaceOnUse">' +
              '<stop offset="0%" stop-color="rgba(255,255,255,0)"/>' +
              '<stop offset="50%" stop-color="rgba(255,255,255,0.85)"/>' +
              '<stop offset="100%" stop-color="rgba(255,255,255,0)"/>' +
            '</linearGradient>' +
          '</defs>' +
          /* Floating magnetic hover shadow ring (no stick legs!) */
          '<ellipse class="hs-ep-hover-ring" cx="28" cy="57" rx="13" ry="3.2" fill="rgba(0,0,0,0.45)"/>' +
          '<ellipse class="hs-ep-hover-ring" cx="28" cy="56" rx="11" ry="1.8" stroke="url(#hcRing)" stroke-width="1.2"/>' +
          /* Left articulated capsule arm */
          '<g class="hs-ep-arm-l">' +
            '<path d="M16 36C12 37.5 10 41 11.5 45" stroke="url(#hcSuit)" stroke-width="5.2" stroke-linecap="round"/>' +
            '<circle cx="11.5" cy="45.5" r="3" fill="url(#hcShell)" stroke="#1E1E24" stroke-width="1"/>' +
          '</g>' +
          /* Right articulated capsule arm */
          '<g class="hs-ep-arm-r">' +
            '<path d="M40 36C44 34 46.5 30 46 25.5" stroke="url(#hcSuit)" stroke-width="5.2" stroke-linecap="round"/>' +
            '<circle cx="46" cy="25" r="3" fill="url(#hcShell)" stroke="#1E1E24" stroke-width="1"/>' +
          '</g>' +
          /* Executive Deep Oxblood chassis / torso */
          '<path d="M17 33.5C17 30.8 20.5 29.5 28 29.5C35.5 29.5 39 30.8 39 33.5L36.8 46.8C36.4 49 34.4 50.5 32.1 50.5H23.9C21.6 50.5 19.6 49 19.2 46.8L17 33.5Z" fill="url(#hcSuit)" stroke="rgba(255,255,255,0.65)" stroke-width="1.15"/>' +
          /* Metallic collar / V-lapel */
          '<path d="M22.2 30.2L28 36.2L33.8 30.2" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>' +
          /* Glowing chest core diamond */
          '<path class="hs-ep-core" d="M28 38.2L30.8 41L28 43.8L25.2 41Z" fill="#FFFFFF"/>' +
          /* Lower obsidian thrusters base */
          '<rect x="22" y="50.2" width="12" height="2.8" rx="1.4" fill="#1A1A1E" stroke="rgba(255,255,255,0.35)" stroke-width="0.7"/>' +
          /* Pearl-Titanium head shell */
          '<g class="hs-ep-head">' +
            /* Side headset pods */
            '<rect x="9.5" y="16" width="3.8" height="7.5" rx="1.9" fill="#1E1E24" stroke="rgba(255,255,255,0.6)" stroke-width="0.9"/>' +
            '<rect x="42.7" y="16" width="3.8" height="7.5" rx="1.9" fill="#1E1E24" stroke="rgba(255,255,255,0.6)" stroke-width="0.9"/>' +
            '<circle class="hs-ep-live-dot" cx="44.6" cy="18.2" r="1.4" fill="#30D158"/>' +
            /* Antenna accent */
            '<path d="M28 7.5V4" stroke="rgba(255,255,255,0.75)" stroke-width="1.3" stroke-linecap="round"/>' +
            '<circle class="hs-ep-live-dot" cx="28" cy="3.5" r="1.7" fill="#FFFFFF"/>' +
            /* Helmet dome */
            '<rect x="12.5" y="7.5" width="31" height="22" rx="11" fill="url(#hcShell)" stroke="rgba(255,255,255,0.9)" stroke-width="1.2"/>' +
            /* Curved Obsidian OLED Visor */
            '<rect x="15.8" y="12" width="24.4" height="13.5" rx="6.7" fill="url(#hcVisor)" stroke="rgba(255,255,255,0.22)" stroke-width="0.8"/>' +
            /* Glossy specular glass reflection on visor */
            '<path d="M19 14.4C22 13.1 29 12.9 33 13.8" stroke="rgba(255,255,255,0.34)" stroke-width="1.15" stroke-linecap="round"/>' +
            /* Glowing LED Eyes */
            '<g class="hs-ep-eyes">' +
              '<rect x="21.2" y="16" width="3.6" height="5" rx="1.8" fill="#FFFFFF"/>' +
              '<rect x="31.2" y="16" width="3.6" height="5" rx="1.8" fill="#FFFFFF"/>' +
            '</g>' +
            /* Talking visor voicewave bar (only shown when talking) */
            '<g class="hs-ep-mouth-talk">' +
              '<rect x="24.5" y="21.2" width="1.6" height="2.4" rx="0.8" fill="#30D158"/>' +
              '<rect x="27.2" y="20.4" width="1.6" height="3.6" rx="0.8" fill="#FFFFFF"/>' +
              '<rect x="29.9" y="21.2" width="1.6" height="2.4" rx="0.8" fill="#30D158"/>' +
            '</g>' +
            /* Subtle idle visor smile curve */
            '<path class="hs-ep-mouth-idle" d="M25.2 21.8Q28 23.3 30.8 21.8" stroke="rgba(255,255,255,0.58)" stroke-width="1.1" stroke-linecap="round" fill="none"/>' +
          '</g>' +
        '</svg>' +
      '</div>' +
      '<span class="hs-ep-bubble">' +
        '<span class="hs-ep-tag"></span>' +
        '<span class="hs-ep-eq"><i></i><i></i><i></i></span>' +
        '<span id="hsEpBubble">Siap bantu!</span>' +
      '</span>';
    document.body.appendChild(el);

    var actor = document.getElementById('hsEpActor');
    if (actor) {
      actor.addEventListener('click', function () {
        var tips = ['Gas Honda!', 'Cek DP minim!', 'Siap bantu kak!', 'Ada promo BeAT!'];
        actor.classList.remove('is-pop');
        void actor.offsetWidth;
        actor.classList.add('is-pop');
        setTimeout(function () { actor.classList.remove('is-pop'); }, 440);
        triggerEdgePeek(tips[epIdx % tips.length], undefined, 'cheer', false, 3200);
      });
    }
    return el;
  }

  function triggerEdgePeek(text, spotForce, pose, isTalking, durationMs) {
    var isPort = window.matchMedia('(orientation: portrait) and (max-width: 768px)').matches;
    var isLand = document.body.classList.contains('has-ps-landscape');
    if (!isPort && !isLand) return;

    var el = ensureEdgePeek();
    var bubble = document.getElementById('hsEpBubble');
    if (!el || !bubble) return;

    var hdr = document.querySelector('.header');
    var hero = document.getElementById('openPicker');
    var res = document.getElementById('resultCard');
    var sum = document.getElementById('hsSummaryStrip');
    var dealerBar = document.getElementById('iosDealerBar');

    var nameEl = document.getElementById('motorName');
    var hdrBottom = hdr ? Math.round(hdr.getBoundingClientRect().bottom + 10) : 142;
    var titleBottom = nameEl ? Math.round(nameEl.getBoundingClientRect().bottom + 12) : (hdrBottom + 48);
    var resTop = res ? Math.round(res.getBoundingClientRect().top) : (window.innerHeight - 280);
    var minSafeY = Math.max(hdrBottom, titleBottom);
    var maxSafeY = Math.max(minSafeY, resTop - 78);
    var midY = Math.round((minSafeY + maxSafeY) / 2);

    // Hanya area kosong studio gelap di kiri/kanan samping motor (anti nabrak judul, logo, harga, OTR/DP/Tenor)
    var spots = isPort ? [
      { side: 'left',  top: minSafeY }, // kiri atas area kosong samping motor
      { side: 'right', top: minSafeY }, // kanan atas area kosong samping motor
      { side: 'left',  top: midY },     // kiri tengah area kosong samping motor
      { side: 'right', top: midY }      // kanan tengah area kosong samping motor
    ] : [
      { side: 'left',  top: minSafeY },
      { side: 'left',  top: midY }
    ];

    var pickIdx = (typeof spotForce === 'number' ? spotForce : epIdx) % spots.length;
    var pick = spots[pickIdx];
    epIdx++;

    var safeTop = Math.max(minSafeY, Math.min(maxSafeY, pick.top));
    el.classList.remove('is-showing', 'side-left', 'side-right');
    el.classList.add(pick.side === 'right' ? 'side-right' : 'side-left');
    el.setAttribute('data-pose', pose || 'wave');
    el.setAttribute('data-talking', isTalking ? '1' : '0');
    el.style.top = safeTop + 'px';
    bubble.textContent = text || EP_IDLE_SCRIPT[epIdx % EP_IDLE_SCRIPT.length].text;

    clearTimeout(epTimer);
    clearTimeout(epTalkTimer);
    requestAnimationFrame(function () {
      el.classList.add('is-showing');
    });

    var hold = durationMs || (isTalking ? 5000 : 3800);
    if (isTalking) {
      epTalkTimer = setTimeout(function () {
        el.setAttribute('data-talking', '0');
      }, Math.max(2200, hold - 400));
    }
    epTimer = setTimeout(function () {
      el.classList.remove('is-showing');
      el.setAttribute('data-talking', '0');
    }, hold);
  }

  function bindTactileEngine() {
    if (window.__hsTactileBound) return;
    window.__hsTactileBound = true;
    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // 1. Luxury tap ripple on key buttons (GPU scale+opacity, auto-cleaned)
    document.addEventListener('pointerdown', function (ev) {
      var btn = ev.target && ev.target.closest && ev.target.closest('.psd-tenor, .psd-act, .psd-qbtn, .psd-motor-nav, #iosDealerWaBtn, #openPicker');
      if (!btn || btn.id === 'openPicker') return;
      var rect = btn.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      btn.classList.add('hs-ripple-host');
      var dot = document.createElement('span');
      dot.className = 'hs-ripple-dot';
      dot.style.left = (ev.clientX - rect.left) + 'px';
      dot.style.top = (ev.clientY - rect.top) + 'px';
      btn.appendChild(dot);
      setTimeout(function () { if (dot.parentNode) dot.parentNode.removeChild(dot); }, 500);
    }, { passive: true });

    // 2. Subtle tactile showroom parallax shift on pointer move over hero
    document.addEventListener('pointermove', function (ev) {
      var picker = document.getElementById('openPicker');
      if (!picker || ev.pointerType === 'touch') return;
      var rect = picker.getBoundingClientRect();
      if (ev.clientY < rect.top || ev.clientY > rect.bottom) return;
      var nx = ((ev.clientX - rect.left) / Math.max(1, rect.width)) - 0.5;
      picker.style.setProperty('--hs-bx', (nx * 10).toFixed(1) + 'px');
      picker.style.setProperty('--hs-wx', (-nx * 14).toFixed(1) + 'px');
    }, { passive: true });
  }

  function bindEdgePeek() {
    window.addEventListener('honda:afk-speak', function (ev) {
      var raw = String((ev && ev.detail && ev.detail.text) || '');
      var txt = raw.toLowerCase();
      var msg = 'Lagi bahas unit ini!';
      var pose = 'talk';
      var spot = 0;
      if (/bio|wa|chat|pesan|hubungi|nomor/.test(txt)) { msg = 'Klik link di bio ya!'; pose = 'cheer'; spot = 3; }
      else if (/promo|diskon|hemat|subsidi|beat cbs/.test(txt)) { msg = 'Promo BeAT CBS aktif!'; pose = 'cheer'; spot = 2; }
      else if (/cicil|dp|tenor|angsur|bulan|juta|ribu/.test(txt)) { msg = 'Cek simulasi cicilan!'; pose = 'point'; spot = 2; }
      else if (/inden|ready|stok|estimasi/.test(txt)) { msg = 'Tanya stok? Komen aja!'; pose = 'think'; spot = 1; }
      else if (/halo|hai|selamat|malam|siang|pagi|sore|gabung/.test(txt)) { msg = 'Halo yang baru gabung!'; pose = 'wave'; spot = 0; }
      else if (/terima kasih|makasih|pamit/.test(txt)) { msg = 'Makasih sudah nonton!'; pose = 'wave'; spot = 3; }
      var dur = Math.max(3800, Math.min(6800, raw.length * 68));
      triggerEdgePeek(msg, spot, pose, true, dur);
    });

    window.addEventListener('honda:virtual-host', function (ev) {
      var st = ev && ev.detail && ev.detail.state;
      if (st === 'promo') triggerEdgePeek('Ada promo aktif!', 2, 'cheer', true, 4200);
      else if (st === 'reading') triggerEdgePeek('Lagi baca komen...', 0, 'think', false, 3400);
      else if (st === 'simulating') triggerEdgePeek('Hitungin cicilan!', 1, 'point', true, 3800);
      else if (st === 'replying') triggerEdgePeek('Siap dijawab kak!', 0, 'talk', true, 4200);
    });

    // Reaksi hidup saat motor berganti
    var nameEl = document.getElementById('motorName');
    if (nameEl && window.MutationObserver) {
      var moMotor = new MutationObserver(function () {
        var cur = (nameEl.textContent || '').trim();
        if (!cur || cur === epLastMotor) return;
        epLastMotor = cur;
        var shortName = cur.replace(/^(New|All New|Honda)\s+/i, '').split(' ').slice(0, 2).join(' ');
        var isInden = !!document.querySelector('.hs-spec-chip.is-inden');
        triggerEdgePeek(isInden ? (shortName + ' · INDEN') : ('Cek ' + shortName + '!'), 1, 'point', false, 3200);
      });
      moMotor.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }

    // Idle loop hidup setiap 9.5 detik agar tidak kaku
    setInterval(function () {
      if (document.hidden) return;
      var el = document.getElementById('hsEdgePeek');
      if (el && el.getAttribute('data-talking') === '1') return;
      var step = EP_IDLE_SCRIPT[epIdx % EP_IDLE_SCRIPT.length];
      triggerEdgePeek(step.text, step.spot, step.pose, false, 3900);
    }, 9500);

    setTimeout(function () { triggerEdgePeek('Halo kak! Cek cicilan yuk', 0, 'wave', false, 3800); }, 1800);
  }

  function init() {
    injectStyles();
    ensureHeroDom();
    syncHero();
    bindObservers();
    bindEdgePeek();
    bindTactileEngine();
  }

  window.HondaHeroShowroom = { sync: syncHero, pulseParallax: pulseParallax };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', syncHero);

  /* === v178 GPU CHROMATIC RGB OPTICAL REFRACTION ENGINE (Live Intensity & Blur Sliders) === */
  var _lgBuilt = false;
  var _lgCurInt = 55;
  var _lgCurBlur = 8;
  try {
    var si = Number(localStorage.getItem('honda-lg-intensity-v1'));
    if (isFinite(si) && si >= 0 && si <= 100) _lgCurInt = Math.round(si);
    var sb = Number(localStorage.getItem('honda-lg-blur-v1'));
    if (isFinite(sb) && sb >= 0 && sb <= 20) _lgCurBlur = Math.round(sb);
  } catch (e) {}

  function buildBezelNormalMap(w, h, radius, bezel) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(w, h);
    var d = img.data;
    var halfW = w * 0.5;
    var halfH = h * 0.5;
    var ix = Math.max(1, halfW - radius);
    var iy = Math.max(1, halfH - radius);
    for (var y = 0; y < h; y++) {
      var dy0 = (y + 0.5) - halfH;
      var ady = Math.abs(dy0);
      var qy = Math.max(0, ady - iy);
      for (var x = 0; x < w; x++) {
        var dx0 = (x + 0.5) - halfW;
        var adx = Math.abs(dx0);
        var qx = Math.max(0, adx - ix);
        var cornerDist = Math.sqrt(qx * qx + qy * qy);
        var sdf = (qx > 0 && qy > 0) ? (cornerDist - radius) : Math.max(adx - halfW, ady - halfH);
        var nx = 0, ny = 0;
        if (sdf < 0 && sdf > -bezel) {
          var t = 1 + sdf / bezel;
          var slope = Math.pow(t, 1.85);
          if (qx > 0 && qy > 0 && cornerDist > 0.001) {
            nx = (qx / cornerDist) * (dx0 < 0 ? -1 : 1) * slope;
            ny = (qy / cornerDist) * (dy0 < 0 ? -1 : 1) * slope;
          } else if (adx - halfW > ady - halfH) {
            nx = (dx0 < 0 ? -1 : 1) * slope;
          } else {
            ny = (dy0 < 0 ? -1 : 1) * slope;
          }
        }
        var i = (y * w + x) * 4;
        d[i]     = Math.max(0, Math.min(255, Math.round(128 + nx * 127)));
        d[i + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * 127)));
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    try { return c.toDataURL('image/png'); } catch (e) { return ''; }
  }

  function makeChromaticFilter(id, href, scale) {
    var sr = (scale * 1.22).toFixed(1);
    var sg = (scale * 1.00).toFixed(1);
    var sb = (scale * 0.78).toFixed(1);
    return [
      '<filter id="' + id + '" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">',
      '  <feImage href="' + href + '" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="nmap"/>',
      '  <feDisplacementMap class="lg-disp-r" data-mult="1.22" in="SourceGraphic" in2="nmap" scale="' + sr + '" xChannelSelector="R" yChannelSelector="G" result="dr"/>',
      '  <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>',
      '  <feDisplacementMap class="lg-disp-g" data-mult="1.00" in="SourceGraphic" in2="nmap" scale="' + sg + '" xChannelSelector="R" yChannelSelector="G" result="dg"/>',
      '  <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>',
      '  <feDisplacementMap class="lg-disp-b" data-mult="0.78" in="SourceGraphic" in2="nmap" scale="' + sb + '" xChannelSelector="R" yChannelSelector="G" result="db"/>',
      '  <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>',
      '  <feBlend in="r" in2="g" mode="screen" result="rg"/>',
      '  <feBlend in="rg" in2="b" mode="screen"/>',
      '</filter>'
    ].join('');
  }

  function applyLgParams(intensity, blurPx) {
    var root = document.documentElement;
    var k = Math.max(0, Math.min(1, intensity / 100));
    var b = Math.max(0, Math.min(20, blurPx));
    root.style.setProperty('--lg-blur', b + 'px');
    root.style.setProperty('--lg-int', k.toFixed(2));
    root.style.setProperty('--lg-card-alpha', (0.92 - k * 0.56).toFixed(2));
    root.style.setProperty('--lg-deck-alpha', (0.94 - k * 0.52).toFixed(2));
    root.style.setProperty('--lg-pill-alpha', (0.90 - k * 0.52).toFixed(2));
    root.style.setProperty('--lg-rim-alpha', (0.12 + k * 0.48).toFixed(2));
    root.style.setProperty('--lg-top-rim', (0.18 + k * 0.62).toFixed(2));
    var svg = document.getElementById('lgOpticalSvg');
    if (svg) {
      var cardScale = k * 26;
      var pillScale = k * 20;
      var lensScale = k * 16;
      function setFilterScale(fid, sc) {
        var f = svg.querySelector('#' + fid);
        if (!f) return;
        f.querySelectorAll('feDisplacementMap').forEach(function (el) {
          var m = Number(el.getAttribute('data-mult')) || 1;
          el.setAttribute('scale', (sc * m).toFixed(1));
        });
      }
      setFilterScale('lg-refract-card', cardScale);
      setFilterScale('lg-refract-pill', pillScale);
      setFilterScale('lg-refract-lens', lensScale);
    }
  }

  function ensureLiquidGlassSvg() {
    if (_lgBuilt || document.getElementById('lgOpticalSvg')) { _lgBuilt = true; return; }
    var cardMap = buildBezelNormalMap(200, 100, 20, 26);
    var pillMap = buildBezelNormalMap(200, 60, 28, 18);
    var lensMap = buildBezelNormalMap(96, 48, 12, 14);
    if (!cardMap || !pillMap || !lensMap) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = [
      '<svg id="lgOpticalSvg" xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true"><defs>',
      makeChromaticFilter('lg-refract-card', cardMap, 42),
      makeChromaticFilter('lg-refract-pill', pillMap, 30),
      makeChromaticFilter('lg-refract-lens', lensMap, 26),
      '</defs></svg>'
    ].join('');
    document.body.appendChild(wrap.firstChild);
    _lgBuilt = true;
  }

  function syncLiquidGlassState(isOn, intensity, blurPx) {
    if (typeof intensity === 'number' && isFinite(intensity)) _lgCurInt = intensity;
    if (typeof blurPx === 'number' && isFinite(blurPx)) _lgCurBlur = blurPx;
    if (isOn) {
      ensureLiquidGlassSvg();
      applyLgParams(_lgCurInt, _lgCurBlur);
    } else {
      var el = document.getElementById('lgOpticalSvg');
      if (el && el.parentNode) el.parentNode.removeChild(el);
      _lgBuilt = false;
    }
  }
  window.HondaLiquidGlassSync = syncLiquidGlassState;
  if (document.documentElement.classList.contains('is-liquid-glass')) {
    setTimeout(function () { syncLiquidGlassState(true, _lgCurInt, _lgCurBlur); }, 0);
  }

  window.addEventListener('honda:live-chat', function (ev) {
    var u = ev && ev.detail && ev.detail.user;
    if (u) {
      window.__hondaActiveViewerName = String(u);
      setTimeout(syncSummary, 160);
    }
  });
  // v195 bike swipe on stage (#openPicker) -> next/prev motor
  (function initBikeSwipe() {
    var bind = function () {
      var st = document.getElementById('openPicker');
      if (!st || st.dataset.hsSwipeBound) return;
      st.dataset.hsSwipeBound = '1';
      var sx = 0, sy = 0, active = false;
      st.addEventListener('touchstart', function (ev) {
        var t = ev.touches && ev.touches[0];
        if (!t) return;
        sx = t.clientX; sy = t.clientY; active = true;
      }, { passive: true });
      st.addEventListener('touchend', function (ev) {
        if (!active) return;
        active = false;
        var t = ev.changedTouches && ev.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.45) {
          var btn = document.getElementById(dx < 0 ? 'psdNextMotor' : 'psdPrevMotor');
          if (btn) {
            if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
            btn.click();
          }
        }
      }, { passive: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();
    setTimeout(bind, 1200);
  })();

  /* ---- iOS Minimalist Info Cards (v235) — Lokasi Asli, Area/Ongkir, Syarat/Proses, Bonus/Tukar Tambah ---- */
  var __infoCardTimer = null;
  function normalizeInfoCardTopic(raw) {
    var t = String(raw || '').toLowerCase().trim();
    if (t === 'alamat' || t === 'lokasi' || t === 'wa') return 'lokasi';
    if (t === 'ongkir' || t === 'area') return 'area';
    if (t === 'syarat' || t === 'proses' || t === 'kredit_detail') return 'syarat';
    if (t === 'promo' || t === 'bonus' || t === 'tukar_tambah') return 'bonus';
    return '';
  }

  function buildInfoCardHtml(kind) {
    if (kind === 'lokasi') {
      return (
        '<div class="hs-info-card" role="dialog" aria-label="Lokasi Dealer">' +
        '  <div class="hs-ic-map-wrap"><img class="hs-ic-map-img" src="dealer-map-cibiru.jpg?v=279" alt="Peta Daya Motor Cibiru"></div>' +
        '  <div class="hs-ic-foot">' +
        '    <div><div class="hs-ic-t1">Daya Motor Cibiru</div><div class="hs-ic-t2">3P8C+5J Cibiru Hilir · Bandung Timur</div></div>' +
        '    <span class="hs-ic-wa">0851-5507-0692</span>' +
        '  </div>' +
        '</div>'
      );
    }
    if (kind === 'area') {
      return (
        '<div class="hs-info-card" role="dialog" aria-label="Area Cover & Free Ongkir">' +
        '  <div class="hs-ic-body">' +
        '    <div class="hs-ic-kicker">Area Cover &amp; Ongkir</div>' +
        '    <div class="hs-ic-head">Free Ongkir Bandung Raya</div>' +
        '    <div class="hs-ic-grid">' +
        '      <div class="hs-ic-pill"><span class="hs-ic-chk">✓</span>Kota Bandung</div>' +
        '      <div class="hs-ic-pill"><span class="hs-ic-chk">✓</span>Kab. Bandung</div>' +
        '      <div class="hs-ic-pill"><span class="hs-ic-chk">✓</span>Kab. Bandung Barat</div>' +
        '      <div class="hs-ic-pill"><span class="hs-ic-chk">✓</span>Kota Cimahi</div>' +
        '    </div>' +
        '    <div class="hs-ic-sub">Luar Bandung Raya? Cek jangkauan via WA · 0851-5507-0692</div>' +
        '  </div>' +
        '</div>'
      );
    }
    if (kind === 'syarat') {
      return (
        '<div class="hs-info-card" role="dialog" aria-label="Syarat & Proses Kredit">' +
        '  <div class="hs-ic-body">' +
        '    <div class="hs-ic-kicker">Syarat &amp; Proses Kredit</div>' +
        '    <div class="hs-ic-head">Cukup KTP &amp; KK</div>' +
        '    <div class="hs-ic-steps">' +
        '      <div class="hs-ic-step"><span class="hs-ic-num">01</span><div class="hs-ic-st">Foto KTP &amp; KK</div><div class="hs-ic-sd">Lewat WhatsApp</div></div>' +
        '      <div class="hs-ic-step"><span class="hs-ic-num">02</span><div class="hs-ic-st">Cek SLIK &amp; Survei</div><div class="hs-ic-sd">Tim ke rumah</div></div>' +
        '      <div class="hs-ic-step"><span class="hs-ic-num">03</span><div class="hs-ic-st">Proses 1–2 Hari</div><div class="hs-ic-sd">Unit diantar</div></div>' +
        '    </div>' +
        '    <div class="hs-ic-sub">Daya Motor Cibiru · 0851-5507-0692</div>' +
        '  </div>' +
        '</div>'
      );
    }
    return (
      '<div class="hs-info-card" role="dialog" aria-label="Bonus Pembelian & Tukar Tambah">' +
      '  <div class="hs-ic-body">' +
      '    <div class="hs-ic-kicker">Kelengkapan &amp; Layanan</div>' +
      '    <div class="hs-ic-head">Bonus Pembelian Resmi</div>' +
      '    <div class="hs-ic-bonus">' +
      '      <span class="hs-ic-bchip">Helm</span>' +
      '      <span class="hs-ic-bchip">Jas Hujan</span>' +
      '      <span class="hs-ic-bchip">Toolkit</span>' +
      '      <span class="hs-ic-bchip">Cairan Ban</span>' +
      '      <span class="hs-ic-bchip">Cover Plat</span>' +
      '    </div>' +
      '    <div class="hs-ic-ox">Terima Tukar Tambah · STNK, BPKB &amp; KM</div>' +
      '    <div class="hs-ic-sub">Daya Motor Cibiru · 0851-5507-0692</div>' +
      '  </div>' +
      '</div>'
    );
  }

  function hideHondaInfoCard() {
    if (__infoCardTimer) { clearTimeout(__infoCardTimer); __infoCardTimer = null; }
    var ov = document.getElementById('hsInfoOv');
    var picker = document.getElementById('openPicker');
    if (ov) ov.classList.remove('is-show');
    if (picker) picker.classList.remove('has-info-card');
    if (document.body) document.body.classList.remove('has-info-card');
  }

  function showHondaInfoCard(rawTopic, durationMs) {
    var kind = normalizeInfoCardTopic(rawTopic);
    if (!kind) return false;
    var picker = document.getElementById('openPicker');
    if (!picker) return false;
    var ov = document.getElementById('hsInfoOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'hsInfoOv';
      ov.className = 'hs-info-ov';
      ov.addEventListener('click', function (ev) { ev.stopPropagation(); hideHondaInfoCard(); });
      picker.appendChild(ov);
    }
    ov.innerHTML = buildInfoCardHtml(kind);
    picker.classList.add('has-info-card');
    if (document.body) document.body.classList.add('has-info-card');
    void ov.offsetWidth;
    ov.classList.add('is-show');
    if (__infoCardTimer) clearTimeout(__infoCardTimer);
    __infoCardTimer = setTimeout(hideHondaInfoCard, durationMs || 7500);
    return true;
  }

  window.showHondaInfoCard = showHondaInfoCard;
  window.hideHondaInfoCard = hideHondaInfoCard;
  window.normalizeHondaInfoCardTopic = normalizeInfoCardTopic;
  window.addEventListener('honda:live-info', function (ev) {
    var d = ev && ev.detail;
    if (d && d.topic) showHondaInfoCard(d.topic, 7500);
  });
  var _icMotorObsEl = document.getElementById('motorName');
  if (_icMotorObsEl && window.MutationObserver) {
    new MutationObserver(function () { hideHondaInfoCard(); }).observe(_icMotorObsEl, { childList: true, characterData: true, subtree: true });
  }


  /* v240: Subtle 120fps Pure-GPU Multi-Layer Parallax Depth (watermark / ghosts / hero bike / spotlight) */
  (function initHeroParallaxV240() {
    if (window.__hondaParallaxV240) return;
    window.__hondaParallaxV240 = true;
    var prefersReduce = false;
    try { prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (prefersReduce) return;

    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function applyParallax() {
      raf = 0;
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      var wm = document.getElementById('hsWatermark');
      var sp = document.querySelector('#openPicker .hs-spotlight');
      var gp = document.querySelector('#openPicker .hs-ghost-prev');
      var gn = document.querySelector('#openPicker .hs-ghost-next');
      var bi = document.querySelector('#openPicker .hs-bike-img');
      if (wm) wm.style.transform = 'translate3d(' + (cx * -14).toFixed(2) + 'px,' + (cy * -6).toFixed(2) + 'px,0)';
      if (sp) sp.style.transform = 'translate3d(' + (cx * -10).toFixed(2) + 'px,' + (cy * -6).toFixed(2) + 'px,0)';
      if (gp) gp.style.transform = 'translate3d(' + (cx * 7).toFixed(2) + 'px,' + (cy * 3).toFixed(2) + 'px,0)';
      if (gn) gn.style.transform = 'translate3d(' + (cx * 7).toFixed(2) + 'px,' + (cy * 3).toFixed(2) + 'px,0)';
      if (bi) bi.style.transform = 'translate3d(' + (cx * 4).toFixed(2) + 'px,' + (cy * 2).toFixed(2) + 'px,0)';
      if (Math.abs(tx - cx) > 0.004 || Math.abs(ty - cy) > 0.004) {
        raf = requestAnimationFrame(applyParallax);
      }
    }
    function schedule(nx, ny) {
      tx = Math.max(-1, Math.min(1, nx));
      ty = Math.max(-1, Math.min(1, ny));
      if (!raf) raf = requestAnimationFrame(applyParallax);
    }
    document.addEventListener('pointermove', function (e) {
      var w = window.innerWidth || 390;
      var h = window.innerHeight || 844;
      schedule((e.clientX / w) * 2 - 1, (e.clientY / h) * 2 - 1);
    }, { passive: true });
    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null && e.beta == null) return;
        schedule((e.gamma || 0) / 28, ((e.beta || 45) - 45) / 28);
      }, { passive: true });
    }
    var t0 = Date.now();
    setInterval(function () {
      if (document.hidden) return;
      if (Math.abs(tx) < 0.02 && Math.abs(ty) < 0.02) {
        var s = (Date.now() - t0) * 0.00055;
        schedule(Math.sin(s) * 0.28, Math.cos(s * 0.7) * 0.16);
      }
    }, 90);
  })();
})();