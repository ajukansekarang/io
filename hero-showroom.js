/* =========================================================
   hero-showroom.js — 3D Break-Out Parallax Showroom (v131)
   Light: Deep Satin Dusty Rose | Dark: Royal Wine Cinema
   - Zero tabrakan Header / Dynamic Island eyes
   - 14 cut-out HD bersih (zero teks sisa, zero halo lantai)
   - CBS vs ABS mapping akurat
   - Zero nested backdrop-filter (ringan 60fps di Android)
   ========================================================= */
(function () {
  'use strict';

  var STYLE_ID = 'honda-hero-showroom-css';
  var HERO_VER = '131';

  // 14 cut-out PNG HD transparan murni (hasil ekstraksi komponen terbesar, zero teks sisa)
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
    var parts = s.split(/\s+/).slice(0, 2);
    return parts.join(' ').toUpperCase() || 'HONDA';
  }

  function makeSpecs(name) {
    var low = String(name || '').toLowerCase();
    var specs = [];
    if (/160/.test(low)) specs.push('160cc eSP+');
    else if (/250/.test(low)) specs.push('250cc');
    else if (/150/.test(low)) specs.push('150cc');
    else if (/125/.test(low)) specs.push('125cc eSP');
    else if (/110|beat|genio|scoopy/.test(low)) specs.push('110cc eSP');

    if (/\babs\b/.test(low)) specs.push('ABS');
    else if (/\bcbs\b/.test(low)) specs.push('CBS');

    if (/smart\s*key|keyless|prestige|stylish|abs|roadsync/.test(low)) specs.push('Smart Key');
    else if (/\biss\b/.test(low)) specs.push('ISS');

    var isStylo = /stylo/.test(low);
    specs.push(isStylo ? 'INDEN 3–7 MGG' : 'READY');
    return specs.slice(0, 4);
  }

  function injectStyles() {
    var existing = document.getElementById(STYLE_ID);
    if (existing) existing.remove();
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '/* === HERO SHOWROOM 3D BREAK-OUT PARALLAX (v131) === */',
      /* Light Mode: Deep Satin Dusty Rose (sedikit gelap, berkelas, anti-silau saat Live) */
      'html:has(body.has-ps-deck), body.has-ps-deck {',
      '  background-color: #9E6876 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 80% 42% at 14% 6%, rgba(246,214,221,0.34) 0%, transparent 58%),',
      '    radial-gradient(ellipse 72% 48% at 88% 22%, rgba(92,32,50,0.42) 0%, transparent 60%),',
      '    radial-gradient(ellipse 76% 44% at 22% 72%, rgba(128,50,72,0.32) 0%, transparent 64%),',
      '    linear-gradient(158deg, #C79AA5 0%, #9E6876 48%, #6B3C49 100%) !important;',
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
      '    gap: 7px !important;',
      '  }',

      /* Header tetap bersih di atas dan TIDAK pernah ketutup motor */
      '  body.has-ps-deck .header {',
      '    position: relative !important;',
      '    z-index: 12 !important;',
      '    background: linear-gradient(160deg, rgba(255,246,248,0.80) 0%, rgba(235,204,212,0.68) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.78) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.82), 0 8px 20px -12px rgba(34,12,20,0.36) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .header {',
      '    background: linear-gradient(160deg, rgba(96,36,54,0.46) 0%, rgba(36,16,24,0.68) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.18) !important;',
      '    box-shadow: inset 0 1px 0 rgba(241,221,224,0.22), 0 10px 24px -12px rgba(0,0,0,0.58) !important;',
      '  }',

      /* Hero Showroom Card (#openPicker) — panggung luas, motor menonjol & turun tipis ke bawah */
      '  body.has-ps-deck #openPicker {',
      '    position: relative !important;',
      '    overflow: visible !important;',
      '    min-height: 144px !important;',
      '    margin-bottom: 10px !important;',
      '    padding: 13px 15px !important;',
      '    border-radius: 22px !important;',
      '    display: flex !important;',
      '    align-items: flex-end !important;',
      '    justify-content: space-between !important;',
      '    background: linear-gradient(142deg, rgba(255,247,249,0.82) 0%, rgba(234,200,209,0.66) 54%, rgba(204,154,167,0.60) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.82) !important;',
      '    box-shadow: inset 0 1.5px 1px rgba(255,255,255,0.86), inset 0 -2px 10px rgba(66,27,41,0.14), 0 14px 28px -12px rgba(34,12,20,0.40) !important;',
      '    z-index: 6 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker {',
      '    background: linear-gradient(142deg, rgba(102,38,57,0.54) 0%, rgba(54,22,33,0.68) 54%, rgba(24,11,16,0.82) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.22) !important;',
      '    box-shadow: inset 0 1.5px 1px rgba(241,221,224,0.26), inset 0 -2px 12px rgba(0,0,0,0.48), 0 18px 34px -10px rgba(0,0,0,0.62) !important;',
      '  }',

      /* Layer background terkunci rapi di dalam border-radius 22px */
      '  .hs-bg-layer {',
      '    position: absolute; inset: 0; border-radius: 22px; overflow: hidden; pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-spotlight {',
      '    position: absolute; top: -24%; right: -8%; width: 72%; height: 150%;',
      '    background: radial-gradient(ellipse at 56% 52%, rgba(255,244,246,0.56) 0%, rgba(255,232,237,0.16) 44%, transparent 70%);',
      '    transform: translate3d(var(--hs-px, 0px), var(--hs-py, 0px), 0);',
      '    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-spotlight {',
      '    background: radial-gradient(ellipse at 56% 52%, rgba(218,148,160,0.30) 0%, rgba(112,43,64,0.18) 46%, transparent 70%);',
      '  }',
      /* Watermark di kanan-atas belakang motor — zero nabrak teks kiri! */
      '  .hs-watermark {',
      '    position: absolute; top: 8px; right: 14px; max-width: 64%; text-align: right;',
      '    font-size: 32px; font-weight: 900; letter-spacing: -0.04em; line-height: 0.92;',
      '    color: rgba(92,32,50,0.10); white-space: nowrap; overflow: hidden;',
      '    transform: translate3d(var(--hs-wx, 0px), 0, 0);',
      '    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-watermark { color: rgba(241,221,224,0.09); }',

      /* Subtle floor reflection plane inside bottom right of hero card */
      '  .hs-stage-line {',
      '    position: absolute; left: 14px; right: 14px; bottom: 0; height: 1px;',
      '    background: linear-gradient(90deg, rgba(112,43,64,0.06) 0%, rgba(112,43,64,0.22) 65%, rgba(255,255,255,0.45) 100%);',
      '  }',
      '  html[data-theme="dark"] .hs-stage-line {',
      '    background: linear-gradient(90deg, rgba(241,221,224,0.04) 0%, rgba(241,221,224,0.18) 65%, rgba(210,139,150,0.34) 100%);',
      '  }',

      /* Kolom teks & chip spesifikasi di kiri (bersih, kontras tajam, anti-overlap) */
      '  body.has-ps-deck #openPicker .picker-body {',
      '    position: relative; z-index: 4; max-width: 53%; text-align: left; gap: 3px !important;',
      '  }',
      '  body.has-ps-deck #openPicker .picker-label-row { display: none !important; }',
      '  body.has-ps-deck #openPicker #motorName {',
      '    font-size: 16px !important; font-weight: 900 !important; letter-spacing: -0.025em; line-height: 1.12;',
      '    color: #240E16 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker #motorName { color: #F7ECEE !important; }',
      '  body.has-ps-deck #openPicker #motorOtr {',
      '    font-size: 11px !important; font-weight: 700 !important; color: rgba(36,14,22,0.72) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker #motorOtr { color: rgba(241,221,224,0.78) !important; }',
      '  .hs-specs {',
      '    display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; max-width: 100%;',
      '  }',
      '  .hs-chip {',
      '    padding: 2.5px 7px; border-radius: 999px; font-size: 8.5px; font-weight: 800; letter-spacing: 0.02em;',
      '    background: rgba(96,34,52,0.82); color: #FCF2F4;',
      '    border: 0.5px solid rgba(255,245,247,0.34); white-space: nowrap;',
      '  }',
      '  .hs-chip.is-ready { background: rgba(30,126,64,0.88); color: #FFFFFF; border-color: rgba(220,255,230,0.30); }',
      '  .hs-chip.is-indent { background: rgba(180,96,12,0.90); color: #FFFFFF; border-color: rgba(255,235,205,0.34); }',
      '  html[data-theme="dark"] .hs-chip { background: rgba(241,221,224,0.13); color: #F3E3E6; border-color: rgba(241,221,224,0.20); }',
      '  html[data-theme="dark"] .hs-chip.is-ready { background: rgba(48,209,88,0.22); color: #84F5A2; border-color: rgba(48,209,88,0.38); }',
      '  html[data-theme="dark"] .hs-chip.is-indent { background: rgba(255,159,10,0.24); color: #FFD27A; border-color: rgba(255,159,10,0.40); }',

      /* Hint mini di bawah OTR biar penonton tahu bisa ganti unit */
      '  .hs-tap-hint {',
      '    font-size: 9px; font-weight: 700; letter-spacing: 0.01em;',
      '    color: rgba(92,32,50,0.62); margin-top: 2px;',
      '  }',
      '  html[data-theme="dark"] .hs-tap-hint { color: rgba(210,162,172,0.68); }',

      /* Sembunyikan kotak #motorEmoji kecil asli saat mode Hero Portrait */
      '  body.has-ps-deck #openPicker #motorEmoji { display: none !important; }',

      /* Motor 3D Break-Out Layer:
         - Dibatasi di bawah Header (max-height 152px di card 144px, bottom -16px -> aman dari Dynamic Island!)
         - Roda menembus tipis tepi bawah kartu ke atas tepi #resultCard */
      '  .hs-bike-wrap {',
      '    position: absolute; right: 2px; bottom: -16px; width: 174px; height: 150px;',
      '    display: flex; align-items: flex-end; justify-content: flex-end;',
      '    pointer-events: none; z-index: 8;',
      '    transform: translate3d(var(--hs-bx, 0px), var(--hs-by, 0px), 0);',
      '    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);',
      '    will-change: transform;',
      '  }',
      '  .hs-ground-shadow {',
      '    position: absolute; left: 16%; right: 6%; bottom: 4px; height: 16px; border-radius: 50%;',
      '    background: radial-gradient(ellipse at center, rgba(22,8,14,0.46) 0%, rgba(22,8,14,0.16) 52%, transparent 76%);',
      '    pointer-events: none; z-index: 0;',
      '  }',
      '  html[data-theme="dark"] .hs-ground-shadow {',
      '    background: radial-gradient(ellipse at center, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.26) 54%, transparent 78%);',
      '  }',
      '  .hs-bike-img {',
      '    position: relative; z-index: 1;',
      '    max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; display: block;',
      '    filter: drop-shadow(0 8px 12px rgba(20,8,13,0.34));',
      '  }',
      '  .hs-bike-img.is-fallback {',
      '    width: 118px; height: 118px; border-radius: 18px; margin: 0 8px 24px 0; padding: 6px; box-sizing: border-box;',
      '    background: #F6ECEE; border: 1px solid rgba(255,255,255,0.85);',
      '    filter: drop-shadow(0 8px 14px rgba(20,8,13,0.28));',
      '  }',

      /* Rapi & kontras kartu cicilan, slider, dan dealer strip */
      '  body.has-ps-deck #resultCard {',
      '    padding: 13px 15px !important;',
      '    z-index: 4 !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.22), 0 14px 28px -12px rgba(28,10,16,0.45) !important;',
      '  }',
      '  body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(180deg, rgba(255,247,249,0.78) 0%, rgba(232,199,208,0.62) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.76) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(180deg, rgba(96,36,54,0.32) 0%, rgba(34,15,22,0.58) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.16) !important;',
      '  }',
      '  body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(180deg, rgba(255,247,249,0.78) 0%, rgba(232,199,208,0.62) 100%) !important;',
      '    border: 0.75px solid rgba(255,250,252,0.76) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(180deg, rgba(96,36,54,0.32) 0%, rgba(34,15,22,0.58) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.16) !important;',
      '  }',
      '}',

      /* Sembunyikan layer hero portrait saat Landscape atau Desktop */
      '@media not all and (orientation: portrait) and (max-width: 768px) {',
      '  .hs-bg-layer, .hs-specs, .hs-bike-wrap, .hs-tap-hint { display: none !important; }',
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
      bg.innerHTML = '<div class="hs-spotlight"></div><div class="hs-watermark" id="hsWatermark">HONDA</div><div class="hs-stage-line"></div>';
      picker.insertBefore(bg, picker.firstChild);
    }
    var body = picker.querySelector('.picker-body');
    var specs = picker.querySelector('.hs-specs');
    if (body && !specs) {
      specs = document.createElement('div');
      specs.className = 'hs-specs';
      specs.id = 'hsSpecs';
      body.insertBefore(specs, body.firstChild);
    }
    var hint = picker.querySelector('.hs-tap-hint');
    if (body && !hint) {
      hint = document.createElement('div');
      hint.className = 'hs-tap-hint';
      hint.textContent = 'Ketuk untuk ganti tipe ›';
      body.appendChild(hint);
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
      dom.specs.innerHTML = list.map(function (t) {
        var cls = 'hs-chip';
        if (t === 'READY') cls += ' is-ready';
        else if (/INDEN/.test(t)) cls += ' is-indent';
        return '<span class="' + cls + '">' + t + '</span>';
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
    picker.style.setProperty('--hs-by', (-Math.abs(o) * 0.35) + 'px');
    picker.style.setProperty('--hs-wx', (-o * 0.8) + 'px');
    picker.style.setProperty('--hs-px', (o * 1.0) + 'px');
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
      var obs = new MutationObserver(syncHero);
      obs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
    var emojiEl = document.getElementById('motorEmoji');
    if (emojiEl && typeof MutationObserver === 'function') {
      var eObs = new MutationObserver(syncHero);
      eObs.observe(emojiEl, { childList: true, subtree: true });
    }
    // Parallax halus mengikuti geseran DP / Cicilan (tidak menggeser motor ke atas header)
    document.addEventListener('input', function (ev) {
      var t = ev && ev.target;
      if (!t || !t.id) return;
      if (t.id === 'psdDpRange' || t.id === 'psdCicilRange' || t.id === 'dpSlider' || t.id === 'cicilanSlider') {
        var v = Number(t.value || 0);
        var max = Number(t.max || 100) || 100;
        var norm = (v / max) * 2 - 1; // -1..1
        var picker = document.getElementById('openPicker');
        if (picker) {
          picker.style.setProperty('--hs-bx', (norm * -5).toFixed(1) + 'px');
          picker.style.setProperty('--hs-by', (Math.abs(norm) * -1.5).toFixed(1) + 'px');
          picker.style.setProperty('--hs-wx', (norm * 8).toFixed(1) + 'px');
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
