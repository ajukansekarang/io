/* =========================================================
   live-assist.js — VERSI FINAL (Bulat Sempurna & Teks Putih)
   ========================================================= */
(function () {
  'use strict';

  console.log('%c[LIVE-ASSIST] VERSI BULAT SEMPURNA BERJALAN!', 'background:#1D9BF0; color:#fff; font-size:16px; padding:4px; border-radius:4px;');

  function build() {
    // 1. Bersihkan elemen lama agar tidak dobel
    document.querySelectorAll('.live-info-card, .live-result-badges, .live-qr-container').forEach(el => el.remove());

    var resultCard = document.querySelector('.result');
    if (!resultCard) {
      console.warn('[LIVE-ASSIST] Menunggu elemen .result...');
      return false;
    }

    // 2. Suntik CSS
    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = `
        /* Kartu Info Dealer & Item */
        .live-info-card { margin-top: 16px; padding: 16px; background: #FFF; border: 1px solid #DDD; border-radius: 16px; color: #1A1A1A; z-index: 5; position: relative; box-shadow: 0 4px 16px rgba(0,0,0,0.1); }
        [data-theme="dark"] .live-info-card { background: #1C1C1E; border-color: #333; color: #FFF; }
        
        .live-dealer-brand { font-size: 13px; font-weight: 800; color: #6B6B6B; text-align: center; margin-bottom: 8px; }
        [data-theme="dark"] .live-dealer-brand { color: #A0A0A0; }
        
        .live-dealer-wa { font-size: 22px; font-weight: 900; text-align: center; margin-bottom: 4px; }
        .live-dealer-wa .name { background: #E60012; color: #FFF; padding: 3px 10px; border-radius: 8px; margin-right: 6px; font-size: 16px; }
        
        .live-divider { border-top: 1.5px dashed #CCC; margin: 12px 0; }
        [data-theme="dark"] .live-divider { border-top-color: #444; }
        
        .live-included-title { font-size: 11px; font-weight: 800; text-align: center; color: #6B6B6B; margin-bottom: 10px; }
        [data-theme="dark"] .live-included-title { color: #A0A0A0; }
        
        .live-included-list { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
        .live-included-chip { font-size: 11.5px; font-weight: 700; background: #F0F0F5; color: #1A1A1A; padding: 5px 12px; border-radius: 8px; }
        [data-theme="dark"] .live-included-chip { background: #2C2C2E; color: #FFF; }
        
        /* Badge Centang Biru */
        .live-result-badges { position: absolute; top: 20px; right: 20px; z-index: 10; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; pointer-events: none; }
        .live-badge { background: #FFF; color: #1A1A1A; font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 6px; }
        [data-theme="dark"] .live-badge { background: #1C1C1E; color: #FFF; }
        
        /* SVG Centang Biru */
        .live-badge svg { width: 16px; height: 16px; flex-shrink: 0; }
        .live-badge.fomo { color: #D97700; }
        [data-theme="dark"] .live-badge.fomo { color: #FFB340; }

        /* Teks Setara Per Hari (Putih Tegas) */
        .live-per-day { 
          font-size: 14px; 
          font-weight: 800; 
          color: #FFFFFF !important; 
          text-shadow: 0 2px 4px rgba(0,0,0,0.5) !important; 
          margin-top: 6px; 
          display: block; 
          letter-spacing: 0.02em;
        }
        
        /* QR Code */
        .live-qr-container { position: fixed; bottom: 90px; right: 20px; z-index: 40; background: #FFF; padding: 8px; border-radius: 12px; box-shadow: 0 6px 20px rgba(0,0,0,0.2); display: flex; flex-direction: column; align-items: center; }
        [data-theme="dark"] .live-qr-container { background: #1C1C1E; }
        .live-qr-container img { width: 64px; height: 64px; }
        
        /* Penyesuaian Landscape */
        @media (orientation: landscape) {
          .live-qr-container { display: none !important; }
          .live-info-card { margin-top: 8px; padding: 10px; }
          .live-dealer-wa { font-size: 15px; }
          .live-dealer-wa .name { font-size: 12px; padding: 2px 6px; }
          .live-per-day { font-size: 11px; margin-top: 2px; }
          .live-result-badges { top: 12px; right: 12px; gap: 4px; }
          .live-badge { font-size: 9px; padding: 3px 6px; }
          .live-badge svg { width: 12px; height: 12px; }
        }
      `;
      document.head.appendChild(style);
    }

    // 3. Buat Kartu Info Dealer & Item
    var card = document.createElement('div');
    card.className = 'live-info-card';
    card.innerHTML = `
      <div class="live-dealer-brand">📍 DEALER HONDA BANDUNG</div>
      <div class="live-dealer-wa"><span class="name">Dion</span> 0851-5507-0692</div>
      <div class="live-divider"></div>
      <div class="live-included-title">Termasuk Unit:</div>
      <div class="live-included-list">
        <span class="live-included-chip">✓ Unit</span>
        <span class="live-included-chip">✓ Helm</span>
        <span class="live-included-chip">✓ Jas Hujan</span>
        <span class="live-included-chip">✓ Toolkit</span>
        <span class="live-included-chip">✓ Cairan Ban</span>
        <span class="live-included-chip">✓ Cover Plat</span>
      </div>
    `;
    var meta = resultCard.querySelector('.result-meta');
    if (meta) meta.after(card); else resultCard.appendChild(card);

    // 4. Buat Badge Centang Biru (BULAT SEMPURNA)
    var badges = document.createElement('div');
    badges.className = 'live-result-badges';
    badges.innerHTML = `
      <div class="live-badge">
        <svg viewBox="0 0 24 24">
          <!-- Bulatan Bergerigi Sempurna -->
          <path fill="#1D9BF0" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"/>
          <!-- Centang Putih -->
          <path fill="#FFFFFF" d="M10.54 16.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z"/>
        </svg>
        Sales Resmi AHM
      </div>
      <div class="live-badge fomo">⚠️ Sisa 3 Unit</div>
    `;
    resultCard.prepend(badges);

    // 5. QR Code
    var qr = document.createElement('div');
    qr.className = 'live-qr-container';
    qr.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://wa.me/6285155070692" alt="QR"><div style="font-size:9px;font-weight:800;margin-top:6px;color:inherit;">Scan WA</div>`;
    document.body.appendChild(qr);

    // 6. Teks Setara Per Hari
    var resultVal = document.getElementById('resultValue');
    if (resultVal && !document.querySelector('.live-per-day')) {
      var perDay = document.createElement('div');
      perDay.className = 'live-per-day';
      perDay.id = 'live-per-day';
      resultVal.after(perDay);
    }

    return true;
  }

  // Eksekusi
  if (!build()) {
    var obs = new MutationObserver(function() {
      if (build()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // Update nilai harian
  setInterval(function() {
    var resultVal = document.getElementById('resultValue');
    var perDay = document.getElementById('live-per-day');
    if (resultVal && perDay) {
      var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
      if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
    }
  }, 500);

})();
