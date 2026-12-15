/* =========================================================
   promo-control.js — Mesin Eksekusi Promo (Gaya Tombol iOS)
   ========================================================= */
(function () {
  'use strict';

  var isPromoActive = false;
  var PROMO_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>';

  function formatRp(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
  }

  function injectStyles() {
    if (document.getElementById('promo-control-style')) return;
    var style = document.createElement('style');
    style.id = 'promo-control-style';
    style.textContent = [
      '#promo-btn-float.is-muted { opacity: 0.62; }',
      '#promo-btn-float.active { background: #E60012 !important; color: #FFF !important; opacity: 1 !important; box-shadow: 0 3px 10px rgba(230,0,18,0.35) !important; }',
      '[data-theme="dark"] #promo-btn-float.active { background: #FF3B30 !important; color: #FFF !important; }'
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
        btn.innerHTML = PROMO_ICON_SVG + '<span>Promo</span>';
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
      btn.innerHTML = PROMO_ICON_SVG + '<span>' + (isPromoActive ? 'Aktif' : 'Promo') + '</span>';
    } else {
      btn.classList.add('is-muted');
      btn.innerHTML = PROMO_ICON_SVG + '<span>Promo</span>';
    }
  }

  function resetPromoUI() {
    isPromoActive = false;
    window.__isPromoActive = false;

    var btn = document.getElementById('promo-btn-float');
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = PROMO_ICON_SVG + '<span>Promo</span>';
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
        window.showHondaLiveEvent({ eventType: 'info', user: 'Promo', text: 'Promo khusus aktif di unit BeAT CBS' });
      }
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'surprised', duration: 1500 } })); } catch (e) {}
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
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'surprised', duration: 1500 } })); } catch (e) {}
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
        btn.innerHTML = PROMO_ICON_SVG + '<span>Aktif</span>';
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
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'promo', duration: 2200 } })); } catch (e) {}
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
    btn.innerHTML = PROMO_ICON_SVG + '<span>Promo</span>';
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
