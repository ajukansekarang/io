/* =========================================================
   live-assist.js — VERSI FINAL UTUH (BAGIAN 1 OF 6)
   ========================================================= */
(function () {
  'use strict';

  function isPortraitMobile() {
    return window.innerHeight > window.innerWidth && window.innerWidth <= 768;
  }

  function syncPortraitPlacement() {
    var resultCard = document.querySelector('.result');
    var stack = document.querySelector('.main .stack');
    var headerEl = document.querySelector('.header');
    if (!resultCard) return;

    var actionsRow = document.querySelector('.live-bottom-actions');
    if (actionsRow) {
      if (isPortraitMobile() && stack) {
        if (actionsRow.parentNode !== stack) {
          stack.appendChild(actionsRow);
        }
      } else {
        if (actionsRow.parentNode !== resultCard) {
          resultCard.appendChild(actionsRow);
        }
      }
    }

    if (headerEl) {
      var rightSlot = document.getElementById('honda-header-right-slot');
      if (!rightSlot) {
        rightSlot = document.createElement('div');
        rightSlot.id = 'honda-header-right-slot';
        headerEl.appendChild(rightSlot);
      }
      var themeBtn = headerEl.querySelector('.theme-toggle');
      if (themeBtn && themeBtn.parentNode !== rightSlot) {
        rightSlot.appendChild(themeBtn);
      }

      var candidates = document.querySelectorAll('body > div, #honda-header-right-slot > div');
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        if (!el.id && el.offsetWidth >= 52 && el.offsetWidth <= 125 && el.offsetHeight >= 24 && el.offsetHeight <= 48) {
          if (isPortraitMobile()) {
            if (el.parentNode !== rightSlot) rightSlot.appendChild(el);
            el.style.cssText += ';position:relative !important;top:auto !important;right:auto !important;bottom:auto !important;left:auto !important;margin:0 !important;flex-shrink:0 !important;';
          } else {
            if (el.parentNode !== document.body) document.body.appendChild(el);
            el.style.position = 'fixed';
            el.style.top = '11px';
            el.style.right = '14px';
          }
          break;
        }
      }
    }
  }
  /* === SAMBUNGAN BAGIAN 2 OF 6 === */
  function build() {
    document.querySelectorAll('.live-info-card, .live-result-badges, .live-qr-container, .live-popup-modal, .live-dealer-text').forEach(function (el) {
      el.remove();
    });

    var resultCard = document.querySelector('.result');
    if (!resultCard) return false;

    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = [
        '.cta-bar, #promo-badge { display: none !important; }',

        '.live-result-badges { position: absolute; top: 20px; right: 20px; z-index: 10; pointer-events: none; }',
        '.live-badge { background: #FFF; color: #E60012; font-size: 13px; font-weight: 900; padding: 6px 12px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.2); letter-spacing: 0.05em; text-transform: uppercase; }',
        '[data-theme="dark"] .live-badge { background: #1C1C1E; color: #FF1F32; }',

        '.live-per-day { font-size: 16px; font-weight: 800; color: #FFF !important; text-shadow: 0 2px 4px rgba(0,0,0,0.4); margin-top: 4px; display: block; margin-bottom: 12px; }',

        '.live-info-card { margin-top: 16px; padding: 16px; background: rgba(255,255,255,0.96); border-radius: 16px; color: #1A1A1A; z-index: 5; position: relative; border: 1px solid rgba(0,0,0,0.1); text-align: center; }',
        '[data-theme="dark"] .live-info-card { background: rgba(28,28,30,0.96); color: #FFF; border-color: #333; }',

        '.live-included-title { font-size: 12px; font-weight: 800; color: #6B6B6B; margin-bottom: 8px; text-transform: uppercase; }',
        '[data-theme="dark"] .live-included-title { color: #A0A0A0; }',

        '.live-included-list { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-bottom: 12px; }',
        '.live-included-chip { font-size: 12px; font-weight: 700; background: #E5E5EA; color: #1A1A1A; padding: 4px 10px; border-radius: 6px; white-space: nowrap; }',
        '[data-theme="dark"] .live-included-chip { background: #2C2C2E; color: #FFF; }',

        '.live-syarat { font-size: 12px; font-weight: 700; color: #E60012; background: rgba(230,0,18,0.1); padding: 6px 10px; border-radius: 8px; margin-bottom: 12px; display: inline-block; }',

        '.live-divider { border-top: 1px dashed #CCC; margin: 12px 0; }',
        '[data-theme="dark"] .live-divider { border-top-color: #444; }',

        '.live-dealer-bottom { font-size: 15px; font-weight: 800; color: #1A1A1A; line-height: 1.35; }',
        '[data-theme="dark"] .live-dealer-bottom { color: #FFF; }',
        '.live-dealer-bottom .dealer-badge { display: inline-block; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.6px; color: #E60012; background: rgba(230,0,18,0.1); padding: 3px 8px; border-radius: 999px; margin-bottom: 4px; }',
        '.live-dealer-bottom .name { color: #1A1A1A; font-size: 16px; font-weight: 900; }',
        '[data-theme="dark"] .live-dealer-bottom .name { color: #FFF; }',
        '.live-dealer-bottom .wa-num { display: inline-block; margin-top: 4px; font-size: 15px; font-weight: 900; color: #E60012; background: rgba(230,0,18,0.08); border: 1px solid rgba(230,0,18,0.22); padding: 4px 10px; border-radius: 8px; }',
        '[data-theme="dark"] .live-dealer-bottom .wa-num { color: #FF4D5C; background: rgba(255,31,50,0.14); border-color: rgba(255,77,92,0.35); }',

        '.live-dealer-text { position: absolute; bottom: 80px; left: 0; right: 0; text-align: center; font-size: 14px; font-weight: 900; color: rgba(255,255,255,0.25); text-transform: uppercase; letter-spacing: 2px; pointer-events: none; }',

        '.live-bottom-actions {',
        '  display: flex; gap: 8px; width: 100%; margin-top: 16px; padding-top: 12px;',
        '  border-top: 1px dashed rgba(255,255,255,0.2); position: relative; z-index: 20;',
        '}',
        '.live-btn {',
        '  flex: 1; background: #FFF; color: #E60012; border: 2px solid #E60012;',
        '  border-radius: 12px; padding: 10px 4px; font-size: 12px; font-weight: 800;',
        '  display: flex; align-items: center; justify-content: center; gap: 6px;',
        '  cursor: pointer; transition: transform 0.2s;',
        '}',
        '.live-btn:active { transform: scale(0.95); }',
        '[data-theme="dark"] .live-btn { background: #1C1C1E; color: #FF1F32; border-color: #FF1F32; }',
        /* === SAMBUNGAN BAGIAN 3 OF 6 === */
        '.live-popup-modal { position: fixed; inset: 0; z-index: 2147483645; background: rgba(0,0,0,0.7); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity 0.3s; padding: 20px; }',
        '.live-popup-modal.show { opacity: 1; pointer-events: auto; }',
        '.live-popup-content { background: #FFF; width: 100%; max-width: 400px; border-radius: 20px; padding: 24px; color: #1A1A1A; position: relative; box-shadow: 0 10px 40px rgba(0,0,0,0.3); border: 2px solid #E60012; max-height: 90vh; overflow-y: auto; }',
        '[data-theme="dark"] .live-popup-content { background: #1C1C1E; color: #FFF; border-color: #333; }',
        '.popup-close { position: absolute; top: 12px; right: 12px; width: 30px; height: 30px; border-radius: 50%; background: #F0F0F0; border: none; font-size: 18px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #666; z-index: 10; }',
        '[data-theme="dark"] .popup-close { background: #333; color: #FFF; }',
        '.popup-grid { display: flex; flex-direction: column; gap: 16px; }',
        '.popup-brand { font-size: 14px; font-weight: 800; color: #E60012; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; text-align: center; }',
        '.popup-motor { font-size: 20px; font-weight: 900; margin-bottom: 16px; line-height: 1.2; text-align: center; }',
        '.popup-rows { display: flex; flex-direction: column; }',
        '.popup-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px dashed #DDD; }',
        '[data-theme="dark"] .popup-row { border-bottom-color: #444; }',
        '.popup-row span { font-size: 14px; font-weight: 600; color: #666; }',
        '[data-theme="dark"] .popup-row span { color: #AAA; }',
        '.popup-row strong { font-size: 16px; font-weight: 900; color: #1A1A1A; }',
        '[data-theme="dark"] .popup-row strong { color: #FFF; }',
        '.popup-cicilan { font-size: 32px; font-weight: 900; color: #E60012; text-align: center; margin: 12px 0; padding: 16px; background: #FFF0F0; border-radius: 12px; }',
        '[data-theme="dark"] .popup-cicilan { background: rgba(230,0,18,0.1); color: #FF1F32; }',
        '.popup-syarat-box { text-align: left; margin-top: 8px; background: #F5F5F7; padding: 12px; border-radius: 12px; }',
        '[data-theme="dark"] .popup-syarat-box { background: #2C2C2E; }',
        '.popup-syarat-title { font-size: 12px; font-weight: 800; color: #E60012; margin-bottom: 6px; }',
        '.popup-syarat-list { font-size: 13px; font-weight: 700; line-height: 1.6; color: #1A1A1A; }',
        '[data-theme="dark"] .popup-syarat-list { color: #FFF; }',
        '.popup-wa { margin-top: 12px; font-size: 15px; font-weight: 900; color: #1DA851; background: rgba(29,168,81,0.1); padding: 12px; border-radius: 12px; text-align: center; }',
        '.popup-wa span { display: block; font-size: 11px; font-weight: 700; color: #1DA851; margin-bottom: 4px; text-transform: uppercase; }',

        '@media (orientation: portrait) and (max-width: 768px) {',
        '  #honda-portrait-action-dock { display: none !important; }',
        '  .live-result-badges { top: 9px !important; right: 10px !important; }',
        '  .live-badge { font-size: 8px !important; padding: 2.5px 6px !important; border-radius: 6px !important; }',
        '  .live-per-day { font-size: 11.5px !important; margin-top: 2px !important; margin-bottom: 0 !important; }',
        '  .live-dealer-text { display: none !important; }',
        '  .live-info-card {',
        '    width: 100% !important;',
        '    margin-top: 8px !important;',
        '    padding: 6px 8px !important;',
        '    border-radius: 11px !important;',
        '    display: grid !important;',
        '    grid-template-columns: 1.25fr 0.95fr !important;',
        '    gap: 4px 8px !important;',
        '    align-items: center !important;',
        '    text-align: left !important;',
        '  }',
        '  .live-included-title { display: none !important; }',
        '  .live-included-list {',
        '    grid-column: 1 !important; grid-row: 1 !important;',
        '    display: flex !important; flex-wrap: wrap !important; gap: 3px !important;',
        '    justify-content: flex-start !important; margin: 0 !important;',
        '  }',
        '  .live-included-chip { font-size: 8px !important; padding: 1.5px 5px !important; border-radius: 4px !important; }',
        '  .live-syarat { grid-column: 1 !important; grid-row: 2 !important; font-size: 8px !important; padding: 1.5px 6px !important; margin: 0 !important; justify-self: start !important; border-radius: 5px !important; }',
        '  .live-divider { display: none !important; }',
        '  .live-dealer-bottom {',
        '    grid-column: 2 !important; grid-row: 1 / span 2 !important;',
        '    display: flex !important; flex-direction: column !important; align-items: flex-start !important;',
        '    justify-content: center !important; gap: 1.5px !important;',
        '    padding-left: 8px !important; border-left: 1px dashed rgba(230,0,18,0.28) !important;',
        '  }',
        '  [data-theme="dark"] .live-dealer-bottom { border-left-color: rgba(255,255,255,0.2) !important; }',
        '  .live-dealer-bottom .dealer-badge { font-size: 7.5px !important; padding: 1px 5px !important; margin: 0 !important; }',
        '  .live-dealer-bottom .name { font-size: 11px !important; line-height: 1.15 !important; }',
        '  .live-dealer-bottom .wa-num { font-size: 9.5px !important; padding: 1.5px 5px !important; margin-top: 1px !important; border-radius: 5px !important; }',
        '  .live-bottom-actions {',
        '    grid-column: 1 / -1 !important; grid-row: 5 !important;',
        '    margin-top: 0 !important; padding: 5px !important; border-top: none !important;',
        '    border-radius: 13px !important; background: var(--surface) !important;',
        '    border: 1px solid var(--border-strong) !important;',
        '    box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08) !important; gap: 5px !important;',
        '  }',
        '  .live-bottom-actions .live-btn {',
        '    height: 30px !important; padding: 0 6px !important; border-radius: 9px !important;',
        '    font-size: 10.5px !important; border-width: 1.5px !important;',
        '  }',
        '}',
        /* === SAMBUNGAN BAGIAN 4 OF 6 === */
        '@media (orientation: landscape) {',
        '  body { padding-left: max(14px, env(safe-area-inset-left)) !important; padding-right: max(14px, env(safe-area-inset-right)) !important; }',
        '  .result { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; padding: 14px 36px 12px 36px !important; border-radius: 20px !important; }',
        '  .result > .result-label, .result > .result-value, .result > .live-per-day { text-align: center; width: 100%; }',
        '  .result > .result-meta { justify-content: center; gap: 24px; width: 100%; margin-bottom: 6px; }',
        '  .live-badge { font-size: 9.5px; padding: 3px 7px; top: 12px; right: 28px; }',
        '  .live-per-day { font-size: 12.5px; margin-bottom: 6px; }',
        '  .live-info-card { width: 100%; max-width: 520px; margin-top: 0 !important; padding: 7px 11px !important; display: grid !important; grid-template-columns: 1.2fr 0.95fr !important; gap: 5px 10px !important; align-items: center !important; text-align: left !important; border-radius: 12px !important; margin-bottom: 7px !important; }',
        '  .live-included-title { display: none !important; }',
        '  .live-included-list { display: flex !important; flex-wrap: wrap !important; gap: 4px !important; margin-bottom: 0 !important; justify-content: flex-start !important; grid-column: 1; grid-row: 1; }',
        '  .live-included-chip { font-size: 9.5px !important; padding: 2px 6px !important; border-radius: 5px !important; }',
        '  .live-syarat { font-size: 9.5px !important; padding: 2px 7px !important; margin-bottom: 0 !important; grid-column: 1; grid-row: 2; justify-self: start; border-radius: 6px !important; }',
        '  .live-divider { display: none !important; }',
        '  .live-dealer-bottom { grid-column: 2; grid-row: 1 / span 2; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 2px; padding-left: 10px; border-left: 1px dashed rgba(230,0,18,0.28); }',
        '  [data-theme="dark"] .live-dealer-bottom { border-left-color: rgba(255,255,255,0.2); }',
        '  .live-dealer-bottom .dealer-badge { font-size: 9px !important; padding: 1.5px 6px !important; margin-bottom: 1px !important; }',
        '  .live-dealer-bottom .name { font-size: 12.5px !important; line-height: 1.15 !important; }',
        '  .live-dealer-bottom .wa-num { font-size: 11.5px !important; padding: 2px 7px !important; margin-top: 2px !important; border-radius: 6px !important; }',
        '  .live-dealer-text { display: none; }',
        '  .live-bottom-actions { margin-top: 0 !important; padding-top: 0 !important; border-top: none !important; max-width: 520px; gap: 6px !important; }',
        '  .live-btn { padding: 6px 8px !important; font-size: 10.5px !important; border-radius: 10px !important; }',
        '  .live-popup-content { max-width: 90vw; width: 800px; padding: 20px 24px; max-height: 95vh; overflow: hidden; }',
        '  .popup-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 24px; align-items: center; }',
        '  .popup-left, .popup-right { display: flex; flex-direction: column; justify-content: center; }',
        '  .popup-motor { font-size: 24px; margin-bottom: 8px; text-align: left; }',
        '  .popup-brand { text-align: left; }',
        '  .popup-cicilan { font-size: 36px; padding: 12px; margin: 8px 0; }',
        '  .popup-row { padding: 6px 0; }',
        '  .popup-syarat-box { margin-top: 0; padding: 10px; }',
        '  .popup-wa { margin-top: 10px; padding: 10px; }',
        '}'
      ].join('\n');
      document.head.appendChild(style);
    }

    var badges = document.createElement('div');
    badges.className = 'live-result-badges';
    badges.innerHTML = '<div class="live-badge">🔥 Kuota Terbatas</div>';
    resultCard.prepend(badges);

    var card = document.createElement('div');
    card.className = 'live-info-card';
    card.innerHTML = [
      '<div class="live-included-title">Termasuk Unit:</div>',
      '<div class="live-included-list">',
      '  <span class="live-included-chip">✓ Unit</span>',
      '  <span class="live-included-chip">✓ Helm</span>',
      '  <span class="live-included-chip">✓ Jas Hujan</span>',
      '  <span class="live-included-chip">✓ Toolkit</span>',
      '  <span class="live-included-chip">✓ Cairan Ban</span>',
      '  <span class="live-included-chip">✓ Cover Plat</span>',
      '</div>',
      '<div class="live-syarat">Syarat: Foto KTP &amp; KK</div>',
      '<div class="live-divider"></div>',
      '<div class="live-dealer-bottom">',
      '  <span class="dealer-badge">Dealer Honda Bandung</span>',
      '  <span class="name">Dion</span>',
      '  <span class="wa-num">WA 0851-5507-0692</span>',
      '</div>'
    ].join('\n');
    var meta = resultCard.querySelector('.result-meta');
    if (meta) meta.after(card); else resultCard.appendChild(card);
    /* === SAMBUNGAN BAGIAN 5 OF 6 === */
    var resultVal = document.getElementById('resultValue');
    if (resultVal && !document.querySelector('.live-per-day')) {
      var perDay = document.createElement('div');
      perDay.className = 'live-per-day';
      perDay.id = 'live-per-day';
      resultVal.after(perDay);
    }

    if (!document.querySelector('.live-dealer-text')) {
      var dealerText = document.createElement('div');
      dealerText.className = 'live-dealer-text';
      dealerText.textContent = 'Dealer Honda Bandung';
      resultCard.appendChild(dealerText);
    }

    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) {
      actionsRow = document.createElement('div');
      actionsRow.className = 'live-bottom-actions';
      resultCard.appendChild(actionsRow);
    }

    if (!actionsRow.querySelector('[data-live-rincian="1"]')) {
      var popupBtn = document.createElement('div');
      popupBtn.className = 'live-btn';
      popupBtn.setAttribute('data-live-rincian', '1');
      popupBtn.innerHTML = '📋 Rincian';
      popupBtn.onclick = openPopup;
      actionsRow.prepend(popupBtn);
    }

    var modal = document.createElement('div');
    modal.className = 'live-popup-modal';
    modal.id = 'liveModal';
    modal.innerHTML = [
      '<div class="live-popup-content">',
      '  <button class="popup-close" onclick="document.getElementById(\'liveModal\').classList.remove(\'show\')">✕</button>',
      '  <div class="popup-grid">',
      '    <div class="popup-left">',
      '      <div class="popup-brand">Dealer Honda Bandung</div>',
      '      <div class="popup-motor" id="popup-motor">New BeAT CBS</div>',
      '      <div class="popup-cicilan">',
      '        <div id="popup-cicilan-title" style="font-size:12px;color:#666;margin-bottom:4px;font-weight:700;">CICILAN PER BULAN</div>',
      '        <div id="popup-cicilan-val">Rp 0</div>',
      '      </div>',
      '      <div class="popup-rows">',
      '        <div class="popup-row"><span>Harga OTR</span><strong id="popup-otr">Rp 0</strong></div>',
      '        <div class="popup-row"><span>Uang Muka (DP)</span><strong id="popup-dp">Rp 0</strong></div>',
      '        <div class="popup-row"><span>Tenor</span><strong id="popup-tenor">0 bln</strong></div>',
      '      </div>',
      '    </div>',
      '    <div class="popup-right">',
      '      <div class="popup-syarat-box">',
      '        <div class="popup-syarat-title">KELENGKAPAN:</div>',
      '        <div class="popup-syarat-list" style="margin-bottom:8px;">Unit, Helm, Jas Hujan, Toolkit, Cairan Ban, Cover Plat.</div>',
      '        <div class="popup-syarat-title">SYARAT PENGAJUAN:</div>',
      '        <div class="popup-syarat-list">Foto KTP &amp; Kartu Keluarga (KK)</div>',
      '      </div>',
      '      <div class="popup-wa">',
      '        <span>Klik Link di Bio untuk Chat</span>',
      '        Dion · 0851-5507-0692 · Dealer Honda Bandung',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.remove('show');
    });

    document.body.appendChild(modal);
    syncPortraitPlacement();
    return true;
  }
  /* === SAMBUNGAN BAGIAN 6 OF 6 === */
  function openPopup() {
    var motorEl = document.getElementById('motorName');
    var otrEl = document.getElementById('motorPrice');
    var dpElement = document.getElementById('resultDp');
    var tenorEl = document.getElementById('resultTenor');
    var resultTextEl = document.getElementById('resultValue');
    var modalEl = document.getElementById('liveModal');
    if (!motorEl || !otrEl || !dpElement || !tenorEl || !resultTextEl || !modalEl) return;

    var motor = motorEl.textContent;
    var otr = otrEl.textContent.replace('OTR ', '');
    var dpText = dpElement.innerText || dpElement.textContent;
    var matches = dpText.match(/Rp\s*[\d.]+/g);
    var dp = matches ? matches[matches.length - 1] : dpText;
    var tenor = tenorEl.textContent;
    var resultText = resultTextEl.textContent;
    var isCash = resultText.indexOf('CASH') !== -1;
    var cicilan = resultText.replace('/bln', '').replace(' CASH', '');

    document.getElementById('popup-motor').textContent = motor;
    document.getElementById('popup-otr').textContent = otr;
    document.getElementById('popup-dp').textContent = isCash ? 'TUNAI / CASH' : dp;
    document.getElementById('popup-tenor').textContent = isCash ? '-' : tenor;

    var titleEl = document.getElementById('popup-cicilan-title');
    if (titleEl) titleEl.textContent = isCash ? 'HARGA PEMBELIAN CASH (OTR)' : 'CICILAN PER BULAN';
    document.getElementById('popup-cicilan-val').textContent = cicilan;

    modalEl.classList.add('show');
  }

  if (!build()) {
    var obs = new MutationObserver(function () {
      if (build()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener('resize', syncPortraitPlacement);
  window.addEventListener('orientationchange', function () {
    setTimeout(syncPortraitPlacement, 220);
  });

  setInterval(function () {
    syncPortraitPlacement();
    var resultVal = document.getElementById('resultValue');
    var perDay = document.getElementById('live-per-day');
    if (resultVal && perDay) {
      if (resultVal.textContent.indexOf('CASH') !== -1) {
        perDay.textContent = 'Pembelian Tunai (OTR Bandung)';
        return;
      }
      var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
      if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
    }
  }, 500);
})();
