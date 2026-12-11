/* =========================================================
   live-assist.js — VERSI LIVE SIMULASI (Fokus & Pop-up)
   ========================================================= */
(function () {
  'use strict';

  console.log('%c[LIVE-ASSIST] Mode Live Simulasi Aktif!', 'background:#1DA851; color:#fff; font-size:16px; padding:4px;');

  function build() {
    // 1. Bersihkan elemen lama
    document.querySelectorAll('.live-info-card, .live-result-badges, .live-qr-container, .live-popup-modal, .live-popup-btn').forEach(el => el.remove());

    var resultCard = document.querySelector('.result');
    if (!resultCard) return false;

    // 2. Suntik CSS
    if (!document.getElementById('live-force-style')) {
      var style = document.createElement('style');
      style.id = 'live-force-style';
      style.textContent = `
        /* SEMBUNYIKAN ELEMEN YANG TIDAK PERLU */
        .cta-bar, #promo-badge { display: none !important; }
        
        /* UPDATE BADGE FOMO (Kuota Terbatas) */
        .live-result-badges { position: absolute; top: 20px; right: 20px; z-index: 10; pointer-events: none; }
        .live-badge { background: #FFF; color: #E60012; font-size: 13px; font-weight: 900; padding: 6px 12px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.2); letter-spacing: 0.05em; text-transform: uppercase; }
        [data-theme="dark"] .live-badge { background: #1C1C1E; color: #FF1F32; }

        /* TEKS SETARA PER HARI */
        .live-per-day { font-size: 16px; font-weight: 800; color: #FFF !important; text-shadow: 0 2px 4px rgba(0,0,0,0.4); margin-top: 4px; display: block; margin-bottom: 12px; }
        
        /* KARTU INFO DEALER & ITEM (Pindah ke Bawah) */
        .live-info-card { margin-top: 16px; padding: 16px; background: rgba(255,255,255,0.95); border-radius: 16px; color: #1A1A1A; z-index: 5; position: relative; border: 1px solid rgba(0,0,0,0.1); text-align: center; }
        [data-theme="dark"] .live-info-card { background: rgba(28,28,30,0.95); color: #FFF; border-color: #333; }
        
        .live-included-title { font-size: 12px; font-weight: 800; color: #6B6B6B; margin-bottom: 8px; text-transform: uppercase; }
        [data-theme="dark"] .live-included-title { color: #A0A0A0; }
        .live-included-list { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-bottom: 12px; }
        .live-included-chip { font-size: 12px; font-weight: 700; background: #E5E5EA; color: #1A1A1A; padding: 4px 10px; border-radius: 6px; }
        [data-theme="dark"] .live-included-chip { background: #2C2C2E; color: #FFF; }

        .live-syarat { font-size: 12px; font-weight: 700; color: #E60012; background: rgba(230,0,18,0.1); padding: 6px; border-radius: 8px; margin-bottom: 12px; }
        
        .live-divider { border-top: 1px dashed #CCC; margin: 12px 0; }
        [data-theme="dark"] .live-divider { border-top-color: #444; }

        .live-dealer-bottom { font-size: 15px; font-weight: 800; color: #1A1A1A; }
        [data-theme="dark"] .live-dealer-bottom { color: #FFF; }
        .live-dealer-bottom .name { color: #E60012; }

        /* TOMBOL POP-UP */
        .live-popup-btn { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; padding: 14px; background: #FFF; color: #E60012; font-size: 16px; font-weight: 900; border-radius: 12px; margin-top: 16px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.15); border: 2px solid #E60012; transition: transform .2s; }
        .live-popup-btn:active { transform: scale(0.97); }
        [data-theme="dark"] .live-popup-btn { background: #1C1C1E; color: #FF1F32; border-color: #FF1F32; }

        /* MODAL POP-UP (Siap Screenshot) */
        .live-popup-modal { position: fixed; inset: 0; z-index: 9999; background: rgba(0,0,0,0.7); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity 0.3s; padding: 20px; }
        .live-popup-modal.show { opacity: 1; pointer-events: auto; }
        
        .live-popup-content { background: #FFF; width: 100%; max-width: 400px; border-radius: 20px; padding: 24px; color: #1A1A1A; text-align: center; position: relative; box-shadow: 0 10px 40px rgba(0,0,0,0.3); border: 2px solid #E60012; }
        [data-theme="dark"] .live-popup-content { background: #1C1C1E; color: #FFF; border-color: #333; }
        
        .popup-close { position: absolute; top: 12px; right: 12px; width: 30px; height: 30px; border-radius: 50%; background: #F0F0F0; border: none; font-size: 18px; font-weight: bold; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #666; }
        [data-theme="dark"] .popup-close { background: #333; color: #FFF; }

        .popup-brand { font-size: 14px; font-weight: 800; color: #E60012; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px; }
        .popup-motor { font-size: 20px; font-weight: 900; margin-bottom: 16px; line-height: 1.2; }
        
        .popup-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px dashed #DDD; }
        [data-theme="dark"] .popup-row { border-bottom-color: #444; }
        .popup-row span { font-size: 14px; font-weight: 600; color: #666; }
        [data-theme="dark"] .popup-row span { color: #AAA; }
        .popup-row strong { font-size: 16px; font-weight: 900; color: #1A1A1A; }
        [data-theme="dark"] .popup-row strong { color: #FFF; }

        .popup-cicilan { font-size: 32px; font-weight: 900; color: #E60012; text-align: center; margin: 16px 0; padding: 16px; background: #FFF0F0; border-radius: 12px; }
        [data-theme="dark"] .popup-cicilan { background: rgba(230,0,18,0.1); color: #FF1F32; }
        
        .popup-syarat-box { text-align: left; margin-top: 16px; background: #F5F5F7; padding: 12px; border-radius: 12px; }
        [data-theme="dark"] .popup-syarat-box { background: #2C2C2E; }
        .popup-syarat-title { font-size: 12px; font-weight: 800; color: #E60012; margin-bottom: 6px; }
        .popup-syarat-list { font-size: 13px; font-weight: 700; line-height: 1.6; color: #1A1A1A; }
        [data-theme="dark"] .popup-syarat-list { color: #FFF; }
        
        .popup-wa { margin-top: 16px; font-size: 16px; font-weight: 900; color: #1DA851; background: rgba(29,168,81,0.1); padding: 12px; border-radius: 12px; }

        /* Penyesuaian Landscape */
        @media (orientation: landscape) {
          .live-badge { font-size: 10px; padding: 4px 8px; top: 12px; right: 12px; }
          .live-per-day { font-size: 12px; margin-bottom: 6px; }
          .live-info-card { margin-top: 8px; padding: 8px 12px; }
          .live-included-list { display: none; } /* Sembunyikan kelengkapan di landscape kotak utama */
          .live-syarat { margin-bottom: 6px; font-size: 10px; padding: 4px; }
          .live-popup-btn { padding: 10px; font-size: 14px; margin-top: 8px; }
        }
      `;
      document.head.appendChild(style);
    }

    // 3. Buat Tombol Pop-up (Pengganti Tombol WA)
    var popupBtn = document.createElement('button');
    popupBtn.className = 'live-popup-btn';
    popupBtn.innerHTML = '📋 Lihat Rincian Simulasi';
    popupBtn.onclick = openPopup;
    
    // Taruh tombol pop-up setelah kartu hasil (menggantikan fungsi tombol WA)
    resultCard.parentNode.insertBefore(popupBtn, resultCard.nextSibling);

    // 4. Buat Kartu Info (Pindah ke Bawah)
    var card = document.createElement('div');
    card.className = 'live-info-card';
    card.innerHTML = `
      <div class="live-included-title">Termasuk Unit:</div>
      <div class="live-included-list">
        <span class="live-included-chip">✓ Unit</span>
        <span class="live-included-chip">✓ Helm</span>
        <span class="live-included-chip">✓ Jas Hujan</span>
        <span class="live-included-chip">✓ Toolkit</span>
        <span class="live-included-chip">✓ Cairan Ban</span>
        <span class="live-included-chip">✓ Cover Plat</span>
      </div>
      <div class="live-syarat">Syarat Pengajuan: Foto KTP & Kartu Keluarga (KK)</div>
      <div class="live-divider"></div>
      <div class="live-dealer-bottom">
        <span class="name">Dion</span> · 0851-5507-0692
      </div>
    `;
    
    // Sisipkan card ke dalam kotak hasil (setelah meta DP/Tenor)
    var meta = resultCard.querySelector('.result-meta');
    if (meta) meta.after(card); else resultCard.appendChild(card);

    // 5. Buat Badge "Kuota Terbatas"
    var badges = document.createElement('div');
    badges.className = 'live-result-badges';
    badges.innerHTML = `<div class="live-badge">🔥 Kuota Terbatas</div>`;
    resultCard.prepend(badges);

    // 6. Teks Setara Per Hari
    var resultVal = document.getElementById('resultValue');
    if (resultVal && !document.querySelector('.live-per-day')) {
      var perDay = document.createElement('div');
      perDay.className = 'live-per-day';
      perDay.id = 'live-per-day';
      resultVal.after(perDay);
    }

    // 7. Buat Modal Pop-up Full Screen
    var modal = document.createElement('div');
    modal.className = 'live-popup-modal';
    modal.id = 'liveModal';
    modal.innerHTML = `
      <div class="live-popup-content">
        <button class="popup-close" onclick="document.getElementById('liveModal').classList.remove('show')">✕</button>
        <div class="popup-brand">Honda Bandung</div>
        <div class="popup-motor" id="popup-motor">New BeAT CBS</div>
        
        <div class="popup-row">
          <span>Harga OTR</span>
          <strong id="popup-otr">Rp 0</strong>
        </div>
        <div class="popup-row">
          <span>Uang Muka (DP)</span>
          <strong id="popup-dp">Rp 0</strong>
        </div>
        <div class="popup-row">
          <span>Tenor</span>
          <strong id="popup-tenor">0 bln</strong>
        </div>

        <div class="popup-cicilan">
          <div style="font-size:12px;color:#666;margin-bottom:4px;font-weight:700;">CICILAN PER BULAN</div>
          <div id="popup-cicilan-val">Rp 0</div>
        </div>

        <div class="popup-syarat-box">
          <div class="popup-syarat-title">KELENGKAPAN:</div>
          <div class="popup-syarat-list">Unit, Helm, Jas Hujan, Toolkit, Cairan Ban, Cover Plat.</div>
          <div class="popup-syarat-title" style="margin-top:8px;">SYARAT PENGAJUAN:</div>
          <div class="popup-syarat-list">Foto KTP & Kartu Keluarga (KK)</div>
        </div>

        <div class="popup-wa">
          Hubungi Dealer:<br>Dion · 0851-5507-0692
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    return true;
  }

  // Fungsi Buka Pop-up
  function openPopup() {
    // Ambil data terbaru dari DOM sebelum dibuka
    var motor = document.getElementById('motorName').textContent;
    var otr = document.getElementById('motorPrice').textContent.replace('OTR ', '');
    var dp = document.getElementById('resultDp').textContent;
    var tenor = document.getElementById('resultTenor').textContent;
    var cicilan = document.getElementById('resultValue').textContent.replace('/bln', '');

    document.getElementById('popup-motor').textContent = motor;
    document.getElementById('popup-otr').textContent = otr;
    document.getElementById('popup-dp').textContent = dp;
    document.getElementById('popup-tenor').textContent = tenor;
    document.getElementById('popup-cicilan-val').textContent = cicilan;

    document.getElementById('liveModal').classList.add('show');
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
