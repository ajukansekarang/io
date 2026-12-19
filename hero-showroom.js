/* =========================================================
   hero-showroom.js — 3D Break-Out Parallax Showroom (v130)
   Light: Satin Dusty Rose | Dark: Royal Wine Cinema
   Tidak mengubah ID/klik/state kalkulasi simulasi utama.
   ========================================================= */
(function () {
  'use strict';

  var STYLE_ID = 'honda-hero-showroom-css';
  var HERO_VER = '130';

  // Cut-out PNG transparan untuk 5 lini motor terpopuler (overflow break-out bersih!)
  var HERO_CUTOUTS = [
    { rx: /pcx\s*160/i, src: 'hero-pcx-160.png?v=' + HERO_VER },
    { rx: /stylo\s*160/i, src: 'hero-stylo-160.png?v=' + HERO_VER },
    { rx: /vario\s*125/i, src: 'hero-vario-125.png?v=' + HERO_VER },
    { rx: /scoopy/i, src: 'hero-scoopy-ps.png?v=' + HERO_VER },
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
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '/* === HERO SHOWROOM 3D BREAK-OUT PARALLAX (v130) === */',
      /* Satin Dusty Rose Light Mode (moody luxury, tidak silau saat Live) */
      'html:has(body.has-ps-deck), body.has-ps-deck {',
      '  background-color: #C99DA6 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 75% 45% at 15% 10%, rgba(255,235,238,0.45) 0%, transparent 60%),',
      '    radial-gradient(ellipse 65% 48% at 88% 22%, rgba(112,43,64,0.34) 0%, transparent 58%),',
      '    radial-gradient(ellipse 70% 42% at 24% 68%, rgba(166,76,97,0.28) 0%, transparent 62%),',
      '    linear-gradient(155deg, #DFC1C7 0%, #BD8E99 52%, #8E5B68 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',
      /* Royal Wine Cinema Dark Mode */
      'html[data-theme="dark"]:has(body.has-ps-deck), html[data-theme="dark"] body.has-ps-deck {',
      '  background-color: #1D1015 !important;',
      '  background-image:',
      '    radial-gradient(ellipse 70% 40% at 16% 8%, rgba(210,139,150,0.28) 0%, transparent 58%),',
      '    radial-gradient(ellipse 64% 46% at 86% 20%, rgba(112,43,64,0.48) 0%, transparent 60%),',
      '    radial-gradient(ellipse 68% 42% at 20% 70%, rgba(66,27,41,0.72) 0%, transparent 62%),',
      '    linear-gradient(155deg, #2D131D 0%, #1D1015 52%, #11070B 100%) !important;',
      '  background-attachment: fixed !important;',
      '}',

      /* Pastikan wadah stack boleh overflow di Portrait agar motor 3D bisa keluar bingkai! */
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
      '  body.has-ps-deck .header {',
      '    background: linear-gradient(160deg, rgba(255,244,246,0.52) 0%, rgba(215,175,184,0.34) 100%) !important;',
      '    border: 0.75px solid rgba(255,245,247,0.55) !important;',
      '    box-shadow: inset 0 1px 0 rgba(255,255,255,0.65), 0 8px 20px -10px rgba(43,18,27,0.28) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .header {',
      '    background: linear-gradient(160deg, rgba(112,43,64,0.40) 0%, rgba(42,20,28,0.58) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.20) !important;',
      '  }',

      /* Hero Showroom Card (#openPicker) */
      '  body.has-ps-deck #openPicker {',
      '    position: relative !important;',
      '    overflow: visible !important;',
      '    min-height: 126px !important;',
      '    padding: 12px 14px !important;',
      '    border-radius: 22px !important;',
      '    display: flex !important;',
      '    align-items: flex-end !important;',
      '    justify-content: space-between !important;',
      '    background: linear-gradient(145deg, rgba(255,244,246,0.62) 0%, rgba(220,178,187,0.44) 55%, rgba(182,126,140,0.38) 100%) !important;',
      '    border: 0.75px solid rgba(255,245,247,0.68) !important;',
      '    box-shadow: inset 0 1.5px 1px rgba(255,255,255,0.72), inset 0 -2px 8px rgba(66,27,41,0.12), 0 14px 30px -12px rgba(43,18,27,0.30) !important;',
      '    z-index: 6 !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker {',
      '    background: linear-gradient(145deg, rgba(112,43,64,0.50) 0%, rgba(66,27,41,0.62) 55%, rgba(29,16,21,0.78) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.24) !important;',
      '    box-shadow: inset 0 1.5px 1px rgba(241,221,224,0.28), inset 0 -2px 10px rgba(0,0,0,0.45), 0 16px 34px -10px rgba(0,0,0,0.55) !important;',
      '  }',

      /* Watermark raksasa dinamis & spotlight diagonal (layer belakang, terkunci di dalam kartu) */
      '  .hs-bg-layer {',
      '    position: absolute; inset: 0; border-radius: 22px; overflow: hidden; pointer-events: none; z-index: 0;',
      '  }',
      '  .hs-spotlight {',
      '    position: absolute; top: -35%; right: -10%; width: 72%; height: 155%;',
      '    background: radial-gradient(ellipse at 55% 45%, rgba(255,240,243,0.48) 0%, transparent 66%);',
      '    transform: rotate(-16deg) translate3d(var(--hs-px, 0px), var(--hs-py, 0px), 0);',
      '    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-spotlight {',
      '    background: radial-gradient(ellipse at 55% 45%, rgba(210,139,150,0.34) 0%, transparent 65%);',
      '  }',
      '  .hs-watermark {',
      '    position: absolute; top: 8px; left: 12px; right: 12px;',
      '    font-size: 46px; font-weight: 900; letter-spacing: -0.04em; line-height: 0.9;',
      '    color: rgba(112,43,64,0.18); white-space: nowrap; overflow: hidden;',
      '    transform: translate3d(var(--hs-wx, 0px), 0, 0);',
      '    transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);',
      '  }',
      '  html[data-theme="dark"] .hs-watermark { color: rgba(241,221,224,0.14); }',

      /* Kolom teks & chip spesifikasi di kiri */
      '  body.has-ps-deck #openPicker .picker-body {',
      '    position: relative; z-index: 3; max-width: 56%; text-align: left; gap: 3px !important;',
      '  }',
      '  body.has-ps-deck #openPicker .picker-label-row { display: none !important; }',
      '  body.has-ps-deck #openPicker #motorName {',
      '    font-size: 15.5px !important; font-weight: 900 !important; letter-spacing: -0.02em; line-height: 1.12;',
      '    color: #2B121B !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker #motorName { color: #F1DDE0 !important; }',
      '  body.has-ps-deck #openPicker #motorOtr {',
      '    font-size: 11px !important; font-weight: 700 !important; color: rgba(43,18,27,0.72) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck #openPicker #motorOtr { color: rgba(241,221,224,0.76) !important; }',
      '  .hs-specs {',
      '    display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 5px; max-width: 100%;',
      '  }',
      '  .hs-chip {',
      '    padding: 2px 7px; border-radius: 999px; font-size: 8.5px; font-weight: 800; letter-spacing: 0.02em;',
      '    background: rgba(112,43,64,0.72); color: #F9EBEE;',
      '    border: 0.5px solid rgba(255,240,243,0.34); white-space: nowrap;',
      '  }',
      '  .hs-chip.is-ready { background: rgba(40,140,72,0.78); color: #FFFFFF; }',
      '  .hs-chip.is-indent { background: rgba(196,108,16,0.84); color: #FFFFFF; }',
      '  html[data-theme="dark"] .hs-chip { background: rgba(241,221,224,0.14); color: #F1DDE0; border-color: rgba(241,221,224,0.22); }',
      '  html[data-theme="dark"] .hs-chip.is-ready { background: rgba(48,209,88,0.24); color: #7CF29B; border-color: rgba(48,209,88,0.38); }',
      '  html[data-theme="dark"] .hs-chip.is-indent { background: rgba(255,159,10,0.26); color: #FFD070; border-color: rgba(255,159,10,0.40); }',

      /* Sembunyikan kotak #motorEmoji kecil asli saat mode Hero Showroom Portrait (tetap ada di DOM agar updateUI aman) */
      '  body.has-ps-deck #openPicker #motorEmoji { display: none !important; }',

      /* Motor 3D Break-Out Layer (menembus tepi atas-kanan kartu!) */
      '  .hs-bike-wrap {',
      '    position: absolute; right: -10px; bottom: -16px; width: 158px; height: 158px;',
      '    display: flex; align-items: flex-end; justify-content: flex-end;',
      '    pointer-events: none; z-index: 8;',
      '    transform: translate3d(var(--hs-bx, 0px), var(--hs-by, 0px), 0);',
      '    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);',
      '    will-change: transform;',
      '  }',
      '  .hs-bike-img {',
      '    max-width: 100%; max-height: 100%; object-fit: contain; display: block;',
      '    filter: drop-shadow(0 12px 16px rgba(29,16,21,0.48));',
      '  }',
      '  .hs-bike-img.is-fallback {',
      '    width: 122px; height: 122px; border-radius: 18px; margin: 0 12px 20px 0;',
      '    background: linear-gradient(145deg, rgba(241,221,224,0.88), rgba(210,139,150,0.52));',
      '    mix-blend-mode: multiply; filter: contrast(1.04) saturate(1.05);',
      '  }',

      /* Rampingkan kartu cicilan sedikit agar angka tetap tajam & motor menonjol */
      '  body.has-ps-deck #resultCard {',
      '    padding: 12px 15px !important;',
      '    z-index: 4 !important;',
      '  }',
      '  body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(180deg, rgba(255,244,246,0.54) 0%, rgba(220,178,187,0.36) 100%) !important;',
      '    border: 0.75px solid rgba(255,245,247,0.58) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .stack > .card.d2 {',
      '    background: linear-gradient(180deg, rgba(112,43,64,0.30) 0%, rgba(42,20,28,0.48) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.18) !important;',
      '  }',
      '  body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(180deg, rgba(255,244,246,0.54) 0%, rgba(220,178,187,0.36) 100%) !important;',
      '    border: 0.75px solid rgba(255,245,247,0.58) !important;',
      '  }',
      '  html[data-theme="dark"] body.has-ps-deck .live-ios-dealer-strip {',
      '    background: linear-gradient(180deg, rgba(112,43,64,0.30) 0%, rgba(42,20,28,0.48) 100%) !important;',
      '    border: 0.75px solid rgba(241,221,224,0.18) !important;',
      '  }',
      '}',

      /* Sembunyikan layer hero portrait saat Landscape atau Desktop */
      '@media not all and (orientation: portrait) and (max-width: 768px) {',
      '  .hs-bg-layer, .hs-specs, .hs-bike-wrap { display: none !important; }',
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
    var body = picker.querySelector('.picker-body');
    var specs = picker.querySelector('.hs-specs');
    if (body && !specs) {
      specs = document.createElement('div');
      specs.className = 'hs-specs';
      specs.id = 'hsSpecs';
      body.insertBefore(specs, body.firstChild);
    }
    var bikeWrap = picker.querySelector('.hs-bike-wrap');
    if (!bikeWrap) {
      bikeWrap = document.createElement('div');
      bikeWrap.className = 'hs-bike-wrap';
      bikeWrap.innerHTML = '<img class="hs-bike-img" id="hsBikeImg" alt="Honda">';
      picker.appendChild(bikeWrap);
    }
    return { picker: picker, wm: document.getElementById('hsWatermark'), specs: document.getElementById('hsSpecs'), img: document.getElementById('hsBikeImg') };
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
    picker.style.setProperty('--hs-by', (-Math.abs(o) * 0.6) + 'px');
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
      var obs = new MutationObserver(syncHero);
      obs.observe(nameEl, { childList: true, characterData: true, subtree: true });
    }
    var emojiEl = document.getElementById('motorEmoji');
    if (emojiEl && typeof MutationObserver === 'function') {
      var eObs = new MutationObserver(syncHero);
      eObs.observe(emojiEl, { childList: true, subtree: true });
    }
    // Parallax halus mengikuti geseran DP / Cicilan
    document.addEventListener('input', function (ev) {
      var t = ev && ev.target;
      if (!t || !t.id) return;
      if (t.id === 'psdDpRange' || t.id === 'psdCicilRange' || t.id === 'dpSlider' || t.id === 'cicilanSlider') {
        var v = Number(t.value || 0);
        var max = Number(t.max || 100) || 100;
        var norm = (v / max) * 2 - 1; // -1..1
        var picker = document.getElementById('openPicker');
        if (picker) {
          picker.style.setProperty('--hs-bx', (norm * -6).toFixed(1) + 'px');
          picker.style.setProperty('--hs-by', (Math.abs(norm) * -3).toFixed(1) + 'px');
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
