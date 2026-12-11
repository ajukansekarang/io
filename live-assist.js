/* =========================================================
   live-assist.js — Fitur Live Selling (Centang Biru & Teks Jelas)
   ========================================================= */
(function () {
  'use strict';

  var CONFIG = {
    dealerName: 'Dealer Honda Bandung',
    salesName: 'Dion',
    waNumber: '0851-5507-0692',
    note: 'Klik link di bio untuk simulasi lainnya',
    waLink: 'https://wa.me/6285155070692?text=Halo%20Dion,%20saya%20mau%20tanya%20simulasi%20kredit',
    trustBadge: 'Sales Resmi AHM', // Teks saja, ikonnya diatur via CSS
    stokText: '⚠️ Sisa 3 Unit',
    includedItems: ['Unit', 'Helm', 'Jas Hujan', 'Toolkit', 'Cairan Ban', 'Cover Plat']
  };

  /* === INJECT CSS === */
  function injectStyles() {
    if (document.getElementById('live-assist-style')) return;
    var style = document.createElement('style');
    style.id = 'live-assist-style';
    style.textContent = `
      /* =========================================
         KARTU INFO DEALER & ITEM (Solid Card)
         ========================================= */
      .live-info-card {
        margin-top: 16px;
        padding: 16px;
        background: #FFFFFF !important;
        border: 1px solid rgba(0, 0, 0, 0.1) !important;
        border-radius: 16px;
        color: #1A1A1A !important;
        position: relative;
        z-index: 5;
        box-shadow: 0 4px 16px rgba(0,0,0,0.1);
        display: block;
      }
      :root[data-theme="dark"] .live-info-card {
        background: #1C1C1E !important;
        border: 1px solid rgba(255, 255, 255, 0.15) !important;
        color: #FFFFFF !important;
      }

      /* Info Dealer */
      .live-dealer-brand {
        font-size: 13px;
        font-weight: 800;
        color: #6B6B6B !important;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      :root[data-theme="dark"] .live-dealer-brand { color: #A0A0A0 !important; }
      
      .live-dealer-wa {
        font-size: 22px;
        font-weight: 900;
        text-align: center;
        margin-bottom: 4px;
        letter-spacing: -0.02em;
        color: #1A1A1A;
      }
      :root[data-theme="dark"] .live-dealer-wa { color: #FFFFFF; }
      
      .live-dealer-wa .name {
        color: #FFFFFF !important;
        background: #E60012 !important;
        padding: 3px 10px;
        border-radius: 8px;
        margin-right: 6px;
        font-size: 16px;
      }
      .live-dealer-wa .number { font-variant-numeric: tabular-nums; }
      
      .live-dealer-note {
        font-size: 11px;
        font-style: italic;
        color: #888888 !important;
        text-align: center;
        margin-bottom: 14px;
      }

      /* Garis Pemisah */
      .live-divider {
        height: 1px;
        background: transparent !important;
        border-top: 1.5px dashed rgba(0,0,0,0.15) !important;
        margin: 12px 0;
      }
      :root[data-theme="dark"] .live-divider { border-top-color: rgba(255, 255, 255, 0.2) !important; }

      /* Item Tambahan */
      .live-included-title {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 10px;
        text-align: center;
        color: #6B6B6B !important;
      }
      :root[data-theme="dark"] .live-included-title { color: #A0A0A0 !important; }

      .live-included-list { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
      .live-included-chip {
        font-size: 11.5px;
        font-weight: 700;
        background: #F0F0F5 !important;
        color: #1A1A1A !important;
        padding: 5px 12px;
        border-radius: 8px;
        white-space: nowrap;
        border: 1px solid rgba(0,0,0,0.05);
      }
      :root[data-theme="dark"] .live-included-chip {
        background: #2C2C2E !important;
        color: #FFFFFF !important;
        border-color: rgba(255,255,255,0.1);
      }

      /* --- Trust Badge (Centang Biru) & FOMO --- */
      .live-result-badges {
        position: absolute;
        top: 20px;
        right: 20px;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        z-index: 10;
        pointer-events: none;
      }
      .live-trust, .live-fomo {
        background: #ffffff !important;
        color: #1A1A1A !important;
        font-size: 11px;
        font-weight: 800;
        padding: 5px 10px;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        display: flex;
        align-items: center;
        gap: 4px;
      }
      :root[data-theme="dark"] .live-trust, :root[data-theme="dark"] .live-fomo {
        background: #1C1C1E !important;
        color: #FFFFFF !important;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4);
      }
      .live-trust svg { width: 14px; height: 14px; fill: #1D9BF0; } /* Warna biru verified */
      .live-fomo { color: #D97700 !important; }

      /* --- Per Hari --- */
      .live-per-day {
        font-size: 14px; /* Diperbesar */
        font-weight: 800;
        color: #FFFFFF !important; /* Putih solid */
        text-shadow: 0 1px 3px rgba(0,0,0,0.3); /* Bayangan agar jelas di background apapun */
        margin-top: 6px;
        display: block;
      }
      /* Jika mode terang dan kartu hasil berwarna kaca/putih, teks jadi gelap */
      :root[data-theme="light"] .live-per-day {
        color: #6B6B6B !important;
        text-shadow: none;
      }

      /* --- Hemat Promo --- */
      .live-hemat {
        display: none;
        font-size: 13px;
        font-weight: 800;
        color: #fff;
        background: #1DA851;
        padding: 4px 10px;
        border-radius: 6px;
        margin-top: 8px;
        width: fit-content;
        animation: pulseHemat 2s infinite;
      }
      @keyframes pulseHemat { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }

      /* --- QR Code --- */
      .live-qr-container {
        position: fixed; bottom: 90px; right: 20px; z-index: 40;
        display: flex; flex-direction: column; align-items: center;
        background: rgba(255,255,255,0.95); padding: 8px; border-radius: 12px;
        box-shadow: 0 6px 20px rgba(0,0,0,0.15);
      }
      [data-theme="dark"] .live-qr-container { background: rgba(30,30,30,0.95); }
      .live-qr-container img { width: 64px; height: 64px; border-radius: 6px; }
      .live-qr-text { font-size: 9px; font-weight: 800; margin-top: 6px; text-align: center; color: #000; }
      [data-theme="dark"] .live-qr-text { color: #fff; }

      /* === LANDSCAPE FIXES === */
      @media (orientation: landscape) {
        .live-qr-container { display: none !important; }
        
        .live-info-card { margin-top: 10px !important; padding: 10px 12px !important; border-radius: 12px !important; }
        .live-dealer-brand { font-size: 10px !important; margin-bottom: 4px !important; }
        .live-dealer-wa { font-size: 15px !important; margin-bottom: 2px !important; }
        .live-dealer-wa .name { font-size: 12px !important; padding: 2px 8px !important; }
        .live-dealer-note { display: none !important; }
        
        .live-divider { margin: 8px 0 !important; }
        .live-included-title { font-size: 9px !important; margin-bottom: 6px !important; }
        .live-included-chip { font-size: 10px !important; padding: 3px 8px !important; }
        
        .live-per-day { font-size: 11px !important; margin-top: 2px !important; }
        
        .live-trust, .live-fomo { font-size: 9px !important; padding: 3px 6px !important; }
        .live-trust svg { width: 12px !important; height: 12px !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function initElements() {
    var resultCard = document.querySelector('.result');
    if (!resultCard) return;

    // 1. Panel Gabungan (Dealer + Item Tambahan)
    if (!document.querySelector('.live-info-card')) {
      var chipsHtml = CONFIG.includedItems.map(function(item) {
        return `<span class="live-included-chip">✓ ${item}</span>`;
      }).join('');
      
      var cardHtml = `
        <div class="live-info-card">
          <div class="live-dealer-brand">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>
            <span>${CONFIG.dealerName}</span>
          </div>
          <div class="live-dealer-wa">
            <span class="name">${CONFIG.salesName}</span>
            <span class="number">${CONFIG.waNumber}</span>
          </div>
          <div class="live-dealer-note">${CONFIG.note}</div>
          <div class="live-divider"></div>
          <div class="live-included-title">Termasuk Unit:</div>
          <div class="live-included-list">${chipsHtml}</div>
        </div>
      `;
      
      var meta = resultCard.querySelector('.result-meta');
      if (meta) meta.insertAdjacentHTML('afterend', cardHtml);
      else resultCard.insertAdjacentHTML('beforeend', cardHtml);
    }

    // 2. Trust Badge (Centang Biru) & FOMO
    if (!document.querySelector('.live-result-badges')) {
      var badgeHtml = `
        <div class="live-result-badges">
          <div class="live-trust">
            <!-- Ikon Centang Biru -->
            <svg viewBox="0 0 24 24"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8l-9 9z"/></svg>
            ${CONFIG.trustBadge}
          </div>
          <div class="live-fomo">${CONFIG.stokText}</div>
        </div>
      `;
      resultCard.insertAdjacentHTML('afterbegin', badgeHtml);
    }

    // 3. QR Code
    if (!document.querySelector('.live-qr-container')) {
      var qrHtml = `<div class="live-qr-container"><img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(CONFIG.waLink)}" alt="QR WA"><div class="live-qr-text">Scan Chat<br>WhatsApp</div></div>`;
      document.body.insertAdjacentHTML('beforeend', qrHtml);
    }

    // 4. Per Hari & Hemat Promo
    var resultVal = document.getElementById('resultValue');
    if (resultVal && !document.querySelector('.live-per-day')) {
      var perDay = document.createElement('div');
      perDay.className = 'live-per-day';
      perDay.id = 'live-per-day';
      resultVal.parentNode.insertBefore(perDay, resultVal.nextSibling);

      var hemat = document.createElement('div');
      hemat.className = 'live-hemat';
      hemat.id = 'live-hemat';
      perDay.parentNode.insertBefore(hemat, perDay.nextSibling);
    }
  }

  function updateLiveData() {
    var cicilanText = document.getElementById('resultValue');
    if (!cicilanText) return;
    var cicilanStr = cicilanText.textContent.replace(/[^0-9]/g, '');
    var cicilan = parseInt(cicilanStr, 10);

    var perDayEl = document.getElementById('live-per-day');
    if (perDayEl && cicilan) {
      var perDay = Math.round(cicilan / 30);
      perDayEl.textContent = 'Setara Rp ' + perDay.toLocaleString('id-ID') + ' / hari';
    }

    var hematEl = document.getElementById('live-hemat');
    if (hematEl) {
      if (window.__isPromoActive) {
        hematEl.style.display = 'inline-block';
        hematEl.textContent = '🔥 Hemat Rp 2.300.000';
      } else {
        hematEl.style.display = 'none';
      }
    }
  }

  function initObservers() {
    var targetNode = document.getElementById('resultValue');
    if (targetNode) {
      new MutationObserver(updateLiveData).observe(targetNode, { childList: true, characterData: true, subtree: true });
    }
    document.addEventListener('click', function(e) {
      if (e.target.closest('.tenor-chip') || e.target.closest('.motor-item')) setTimeout(updateLiveData, 100);
    });
    document.addEventListener('input', function(e) {
      if (e.target.classList.contains('slider')) setTimeout(updateLiveData, 100);
    });
    setTimeout(updateLiveData, 200);
  }

  function init() {
    injectStyles();
    setTimeout(function() {
      initElements();
      initObservers();
      console.log('%c[live-assist] ✓ Centang Biru & Teks Diperjelas', 'color:#25d366;font-weight:bold;');
    }, 200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
