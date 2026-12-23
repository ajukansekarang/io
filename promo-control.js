/* =========================================================
   promo-control.js — Mesin Eksekusi Promo Terpadu (v233)
   Satu sumber kebenaran untuk Tombol Api (#psdFlamePromoBtn),
   Kartu Hasil (#resultCard), & Card Rincian (#liveModal).
   ========================================================= */
(function () {
  'use strict';

  var isPromoActive = false;
  var PROMO_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>';

  function formatRp(n) {
    return 'Rp ' + Math.max(0, Math.round(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function isCashMode() {
    var rv = document.getElementById('resultValue');
    if (rv && String(rv.textContent || '').toUpperCase().indexOf('CASH') !== -1) return true;
    var activeChip = document.querySelector('.tenor-chip.is-active');
    if (activeChip && String(activeChip.dataset.tenor || activeChip.textContent || '').toLowerCase().indexOf('cash') !== -1) return true;
    return false;
  }

  function getActiveTenor() {
    var tenorEl = document.querySelector('.tenor-chip.is-active');
    var t = tenorEl ? parseInt(tenorEl.dataset.tenor, 10) : 0;
    if (!t || isNaN(t)) {
      var resTenor = document.getElementById('resultTenor');
      t = resTenor ? (parseInt(String(resTenor.textContent || '').replace(/[^0-9]/g, ''), 10) || 35) : 35;
    }
    return t;
  }

  function getPromoState() {
    var motorEl = document.getElementById('motorName');
    var motorName = motorEl ? String(motorEl.textContent || '').trim() : '';
    var data = (window.DATA_MOTOR && motorName) ? window.DATA_MOTOR[motorName] : null;
    var rule = (window.PROMO_RULES && motorName) ? window.PROMO_RULES[motorName] : null;
    var cash = isCashMode();
    var tenor = getActiveTenor();
    var trueOtr = data ? (Number(data.harga || data.otr || 0) || 0) : 0;

    if (!data) {
      return { eligible: false, active: false, isCash: cash, motorName: motorName, tenor: tenor, newTenor: tenor, potTenor: 0, trueDp: 0, newDp: 0, subDp: 0, trueCicilan: 0, newCicilan: 0, dCic: 0, trueOtr: 0, netOtr: 0, cashDiscount: 0 };
    }

    var tbl = data.tabel || data.dp || {};
    var opts = Object.keys(tbl).map(Number).filter(function (x) { return !isNaN(x); }).sort(function (a, b) { return a - b; });
    var slider = document.getElementById('dpSlider');
    var sIdx = slider ? parseInt(slider.value, 10) : 0;
    var trueDp = (opts.length && !isNaN(sIdx) && opts[sIdx] != null) ? opts[sIdx] : (opts[0] || 0);
    var trueCicilan = (tbl[trueDp] && tbl[trueDp][tenor]) ? Number(tbl[trueDp][tenor]) : 0;

    if (!rule) {
      return { eligible: false, active: false, isCash: cash, motorName: motorName, tenor: tenor, newTenor: tenor, potTenor: 0, trueDp: trueDp, newDp: trueDp, subDp: 0, trueCicilan: trueCicilan, newCicilan: trueCicilan, dCic: 0, trueOtr: trueOtr, netOtr: trueOtr, cashDiscount: 0 };
    }

    var cashDisc = (rule.cashDiscount > 0) ? Number(rule.cashDiscount) : 0;
    var prTenor = (!cash && rule.promos && rule.promos[String(tenor)]) ? rule.promos[String(tenor)] : null;
    var eligible = cash ? (cashDisc > 0) : !!(prTenor && trueDp >= (rule.triggerDpMin || 0));

    var subDp = (!cash && prTenor) ? Number(prTenor.subsidiDp || 0) : 0;
    var dCic = (!cash && prTenor) ? Number(prTenor.diskonCicilan || 0) : 0;
    var potTenor = (!cash && prTenor) ? Number(prTenor.potonganTenor || 0) : 0;
    var newTenor = Math.max(1, tenor - potTenor);
    var newDp = Math.max(0, trueDp - subDp);
    var newCicilan = Math.max(0, trueCicilan - dCic);
    var netOtr = Math.max(0, trueOtr - cashDisc);

    return {
      eligible: eligible,
      active: !!(isPromoActive && eligible),
      isCash: cash,
      motorName: motorName,
      tenor: tenor,
      newTenor: newTenor,
      potTenor: potTenor,
      triggerDpMin: Number(rule.triggerDpMin || 0),
      trueDp: trueDp,
      newDp: newDp,
      subDp: subDp,
      trueCicilan: trueCicilan,
      newCicilan: newCicilan,
      dCic: dCic,
      trueOtr: trueOtr,
      netOtr: netOtr,
      cashDiscount: cashDisc
    };
  }

  function injectStyles() {
    if (document.getElementById('promo-control-style')) return;
    var style = document.createElement('style');
    style.id = 'promo-control-style';
    style.textContent = [
      '#promo-btn-float.is-muted { opacity: 0.62; }',
      '#promo-btn-float.active { background: #702B40 !important; color: #FFF !important; opacity: 1 !important; box-shadow: 0 3px 10px rgba(66,27,41,0.38) !important; }',
      '[data-theme="dark"] #promo-btn-float.active { background: #A64C61 !important; color: #FFF !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function emitPromoChanged(state) {
    try {
      window.dispatchEvent(new CustomEvent('honda:promo-changed', { detail: state || getPromoState() }));
    } catch (e) {}
  }

  function updateLegacyFloatBtn(st) {
    var btn = document.getElementById('promo-btn-float');
    if (!btn) return;
    btn.classList.toggle('is-muted', !st.eligible && !st.active);
    btn.classList.toggle('active', st.active);
    btn.innerHTML = PROMO_ICON_SVG + '<span>' + (st.active ? 'Aktif' : 'Promo') + '</span>';
  }

  function applyPromoVisuals(st) {
    var dpValueEl = document.getElementById('dpValue');
    var dpResultEl = document.getElementById('resultDp');
    var resultValue = document.getElementById('resultValue');
    var cicilanSmall = document.getElementById('cicilanValueSmall');
    var motorPrice = document.getElementById('motorPrice');

    if (st.isCash) {
      if (resultValue) resultValue.innerHTML = formatRp(st.netOtr) + '<small> CASH</small>';
      if (motorPrice) motorPrice.textContent = 'OTR ' + formatRp(st.netOtr);
      if (cicilanSmall) cicilanSmall.textContent = formatRp(st.netOtr);
    } else {
      if (dpValueEl) {
        dpValueEl.textContent = formatRp(st.newDp);
      }
      if (dpResultEl) {
        dpResultEl.textContent = formatRp(st.newDp);
      }
      if (resultValue) resultValue.innerHTML = formatRp(st.newCicilan) + '<small>/bln</small>';
      if (cicilanSmall) cicilanSmall.textContent = formatRp(st.newCicilan);
      if (st.cashDiscount && motorPrice) {
        motorPrice.textContent = 'OTR ' + formatRp(st.netOtr);
      }
    }
  }

  function checkPromoEligibility() {
    var st = getPromoState();
    if (window.__isPromoArmed) {
      if (st.eligible) {
        isPromoActive = true;
        window.__isPromoActive = true;
        applyPromoVisuals(st);
      } else {
        isPromoActive = false;
        window.__isPromoActive = false;
        var motorEl = document.getElementById('motorName');
        var motorPrice = document.getElementById('motorPrice');
        if (motorEl && motorPrice && window.DATA_MOTOR && window.DATA_MOTOR[motorEl.textContent]) {
          motorPrice.textContent = 'OTR ' + formatRp(window.DATA_MOTOR[motorEl.textContent].harga || window.DATA_MOTOR[motorEl.textContent].otr || 0);
        }
      }
      st = getPromoState();
      st.armed = true;
      updateLegacyFloatBtn(st);
      emitPromoChanged(st);
      return;
    }
    if (isPromoActive && !st.eligible) {
      resetPromoUI(true);
      return;
    }
    updateLegacyFloatBtn(st);
    emitPromoChanged(st);
  }

  function resetPromoUI(silent) {
    var wasActive = isPromoActive;
    isPromoActive = false;
    window.__isPromoActive = false;

    var badge = document.getElementById('promo-badge');
    if (badge) badge.remove();

    var motorEl = document.getElementById('motorName');
    var motorPrice = document.getElementById('motorPrice');
    if (motorEl && motorPrice && window.DATA_MOTOR && window.DATA_MOTOR[motorEl.textContent]) {
      motorPrice.textContent = 'OTR ' + formatRp(window.DATA_MOTOR[motorEl.textContent].harga || window.DATA_MOTOR[motorEl.textContent].otr || 0);
    }

    if (wasActive && !silent) {
      var slider = document.getElementById('dpSlider');
      if (slider) slider.dispatchEvent(new Event('input'));
    }

    var st = getPromoState();
    updateLegacyFloatBtn(st);
    emitPromoChanged(st);
  }

  window.forceResetPromo = function () {
    if (isPromoActive) {
      resetPromoUI(false);
    } else {
      checkPromoEligibility();
    }
  };

  function togglePromo() {
    var willArm = !window.__isPromoArmed;
    window.__isPromoArmed = willArm;
    if (!willArm) {
      resetPromoUI(false);
      return getPromoState();
    }
    var st = getPromoState();
    if (st.eligible) {
      isPromoActive = true;
      window.__isPromoActive = true;
      applyPromoVisuals(st);
      updateLegacyFloatBtn(st);
      emitPromoChanged(st);
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'promo', duration: 2000 } })); } catch (e) {}
      return st;
    } else {
      var msg = (st.motorName && window.PROMO_RULES && window.PROMO_RULES[st.motorName] && !st.isCash)
        ? ('Promo ON · aktif mulai DP ' + formatRp(st.triggerDpMin))
        : 'Promo ON · belum ada promo di tipe ini';
      if (typeof window.showHondaLiveEvent === 'function') {
        window.showHondaLiveEvent({ eventType: 'info', user: 'Promo', text: msg });
      }
      try { window.dispatchEvent(new CustomEvent('honda:assistant-reaction', { detail: { mode: 'surprised', duration: 1400 } })); } catch (e) {}
      updateLegacyFloatBtn(st);
      emitPromoChanged(st);
      return st;
    }
  }

  window.__getHondaPromoState = getPromoState;
  window.__toggleHondaPromo = togglePromo;
  window.__syncHondaPromo = checkPromoEligibility;

  function bindGlobalListeners() {
    if (window.__hondaPromoBound) return;
    window.__hondaPromoBound = true;

    document.addEventListener('input', function (e) {
      if (e.target && (e.target.id === 'dpSlider' || e.target.id === 'psdDpRange' || e.target.id === 'psdCicilRange')) {
        setTimeout(checkPromoEligibility, 40);
      }
    });

    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && (
        e.target.closest('.tenor-chip') ||
        e.target.closest('.psd-tenor') ||
        e.target.closest('.motor-item') ||
        e.target.closest('.psd-motor-nav') ||
        e.target.closest('.hs-grid-card')
      )) {
        setTimeout(checkPromoEligibility, 120);
      }
    });

    var motorEl = document.getElementById('motorName');
    if (motorEl && window.MutationObserver) {
      var obs = new MutationObserver(function () {
        setTimeout(checkPromoEligibility, 60);
      });
      obs.observe(motorEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function init() {
    injectStyles();
    bindGlobalListeners();
    var actionsRow = document.querySelector('.live-bottom-actions');
    if (actionsRow && !document.getElementById('promo-btn-float')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'promo-btn-float';
      btn.className = 'live-btn';
      btn.innerHTML = PROMO_ICON_SVG + '<span>Promo</span>';
      btn.addEventListener('click', togglePromo);
      actionsRow.prepend(btn);
    }
    checkPromoEligibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', init);
  setTimeout(init, 600);
})();
