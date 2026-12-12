/* =========================================================
   promo-control.js — Mesin Eksekusi Promo (Anti-Nyangkut)
   ========================================================= */
(function () {
  'use strict';

  var isPromoActive = false;

  function formatRp(n) { return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = `
      #promo-btn-float { display: none; }
      #promo-btn-float.active { background: #E60012 !important; color: #FFF !important; }
      [data-theme="dark"] #promo-btn-float.active { background: #FF1F32 !important; }
    `;
    document.head.appendChild(style);
  }

  function checkPromoEligibility() {
    var motorName = document.getElementById('motorName').textContent;
    var btn = document.getElementById('promo-btn-float');
    if (!btn || !window.PROMO_RULES) return;

    var rule = window.PROMO_RULES[motorName];
    if (!rule) {
      if (!isPromoActive) btn.style.display = 'none';
      return;
    }

    var slider = document.getElementById('dpSlider');
    var opts = Object.keys(window.DATA_MOTOR[motorName].tabel).map(Number).sort(function(a,b){ return a-b; });
    var trueDp = opts[parseInt(slider.value)];

    if (trueDp >= rule.triggerDpMin && !isPromoActive) {
      btn.style.display = 'flex';
      btn.innerHTML = '🔥 Cek Promo';
    } else {
      if (!isPromoActive) btn.style.display = 'none';
    }
  }

  function resetPromoUI() {
    isPromoActive = false;
    window.__isPromoActive = false;
    
    var btn = document.getElementById('promo-btn-float');
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = '🔥 Cek Promo';
    }
    
    var badge = document.getElementById('promo-badge');
    if (badge) badge.remove();
    
    var motorName = document.getElementById('motorName').textContent;
    if (window.DATA_MOTOR && window.DATA_MOTOR[motorName]) {
      document.getElementById('motorPrice').textContent = 'OTR ' + formatRp(window.DATA_MOTOR[motorName].harga);
    }

    // Hapus paksa tag HTML (coretan) agar kalkulator bisa membaca angka normal lagi
    var dpValueEl = document.getElementById('dpValue');
    if (dpValueEl) dpValueEl.innerHTML = dpValueEl.textContent;
    var dpResultEl = document.getElementById('resultDp');
    if (dpResultEl) dpResultEl.innerHTML = dpResultEl.textContent;
    var resultValue = document.getElementById('resultValue');
    if (resultValue) resultValue.innerHTML = resultValue.textContent;

    // Trigger update
    var slider = document.getElementById('dpSlider');
    if (slider) slider.dispatchEvent(new Event('input'));
  }

  // === TOMBOL DARURAT (Bisa dipanggil dari luar) ===
  window.forceResetPromo = function() {
    if (isPromoActive) {
      resetPromoUI();
    }
  };

  function togglePromo() {
    var motorName = document.getElementById('motorName').textContent;
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var btn = document.getElementById('promo-btn-float');
    
    if (!tenorEl || !window.PROMO_RULES[motorName]) return;

    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    var rule = window.PROMO_RULES[motorName];
    
    var slider = document.getElementById('dpSlider');
    var opts = Object.keys(window.DATA_MOTOR[motorName].tabel).map(Number).sort(function(a,b){ return a-b; });
    var trueDp = opts[parseInt(slider.value)];

    if (!isPromoActive) {
      var promo = rule.promos[tenor];
      if (!promo) {
        alert('Tidak ada promo untuk tenor ' + tenor + ' bulan pada motor ini.');
        return;
      }

      isPromoActive = true;
      window.__isPromoActive = true;
      btn.classList.add('active');
      btn.innerHTML = '🔥 Promo Aktif';

      var newDp = trueDp - promo.subsidiDp;
      var trueCicilan = window.DATA_MOTOR[motorName].tabel[trueDp][tenor];
      var newCicilan = trueCicilan - (promo.diskonCicilan || 0);

      var dpValueEl = document.getElementById('dpValue');
      var dpResultEl = document.getElementById('resultDp');
      var resultValue = document.getElementById('resultValue');
      var cicilanSmall = document.getElementById('cicilanValueSmall');
      var motorPrice = document.getElementById('motorPrice');

      dpValueEl.innerHTML = `<span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">${formatRp(trueDp)}</span><br><span style="color:#E60012;font-size:24px;font-weight:900;">${formatRp(newDp)}</span>`;
      dpResultEl.innerHTML = `<span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">${formatRp(trueDp)}</span>${formatRp(newDp)}`;

      if (resultValue) resultValue.innerHTML = formatRp(newCicilan) + '<small>/bln</small>';
      if (cicilanSmall) cicilanSmall.textContent = formatRp(newCicilan);

      if (rule.cashDiscount) {
        var originalOtr = window.DATA_MOTOR[motorName].harga;
        var newOtr = originalOtr - rule.cashDiscount;
        motorPrice.innerHTML = `OTR <span style="text-decoration:line-through;color:var(--text-3);font-size:12px;">${formatRp(originalOtr)}</span> ${formatRp(newOtr)}`;
      }

      var resultCard = document.querySelector('.result');
      if (!document.getElementById('promo-badge')) {
        var badge = document.createElement('div');
        badge.id = 'promo-badge';
        badge.style = 'display:inline-block; background:#E60012; color:#fff; font-size:10px; font-weight:800; padding:4px 8px; border-radius:6px; margin-bottom:8px; text-transform:uppercase; letter-spacing:1px; animation:fadeUp .3s ease; box-shadow:0 2px 8px rgba(230,0,18,0.3);';
        badge.innerHTML = `🔥 Promo Spesial`;
        var label = resultCard.querySelector('.result-label');
        if (label) resultCard.insertBefore(badge, label);
      }

    } else {
      resetPromoUI();
      setTimeout(checkPromoEligibility, 100);
    }
  }

  function init() {
    injectStyles();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) { setTimeout(init, 500); return; }
    if (document.getElementById('promo-btn-float')) return;

    var btn = document.createElement('div');
    btn.id = 'promo-btn-float';
    btn.className = 'live-btn';
    btn.onclick = togglePromo;
    actionsRow.insertBefore(btn, actionsRow.firstChild);

    document.addEventListener('input', function(e) {
      if (e.target.id === 'dpSlider') {
        if (isPromoActive) {
          resetPromoUI(); 
        }
        setTimeout(checkPromoEligibility, 150);
      }
    });

    document.addEventListener('click', function(e) {
      if (e.target.closest('.tenor-chip') || e.target.closest('.motor-item')) {
        if (isPromoActive) {
          resetPromoUI();
        }
        setTimeout(checkPromoEligibility, 300);
      }
    });

    setTimeout(checkPromoEligibility, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
