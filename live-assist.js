/* =========================================================
   live-assist.js — VERSI FINAL (Centang TikTok & Teks Putih)
   ========================================================= */
(function () {
  'use strict';

  console.log('%c[LIVE-ASSIST] VERSI FINAL BERJALAN!', 'background:#1D9BF0; color:#fff; font-size:16px; padding:4px; border-radius:4px;');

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
        
        /* Badge Centang Biru TikTok */
        .live-result-badges { position: absolute; top: 20px; right: 20px; z-index: 10; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; pointer-events: none; }
        .live-badge { background: #FFF; color: #1A1A1A; font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 6px; }
        [data-theme="dark"] .live-badge { background: #1C1C1E; color: #FFF; }
        
        .live-badge svg { width: 16px; height: 16px; }
        .live-badge.fomo { color: #D97700; }
        [data-theme="dark"] .live-badge.fomo { color: #FFB340; }

        /* Teks Setara Per Hari (Dipaksa Putih) */
        .live-per-day { 
          font-size: 14px; 
          font-weight: 800; 
          color: #FFFFFF !important; 
          text-shadow: 0 2px 4px rgba(0,0,0,0.4); 
          margin-top: 6px; 
          display: block; 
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

    // 4. Buat Badge Centang Biru (SVG TikTok Style)
    var badges = document.createElement('div');
    badges.className = 'live-result-badges';
    badges.innerHTML = `
      <div class="live-badge">
        <!-- SVG Centang Biru Bergerigi Resolusi Tinggi -->
        <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
          <path fill="#1D9BF0" d="M256 0c-31.9 0-61 14.5-80 37.3-14.7-7.4-31.5-11.6-49.2-11.6-46.3 0-86.4 28.7-102.1 69.2C9.7 108.3 0 131.2 0 156c0 17.5 5.1 33.7 14 47.5-8.9 13.8-14 30-14 47.5 0 24.8 9.7 47.7 24.7 60.6 15.7 40.5 55.8 69.2 102.1 69.2 17.7 0 34.5-4.2 49.2-11.6 19 22.8 48.1 37.3 80 37.3s61-14.5 80-37.3c14.7 7.4 31.5 11.6 49.2 11.6 46.3 0 86.4-28.7 102.1-69.2 15-12.9 24.7-35.8 24.7-60.6 0-17.5-5.1-33.7-14-47.5 8.9-13.8 14-30 14-47.5 0-24.8-9.7-47.7-24.7-60.6-15.7-40.5-55.8-69.2-102.1-69.2-17.7 0-34.5 4.2-49.2 11.6C317 14.5 287.9 0 256 0zM382.2 203.4L234.6 351c-6.2 6.2-16.4 6.2-22.6 0l-82.2-82.2c-6.2-6.2-6.2-16.4 0-22.6l22.6-22.6c6.2-6.2 16.4-6.2 22.6 0l48.3 48.3 136.3-136.3c6.2-6.2 16.4-6.2 22.6 0l22.6 22.6c6.2 6.2 6.2 16.4 0 22.6z"/>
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

  // Eksekusi & Pantau
  if (!build()) {
    var obs = new MutationObserver(function() {
      if (build()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // Update terus menerus (anti-gagal)
  setInterval(function() {
    var resultVal = document.getElementById('resultValue');
    var perDay = document.getElementById('live-per-day');
    if (resultVal && perDay) {
      var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
      if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
    }
  }, 500);

})();
