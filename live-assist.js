/* =========================================================
   live-assist.js — Tombol Aksi iOS, Modal Rincian & Dealer Pill Elegan
   ========================================================= */
(function () {
  'use strict';

  function isPortraitMobile() {
    return window.innerHeight > window.innerWidth && window.innerWidth <= 768;
  }

  function syncLayoutPlacement() {
    var resultCard = document.getElementById('resultCard') || document.querySelector('.result');
    var stack = document.querySelector('.main .stack');
    var headerEl = document.querySelector('.header');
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
  }

  function build() {
    document.querySelectorAll('.live-info-card, .live-ios-dealer-strip, .live-result-badges, .live-qr-container, .live-popup-modal, .live-dealer-text').forEach(function (el) {
      el.remove();
    });

    var resultCard = document.getElementById('resultCard') || document.querySelector('.result');
    if (!resultCard) return false;

    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = [
        '.cta-bar, #promo-badge, .live-result-badges, .live-dealer-text, .live-info-card { display: none !important; }',
        '.live-per-day { font-size: 13px; font-weight: 700; color: rgba(255,255,255,0.92) !important; letter-spacing: -0.01em; margin-top: 4px; display: block; margin-bottom: 2px; }',

        /* iOS Segmented Pill Dock untuk Promo - Rincian - Suara */
        '.live-bottom-actions {',
        '  display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;',
        '  width: 100%; max-width: 520px; margin-top: 14px; padding: 5px;',
        '  border-radius: 16px;',
        '  background: rgba(255, 255, 255, 0.22);',
        '  backdrop-filter: blur(18px) saturate(180%);',
        '  -webkit-backdrop-filter: blur(18px) saturate(180%);',
        '  border: 1px solid rgba(255, 255, 255, 0.34);',
        '  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);',
        '  position: relative; z-index: 20; box-sizing: border-box;',
        '}',
        '.live-btn {',
        '  width: 100%; height: 34px; border: none;',
        '  background: rgba(255, 255, 255, 0.94); color: #1C1C1E;',
        '  border-radius: 11px; padding: 0 8px;',
        '  font-size: 11.5px; font-weight: 700; letter-spacing: -0.01em;',
        '  display: inline-flex; align-items: center; justify-content: center; gap: 5px;',
        '  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08), 0 0 0 0.5px rgba(0, 0, 0, 0.05);',
        '  cursor: pointer; transition: transform 0.18s cubic-bezier(0.34,1.56,0.64,1), background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;',
        '  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
        '}',
        '.live-btn:hover { background: #FFFFFF; box-shadow: 0 3px 10px rgba(0,0,0,0.12); }',
        '.live-btn:active { transform: scale(0.95); }',
        '[data-theme="dark"] .live-btn { background: rgba(44, 44, 46, 0.92); color: #F5F5F7; box-shadow: 0 1px 3px rgba(0,0,0,0.35), 0 0 0 0.5px rgba(255,255,255,0.1); }',

        /* Elegan iOS Dealer & WA Glass Pill */
        '.live-ios-dealer-strip {',
        '  width: 100%; max-width: 520px; margin-top: 8px; padding: 6px 8px 6px 14px;',
        '  border-radius: 999px;',
        '  background: rgba(255, 255, 255, 0.18) !important;',
        '  backdrop-filter: blur(20px) saturate(180%);',
        '  -webkit-backdrop-filter: blur(20px) saturate(180%);',
        '  border: 1px solid rgba(255, 255, 255, 0.32);',
        '  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.10);',
        '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
        '  color: #FFFFFF !important; box-sizing: border-box; position: relative; z-index: 15;',
        '}',
        '.ios-dealer-left { display: inline-flex; align-items: center; gap: 7px; min-width: 0; flex: 1; }',
        '.ios-dealer-dot { width: 7px; height: 7px; border-radius: 50%; background: #34C759; box-shadow: 0 0 0 3px rgba(52,199,89,0.28); flex-shrink: 0; }',
        '.ios-dealer-title { font-size: 11px; font-weight: 700; letter-spacing: -0.01em; color: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.ios-dealer-wa {',
        '  display: inline-flex; align-items: center; gap: 5px;',
        '  font-size: 10.5px; font-weight: 800; letter-spacing: -0.01em;',
        '  padding: 4px 11px; border-radius: 999px;',
        '  background: rgba(255, 255, 255, 0.96); color: #16A34A;',
        '  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);',
        '  text-decoration: none; white-space: nowrap; flex-shrink: 0;',
        '  transition: transform 0.18s ease, background 0.2s ease;',
        '}',
        '.ios-dealer-wa:active { transform: scale(0.95); }',

        /* Modal Rincian */
        '.live-popup-modal { position: fixed; inset: 0; z-index: 2147483646; background: rgba(0,0,0,0.55); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity 0.25s; padding: 20px; }',
        '.live-popup-modal.show { opacity: 1; pointer-events: auto; }',
        '.live-popup-content { background: #FFF; width: 100%; max-width: 400px; border-radius: 24px; padding: 22px; color: #1A1A1A; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.28); border: 1px solid rgba(0,0,0,0.08); max-height: 90vh; overflow-y: auto; }',
        '[data-theme="dark"] .live-popup-content { background: #1C1C1E; color: #FFF; border-color: rgba(255,255,255,0.12); }',
        '.popup-close { position: absolute; top: 14px; right: 14px; width: 30px; height: 30px; border-radius: 50%; background: rgba(120,120,128,0.14); border: none; font-size: 14px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; color: inherit; z-index: 10; }',
        '.popup-grid { display: flex; flex-direction: column; gap: 14px; }',
        '.popup-brand { font-size: 11px; font-weight: 800; color: #E60012; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 3px; text-align: center; }',
        '.popup-motor { font-size: 18px; font-weight: 800; letter-spacing: -0.02em; margin-bottom: 8px; line-height: 1.25; text-align: center; }',
        '.popup-rows { display: flex; flex-direction: column; }',
        '.popup-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 0.5px solid rgba(120,120,128,0.2); }',
        '.popup-row span { font-size: 13px; font-weight: 500; opacity: 0.72; }',
        '.popup-row strong { font-size: 14.5px; font-weight: 800; }',
        '.popup-cicilan { font-size: 28px; font-weight: 900; letter-spacing: -0.03em; color: #E60012; text-align: center; margin: 8px 0; padding: 14px; background: rgba(230,0,18,0.07); border-radius: 16px; }',
        '[data-theme="dark"] .popup-cicilan { background: rgba(230,0,18,0.16); color: #FF453A; }',
        '.popup-syarat-box { text-align: left; background: rgba(120,120,128,0.08); padding: 12px 14px; border-radius: 14px; }',
        '.popup-syarat-title { font-size: 10.5px; font-weight: 800; color: #E60012; letter-spacing: 0.04em; margin-bottom: 3px; }',
        '.popup-syarat-list { font-size: 12.5px; font-weight: 600; line-height: 1.45; }',
        '.popup-wa { margin-top: 10px; font-size: 13px; font-weight: 800; color: #16A34A; background: rgba(22,163,74,0.12); padding: 11px; border-radius: 14px; text-align: center; }',
        '.popup-wa span { display: block; font-size: 10px; font-weight: 700; opacity: 0.8; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.04em; }',

        /* Portrait Mobile Overrides (Dock & Dealer Strip di luar kartu merah) */
        '@media (orientation: portrait) and (max-width: 768px) {',
        '  .live-per-day { font-size: 11.5px !important; margin-top: 3px !important; margin-bottom: 0 !important; }',
        '  .live-bottom-actions {',
        '    grid-column: 1 / -1 !important; grid-row: 5 !important; margin-top: 2px !important;',
        '    padding: 5px !important; border-radius: 15px !important;',
        '    background: rgba(120, 120, 128, 0.11) !important;',
        '    border: 0.5px solid var(--border) !important;',
        '    box-shadow: none !important;',
        '  }',
        '  .live-bottom-actions .live-btn { height: 32px !important; border-radius: 10px !important; font-size: 11px !important; }',
        '  .live-ios-dealer-strip {',
        '    grid-column: 1 / -1 !important; grid-row: 6 !important; margin-top: 0 !important;',
        '    padding: 5px 7px 5px 13px !important;',
        '    background: var(--surface) !important;',
        '    border: 0.5px solid var(--border-strong) !important;',
        '    box-shadow: 0 2px 10px rgba(0,0,0,0.04) !important;',
        '    color: var(--text) !important;',
        '  }',
        '  .live-ios-dealer-strip .ios-dealer-wa {',
        '    background: rgba(22, 163, 74, 0.12) !important;',
        '    color: #16A34A !important;',
        '    box-shadow: none !important;',
        '    border: 0.5px solid rgba(22, 163, 74, 0.25) !important;',
        '  }',
        '  :root[data-theme="dark"] .live-ios-dealer-strip .ios-dealer-wa { color: #30D158 !important; background: rgba(48, 209, 88, 0.16) !important; }',
        '}',

        /* Landscape Compact Overrides */
        '@media (orientation: landscape) and (max-height: 600px) {',
        '  .result { padding: 14px 18px 12px !important; border-radius: 20px !important; justify-content: center !important; }',
        '  .live-per-day { font-size: 11.5px !important; margin-bottom: 2px !important; }',
        '  .live-bottom-actions { margin-top: 10px !important; padding: 4px !important; border-radius: 13px !important; gap: 5px !important; }',
        '  .live-btn { height: 29px !important; padding: 0 6px !important; font-size: 10.5px !important; border-radius: 9px !important; }',
        '  .live-ios-dealer-strip { margin-top: 7px !important; padding: 4px 6px 4px 12px !important; }',
        '  .ios-dealer-title { font-size: 10px !important; }',
        '  .ios-dealer-wa { font-size: 9.5px !important; padding: 3px 9px !important; }',
        '  .live-popup-content { max-width: 90vw; width: 760px; padding: 18px 22px; }',
        '  .popup-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; align-items: center; }',
        '}'
      ].join('
');
      document.head.appendChild(style);
    }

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
      var popupBtn = document.createElement('button');
      popupBtn.type = 'button';
      popupBtn.className = 'live-btn';
      popupBtn.setAttribute('data-live-rincian', '1');
      popupBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg><span>Rincian</span>';
      popupBtn.addEventListener('click', openPopup);
      actionsRow.appendChild(popupBtn);
    }

    var dealerStrip = document.createElement('div');
    dealerStrip.className = 'live-ios-dealer-strip';
    dealerStrip.innerHTML = [
      '<div class="ios-dealer-left">',
      '  <span class="ios-dealer-dot"></span>',
      '  <span class="ios-dealer-title">Honda Bandung · Dion Prayoga</span>',
      '</div>',
      '<a class="ios-dealer-wa" href="https://wa.me/6285155070692" target="_blank" rel="noopener noreferrer">',
      '  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M17.6 6.32A7.85 7.85 0 0 0 12.05 4a7.94 7.94 0 0 0-6.9 11.9L4 20l4.2-1.1a7.9 7.9 0 0 0 3.83.98h.01a7.94 7.94 0 0 0 5.56-13.56ZM12.05 18.5h-.01a6.6 6.6 0 0 1-3.36-.92l-.24-.14-2.5.65.67-2.43-.16-.25a6.58 6.58 0 0 1-1.01-3.51 6.6 6.6 0 0 1 6.6-6.6 6.56 6.56 0 0 1 4.66 1.93 6.6 6.6 0 0 1 1.93 4.68 6.6 6.6 0 0 1-6.6 6.59Z"/></svg>',
      '  <span>0851-5507-0692</span>',
      '</a>'
    ].join('
');
    resultCard.appendChild(dealerStrip);

    var modal = document.createElement('div');
    modal.className = 'live-popup-modal';
    modal.id = 'liveModal';
    modal.innerHTML = [
      '<div class="live-popup-content">',
      '  <button class="popup-close" type="button" onclick="document.getElementById(\'liveModal\').classList.remove(\'show\')">✕</button>',
      '  <div class="popup-grid">',
      '    <div class="popup-left">',
      '      <div class="popup-brand">Dealer Honda Bandung</div>',
      '      <div class="popup-motor" id="popup-motor">New BeAT CBS</div>',
      '      <div class="popup-cicilan">',
      '        <div id="popup-cicilan-title" style="font-size:10.5px;opacity:0.75;margin-bottom:3px;font-weight:700;letter-spacing:0.04em;">CICILAN PER BULAN</div>',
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
      '        <div class="popup-syarat-title">KELENGKAPAN UNIT:</div>',
      '        <div class="popup-syarat-list" style="margin-bottom:8px;">Unit Motor, Helm Standar, Jas Hujan, Toolkit, Cairan Tubeless, Cover Plat.</div>',
      '        <div class="popup-syarat-title">SYARAT PENGAJUAN:</div>',
      '        <div class="popup-syarat-list">Foto KTP &amp; Kartu Keluarga (KK)</div>',
      '      </div>',
      '      <div class="popup-wa">',
      '        <span>Konsultasi &amp; Booking Unit</span>',
      '        Dion · 0851-5507-0692 · Honda Bandung',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('
');

    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.classList.remove('show');
    });

    document.body.appendChild(modal);
    try {
      window.dispatchEvent(new CustomEvent('honda:actions-ready'));
    } catch (e) {}
    syncLayoutPlacement();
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

  window.addEventListener('resize', syncLayoutPlacement);
  window.addEventListener('orientationchange', function () {
    setTimeout(syncLayoutPlacement, 180);
  });

  setInterval(function () {
    syncLayoutPlacement();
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
