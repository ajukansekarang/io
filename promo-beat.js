/* =========================================================
   promo-beat.js — DP Coret Khusus Beat Series
   ========================================================= */
(function () {
  'use strict';

  /* === KONFIGURASI PROMO === */
  /* Ubah cicilanPromo jika ada penyesuaian dari FIFGROUP */
  var PROMO_CONFIG = {
    "New BeAT CBS": { triggerDp: 3000000, promoDp: 700000, cicilanPromo: 959000 },
    "New BeAT CBS ISS DELUXE": { triggerDp: 3200000, promoDp: 700000, cicilanPromo: 1004000 },
    "New BeAT CBS ISS DELUXE SMARTKEY": { triggerDp: 3200000, promoDp: 700000, cicilanPromo: 1031000 },
    "New BeAT Street": { triggerDp: 3200000, promoDp: 700000, cicilanPromo: 1009000 }
  };

  var isPromoActive = false;
  var timeoutId = null;

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function formatShort(n) {
    if (n >= 1000000) return (n / 1000000) + 'jt';
    if (n >= 1000) return (n / 1000) + 'rb';
    return n;
  }

  function injectStyles() {
    if (document.getElementById('promo-beat-style')) return;
    var style = document.createElement('style');
    style.id = 'promo-beat-style';
    style.textContent = [
      '#promo-badge {',
      '  display: inline-block;',
      '  background: var(--accent);',
      '  color: #fff;',
      '  font-size: 10px;',
      '  font-weight: 800;',
      '  padding: 4px 8px;',
      '  border-radius: 6px;',
      '  margin-bottom: 8px;',
      '  text-transform: uppercase;',
      '  letter-spacing: 1px;',
      '  animation: fadeUp .3s ease;',
      '  box-shadow: 0 2px 8px rgba(230,0,18,0.3);',
      '}',
      '@media (orientation: landscape) {',
      '  #promo-badge { font-size: 8px !important; padding: 2px 6px !important; margin-bottom: 4px !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function checkPromo() {
    var motorNameEl = document.getElementById('motorName');
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var dpEl = document.getElementById('resultDp');
    
    if (!motorNameEl || !tenorEl || !dpEl) return;

    var motorName = motorNameEl.textContent;
    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    
    // Ambil nilai DP dari text (abaikan Rp dan titik)
    var dpStr = dpEl.textContent.replace(/[^0-9]/g, '');
    var dp = parseInt(dpStr, 10);
    
    var promo = PROMO_CONFIG[motorName];
    var match = false;
    
    // Cek apakah memenuhi syarat promo (Tenor 35 & DP trigger)
    if (promo && tenor === 35 && dp === promo.triggerDp) {
      match = true;
    }
    
    var badge = document.getElementById('promo-badge');
    
    if (match) {
      if (isPromoActive) return;
      isPromoActive = true;
      window.__isPromoActive = true;
      
      // 1. Ubah Tampilan DP (Coret)
      var dpValueEl = document.getElementById('dpValue');
      dpValueEl.innerHTML = '<span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">' + formatRp(promo.triggerDp) + '</span><br><span style="color:var(--accent);font-size:24px;font-weight:900;">' + formatRp(promo.promoDp) + '</span>';
      
      // 2. Ubah Rincian DP di Kotak Hasil
      dpEl.innerHTML = '<span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">' + formatRp(promo.triggerDp) + '</span>' + formatRp(promo.promoDp);
      
      // 3. Ubah Cicilan
      document.getElementById('resultValue').innerHTML = formatRp(promo.cicilanPromo) + '<small>/bln</small>';
      document.getElementById('cicilanValueSmall').textContent = formatRp(promo.cicilanPromo);
      
      // 4. Tambah Banner/Badge Promo
      var resultCard = document.querySelector('.result');
      if (resultCard && !badge) {
        var newBadge = document.createElement('div');
        newBadge.id = 'promo-badge';
        newBadge.innerHTML = '🔥 Promo DP ' + formatShort(promo.promoDp);
        var label = resultCard.querySelector('.result-label');
        if (label) resultCard.insertBefore(newBadge, label);
        else resultCard.insertBefore(newBadge, resultCard.firstChild);
      }
      
    } else {
      if (!isPromoActive) return;
      isPromoActive = false;
      window.__isPromoActive = false;
      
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
              var msg = 'Halo Dion, saya dari website simulasi.\n\n🏍️ Motor: ' + motor + '\n🔥 PROMO DP ' + formatShort(promo.promoDp) + '\n💵 DP: ' + formatRp(promo.promoDp) + '\n📅 Tenor: 35 bulan\n📊 Cicilan: ' + formatRp(promo.cicilanPromo) + '/bulan\n\nMohon dibantu prosesnya.';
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
