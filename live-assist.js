/* =========================================================
   live-assist.js — Tombol Aksi iOS, Modal Rincian & Dealer Strip Elegan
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

    var isLandscapeDual = window.matchMedia && window.matchMedia('(orientation: landscape) and (max-height: 600px)').matches;
    if ((isPortraitMobile() || isLandscapeDual || document.body.classList.contains('has-ps-deck') || document.body.classList.contains('has-ps-landscape')) && stack) {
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

        '.live-per-day {',
        '  font-size: 13px; font-weight: 700; color: rgba(255,255,255,0.92) !important;',
        '  background: rgba(0,0,0,0.16); padding: 3px 11px; border-radius: 999px;',
        '  margin-top: 6px; display: inline-block; margin-bottom: 4px;',
        '  letter-spacing: -0.01em; backdrop-filter: blur(6px);',
        '}',

        /* iOS Segmented / Pill Action Bar */
        '.live-bottom-actions {',
        '  display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;',
        '  width: 100%; max-width: 520px; margin-top: 12px; padding: 4px;',
        '  border-radius: 14px;',
        '  background: rgba(255, 255, 255, 0.18);',
        '  backdrop-filter: blur(16px) saturate(180%); -webkit-backdrop-filter: blur(16px) saturate(180%);',
        '  border: 0.5px solid rgba(255, 255, 255, 0.28);',
        '  position: relative; z-index: 20; box-sizing: border-box;',
        '}',
        '.live-btn {',
        '  width: 100%; height: 34px;',
        '  background: rgba(255, 255, 255, 0.96); color: #1C1C1E;',
        '  border: none; border-radius: 10px;',
        '  padding: 0 8px; font-size: 11.5px; font-weight: 700; letter-spacing: -0.015em;',
        '  display: inline-flex; align-items: center; justify-content: center; gap: 5px;',
        '  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.10), 0 0.5px 1px rgba(0, 0, 0, 0.08);',
        '  cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
        '  transition: transform 0.18s cubic-bezier(.34,1.56,.64,1), background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;',
        '}',
        '.live-btn svg { width: 14px; height: 14px; flex-shrink: 0; stroke-width: 2.2; }',
        '.live-btn:active { transform: scale(0.95); }',
        '[data-theme="dark"] .live-btn { background: rgba(44, 44, 46, 0.95); color: #F2F2F7; box-shadow: 0 2px 8px rgba(0,0,0,0.35); }',

        /* Elegan iOS Dealer & WA Pill Strip */
        '.live-ios-dealer-strip {',
        '  width: 100%; max-width: 520px; margin-top: 8px; padding: 6px 8px 6px 12px;',
        '  border-radius: 14px;',
        '  background: rgba(255, 255, 255, 0.94) !important;',
        '  backdrop-filter: blur(20px) saturate(180%); -webkit-backdrop-filter: blur(20px) saturate(180%);',
        '  border: 0.5px solid rgba(0, 0, 0, 0.08);',
        '  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);',
        '  display: flex; align-items: center; justify-content: space-between; gap: 8px;',
        '  color: #1C1C1E !important; box-sizing: border-box;',
        '}',
        '[data-theme="dark"] .live-ios-dealer-strip {',
        '  background: rgba(28, 28, 30, 0.92) !important;',
        '  border-color: rgba(255, 255, 255, 0.12);',
        '  color: #F2F2F7 !important;',
        '}',
        '.ios-dealer-left { display: flex; align-items: center; gap: 8px; min-width: 0; }',
        '.ios-dealer-badge-icon {',
        '  width: 24px; height: 24px; border-radius: 7px; flex-shrink: 0;',
        '  background: linear-gradient(145deg, #4A1120 0%, #4A1120 100%); color: #FFFFFF; box-shadow: inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 6px rgba(20,20,22,0.28);',
        '  display: grid; place-items: center; font-size: 11px; font-weight: 900;',
        '}',
        '[data-theme="dark"] .ios-dealer-badge-icon { background: linear-gradient(145deg, #4A1120 0%, #2E0913 100%); color: #F4F4F6; }',
        '.ios-dealer-info { display: flex; flex-direction: column; min-width: 0; text-align: left; }',
        '.ios-dealer-title { font-size: 11px; font-weight: 800; letter-spacing: -0.015em; color: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }',
        '.ios-dealer-sub { font-size: 9.5px; font-weight: 600; color: #6E6E73; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.2; }',
        '[data-theme="dark"] .ios-dealer-sub { color: #98989D; }',
        '.ios-dealer-wa {',
        '  display: inline-flex; align-items: center; gap: 5px;',
        '  font-size: 10.5px; font-weight: 700; letter-spacing: -0.01em;',
        '  padding: 5px 10px; border-radius: 999px;',
        '  background: rgba(52, 199, 89, 0.14); color: #1B8A38;',
        '  border: 0.5px solid rgba(52, 199, 89, 0.28);',
        '  white-space: nowrap; flex-shrink: 0; cursor: pointer;',
        '  transition: transform 0.16s ease, background 0.16s ease;',
        '}',
        '.ios-dealer-wa:active { transform: scale(0.95); }',
        '[data-theme="dark"] .ios-dealer-wa { background: rgba(48, 209, 88, 0.18); color: #30D158; border-color: rgba(48, 209, 88, 0.30); }',
        '.ios-dealer-dot { width: 6px; height: 6px; border-radius: 50%; background: #34C759; box-shadow: 0 0 6px rgba(52,199,89,0.75); flex-shrink: 0; }',

        /* Modal Rincian (Kelengkapan & Syarat tetap aman di dalam Rincian) */
        '.live-popup-modal { position: fixed; inset: 0; z-index: 2147483646; background: rgba(0,0,0,0.65); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity 0.25s ease; padding: 20px; }',
        '.live-popup-modal.show { opacity: 1; pointer-events: auto; }',
        '.live-popup-content { background: #FFF; width: 100%; max-width: 400px; border-radius: 22px; padding: 22px; color: #1A1A1A; position: relative; box-shadow: 0 16px 48px rgba(0,0,0,0.28); border: 0.5px solid rgba(0,0,0,0.1); max-height: 90vh; overflow-y: auto; transform: scale(0.92) translateY(16px); transition: transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1); }',
        '.live-popup-modal.show .live-popup-content { transform: scale(1) translateY(0); }',
        '@keyframes hPopupRowIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }',
        '.live-popup-modal.show .popup-row, .live-popup-modal.show .popup-syarat-box, .live-popup-modal.show .popup-wa { animation: hPopupRowIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) both; }',
        '[data-theme="dark"] .live-popup-content { background: #1C1C1E; color: #FFF; border-color: rgba(255,255,255,0.12); }',
        '.popup-close { position: absolute; top: 14px; right: 14px; width: 30px; height: 30px; border-radius: 50%; background: rgba(120,120,128,0.16); border: none; font-size: 15px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; color: inherit; z-index: 10; }',
        '.popup-grid { display: flex; flex-direction: column; gap: 14px; }',
        '.popup-brand { font-size: 11px; font-weight: 800; color: #4A1120; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px; text-align: center; }',
        '.popup-motor { font-size: 19px; font-weight: 900; margin-bottom: 10px; line-height: 1.2; text-align: center; letter-spacing: -0.02em; }',
        '.popup-rows { display: flex; flex-direction: column; }',
        '.popup-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 0.5px solid rgba(120,120,128,0.2); }',
        '.popup-row span { font-size: 13px; font-weight: 600; color: #6E6E73; }',
        '[data-theme="dark"] .popup-row span { color: #98989D; }',
        '.popup-row strong { font-size: 14.5px; font-weight: 800; }',
        '.popup-cicilan { font-size: 28px; font-weight: 900; color: #4A1120; text-align: center; margin: 10px 0; padding: 12px; background: rgba(17,17,19,0.06); border: 0.75px solid rgba(0,0,0,0.08); border-radius: 14px; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }',
        '[data-theme="dark"] .popup-cicilan { background: rgba(74,17,32,0.22); color: #F4F4F6; }',
        '.popup-syarat-box { text-align: left; background: #F5F5F7; padding: 12px 14px; border-radius: 14px; }',
        '[data-theme="dark"] .popup-syarat-box { background: #2C2C2E; }',
        '.popup-syarat-title { font-size: 11px; font-weight: 800; color: #4A1120; margin-bottom: 4px; letter-spacing: 0.04em; }',
        '.popup-syarat-list { font-size: 12.5px; font-weight: 600; line-height: 1.5; }',
        '.popup-wa { margin-top: 10px; font-size: 13.5px; font-weight: 800; color: #1B8A38; background: rgba(52,199,89,0.12); padding: 11px; border-radius: 14px; text-align: center; }',
        '.popup-wa span { display: block; font-size: 10px; font-weight: 700; margin-bottom: 2px; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.85; }',

        /* Portrait Mobile Overrides */
        '@media (orientation: portrait) and (max-width: 768px) {',
        '  .live-popup-modal { align-items: flex-start !important; padding: calc(clamp(52px, 7.6dvh, 74px) + env(safe-area-inset-top)) 12px 12px !important; }',
        '  .live-popup-content { max-width: 100% !important; width: 100% !important; max-height: 62dvh !important; padding: 14px 16px !important; border-radius: 18px !important; }',
        '  .popup-grid { gap: 8px !important; }',
        '  .popup-brand { font-size: 9.5px !important; margin-bottom: 2px !important; }',
        '  .popup-motor { font-size: 16px !important; margin-bottom: 6px !important; }',
        '  .popup-cicilan { font-size: 24px !important; margin: 5px 0 !important; padding: 8px 10px !important; border-radius: 12px !important; }',
        '  .popup-row { padding: 5px 0 !important; }',
        '  .popup-row span { font-size: 11.5px !important; }',
        '  .popup-row strong { font-size: 13px !important; }',
        '  .popup-syarat-box { padding: 9px 11px !important; border-radius: 12px !important; }',
        '  .popup-syarat-list { font-size: 11.5px !important; line-height: 1.4 !important; }',
        '  .popup-wa { margin-top: 7px !important; padding: 8px !important; border-radius: 12px !important; font-size: 12.5px !important; }',
        '  .popup-close { top: 10px !important; right: 10px !important; width: 26px !important; height: 26px !important; font-size: 13px !important; }',
        '  #honda-portrait-action-dock { display: none !important; }',
        '  .live-per-day { font-size: 10px !important; padding: 1px 9px !important; margin-top: 3px !important; margin-bottom: 0 !important; }',
        '  .live-bottom-actions {',
        '    grid-column: 1 / -1 !important; grid-row: 5 !important;',
        '    margin-top: 1px !important; padding: 3px !important; border-radius: 11px !important;',
        '    background: rgba(120, 120, 128, 0.12) !important; border: 0.5px solid var(--border) !important; gap: 4px !important;',
        '  }',
        '  .live-bottom-actions .live-btn { height: 28px !important; padding: 0 5px !important; border-radius: 8.5px !important; font-size: 10.5px !important; }',
        '  .live-ios-dealer-strip {',
        '    grid-column: 1 / -1 !important; grid-row: 6 !important;',
        '    margin-top: 0 !important; padding: 4px 7px 4px 9px !important; border-radius: 11px !important;',
        '  }',
        '}',

        /* Landscape Compact Overrides */
        '@media (orientation: landscape) and (max-height: 600px) {',
        '  .result { padding: 16px 16px 16px !important; border-radius: 18px !important; justify-content: center !important; }',
        '  .live-per-day { font-size: 11px !important; padding: 2px 9px !important; margin-top: 4px !important; margin-bottom: 6px !important; }',
        '  .live-bottom-actions { margin-top: 6px !important; padding: 3px !important; border-radius: 12px !important; gap: 5px !important; }',
        '  .live-btn { height: 30px !important; padding: 0 6px !important; font-size: 10.5px !important; border-radius: 9px !important; }',
        '  .live-ios-dealer-strip { margin-top: 6px !important; padding: 4px 7px 4px 10px !important; border-radius: 12px !important; }',
        '  .ios-dealer-badge-icon { width: 20px !important; height: 20px !important; font-size: 10px !important; border-radius: 6px !important; }',
        '  .ios-dealer-title { font-size: 10px !important; }',
        '  .ios-dealer-sub { display: none !important; }',
        '  .ios-dealer-wa { font-size: 9.5px !important; padding: 3px 8px !important; }',
        '  .live-popup-modal { align-items: center !important; padding: 10px 16px !important; }',
        '  .live-popup-content { max-width: min(92vw, 760px) !important; width: 100% !important; max-height: calc(100dvh - 20px) !important; padding: 14px 18px !important; border-radius: 18px !important; }',
        '  .popup-grid { display: grid !important; grid-template-columns: 1.15fr 0.85fr !important; gap: 16px !important; align-items: center !important; }',
        '  .popup-brand { font-size: 9.5px !important; margin-bottom: 2px !important; }',
        '  .popup-motor { font-size: 16.5px !important; margin-bottom: 6px !important; }',
        '  .popup-cicilan { font-size: 24px !important; margin: 5px 0 !important; padding: 8px 10px !important; border-radius: 12px !important; }',
        '  .popup-row { padding: 5px 0 !important; }',
        '  .popup-row span { font-size: 11.5px !important; }',
        '  .popup-row strong { font-size: 13px !important; }',
        '  .popup-syarat-box { padding: 10px 12px !important; border-radius: 12px !important; }',
        '  .popup-wa { margin-top: 8px !important; padding: 9px !important; border-radius: 12px !important; font-size: 12.5px !important; }',
        '  .popup-right { padding-top: 26px !important; }',
        '  .popup-close { top: 10px !important; right: 10px !important; width: 26px !important; height: 26px !important; font-size: 13px !important; }',
        '}'
      ].join('\n');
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
      popupBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg><span>Rincian</span>';
      popupBtn.addEventListener('click', openPopup);
      actionsRow.appendChild(popupBtn);
    }

    var dealerStrip = document.createElement('div');
    dealerStrip.className = 'live-ios-dealer-strip';
    dealerStrip.innerHTML = [
      '<div class="ios-dealer-left">',
      '  <div class="ios-dealer-badge-icon"><img src="logo-honda-wing.png?v=212" alt="Honda" style="width:15px;height:auto;display:block;"></div>',
      '  <div class="ios-dealer-info">',
      '    <span class="ios-dealer-title">Dion · Daya Motor Cibiru</span>',
      '    <span class="ios-dealer-sub">Sales Konsultan · Dion Prayoga</span>',
      '  </div>',
      '</div>',
      '<button type="button" class="ios-dealer-wa" id="iosDealerWaBtn">',
      '  <span class="ios-dealer-dot"></span>',
      '  <span>0851-5507-0692</span>',
      '</button>'
    ].join('\n');
    resultCard.appendChild(dealerStrip);

    var waStripBtn = dealerStrip.querySelector('#iosDealerWaBtn');
    if (waStripBtn) {
      waStripBtn.addEventListener('click', function () {
        var mainWa = document.getElementById('waBtn');
        if (mainWa) mainWa.click();
      });
    }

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
      '        <div id="popup-cicilan-title" style="font-size:11px;color:#666;margin-bottom:3px;font-weight:700;">CICILAN PER BULAN</div>',
      '        <div id="popup-cicilan-val">Rp 0</div>',
      '      </div>',
      '      <div class="popup-rows">',
      '        <div class="popup-row"><span>Harga OTR</span><strong id="popup-otr">Rp 0</strong></div>',
      '        <div class="popup-row"><span>Uang Muka (DP)</span><strong id="popup-dp">Rp 0</strong></div>',
      '        <div class="popup-row"><span>Tenor</span><strong id="popup-tenor">0 bln</strong></div>',
      '        <div style="font-size:10px;opacity:0.72;margin-top:6px;line-height:1.3;">*DP &amp; cicilan sistem belum termasuk diskon.</div>',
      '      </div>',
      '    </div>',
      '    <div class="popup-right">',
      '      <div class="popup-syarat-box">',
      '        <div class="popup-syarat-title">KELENGKAPAN UNIT:</div>',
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
    try {
      window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'happy', duration: 1600 } }));
    } catch (e) {}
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
