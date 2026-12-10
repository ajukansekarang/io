/* =========================================================
   live-assist.js — Fitur Live Selling (Dealer Card, Per Hari, Promo)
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
    bonusText: 'Termasuk: Asuransi, Pajak, Helm'
  };

  /* === INJECT CSS === */
  function injectStyles() {
    if (document.getElementById('live-assist-style')) return;
    var style = document.createElement('style');
    style.id = 'live-assist-style';
    style.textContent = `
      /* --- KARTU DEALER (Punya background sendiri) --- */
      .live-dealer-box {
        margin-top: 16px;
        padding: 12px 14px;
        background: #F5F5F7; /* Abu-abu sangat terang untuk light mode */
        border: 1px solid rgba(0, 0, 0, 0.05);
        border-radius: 12px;
        text-align: center;
        position: relative;
        z-index: 2;
      }
      /* Dark Mode untuk Kartu Dealer */
      :root[data-theme="dark"] .live-dealer-box {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .live-dealer-brand {
        font-size: 10px;
        font-weight: 800;
        color: #6B6B6B;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
      }
      :root[data-theme="dark"] .live-dealer-brand { color: #A0A0A0; }
      
      .live-dealer-wa {
        font-size: 15px;
        font-weight: 800;
        margin-bottom: 2px;
        color: #1A1A1A;
      }
      :root[data-theme="dark"] .live-dealer-wa { color: #FFFFFF; }
      
      .live-dealer-wa .name {
        color: #E60012; /* Merah menyala */
      }
      .live-dealer-wa .dot {
        color: #9A9A9A;
        font-weight: 400;
        margin: 0 4px;
      }
      .live-dealer-wa .number {
        font-variant-numeric: tabular-nums;
      }
      
      .live-dealer-note {
        font-size: 9.5px;
        font-style: italic;
        color: #9A9A9A;
        margin-top: 2px;
      }

      /* --- Per Hari --- */
      .live-per-day {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-3, #9A9A9A);
        margin-top: 4px;
        display: block;
      }

      /* --- Trust & FOMO di Pojok Kanan Atas --- */
      .live-result-badges {
        position: absolute;
        top: 20px;
        right: 20px;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        z-index: 10;
        pointer-events: none;
      }
      .live-trust, .live-fomo {
        background: #ffffff;
        font-size: 9px;
        font-weight: 800;
        padding: 4px 8px;
        border-radius: 6px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        letter-spacing: 0.02em;
      }
      :root[data-theme="dark"] .live-trust,
      :root[data-theme="dark"] .live-fomo {
        background: #1C1C1E;
        box-shadow: 0 2px 8px rgba(0,0,0,0.4);
      }
      .live-trust { color: #1DA851; }
      .live-fomo { color: #D97700; }

      /* --- Bonus di bawah Motor --- */
      .live-bonus {
        font-size: 9px;
        font-weight: 600;
        color: var(--text-3, #9A9A9A);
        margin-top: 4px;
      }

      /* --- Hemat Promo --- */
      .live-hemat {
        display: none;
        font-size: 11px;
        font-weight: 800;
        color: #fff;
        background: #1DA851;
        padding: 3px 8px;
        border-radius: 4px;
        margin-top: 6px;
        width: fit-content;
        animation: pulseHemat 2s infinite;
        box-shadow: 0 2px 6px rgba(29, 168, 81, 0.3);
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
        background: rgba(255,255,255,0.85);
        backdrop-filter: blur(10px);
        padding: 6px;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      }
      [data-theme="dark"] .live-qr-container { background: rgba(30,30,30,0.85); }
      .live-qr-container img { width: 56px; height: 56px; border-radius: 4px; }
      .live-qr-text { font-size: 8px; font-weight: 700; margin-top: 4px; text-align: center; color: var(--text, #000); }
      [data-theme="dark"] .live-qr-text { color: #fff; }

      /* === LANDSCAPE FIXES === */
      @media (orientation: landscape) {
        .live-qr-container { display: none !important; }
        
        .live-dealer-box {
          margin-top: 8px !important;
          padding: 6px 10px !important;
          border-radius: 8px !important;
        }
        .live-dealer-brand { font-size: 8px !important; margin-bottom: 2px !important; }
        .live-dealer-wa { font-size: 12px !important; margin-bottom: 0 !important; }
        .live-dealer-note { display: none !important; } /* Hilangkan teks note di landscape */
        
        .live-per-day { font-size: 9px !important; margin-top: 2px !important; }
        .live-hemat { font-size: 9px !important; padding: 2px 6px !important; margin-top: 4px !important; }
        
        .live-result-badges {
          top: 12px !important;
          right: 16px !important;
          gap: 4px !important;
        }
        .live-trust, .live-fomo {
          font-size: 8px !important;
          padding: 2px 6px !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function initElements() {
    // 1. Dealer Info (Kartu dengan background sendiri)
    var resultCard = document.querySelector('.result');
    if (resultCard && !document.querySelector('.live-dealer-box')) {
      var dealerHtml = `
        <div class="live-dealer-box">
          <div class="live-dealer-brand">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>
            <span>${CONFIG.dealerName}</span>
          </div>
          <div class="live-dealer-wa">
            <span class="name">${CONFIG.salesName}</span>
            <span class="dot">·</span>
            <span class="number">${CONFIG.waNumber}</span>
          </div>
          <div class="live-dealer-note">${CONFIG.note}</div>
        </div>
      `;
      var meta = resultCard.querySelector('.result-meta');
      if (meta) meta.insertAdjacentHTML('afterend', dealerHtml);
      else resultCard.insertAdjacentHTML('beforeend', dealerHtml);
    }

    // 2. Trust & FOMO di Pojok Kanan Atas
    if (resultCard && !document.querySelector('.live-result-badges')) {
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

    // 4. Bonus di bawah Motor
    var pickerBody = document.querySelector('.picker-body');
    if (pickerBody && !pickerBody.querySelector('.live-bonus')) {
      var bonus = document.createElement('div');
      bonus.className = 'live-bonus';
      bonus.innerHTML = CONFIG.bonusText;
      pickerBody.appendChild(bonus);
    }

    // 5. Per Hari & Hemat Promo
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
      console.log('%c[live-assist] ✓ Info Dealer punya layout sendiri', 'color:#25d366;font-weight:bold;');
    }, 200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
