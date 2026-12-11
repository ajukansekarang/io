/* =========================================================
   live-assist.js — VERSI PAKSA (Force Rebuild)
   ========================================================= */
(function () {
  'use strict';

  // Log sangat jelas untuk memastikan script jalan
  console.log('%c[LIVE-ASSIST] VERSI PAKSA BERJALAN!', 'background:#1DA851; color:#fff; font-size:20px; padding:5px;');

  function build() {
    // 1. Hapus elemen lama jika ada
    document.querySelectorAll('.live-info-card, .live-result-badges, .live-qr-container').forEach(el => el.remove());

    var resultCard = document.querySelector('.result');
    if (!resultCard) {
      console.warn('[LIVE-ASSIST] Elemen .result belum ada. Menunggu...');
      return false;
    }

    // 2. Suntik CSS
    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = `
        .live-info-card { margin-top: 16px; padding: 16px; background: #FFF; border: 1px solid #DDD; border-radius: 16px; color: #1A1A1A; z-index: 5; position: relative; box-shadow: 0 4px 16px rgba(0,0,0,0.1); }
        [data-theme="dark"] .live-info-card { background: #1C1C1E; border-color: #333; color: #FFF; }
        .live-dealer-brand { font-size: 13px; font-weight: 800; color: #6B6B6B; text-align: center; margin-bottom: 8px; }
        .live-dealer-wa { font-size: 22px; font-weight: 900; text-align: center; margin-bottom: 4px; }
        .live-dealer-wa .name { background: #E60012; color: #FFF; padding: 3px 10px; border-radius: 8px; margin-right: 6px; font-size: 16px; }
        .live-divider { border-top: 1.5px dashed #CCC; margin: 12px 0; }
        .live-included-title { font-size: 11px; font-weight: 800; text-align: center; color: #6B6B6B; margin-bottom: 10px; }
        .live-included-list { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
        .live-included-chip { font-size: 11.5px; font-weight: 700; background: #F0F0F5; color: #1A1A1A; padding: 5px 12px; border-radius: 8px; }
        [data-theme="dark"] .live-included-chip { background: #2C2C2E; color: #FFF; }
        
        .live-result-badges { position: absolute; top: 20px; right: 20px; z-index: 10; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
        .live-badge { background: #FFF; color: #1A1A1A; font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 4px; }
        [data-theme="dark"] .live-badge { background: #1C1C1E; color: #FFF; }
        .live-badge svg { width: 14px; height: 14px; fill: #1D9BF0; }
        
        .live-per-day { font-size: 14px; font-weight: 800; color: #FFF; text-shadow: 0 1px 3px rgba(0,0,0,0.3); margin-top: 6px; display: block; }
        [data-theme="light"] .live-per-day { color: #6B6B6B; text-shadow: none; }
        
        .live-qr-container { position: fixed; bottom: 90px; right: 20px; z-index: 40; background: #FFF; padding: 8px; border-radius: 12px; box-shadow: 0 6px 20px rgba(0,0,0,0.2); display: flex; flex-direction: column; align-items: center; }
        [data-theme="dark"] .live-qr-container { background: #1C1C1E; }
        .live-qr-container img { width: 64px; height: 64px; }
        
        @media (orientation: landscape) {
          .live-qr-container { display: none !important; }
          .live-info-card { margin-top: 8px; padding: 10px; }
          .live-dealer-wa { font-size: 15px; }
          .live-dealer-wa .name { font-size: 12px; padding: 2px 6px; }
          .live-per-day { font-size: 11px; }
        }
      `;
      document.head.appendChild(style);
    }

    // 3. Buat Kartu Info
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

    // 4. Buat Badge Centang Biru
    var badges = document.createElement('div');
    badges.className = 'live-result-badges';
    badges.innerHTML = `
      <div class="live-badge"><svg viewBox="0 0 24 24"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8l-9 9z"/></svg> Sales Resmi AHM</div>
      <div class="live-badge" style="color:#D97700">⚠️ Sisa 3 Unit</div>
    `;
    resultCard.prepend(badges);

    // 5. QR Code
    var qr = document.createElement('div');
    qr.className = 'live-qr-container';
    qr.innerHTML = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://wa.me/6285155070692" alt="QR"><div style="font-size:9px;font-weight:800;margin-top:6px;color:inherit;">Scan WA</div>`;
    document.body.appendChild(qr);

    // 6. Per Hari
    var resultVal = document.getElementById('resultValue');
    if (resultVal && !document.querySelector('.live-per-day')) {
      var perDay = document.createElement('div');
      perDay.className = 'live-per-day';
      perDay.id = 'live-per-day';
      resultVal.after(perDay);
      
      // Update nilai
      var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
      if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
    }

    console.log('%c[LIVE-ASSIST] Berhasil dibangun!', 'color:#1DA851;font-weight:bold;');
    return true;
  }

  // Coba bangun sekarang, atau tunggu jika belum siap
  if (!build()) {
    var obs = new MutationObserver(function() {
      if (build()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // Update per hari jika cicilan berubah
  setInterval(function() {
    var resultVal = document.getElementById('resultValue');
    var perDay = document.getElementById('live-per-day');
    if (resultVal && perDay) {
      var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
      if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
    }
  }, 500);

})();
