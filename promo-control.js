/* =========================================================
   promo-control.js — Mesin Eksekusi Promo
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
      '#promo-btn-float { display: inline-flex; }',
      '#promo-btn-float.is-muted { opacity: 0.55; }',
      '#promo-btn-float.active { background: #E60012 !important; color: #FFF !important; opacity: 1 !important; }',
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
      if (!isPromoActive) {
        btn.classList.add('is-muted');
        btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg><span>Promo</span>';
      }
      return;
    }

    var slider = document.getElementById('dpSlider');
    if (!slider || !window.DATA_MOTOR[motorName]) return;

    var _tbl = window.DATA_MOTOR[motorName].tabel || window.DATA_MOTOR[motorName].dp;
    var opts = Object.keys(_tbl || {})
      .map(Number)
      .sort(function (a, b) { return a - b; });
    var trueDp = opts[parseInt(slider.value, 10)] || 0;

    if (trueDp >= rule.triggerDpMin || isPromoActive) {
      btn.classList.remove('is-muted');
      btn.innerHTML = isPromoActive ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.4 3.4-1.5 5.4-3.3 7.2C7.1 10.8 6 12.2 6 14.5 6 18.1 8.7 21 12 21s6-2.9 6-6.5c0-2.6-1.4-4.5-3.1-6.5-.4 1.5-1.3 2.4-2.3 2.8.5-2.6-.1-5.8-.6-8.8z"/></svg><span>Promo Aktif</span>' : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg><span>Promo</span>';
    } else {
      btn.classList.add('is-muted');
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg><span>Promo</span>';
    }
  }

  function resetPromoUI() {
    isPromoActive = false;
    window.__isPromoActive = false;

    var btn = document.getElementById('promo-btn-float');
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg><span>Promo</span>';
    }

    var badge = document.getElementById('promo-badge');
    if (badge) badge.remove();

    var motorEl = document.getElementById('motorName');
    var motorPrice = document.getElementById('motorPrice');
    if (motorEl && motorPrice && window.DATA_MOTOR && window.DATA_MOTOR[motorEl.textContent]) {
      motorPrice.textContent = 'OTR ' + formatRp((window.DATA_MOTOR[motorEl.textContent].harga || window.DATA_MOTOR[motorEl.textContent].otr || 0));
    }

    var slider = document.getElementById('dpSlider');
    if (slider) slider.dispatchEvent(new Event('input'));
    checkPromoEligibility();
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

    if (!motorEl || !window.PROMO_RULES || !window.DATA_MOTOR) return;
    var motorName = motorEl.textContent;
    var rule = window.PROMO_RULES[motorName];
    if (!rule) {
      if (typeof window.showHondaLiveEvent === 'function') {
        window.showHondaLiveEvent({ eventType: 'info', user: 'Promo', text: 'Promo khusus aktif di unit ' + motorName + ' / BeAT CBS' });
      }
      return;
    }

    var tenor = tenorEl ? parseInt(tenorEl.dataset.tenor, 10) : 35;
    var slider = document.getElementById('dpSlider');
    var _tbl = window.DATA_MOTOR[motorName].tabel || window.DATA_MOTOR[motorName].dp;
    var opts = Object.keys(_tbl || {})
      .map(Number)
      .sort(function (a, b) { return a - b; });
    var trueDp = opts[parseInt(slider ? slider.value : 0, 10)] || opts[0];

    if (trueDp < rule.triggerDpMin && !isPromoActive) {
      if (typeof window.showHondaLiveEvent === 'function') {
        window.showHondaLiveEvent({ eventType: 'info', user: 'Promo DP', text: 'Promo aktif mulai DP ' + formatRp(rule.triggerDpMin) });
      }
      return;
    }

    if (!isPromoActive) {
      var promo = rule.promos && rule.promos[tenor];
      if (!promo) return;

      isPromoActive = true;
      window.__isPromoActive = true;
      if (btn) {
        btn.classList.add('active');
        btn.classList.remove('is-muted');
        btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c.4 3.4-1.5 5.4-3.3 7.2C7.1 10.8 6 12.2 6 14.5 6 18.1 8.7 21 12 21s6-2.9 6-6.5c0-2.6-1.4-4.5-3.1-6.5-.4 1.5-1.3 2.4-2.3 2.8.5-2.6-.1-5.8-.6-8.8z"/></svg><span>Promo Aktif</span>';
      }

      var newDp = Math.max(0, trueDp - promo.subsidiDp);
      var trueCicilan = (_tbl && _tbl[trueDp] && _tbl[trueDp][tenor]) || 0;
      var newCicilan = Math.max(0, trueCicilan - (promo.diskonCicilan || 0));

      var dpValueEl = document.getElementById('dpValue');
      var dpResultEl = document.getElementById('resultDp');
      var resultValue = document.getElementById('resultValue');
      var cicilanSmall = document.getElementById('cicilanValueSmall');
      var motorPrice = document.getElementById('motorPrice');

      if (dpValueEl) {
        dpValueEl.innerHTML =
          '<span style="text-decoration:line-through;color:var(--text-3);font-size:13px;font-weight:600;">' +
          formatRp(trueDp) +
          '</span><br><span style="color:#E60012;font-size:20px;font-weight:900;">' +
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
        motorPrice.textContent = 'OTR ' + formatRp(((window.DATA_MOTOR[motorName].harga || window.DATA_MOTOR[motorName].otr || 0) - rule.cashDiscount));
      }
    } else {
      resetPromoUI();
    }
  }

  function init() {
    injectStyles();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (!actionsRow) {
      setTimeout(init, 300);
      return;
    }
    if (document.getElementById('promo-btn-float')) {
      checkPromoEligibility();
      return;
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'promo-btn-float';
    btn.className = 'live-btn';
    btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg><span>Promo</span>';
    btn.addEventListener('click', togglePromo);
    actionsRow.prepend(btn);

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

    checkPromoEligibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', init);
})();
