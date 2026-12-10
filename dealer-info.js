/* =========================================================
   dealer-info.js — Info Dealer & No. WA di Kartu Hasil
   Otomatis inject ke .result (kotak cicilan). HTML tidak disentuh.
   ========================================================= */
(function () {
  'use strict';

  /* === EDIT DATA DEALER DI SINI === */
  var DEALER = {
    name: 'Dealer Honda Bandung',
    sales: 'Dion',
    wa: '0851-5507-0692',
    note: 'Klik link di bio untuk simulasi lainnya'
  };

  /* === STYLE === */
  function injectStyles() {
    if (document.getElementById('dealer-info-style')) return;
    var style = document.createElement('style');
    style.id = 'dealer-info-style';
    style.textContent = [
      /* PORTRAIT */
      '.dealer-info{margin-top:16px;padding-top:14px;border-top:1px dashed rgba(120,120,128,0.25);text-align:center;position:relative;z-index:1;}',
      '.dealer-info-brand{display:flex;align-items:center;justify-content:center;gap:6px;font-size:11px;font-weight:700;color:var(--text-2,#6B6B6B);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;}',
      '.dealer-info-brand svg{opacity:0.7;}',
      '.dealer-info-wa{display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;font-weight:800;color:var(--text,#1A1A1A);letter-spacing:-0.01em;margin-bottom:3px;font-variant-numeric:tabular-nums;}',
      '.dealer-info-name{color:var(--accent,#E60012);}',
      '.dealer-info-dot{color:var(--text-3,#9A9A9A);font-weight:400;}',
      '.dealer-info-number{color:var(--text,#1A1A1A);}',
      '.dealer-info-note{font-size:10px;font-weight:600;color:var(--text-3,#9A9A9A);font-style:italic;letter-spacing:0;}',

      /* LANDSCAPE — Tempatkan di dalam kotak merah, di bawah meta, di atas tombol WA */
      '@media (orientation: landscape){',
      '  .dealer-info{margin-top:10px !important;padding-top:8px !important;}',
      '  .dealer-info-brand{font-size:9px !important;margin-bottom:3px !important;}',
      '  .dealer-info-wa{font-size:12.5px !important;margin-bottom:2px !important;}',
      '  .dealer-info-note{font-size:8.5px !important;}',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  /* === INJECT HTML === */
  function injectDealerInfo() {
    var resultEl = document.querySelector('.result');
    if (!resultEl) return false;
    if (resultEl.querySelector('.dealer-info')) return true; // sudah ada

    var html = '' +
      '<div class="dealer-info">' +
        '<div class="dealer-info-brand">' +
          '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>' +
          '<span>' + DEALER.name + '</span>' +
        '</div>' +
        '<div class="dealer-info-wa">' +
          '<span class="dealer-info-name">' + DEALER.sales + '</span>' +
          '<span class="dealer-info-dot">·</span>' +
          '<span class="dealer-info-number">' + DEALER.wa + '</span>' +
        '</div>' +
        '<div class="dealer-info-note">' + DEALER.note + '</div>' +
      '</div>';

    resultEl.insertAdjacentHTML('beforeend', html);
    console.log('%c[dealer-info] ✓ Info dealer ditambahkan', 'color:#25d366;font-weight:bold;');
    return true;
  }

  /* === INIT === */
  function init() {
    injectStyles();
    if (!injectDealerInfo()) {
      // Retry via MutationObserver (jika .result belum dirender)
      var obs = new MutationObserver(function () {
        if (injectDealerInfo()) obs.disconnect();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
