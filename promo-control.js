/* =========================================================
   promo-control.js — Mesin Eksekusi Promo (Clean Reset)
   ========================================================= */
(function () {
  'use strict';

  var isPromoActive = false;

  function formatRp(n) {
    return 'Rp ' + Math.round(n || 0).toLocaleString('id-ID');
  }

  function injectStyles() {
    if (document.getElementById('promo-control-style')) return;
    var style = document.createElement('style');
    style.id = 'promo-control-style';
    style.textContent = [
      '#promo-btn-float { display: none; }',
      '#promo-btn-float.active { background: #E60012 !important; color: #FFF !important; }',
      '[data-theme="dark"] #promo-btn-float.active { background: #FF1F32 !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function checkPromoEligibility() {
    var motorEl = document.getElementById('motorName');
    var btn = document.getElementById('promo-btn-float');
    if (!motorEl || !btn || !window.PROMO_RULES || !window.DATA_MOTOR) return;

    var motorName = motorEl.textContent.trim();
    var rule = window.PROMO_RULES[motorName];
    if (!rule || !window.DATA_MOTOR[motorName]) {
      if (!isPromoActive) btn.style.display = 'none';
      return;
    }

    var slider = document.getElementById('dpSlider');
    if (!slider) return;

    var opts = Object.keys(window.DATA_MOTOR[motorName].tabel)
      .map(Number)
      .sort(function (a, b) { return a - b; });
    var trueDp = opts[parseInt(slider.value, 10)] || 0;

    if (trueDp >= rule.triggerDpMin && !isPromoActive) {
      btn.style.display = 'flex';
      btn.innerHTML = '🔥 Cek Promo';
    } else if (!isPromoActive) {
      btn.style.display = 'none';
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

    var slider = document.getElementById('dpSlider');
    if (slider) slider.dispatchEvent(new Event('input'));
  }

  window.forceResetPromo = function () {
    if (isPromoActive) resetPromoUI();
    setTimeout(checkPromoEligibility, 150);
  };

  function togglePromo() {
    var motorEl = document.getElementById('motorName');
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var btn = document.getElementById('promo-btn-float');

    if (!motorEl || !tenorEl || !window.PROMO_RULES || !window.DATA_MOTOR) return;
    var motorName = motorEl.textContent.trim();
    var rule = window.PROMO_RULES[motorName];
    if (!rule) return;

    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    var slider = document.getElementById('dpSlider');
    var opts = Object.keys(window.DATA_MOTOR[motorName].tabel)
      .map(Number)
      .sort(function (a, b) { return a - b; });
    var trueDp = opts[parseInt(slider.value, 10)];

    if (!isPromoActive) {
      var promo = rule.promos && rule.promos[tenor];
      if (!promo) {
        alert('Tidak ada promo untuk tenor ' + tenor + ' bulan pada motor ini.');
        return;
      }

      isPromoActive = true;
      window.__isPromoActive = true;
      if (btn) {
        btn.classList.add('active');
        btn.innerHTML = '🔥 Promo Aktif';
      }

      var newDp = Math.max(0, trueDp - promo.subsidiDp);
      var trueCicilan = window.DATA_MOTOR[motorName].tabel[trueDp][tenor];
      var newCicilan = Math.max(0, trueCicilan - (promo.diskonCicilan || 0));

      var dpValueEl = document.getElementById('dpValue');
      var dpResultEl = document.getElementById('resultDp');
      var resultValue = document.getElementById('resultValue');
      var cicilanSmall = document.getElementById('cicilanValueSmall');
      var motorPrice = document.getElementById('motorPrice');

      if (dpValueEl) {
        dpValueEl.innerHTML =
          '<span style="text-decoration:line-through;color:var(--text-3);font-size:13px;font-weight:600;margin-right:4px;">' +
          formatRp(trueDp) +
          '</span><span style="color:#E60012;font-weight:900;">' +
          formatRp(newDp) +
          '</span>';
      }
      if (dpResultEl) {
        dpResultEl.innerHTML =
          '<span style="text-decoration:line-through;opacity:0.75;font-size:10px;display:block;">' +
          formatRp(trueDp) +
          '</span>' +
          formatRp(newDp);
      }
      if (resultValue) resultValue.innerHTML = formatRp(newCicilan) + '<small>/bln</small>';
      if (cicilanSmall) cicilanSmall.textContent = formatRp(newCicilan);

      if (rule.cashDiscount && motorPrice) {
        var originalOtr = window.DATA_MOTOR[motorName].harga;
        motorPrice.textContent = 'OTR ' + formatRp(originalOtr - rule.cashDiscount);
      }
    } else {
      resetPromoUI();
      setTimeout(checkPromoEligibility, 100);
    }
  }

  function init() {
    injectStyles();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) {
      setTimeout(init, 300);
      return;
    }
    if (document.getElementById('promo-btn-float')) return;

    var btn = document.createElement('div');
    btn.id = 'promo-btn-float';
    btn.className = 'live-btn';
    btn.onclick = togglePromo;
    actionsRow.insertBefore(btn, actionsRow.firstChild);

    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'dpSlider') {
        if (isPromoActive) resetPromoUI();
        setTimeout(checkPromoEligibility, 120);
      }
    });

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && (e.target.closest('.tenor-chip') || e.target.closest('.motor-item'))) {
        if (isPromoActive) resetPromoUI();
        setTimeout(checkPromoEligibility, 250);
      }
    });

    setTimeout(checkPromoEligibility, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
