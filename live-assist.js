/* =========================================================
   live-assist.js — Fitur Live Selling (Gabungan Dealer & Item)
   Ukuran font diperbesar & tata letak lebih proporsional
   ========================================================= */
(function () {
  'use strict';

  var CONFIG = {
    dealerName: 'Dealer Honda Bandung',
    salesName: 'Dion',
    waNumber: '0851-5507-0692',
    note: 'Klik link di bio untuk simulasi lainnya',
    waLink: 'https://wa.me/6285155070692?text=Halo%20Dion,%20saya%20mau%20tanya%20simulasi%20kredit',
    trustBadge: '✓ Sales Resmi AHM',
    stokText: '⚠️ Sisa 3 Unit',
    includedItems: ['Unit', 'Helm', 'Jas Hujan', 'Toolkit', 'Cairan Ban', 'Cover Plat']
  };

  /* === INJECT CSS === */
  function injectStyles() {
    if (document.getElementById('live-assist-style')) return;
    var style = document.createElement('style');
    style.id = 'live-assist-style';
    style.textContent = `
      /* --- PANEL INFO GABUNGAN (Dealer + Item) --- */
      .live-info-panel {
        margin-top: 16px;
        padding: 14px;
        background: rgba(255, 255, 255, 0.15); /* Transparan menyatu dengan kotak */
        border: 1px solid rgba(255, 255, 255, 0.25);
        border-radius: 14px;
        position: relative;
        z-index: 2;
      }
      :root[data-theme="dark"] .live-info-panel {
        background: rgba(0, 0, 0, 0.25);
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      /* Info Dealer */
      .live-dealer-brand {
        font-size: 12px;
        font-weight: 800;
        opacity: 0.9;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .live-dealer-wa {
        font-size: 20px;
        font-weight: 900;
        text-align: center;
        margin-bottom: 10px;
        letter-spacing: -0.02em;
      }
      .live-dealer-wa .name {
        color: #ffffff;
        background: #E60012;
        padding: 2px 8px;
        border-radius: 6px;
        margin-right: 6px;
        font-size: 16px;
      }
      .live-dealer-wa .number {
        font-variant-numeric: tabular-nums;
      }
      .live-dealer-note {
        font-size: 11px;
        font-style: italic;
        opacity: 0.8;
        text-align: center;
        margin-bottom: 12px;
      }

      /* Garis Pemisah */
      .live-divider {
        height: 1px;
        background: rgba(255, 255, 255, 0.2);
        margin: 10px 0;
        border-style: dashed;
        border-width: 1px 0 0 0;
        border-color: rgba(255, 255, 255, 0.3);
      }
      :root[data-theme="dark"] .live-divider {
        border-color: rgba(255, 255, 255, 0.15);
      }

      /* Item Tambahan */
      .live-included-title {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 8px;
        text-align: center;
        opacity: 0.9;
      }
      .live-included-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        justify-content: center;
      }
      .live-included-chip {
        font-size: 11px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.25);
        padding: 4px 10px;
        border-radius: 6px;
        white-space: nowrap;
      }
      :root[data-theme="dark"] .live-included-chip {
        background: rgba(255, 255, 255, 0.15);
      }

      /* --- Per Hari --- */
      .live-per-day {
        font-size: 13px; /* Diperbesar */
        font-weight: 600;
        opacity: 0.85;
        margin-top: 6px;
        display: block;
      }

      /* --- Trust & FOMO di Pojok Kanan Atas --- */
      .live-result-badges {
        position: absolute;
        top: 24px;
        right: 24px;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        z-index: 10;
        pointer-events: none;
      }
      .live-trust, .live-fomo {
        background: #ffffff;
        font-size: 11px; /* Diperbesar */
        font-weight: 800;
        padding: 5px 10px;
        border-radius: 8px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
      }
      :root[data-theme="dark"] .live-trust, :root[data-theme="dark"] .live-fomo {
        background: #1C1C1E;
        box-shadow: 0 2px 10px rgba(0,0,0,0.5);
      }
      .live-trust { color: #1DA851; }
      .live-fomo { color: #D97700; }

      /* --- Hemat Promo --- */
      .live-hemat {
        display: none;
        font-size: 13px; /* Diperbesar */
        font-weight: 800;
        color: #fff;
        background: #1DA851;
        padding: 4px 10px;
        border-radius: 6px;
        margin-top: 8px;
        width: fit-content;
        animation: pulseHemat 2s infinite;
        box-shadow: 0 4px 12px rgba(29, 168, 81, 0.4);
      }
      @keyframes pulseHemat { 0% { transform: scale(1); } 50% { transform: scale(1.05); } 100% { transform: scale(1); } }

      /* --- QR Code (Hanya Portrait) --- */
      .live-qr-container {
        position: fixed;
        bottom: 90px;
        right: 20px;
        z-index: 40;
        display: flex;
        flex-direction: column;
        align-items: center;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        padding: 8px;
        border-radius: 12px;
        box-shadow: 0 6px 20px rgba(0,0,0,0.15);
      }
      [data-theme="dark"] .live-qr-container { background: rgba(30,30,30,0.9); }
      .live-qr-container img { width: 64px; height: 64px; border-radius: 6px; }
      .live-qr-text { font-size: 9px; font-weight: 800; margin-top: 6px; text-align: center; color: var(--text, #000); }
      [data-theme="dark"] .live-qr-text { color: #fff; }

      /* === LANDSCAPE FIXES (Skala 75% agar muat & tetap terbaca) === */
      @media (orientation: landscape) {
        .live-qr-container { display: none !important; }
        
        .live-info-panel {
          margin-top: 8px !important;
          padding: 8px 10px !important;
          border-radius: 10px !important;
        }
        .live-dealer-brand { font-size: 9px !important; margin-bottom: 4px !important; }
        .live-dealer-wa { font-size: 14px !important; margin-bottom: 6px !important; }
        .live-dealer-wa .name { font-size: 12px !important; padding: 1px 6px !important; }
        .live-dealer-note { display: none !important; } /* Hilangkan note di landscape */
        
        .live-divider { margin: 6px 0 !important; }
        .live-included-title { font-size: 9px !important; margin-bottom: 4px !important; }
        .live-included-list { gap: 4px !important; }
        .live-included-chip { font-size: 9px !important; padding: 2px 6px !important; }

        .live-per-day { font-size: 10px !important; margin-top: 2px !important; }
        .live-hemat { font-size: 10px !important; padding: 2px 8px !important; margin-top: 4px !important; }
        
        .live-result-badges {
          top: 16px !important;
          right: 16px !important;
          gap: 6px !important;
        }
        .live-trust, .live-fomo {
          font-size: 9px !important;
          padding: 3px 8px !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function initElements() {
    var resultCard = document.querySelector('.result');
    if (!resultCard) return;

    // 1. Panel Gabungan (Dealer + Item Tambahan)
    if (!document.querySelector('.live-info-panel')) {
      
      var chipsHtml = CONFIG.includedItems.map(function(item) {
        return `<span class="live-included-chip">✓ ${item}</span>`;
      }).join('');
      
      var panelHtml = `
        <div class="live-info-panel">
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
      if (meta) meta.insertAdjacentHTML('afterend', panelHtml);
      else resultCard.insertAdjacentHTML('beforeend', panelHtml);
    }

    // 2. Trust & FOMO
    if (!document.querySelector('.live-result-badges')) {
      var badgeHtml = `
        <div class="live-result-badges">
          <div class="live-trust">${CONFIG.trustBadge}</div>
          <div class="live-fomo">${CONFIG.stokText}</div>
        </div>
      `;
      resultCard.insertAdjacentHTML('afterbegin', badgeHtml);
    }

    // 3. QR Code (Portrait)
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
      console.log('%c[live-assist] ✓ Layout diperbesar & digabung', 'color:#25d366;font-weight:bold;');
    }, 200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
