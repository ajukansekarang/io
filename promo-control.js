/* =========================================================
   promo-control.js — Tombol & Logika Promo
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
      '#promo-btn-float.active { background: #DC2626 !important; color: #FFF !important; border-color: #DC2626 !important; }',
      '[data-theme="dark"] #promo-btn-float.active { background: #FF453A !important; color: #FFF !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function resetPromoUI() {
    isPromoActive = false;
    window.__isPromoActive = false;

    var btn = document.getElementById('promo-btn-float');
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = '🔥 Promo';
    }

    var badge = document.getElementById('promo-badge');
    if (badge) badge.remove();

    var slider = document.getElementById('dpSlider');
    if (slider) slider.dispatchEvent(new Event('input'));
  }

  window.forceResetPromo = function () {
    if (isPromoActive) resetPromoUI();
  };

  function togglePromo() {
    var motorEl = document.getElementById('motorName');
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var btn = document.getElementById('promo-btn-float');

    if (!motorEl || !tenorEl || !window.DATA_MOTOR) return;
    var motorName = motorEl.textContent.trim();
    var motorObj = window.DATA_MOTOR[motorName];
    if (!motorObj) return;

    var tenor = parseInt(tenorEl.dataset.tenor, 10);
    var slider = document.getElementById('dpSlider');
    var opts = Object.keys(motorObj.tabel || {})
      .map(Number)
      .sort(function (a, b) { return a - b; });
    var trueDp = opts[parseInt(slider ? slider.value : 0, 10)] || opts[0] || 0;

    if (!isPromoActive) {
      var rule = (window.PROMO_RULES && window.PROMO_RULES[motorName]) ? window.PROMO_RULES[motorName] : null;
      var promo = rule && rule.promos ? rule.promos[tenor] : null;

      var subsidiDp = promo ? (promo.subsidiDp || 0) : Math.round((motorObj.harga || 0) * 0.03);
      var diskonCicilan = promo ? (promo.diskonCicilan || 0) : 25000;

      isPromoActive = true;
      window.__isPromoActive = true;
      if (btn) {
        btn.classList.add('active');
        btn.innerHTML = '🔥 Promo ON';
      }

      var newDp = Math.max(0, trueDp - subsidiDp);
      var trueCicilan = (motorObj.tabel[String(trueDp)] && motorObj.tabel[String(trueDp)][String(tenor)]) || 0;
      var newCicilan = Math.max(0, trueCicilan - diskonCicilan);

      var dpValueEl = document.getElementById('dpValue');
      var dpResultEl = document.getElementById('resultDp');
      var resultValue = document.getElementById('resultValue');
      var cicilanSmall = document.getElementById('cicilanValueSmall');

      if (dpValueEl) {
        dpValueEl.innerHTML =
          '<span style="text-decoration:line-through;color:var(--text-3);font-size:12px;font-weight:600;margin-right:4px;">' +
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
      if (resultValue && trueCicilan > 0) resultValue.innerHTML = formatRp(newCicilan) + '<small>/bln</small>';
      if (cicilanSmall && trueCicilan > 0) cicilanSmall.textContent = formatRp(newCicilan);
    } else {
      resetPromoUI();
    }
  }

  function init() {
    injectStyles();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) {
      setTimeout(init, 200);
      return;
    }

    var btn = document.getElementById('promo-btn-float');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'promo-btn-float';
      btn.className = 'live-btn';
      btn.innerHTML = '🔥 Promo';
      actionsRow.insertBefore(btn, actionsRow.firstChild);
    }
    btn.onclick = togglePromo;

    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'dpSlider') {
        if (isPromoActive) resetPromoUI();
      }
    });

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && (e.target.closest('.tenor-chip') || e.target.closest('.motor-item'))) {
        if (isPromoActive) resetPromoUI();
      }
    });
  }

  window.addEventListener('honda:actions-ready', init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
