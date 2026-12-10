/* =========================================================
   promo-beat.js — Subsidi DP Beat Series (Versi Anti-Loncat)
   ========================================================= */
(function () {
  'use strict';

  var PROMO_CONFIG = {
    "New BeAT CBS": { triggerDp: 3000000, promoDp: 700000 },
    "New BeAT CBS ISS DELUXE": { triggerDp: 3200000, promoDp: 700000 },
    "New BeAT CBS ISS DELUXE SMARTKEY": { triggerDp: 3200000, promoDp: 700000 },
    "New BeAT Street": { triggerDp: 3200000, promoDp: 700000 }
  };

  var isApplying = false;
  var dpObserver = null;

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function injectStyles() {
    if (document.getElementById('promo-beat-style')) return;
    var style = document.createElement('style');
    style.id = 'promo-beat-style';
    style.textContent = `
      #promo-badge {
        display: inline-block;
        background: #E60012;
        color: #fff;
        font-size: 10px;
        font-weight: 800;
        padding: 4px 8px;
        border-radius: 6px;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 1px;
        animation: fadeUp .3s ease;
        box-shadow: 0 2px 8px rgba(230,0,18,0.3);
      }
      @media (orientation: landscape) {
        #promo-badge { font-size: 8px !important; padding: 2px 6px !important; margin-bottom: 4px !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function checkPromo() {
    if (isApplying) return;

    var motorNameEl = document.getElementById('motorName');
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var dpEl = document.getElementById('resultDp');
    
    if (!motorNameEl || !tenorEl || !dpEl) return;

    var motorName = motorNameEl.textContent;
    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    
    // Ambil angka DP dengan aman
    var dpStr = dpEl.textContent.replace(/[^0-9]/g, '');
    var currentDp = parseInt(dpStr, 10);
    
    var promo = PROMO_CONFIG[motorName];
    var match = false;
    
    // Cek kecocokan (Tenor 35 & DP Trigger)
    if (promo && tenor === 35 && currentDp === promo.triggerDp) {
      match = true;
    }
    
    var badge = document.getElementById('promo-badge');
    
    if (match) {
      if (window.__isPromoActive) return; // Sedang aktif, abaikan
      
      isApplying = true;
      window.__isPromoActive = true;
      
      if (dpObserver) dpObserver.disconnect(); // Matikan radar sementara

      // 1. Ubah Tampilan DP di Slider Card
      var dpValueEl = document.getElementById('dpValue');
      dpValueEl.innerHTML = `
        <span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">${formatRp(promo.triggerDp)}</span><br>
        <span style="color:#E60012;font-size:24px;font-weight:900;">${formatRp(promo.promoDp)}</span>
      `;
      
      // 2. Ubah Rincian DP di Kotak Hasil
      dpEl.innerHTML = `
        <span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">${formatRp(promo.triggerDp)}</span>
        ${formatRp(promo.promoDp)}
      `;
      
      // 3. Tambah Badge Promo
      var resultCard = document.querySelector('.result');
      if (resultCard && !badge) {
        var newBadge = document.createElement('div');
        newBadge.id = 'promo-badge';
        newBadge.innerHTML = `🔥 Subsidi DP ${formatRp(promo.promoDp)}`;
        var label = resultCard.querySelector('.result-label');
        if (label) resultCard.insertBefore(newBadge, label);
        else resultCard.insertBefore(newBadge, resultCard.firstChild);
      }
      
      setTimeout(function() {
        isApplying = false;
        startObserver(); // Nyalakan radar lagi
      }, 100);
      
    } else {
      if (!window.__isPromoActive) return;
      
      isApplying = true;
      window.__isPromoActive = false;
      
      if (badge) badge.remove();
      
      // Biarkan index.html me-reset tampilan secara natural saat slider digeser
      setTimeout(function() {
        isApplying = false;
      }, 100);
    }
  }

  // Radar Pemantau Angka
  function startObserver() {
    var target = document.getElementById('resultDp');
    if (!target) return;
    if (dpObserver) dpObserver.disconnect();
    
    dpObserver = new MutationObserver(function() {
      // Tunggu sebentar agar angka animasi di index.html selesai
      setTimeout(checkPromo, 150); 
    });
    dpObserver.observe(target, { childList: true, characterData: true, subtree: true });
  }

  // Penyadap Tombol WhatsApp (Agar pesan WA menginfokan Subsidi DP)
  function hijackWA() {
    document.addEventListener('click', function(e) {
      var btn = e.target.closest('#waBtn');
      if (btn && window.__isPromoActive) {
        e.stopImmediatePropagation(); // Cegah pesan normal dari index.html
        e.preventDefault();
        
        var motor = document.getElementById('motorName').textContent;
        var promo = PROMO_CONFIG[motor];
        if (!promo) return;
        
        var cicilanText = document.getElementById('resultValue').textContent.replace(/[^0-9]/g, '');
        var cicilan = parseInt(cicilanText, 10);
        
        var msg = 'Halo Dion, saya dari website simulasi.\n\n🏍️ Motor: ' + motor + '\n🔥 PROMO SUBSIDI DP\n💵 DP: ' + formatRp(promo.promoDp) + ' (Normal: ' + formatRp(promo.triggerDp) + ')\n📅 Tenor: 35 bulan\n📊 Cicilan: ' + formatRp(cicilan) + '/bulan\n\nMohon dibantu prosesnya.';
        var url = 'https://wa.me/6285155070692?text=' + encodeURIComponent(msg);
        window.open(url, '_blank');
      }
    }, true); // Gunakan capture phase agar berjalan lebih dulu
  }

  function init() {
    injectStyles();
    hijackWA();
    
    // Mulai pantau
    setTimeout(startObserver, 500);
    
    // Jika ganti motor/tenor, cek ulang
    document.addEventListener('click', function(e) {
      if (e.target.closest('.tenor-chip') || e.target.closest('.motor-item')) {
        setTimeout(checkPromo, 300);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
