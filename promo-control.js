/* =========================================================
   promo-control.js — Mesin Eksekusi Promo (1/2)
   ========================================================= */
(function () {
  'use strict';

  var isPromoActive = false;

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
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

    var motorName = motorEl.textContent;
    var rule = window.PROMO_RULES[motorName];
    if (!rule) {
      if (!isPromoActive) btn.style.display = 'none';
      return;
    }

    var slider = document.getElementById('dpSlider');
    if (!slider || !window.DATA_MOTOR[motorName]) return;

    var opts = Object.keys(window.DATA_MOTOR[motorName].tabel)
      .map(Number)
      .sort(function (a, b) { return a - b; });
    var trueDp = opts[parseInt(slider.value, 10)];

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

    var motorEl = document.getElementById('motorName');
    var motorPrice = document.getElementById('motorPrice');
    if (motorEl && motorPrice && window.DATA_MOTOR && window.DATA_MOTOR[motorEl.textContent]) {
      motorPrice.textContent = formatRp(window.DATA_MOTOR[motorEl.textContent].harga);
    }

    var dpValueEl = document.getElementById('dpValue');
    if (dpValueEl) dpValueEl.innerHTML = dpValueEl.textContent;
    var dpResultEl = document.getElementById('resultDp');
    if (dpResultEl) dpResultEl.innerHTML = dpResultEl.textContent;
    var resultValue = document.getElementById('resultValue');
    if (resultValue) resultValue.innerHTML = resultValue.textContent;

    var slider = document.getElementById('dpSlider');
    if (slider) slider.dispatchEvent(new Event('input'));
  }

  window.forceResetPromo = function () {
    if (isPromoActive) {
      resetPromoUI();
    }
  };
  function togglePromo() {
    var motorEl = document.getElementById('motorName');
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var btn = document.getElementById('promo-btn-float');

    if (!motorEl || !tenorEl || !window.PROMO_RULES || !window.DATA_MOTOR) return;
    var motorName = motorEl.textContent;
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

      var newDp = trueDp - promo.subsidiDp;
      var trueCicilan = window.DATA_MOTOR[motorName].tabel[trueDp][tenor];
      var newCicilan = trueCicilan - (promo.diskonCicilan || 0);

      var dpValueEl = document.getElementById('dpValue');
      var dpResultEl = document.getElementById('resultDp');
      var resultValue = document.getElementById('resultValue');
      var cicilanSmall = document.getElementById('cicilanValueSmall');
      var motorPrice = document.getElementById('motorPrice');

      if (dpValueEl) {
        dpValueEl.innerHTML =
          '<span style="text-decoration:line-through;color:var(--text-3);font-size:16px;font-weight:600;">' +
          formatRp(trueDp) +
          '</span><br><span style="color:#E60012;font-size:24px;font-weight:900;">' +
          formatRp(newDp) +
          '</span>';
      }
      if (dpResultEl) {
        dpResultEl.innerHTML =
          '<span style="text-decoration:line-through;color:var(--text-3);font-size:10px;display:block;margin-bottom:2px;">' +
          formatRp(trueDp) +
          '</span>' +
          formatRp(newDp);
      }
      if (resultValue) resultValue.innerHTML = formatRp(newCicilan) + '<small>/bln</small>';
      if (cicilanSmall) cicilanSmall.textContent = formatRp(newCicilan);

      if (rule.cashDiscount && motorPrice) {
        var originalOtr = window.DATA_MOTOR[motorName].harga;
        var newOtr = originalOtr - rule.cashDiscount;
        motorPrice.textContent = formatRp(newOtr);
      }

      var resultCard = document.querySelector('.result');
      if (resultCard && !document.getElementById('promo-badge')) {
        var badge = document.createElement('div');
        badge.id = 'promo-badge';
        badge.style.cssText =
          'display:inline-block;background:#E60012;color:#fff;font-size:10px;font-weight:800;padding:4px 8px;border-radius:6px;margin-bottom:8px;text-transform:uppercase;letter-spacing:1px;box-shadow:0 2px 8px rgba(230,0,18,0.3);';
        badge.innerHTML = '🔥 Promo Spesial';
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
    if (!actionsRow) {
      setTimeout(init, 500);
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
        if (isPromoActive) {
          resetPromoUI();
        }
        setTimeout(checkPromoEligibility, 150);
      }
    });

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && (e.target.closest('.tenor-chip') || e.target.closest('.motor-item'))) {
        if (isPromoActive) {
          resetPromoUI();
        }
        setTimeout(checkPromoEligibility, 300);
      }
    });

    setTimeout(checkPromoEligibility, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
