/* =========================================================
   promo-beat.js — Subsidi DP Beat Series (Bayar 700rb, Cicilan DP Besar)
   ========================================================= */
(function () {
  'use strict';

  /* === KONFIGURASI PROMO === */
  var PROMO_CONFIG = {
    "New BeAT CBS": { triggerDp: 3000000, promoDp: 700000 },
    "New BeAT CBS ISS DELUXE": { triggerDp: 3200000, promoDp: 700000 },
    "New BeAT CBS ISS DELUXE SMARTKEY": { triggerDp: 3200000, promoDp: 700000 },
    "New BeAT Street": { triggerDp: 3200000, promoDp: 700000 }
  };

  var isPromoActive = false;
  var timeoutId = null;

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
    var motorNameEl = document.getElementById('motorName');
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var dpEl = document.getElementById('resultDp');
    
    if (!motorNameEl || !tenorEl || !dpEl) return;

    var motorName = motorNameEl.textContent;
    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    
    // Baca index DP saat ini
    var dpStr = dpEl.textContent.replace(/[^0-9]/g, '');
    // Jika sedang aktif promo, teksnya mengandung 700000. Kita harus ambil DP aslinya
    var currentDp = window.__promoActiveDp ? window.__promoActiveDp : parseInt(dpStr, 10);
    
    var promo = PROMO_CONFIG[motorName];
    var match = false;
    
    // Cek apakah memenuhi syarat promo (Tenor 35 & DP trigger)
    if (promo && tenor === 35 && currentDp === promo.triggerDp) {
      match = true;
    }
    
    var badge = document.getElementById('promo-badge');
    
    if (match) {
      if (isPromoActive) return;
      isPromoActive = true;
      window.__isPromoActive = true;
      window.__promoActiveDp = promo.triggerDp; // Simpan DP asli untuk validasi selanjutnya
      
      // 1. Ubah Tampilan DP di Slider Card (Coret)
      var dpValueEl = document.getElementById('dpValue');
      dpValueEl.innerHTML = `
        <span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">${formatRp(promo.triggerDp)}</span><br>
        <span style="color:#E60012;font-size:24px;font-weight:900;">${formatRp(promo.promoDp)}</span>
      `;
      
      // 2. Ubah Rincian DP di Kotak Hasil (Coret)
      dpEl.innerHTML = `
        <span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">${formatRp(promo.triggerDp)}</span>
        ${formatRp(promo.promoDp)}
      `;
      
      // NOTE: Cicilan TIDAK KITA UBAH. Biarkan sistem menghitung menggunakan DP trigger (3jt/3,2jt).
      
      // 3. Tambah Banner/Badge Promo
      var resultCard = document.querySelector('.result');
      if (resultCard && !badge) {
        var newBadge = document.createElement('div');
        newBadge.id = 'promo-badge';
        newBadge.innerHTML = `🔥 Subsidi DP ${formatRp(promo.promoDp)}`;
        var label = resultCard.querySelector('.result-label');
        if (label) resultCard.insertBefore(newBadge, label);
        else resultCard.insertBefore(newBadge, resultCard.firstChild);
      }
      
    } else {
      if (!isPromoActive) return;
      isPromoActive = false;
      window.__isPromoActive = false;
      window.__promoActiveDp = null;
      
      // Hapus badge. DOM DP & Cicilan otomatis di-reset oleh index.html
      if (badge) badge.remove();
    }
  }

  function scheduleCheck() {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(checkPromo, 60);
  }

  function init() {
    injectStyles();
    
    // Pantau geseran slider dan klik motor/tenor
    document.addEventListener('input', function(e) {
      if (e.target.classList.contains('slider')) scheduleCheck();
    });
    
    document.addEventListener('click', function(e) {
      if (e.target.closest('.tenor-chip') || e.target.closest('.motor-item')) scheduleCheck();
    });

    // Penyadap Pesan WhatsApp
    var origCreate = document.createElement;
    document.createElement = function(tagName) {
      var el = origCreate.call(document, tagName);
      if (tagName && tagName.toLowerCase() === 'a') {
        var origClick = el.click;
        el.click = function() {
          if (window.__isPromoActive && el.href && el.href.includes('wa.me') && el.href.includes('text=')) {
            var motor = document.getElementById('motorName').textContent;
            var promo = PROMO_CONFIG[motor];
            if (promo) {
              var cicilanText = document.getElementById('resultValue').textContent.replace(/[^0-9]/g, '');
              var cicilan = parseInt(cicilanText, 10);
              
              var msg = 'Halo Dion, saya dari website simulasi.\n\n🏍️ Motor: ' + motor + '\n🔥 PROMO SUBSIDI DP\n💵 DP: ' + formatRp(promo.promoDp) + ' (Normal: ' + formatRp(promo.triggerDp) + ')\n📅 Tenor: 35 bulan\n📊 Cicilan: ' + formatRp(cicilan) + '/bulan\n\nMohon dibantu prosesnya.';
              el.href = 'https://wa.me/6285155070692?text=' + encodeURIComponent(msg);
            }
          }
          if (origClick) return origClick.apply(el, arguments);
          else return HTMLElement.prototype.click.apply(el, arguments);
        };
      }
      return el;
    };
    
    // Cek kondisi pertama kali web dibuka
    setTimeout(checkPromo, 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
