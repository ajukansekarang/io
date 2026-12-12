/* =========================================================
   promo-beat.js — Tombol Manual Promo DP 700rb
   ========================================================= */
(function () {
  'use strict';

  var PROMO_CONFIG = {
    "New BeAT CBS": { triggerDp: 3000000, promoDp: 700000 },
    "New BeAT CBS ISS DELUXE": { triggerDp: 3200000, promoDp: 700000 },
    "New BeAT CBS ISS DELUXE SMARTKEY": { triggerDp: 3200000, promoDp: 700000 },
    "New BeAT Street": { triggerDp: 3200000, promoDp: 700000 }
  };

  var isPromoActive = false;

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = `
      #promo-btn-float {
        position: absolute; top: 16px; left: 16px; z-index: 50;
        background: #FFF; color: #E60012; font-size: 11px; font-weight: 900;
        padding: 8px 12px; border-radius: 20px; border: 2px solid #E60012;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2); cursor: pointer;
        display: none; align-items: center; gap: 4px; transition: transform 0.2s;
      }
      #promo-btn-float:active { transform: scale(0.95); }
      #promo-btn-float.active { background: #E60012; color: #FFF; }
      [data-theme="dark"] #promo-btn-float { background: #1C1C1E; color: #FF1F32; border-color: #FF1F32; }
      [data-theme="dark"] #promo-btn-float.active { background: #FF1F32; color: #FFF; }
      
      @media (orientation: landscape) {
        #promo-btn-float { top: 12px; left: 12px; font-size: 9px; padding: 4px 8px; }
      }
    `;
    document.head.appendChild(style);
  }

  function togglePromo() {
    var motorName = document.getElementById('motorName').textContent;
    var promo = PROMO_CONFIG[motorName];
    
    if (!promo) {
      alert('Promo DP 700rb hanya berlaku untuk Beat Series!');
      return;
    }

    isPromoActive = !isPromoActive;
    window.__isPromoActive = isPromoActive;

    var btn = document.getElementById('promo-btn-float');
    var dpValueEl = document.getElementById('dpValue');
    var dpResultEl = document.getElementById('resultDp');
    var badge = document.getElementById('promo-badge');

    if (isPromoActive) {
      // AKTIFKAN PROMO
      btn.classList.add('active');
      btn.innerHTML = '🔥 Promo Aktif';
      
      // 1. Ubah tampilan DP (Coret)
      var currentDpText = dpValueEl.textContent.replace(/[^0-9]/g, '');
      var currentDp = parseInt(currentDpText, 10);
      
      dpValueEl.innerHTML = `<span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">${formatRp(currentDp)}</span><br><span style="color:#E60012;font-size:24px;font-weight:900;">${formatRp(promo.promoDp)}</span>`;
      dpResultEl.innerHTML = `<span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">${formatRp(currentDp)}</span>${formatRp(promo.promoDp)}`;
      
      // 2. Tambah Badge Promo
      var resultCard = document.querySelector('.result');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'promo-badge';
        badge.style = 'display:inline-block; background:#E60012; color:#fff; font-size:10px; font-weight:800; padding:4px 8px; border-radius:6px; margin-bottom:8px; text-transform:uppercase; letter-spacing:1px; animation:fadeUp .3s ease; box-shadow:0 2px 8px rgba(230,0,18,0.3);';
        badge.innerHTML = `🔥 Subsidi DP ${formatRp(promo.promoDp)}`;
        var label = resultCard.querySelector('.result-label');
        if (label) resultCard.insertBefore(badge, label);
      }
    } else {
      // MATIKAN PROMO (Kembali Normal)
      btn.classList.remove('active');
      btn.innerHTML = '🔥 Cek Promo DP';
      
      if (badge) badge.remove();
      
      // Paksa UI update normal dengan menggoyang slider sedikit
      var slider = document.getElementById('dpSlider');
      slider.dispatchEvent(new Event('input'));
    }
  }

  function checkMotor() {
    var motorName = document.getElementById('motorName').textContent;
    var btn = document.getElementById('promo-btn-float');
    if (!btn) return;

    if (PROMO_CONFIG[motorName]) {
      btn.style.display = 'flex';
    } else {
      btn.style.display = 'none';
      // Jika pindah dari Beat ke motor lain, matikan promo
      if (isPromoActive) {
        isPromoActive = false;
        window.__isPromoActive = false;
        var badge = document.getElementById('promo-badge');
        if (badge) badge.remove();
      }
    }
  }

  function init() {
    injectStyles();

    var resultCard = document.querySelector('.result');
    if (!resultCard) {
      setTimeout(init, 500);
      return;
    }

    var btn = document.createElement('div');
    btn.id = 'promo-btn-float';
    btn.innerHTML = '🔥 Cek Promo DP';
    btn.onclick = togglePromo;
    resultCard.appendChild(btn);

    // Pantau jika user ganti motor atau geser slider (matikan promo)
    document.addEventListener('click', function(e) {
      if (e.target.closest('.motor-item')) setTimeout(checkMotor, 500);
    });
    
    document.addEventListener('input', function(e) {
      if (e.target.id === 'dpSlider' && isPromoActive) {
        isPromoActive = false;
        window.__isPromoActive = false;
        btn.classList.remove('active');
        btn.innerHTML = '🔥 Cek Promo DP';
        var badge = document.getElementById('promo-badge');
        if (badge) badge.remove();
      }
    });

    setTimeout(checkMotor, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
