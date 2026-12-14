/* =========================================================
   live-assist.js — Baris Tombol Kapsul & Modal Rincian
   ========================================================= */
(function () {
  'use strict';

  function isPortraitMobile() {
    return window.innerHeight > window.innerWidth && window.innerWidth <= 768;
  }

  function placeActionBar() {
    var actionsRow = document.querySelector('.live-bottom-actions');
    var stack = document.querySelector('.main .stack');
    var resultCard = document.querySelector('.result');
    var tenorCard = document.querySelector('.h-tenor-card');
    if (!actionsRow) return;

    if (isPortraitMobile() && stack) {
      if (actionsRow.parentNode !== stack) stack.appendChild(actionsRow);
    } else if (resultCard) {
      if (actionsRow.parentNode !== resultCard) resultCard.appendChild(actionsRow);
    } else if (tenorCard && tenorCard.parentNode) {
      if (actionsRow.parentNode !== tenorCard.parentNode) tenorCard.parentNode.appendChild(actionsRow);
    }
  }

  function build() {
    document.querySelectorAll('.live-info-card, .live-ios-dealer-strip, .live-popup-modal').forEach(function (el) {
      el.remove();
    });

    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = [
        '.cta-bar, #promo-badge { display: none !important; }',
        '.live-per-day { font-size: 13px; font-weight: 800; color: #FFF !important; text-shadow: 0 2px 4px rgba(0,0,0,0.3); margin-top: 4px; display: block; }',

        '.live-bottom-actions {',
        '  display: flex !important; align-items: center; justify-content: space-between; gap: 10px;',
        '  width: 100%; padding: 8px 10px; border-radius: 18px;',
        '  background: var(--surface); border: 1px solid var(--border-strong);',
        '  box-shadow: var(--shadow); box-sizing: border-box;',
        '}',
        '.live-btn {',
        '  flex: 1; height: 38px; padding: 0 10px; border-radius: 12px;',
        '  background: transparent; color: #DC2626; border: 1.5px solid #DC2626;',
        '  font-size: 13px; font-weight: 800;',
        '  display: inline-flex !important; align-items: center; justify-content: center; gap: 6px;',
        '  cursor: pointer; transition: transform 0.15s ease, background 0.15s ease, color 0.15s ease; white-space: nowrap;',
        '}',
        '.live-btn:active { transform: scale(0.97); }',
        '[data-theme="dark"] .live-btn { color: #FF453A; border-color: #FF453A; }',

        '@media (orientation: portrait) and (max-width: 768px) {',
        '  .live-per-day { font-size: 11px !important; margin-top: 2px !important; }',
        '  .live-bottom-actions { grid-column: 1 / -1 !important; grid-row: 5 !important; padding: 6px 8px !important; gap: 8px !important; border-radius: 14px !important; }',
        '  .live-bottom-actions .live-btn { height: 34px !important; font-size: 12px !important; border-radius: 10px !important; }',
        '}',

        '@media (orientation: landscape) {',
        '  .result { display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 14px 20px !important; border-radius: 20px !important; }',
        '  .result > .live-bottom-actions { margin-top: 12px; max-width: 440px; }',
        '  .live-popup-content { max-width: 90vw; width: 760px; padding: 18px 22px; }',
        '  .popup-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; align-items: center; }',
        '  .popup-motor, .popup-brand { text-align: left; }',
        '}',

        '.live-popup-modal { position: fixed; inset: 0; z-index: 2147483645; background: rgba(0,0,0,0.7); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity 0.25s; padding: 16px; }',
        '.live-popup-modal.show { opacity: 1; pointer-events: auto; }',
        '.live-popup-content { background: #FFF; width: 100%; max-width: 400px; border-radius: 20px; padding: 22px; color: #1A1A1A; position: relative; box-shadow: 0 10px 40px rgba(0,0,0,0.3); border: 2px solid #E60012; max-height: 90vh; overflow-y: auto; }',
        '[data-theme="dark"] .live-popup-content { background: #1C1C1E; color: #FFF; border-color: #333; }',
        '.popup-close { position: absolute; top: 12px; right: 12px; width: 30px; height: 30px; border-radius: 50%; background: #F0F0F0; border: none; font-size: 16px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #666; z-index: 10; }',
        '[data-theme="dark"] .popup-close { background: #333; color: #FFF; }',
        '.popup-brand { font-size: 13px; font-weight: 800; color: #E60012; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; text-align: center; }',
        '.popup-motor { font-size: 19px; font-weight: 900; margin-bottom: 12px; line-height: 1.2; text-align: center; }',
        '.popup-rows { display: flex; flex-direction: column; }',
        '.popup-row { display: flex; justify-content: space-between; align-items: center; padding: 7px 0; border-bottom: 1px dashed #DDD; }',
        '[data-theme="dark"] .popup-row { border-bottom-color: #444; }',
        '.popup-row span { font-size: 13.5px; font-weight: 600; color: #666; }',
        '[data-theme="dark"] .popup-row span { color: #AAA; }',
        '.popup-row strong { font-size: 15px; font-weight: 900; }',
        '.popup-cicilan { font-size: 30px; font-weight: 900; color: #E60012; text-align: center; margin: 10px 0; padding: 14px; background: #FFF0F0; border-radius: 12px; }',
        '[data-theme="dark"] .popup-cicilan { background: rgba(230,0,18,0.12); color: #FF1F32; }',
        '.popup-syarat-box { text-align: left; background: #F5F5F7; padding: 12px; border-radius: 12px; }',
        '[data-theme="dark"] .popup-syarat-box { background: #2C2C2E; }',
        '.popup-syarat-title { font-size: 11.5px; font-weight: 800; color: #E60012; margin-bottom: 4px; }',
        '.popup-syarat-list { font-size: 12.5px; font-weight: 700; line-height: 1.5; }',
        '.popup-wa { margin-top: 10px; font-size: 14px; font-weight: 900; color: #1DA851; background: rgba(29,168,81,0.1); padding: 10px; border-radius: 12px; text-align: center; }',
        '.popup-wa span { display: block; font-size: 10.5px; font-weight: 700; color: #1DA851; margin-bottom: 2px; text-transform: uppercase; }'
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
      document.body.appendChild(actionsRow);
    }

    var rincianBtn = actionsRow.querySelector('[data-live-rincian="1"]');
    if (!rincianBtn) {
      rincianBtn = document.createElement('button');
      rincianBtn.type = 'button';
      rincianBtn.className = 'live-btn';
      rincianBtn.setAttribute('data-live-rincian', '1');
      rincianBtn.innerHTML = '📋 Rincian';
      actionsRow.appendChild(rincianBtn);
    }
    rincianBtn.onclick = openPopup;

    var modal = document.getElementById('liveModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'live-popup-modal';
      modal.id = 'liveModal';
      modal.innerHTML = [
        '<div class="live-popup-content">',
        '  <button type="button" class="popup-close" onclick="document.getElementById('liveModal').classList.remove('show')">✕</button>',
        '  <div class="popup-grid">',
        '    <div class="popup-left">',
        '      <div class="popup-brand">Dealer Honda Bandung</div>',
        '      <div class="popup-motor" id="popup-motor">New BeAT CBS</div>',
        '      <div class="popup-cicilan">',
        '        <div id="popup-cicilan-title" style="font-size:11px;color:#666;margin-bottom:4px;font-weight:700;">CICILAN PER BULAN</div>',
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
    }

    placeActionBar();
    try { window.dispatchEvent(new CustomEvent('honda:actions-ready')); } catch (e) {}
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

  function updatePerDayLabel() {
    var resultVal = document.getElementById('resultValue');
    var perDay = document.getElementById('live-per-day');
    if (!resultVal || !perDay) return;
    if (resultVal.textContent.indexOf('CASH') !== -1) {
      perDay.textContent = 'Pembelian Tunai (OTR Bandung)';
      return;
    }
    var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
    if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
  }

  if (!build()) {
    var obs = new MutationObserver(function () {
      if (build()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener('honda:layout-updated', placeActionBar);
  window.addEventListener('resize', placeActionBar);
  window.addEventListener('orientationchange', function () {
    setTimeout(placeActionBar, 220);
  });

  setInterval(updatePerDayLabel, 450);
})();
