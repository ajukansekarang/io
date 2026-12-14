/* =========================================================
   live-assist.js (1/3) — Crisp iOS Dealer Bar & Safe Popups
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
    var mainEl = document.querySelector('.main');
    if (!resultCard) return;

    var actionsRow = document.querySelector('.live-bottom-actions');
    var dealerStrip = document.querySelector('.live-ios-dealer-strip');

    if (isPortraitMobile() && stack) {
      if (actionsRow && actionsRow.parentNode !== stack) stack.appendChild(actionsRow);
      if (dealerStrip && dealerStrip.parentNode !== stack) stack.appendChild(dealerStrip);
    } else {
      if (actionsRow && actionsRow.parentNode !== resultCard) resultCard.appendChild(actionsRow);
      if (dealerStrip && dealerStrip.parentNode !== resultCard) resultCard.appendChild(dealerStrip);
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
    }

    /* Arahkan pop-up komentar & event agar rapi di space kosong atas/bawah saat portrait */
    var allNodes = document.querySelectorAll('body > div, #honda-live-safe-top ~ div, #honda-live-safe-bottom ~ div');
    for (var i = 0; i < allNodes.length; i++) {
      var el = allNodes[i];
      if (!el || !el.style) continue;
      if (
        el.id === 'honda-dynamic-island-host' ||
        el.id === 'liveModal' ||
        el.id === 'honda-live-safe-top' ||
        el.id === 'honda-live-safe-bottom' ||
        el.classList.contains('main') ||
        el.classList.contains('header')
      ) continue;

      var pos = window.getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'absolute') {
        var txt = (el.textContent || '').toLowerCase();
        var isCommentBox = txt.indexOf('komentar') !== -1 || txt.indexOf('chat') !== -1 || txt.indexOf('nanya') !== -1 || txt.indexOf('dp ') !== -1 || txt.indexOf('cicil') !== -1;

        if (isPortraitMobile()) {
          el.classList.add('honda-ios-popup-card');
          if (isCommentBox) {
            var baseBottom = mainEl ? Math.max(12, Math.round((window.innerHeight - mainEl.getBoundingClientRect().bottom) / 2)) : 18;
            el.style.setProperty('top', 'auto', 'important');
            el.style.setProperty('bottom', Math.min(48, Math.max(14, baseBottom)) + 'px', 'important');
            el.style.setProperty('left', '16px', 'important');
            el.style.setProperty('right', '16px', 'important');
            el.style.setProperty('max-width', 'calc(100vw - 32px)', 'important');
          } else {
            var topSafe = headerEl ? Math.max(46, Math.round(headerEl.getBoundingClientRect().top - 42)) : 52;
            el.style.setProperty('top', topSafe + 'px', 'important');
            el.style.setProperty('bottom', 'auto', 'important');
            el.style.setProperty('left', '16px', 'important');
            el.style.setProperty('right', '16px', 'important');
            el.style.setProperty('max-width', 'calc(100vw - 32px)', 'important');
          }
        } else {
          el.classList.add('honda-ios-popup-card');
          el.style.removeProperty('max-width');
        }
      }
    }
  }
  /* === SAMBUNGAN BAGIAN 2 OF 3 === */
  function build() {
    document.querySelectorAll('.live-info-card, .live-ios-dealer-strip, .live-result-badges, .live-qr-container, .live-popup-modal, .live-dealer-text').forEach(function (el) {
      el.remove();
    });

    var resultCard = document.querySelector('.result');
    if (!resultCard) return false;

    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = [
        '.cta-bar, #promo-badge, .live-result-badges, .live-dealer-text { display: none !important; }',
        '.live-per-day { font-size: 15px; font-weight: 800; color: #FFF !important; text-shadow: 0 2px 4px rgba(0,0,0,0.35); margin-top: 3px; display: block; margin-bottom: 10px; }',

        '.live-info-card {',
        '  width: 100%; max-width: 520px; margin-top: 10px; padding: 8px 12px;',
        '  background: rgba(255,255,255,0.96); border-radius: 14px; color: #1A1A1A;',
        '  z-index: 5; position: relative; border: 1px solid rgba(0,0,0,0.08);',
        '  display: flex; flex-direction: column; align-items: center; gap: 6px; box-sizing: border-box;',
        '}',
        '[data-theme="dark"] .live-info-card { background: rgba(28,28,30,0.96); color: #FFF; border-color: #333; }',
        '.live-included-list { display: flex; flex-wrap: wrap; gap: 4px; justify-content: center; }',
        '.live-included-chip { font-size: 10.5px; font-weight: 700; background: #F2F2F7; color: #1C1C1E; padding: 3px 8px; border-radius: 999px; white-space: nowrap; }',
        '[data-theme="dark"] .live-included-chip { background: #2C2C2E; color: #F2F2F7; }',
        '.live-syarat { font-size: 10.5px; font-weight: 800; color: #E60012; background: rgba(230,0,18,0.09); padding: 3px 10px; border-radius: 999px; display: inline-block; }',

        '.live-bottom-actions { display: flex; gap: 8px; width: 100%; max-width: 520px; margin-top: 12px; position: relative; z-index: 20; box-sizing: border-box; }',
        '.live-btn {',
        '  flex: 1; background: #FFF; color: #E60012; border: 1.5px solid rgba(230,0,18,0.35);',
        '  border-radius: 12px; padding: 8px 6px; font-size: 11.5px; font-weight: 800;',
        '  display: flex; align-items: center; justify-content: center; gap: 5px;',
        '  cursor: pointer; transition: transform 0.18s ease;',
        '}',
        '.live-btn:active { transform: scale(0.96); }',
        '[data-theme="dark"] .live-btn { background: #1C1C1E; color: #FF453A; border-color: rgba(255,69,58,0.4); }',

        /* Strip Dealer & WA iOS Kontras Tinggi */
        '.live-ios-dealer-strip {',
        '  width: 100%; max-width: 520px; margin-top: 8px; padding: 6px 8px 6px 12px;',
        '  border-radius: 999px;',
        '  background: rgba(255, 255, 255, 0.95) !important;',
        '  backdrop-filter: blur(18px) saturate(180%);',
        '  -webkit-backdrop-filter: blur(18px) saturate(180%);',
        '  border: 1px solid rgba(15, 23, 42, 0.12);',
        '  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.14);',
        '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
        '  color: #111827 !important; box-sizing: border-box;',
        '}',
        '[data-theme="dark"] .live-ios-dealer-strip {',
        '  background: rgba(28, 28, 32, 0.94) !important;',
        '  border-color: rgba(255, 255, 255, 0.16);',
        '  color: #F9FAFB !important;',
        '}',
        '.ios-dealer-left { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }',
        '.ios-dealer-dot { width: 7px; height: 7px; border-radius: 50%; background: #16A34A; box-shadow: 0 0 6px rgba(22,163,74,0.65); flex-shrink: 0; }',
        '.ios-dealer-title { font-size: 11px; font-weight: 800; letter-spacing: 0.1px; color: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.ios-dealer-wa {',
        '  font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px;',
        '  background: #E60012; color: #FFFFFF; white-space: nowrap; flex-shrink: 0;',
        '  box-shadow: 0 2px 6px rgba(230, 0, 18, 0.25);',
        '}',

        /* Gaya Kartu Pop-up Komentar / Notifikasi iOS */
        '.honda-ios-popup-card {',
        '  border-radius: 16px !important;',
        '  background: rgba(255, 255, 255, 0.92) !important;',
        '  backdrop-filter: blur(18px) saturate(180%) !important;',
        '  -webkit-backdrop-filter: blur(18px) saturate(180%) !important;',
        '  border: 1px solid rgba(15, 23, 42, 0.12) !important;',
        '  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.16) !important;',
        '  color: #111827 !important;',
        '  padding: 8px 12px !important;',
        '}',
        '[data-theme="dark"] .honda-ios-popup-card {',
        '  background: rgba(28, 28, 32, 0.92) !important;',
        '  border-color: rgba(255, 255, 255, 0.16) !important;',
        '  color: #F9FAFB !important;',
        '}',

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
        '  .live-per-day { font-size: 11.5px !important; margin-top: 2px !important; margin-bottom: 0 !important; }',
        '  .live-info-card { margin-top: 8px !important; padding: 6px 8px !important; border-radius: 11px !important; gap: 4px !important; }',
        '  .live-included-chip { font-size: 8.5px !important; padding: 2px 6px !important; }',
        '  .live-syarat { font-size: 8.5px !important; padding: 2px 8px !important; }',
        '  .live-bottom-actions {',
        '    grid-column: 1 / -1 !important; grid-row: 5 !important;',
        '    margin-top: 0 !important; padding: 5px !important;',
        '    border-radius: 13px !important; background: var(--surface) !important;',
        '    border: 1px solid var(--border-strong) !important;',
        '    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06) !important; gap: 5px !important;',
        '  }',
        '  .live-bottom-actions .live-btn { height: 29px !important; padding: 0 6px !important; border-radius: 9px !important; font-size: 10.5px !important; }',
        '  .live-ios-dealer-strip {',
        '    grid-column: 1 / -1 !important; grid-row: 6 !important;',
        '    margin-top: 0 !important; padding: 5px 8px 5px 12px !important;',
        '  }',
        '  .ios-dealer-title { font-size: 10.5px !important; }',
        '  .ios-dealer-wa { font-size: 10px !important; padding: 3px 9px !important; }',
        '}',

        '@media (orientation: landscape) {',
        '  body { padding-left: max(14px, env(safe-area-inset-left)) !important; padding-right: max(14px, env(safe-area-inset-right)) !important; }',
        '  .result { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; padding: 12px 32px 10px 32px !important; border-radius: 20px !important; }',
        '  .result > .result-label, .result > .result-value, .result > .live-per-day { text-align: center; width: 100%; }',
        '  .result > .result-meta { justify-content: center; gap: 24px; width: 100%; margin-bottom: 5px; }',
        '  .live-per-day { font-size: 12px; margin-bottom: 5px; }',
        '  .live-info-card { margin-top: 0 !important; padding: 6px 10px !important; border-radius: 12px !important; gap: 4px !important; margin-bottom: 6px !important; }',
        '  .live-included-chip { font-size: 9px !important; padding: 2px 6px !important; }',
        '  .live-syarat { font-size: 9px !important; padding: 2px 8px !important; }',
        '  .live-bottom-actions { margin-top: 0 !important; gap: 6px !important; }',
        '  .live-btn { padding: 5px 8px !important; font-size: 10px !important; border-radius: 10px !important; }',
        '  .live-ios-dealer-strip { margin-top: 6px !important; padding: 4px 6px 4px 11px !important; }',
        '  .ios-dealer-title { font-size: 10.5px !important; }',
        '  .ios-dealer-wa { font-size: 10px !important; padding: 2.5px 9px !important; }',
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
    /* === SAMBUNGAN BAGIAN 3 OF 3 === */
    var card = document.createElement('div');
    card.className = 'live-info-card';
    card.innerHTML = [
      '<div class="live-included-list">',
      '  <span class="live-included-chip">✓ Unit</span>',
      '  <span class="live-included-chip">✓ Helm</span>',
      '  <span class="live-included-chip">✓ Jas Hujan</span>',
      '  <span class="live-included-chip">✓ Toolkit</span>',
      '  <span class="live-included-chip">✓ Cairan Ban</span>',
      '  <span class="live-included-chip">✓ Cover Plat</span>',
      '</div>',
      '<div class="live-syarat">Syarat: Foto KTP &amp; KK</div>'
    ].join('\n');
    var meta = resultCard.querySelector('.result-meta');
    if (meta) meta.after(card); else resultCard.appendChild(card);

    var resultVal = document.getElementById('resultValue');
    if (resultVal && !document.querySelector('.live-per-day')) {
      var perDay = document.createElement('div');
      perDay.className = 'live-per-day';
      perDay.id = 'live-per-day';
      resultVal.after(perDay);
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

    var dealerStrip = document.createElement('div');
    dealerStrip.className = 'live-ios-dealer-strip';
    dealerStrip.innerHTML = [
      '<div class="ios-dealer-left">',
      '  <span class="ios-dealer-dot"></span>',
      '  <span class="ios-dealer-title">Dealer Honda Bandung · Dion</span>',
      '</div>',
      '<span class="ios-dealer-wa">WA 0851-5507-0692</span>'
    ].join('\n');
    resultCard.appendChild(dealerStrip);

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
