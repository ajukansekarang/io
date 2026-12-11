/* =========================================================
   live-assist.js — VERSI PAKSA + Centang Biru Bergerigi
   ========================================================= */
(function () {
  'use strict';

  console.log('%c[LIVE-ASSIST] VERSI BADGE BARU BERJALAN!', 'background:#1DA851; color:#fff; font-size:16px; padding:4px;');

  function build() {
    // 1. Bersihkan elemen versi lama jika ada (biar tidak dobel)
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
        .live-badge { background: #FFF; color: #1A1A1A; font-size: 11px; font-weight: 800; padding: 5px 10px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); display: flex; align-items: center; gap: 5px; }
        [data-theme="dark"] .live-badge { background: #1C1C1E; color: #FFF; }
        
        .live-badge svg { width: 15px; height: 15px; fill: #42A5F5; } /* Biru cerah */
        
        .live-badge.fomo { color: #D97700; }
        [data-theme="dark"] .live-badge.fomo { color: #FFB340; }

        /* Teks Setara Per Hari */
        .live-per-day { font-size: 14px; font-weight: 800; color: #FFF; text-shadow: 0 1px 3px rgba(0,0,0,0.3); margin-top: 6px; display: block; }
        [data-theme="light"] .live-per-day { color: #6B6B6B; text-shadow: none; }
        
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
          .live-per-day { font-size: 11px; }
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

    // 4. Buat Badge Centang Biru Bergerigi (SVG Kustom)
    var badges = document.createElement('div');
    badges.className = 'live-result-badges';
    badges.innerHTML = `
      <div class="live-badge">
        <svg viewBox="0 0 24 24">
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.4-1.4 3.6 3.6 7.6-7.6L19 8l-9 9z"/>
        </svg>
        Sales Resmi AHM
      </div>
      <div class="live-badge fomo">⚠️ Sisa 3 Unit</div>
    `;
    
    // Sisipkan SVG kustom bentuk bergerigi (Verified Seal)
    // Saya buat path-nya mirip dengan gambar yang kamu kirim
    badges.querySelector('path').setAttribute('d', 'M22.5 12.5c0-1.58.87-3.01 2.17-3.76-.26-1.54-1.1-2.88-2.36-3.78.16-1.59-.46-3.15-1.7-4.19-1.24-1.05-2.91-1.32-4.39-.73C15.39.87 13.83 0 12 0c-1.83 0-3.39.87-4.22 1.96-1.48-.59-3.15-.32-4.39.73-1.24 1.04-1.86 2.6-1.7 4.19-1.26.9-2.1 2.24-2.36 3.78 1.3.75 2.17 2.18 2.17 3.76s-.87 3.01-2.17 3.76c.26 1.54 1.1 2.88 2.36 3.78-.16 1.59.46 3.15 1.7 4.19 1.24 1.05 2.91 1.32 4.39.73.83 1.09 2.39 1.96 4.22 1.96 1.83 0 3.39-.87 4.22-1.96 1.48.59 3.15.32 4.39-.73 1.24-1.04 1.86-2.6 1.7-4.19 1.26-.9 2.1-2.24 2.36-3.78-1.3-.75-2.17-2.18-2.17-3.76zM10.94 16.7l-3.54-3.54 1.41-1.41 2.12 2.12 5.66-5.66 1.41 1.41-7.06 7.08z');
    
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

    console.log('%c[LIVE-ASSIST] Berhasil dibangun dengan Centang Bergerigi!', 'color:#1DA851;font-weight:bold;');
    return true;
  }

  // Jalankan
  if (!build()) {
    var obs = new MutationObserver(function() {
      if (build()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  // Update nilai harian secara berkala
  setInterval(function() {
    var resultVal = document.getElementById('resultValue');
    var perDay = document.getElementById('live-per-day');
    if (resultVal && perDay) {
      var cicilan = parseInt(resultVal.textContent.replace(/[^0-9]/g, ''), 10);
      if (cicilan) perDay.textContent = 'Setara Rp ' + Math.round(cicilan / 30).toLocaleString('id-ID') + ' / hari';
    }
  }, 500);

})();
