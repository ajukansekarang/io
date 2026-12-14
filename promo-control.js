/* =========================================================
   promo-control.js — Kontrol Tombol & Panel Promo (Baca PROMO_RULES)
   ========================================================= */
(function () {
  "use strict";

  var promoBtn = null;
  var promoPanel = null;

  function formatRp(num) {
    var n = Math.round(Number(num) || 0);
    return "Rp " + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function getActivePromoData() {
    var rules = window.PROMO_RULES;
    var state = (typeof window.getSimulationState === "function") ? window.getSimulationState() : null;
    if (!rules || !state || !state.motor) return null;

    var motorPromo = rules[state.motor];
    if (!motorPromo) return null;

    var minDp = Number(motorPromo.triggerDpMin) || 3000000;
    if (Number(state.dp || 0) < minDp) return null;

    var tenorKey = String(state.tenor || "35");
    var tenorDetail = (motorPromo.promos && motorPromo.promos[tenorKey]) ? motorPromo.promos[tenorKey] : null;

    return {
      state: state,
      motorPromo: motorPromo,
      tenorDetail: tenorDetail
    };
  }

  function ensureUI() {
    var dock = document.getElementById("liveBottomActions");
    if (dock && !document.getElementById("promo-btn-float")) {
      promoBtn = document.createElement("button");
      promoBtn.type = "button";
      promoBtn.id = "promo-btn-float";
      promoBtn.className = "pill-btn";
      promoBtn.style.display = "none";
      promoBtn.style.background = "linear-gradient(135deg, rgba(230,0,18,0.48), rgba(255,193,7,0.28))";
      promoBtn.style.borderColor = "rgba(255, 210, 77, 0.6)";
      promoBtn.textContent = "🎁 Cek Promo";
      promoBtn.addEventListener("click", togglePromoPanel);
      dock.appendChild(promoBtn);
    }

    if (!document.getElementById("promo-info-panel")) {
      promoPanel = document.createElement("div");
      promoPanel.id = "promo-info-panel";
      promoPanel.style.cssText = [
        "display:none",
        "position:fixed",
        "left:50%",
        "bottom:72px",
        "transform:translateX(-50%)",
        "width:min(92vw, 410px)",
        "z-index:2147483640",
        "background:rgba(20, 24, 32, 0.96)",
        "backdrop-filter:blur(20px)",
        "-webkit-backdrop-filter:blur(20px)",
        "border:1px solid rgba(255,210,77,0.35)",
        "border-radius:18px",
        "padding:14px 16px",
        "color:#fff",
        "box-shadow:0 16px 38px rgba(0,0,0,0.6)"
      ].join(";");
      document.body.appendChild(promoPanel);
    }
  }

  function renderPanelContent(info) {
    if (!promoPanel || !info) return;
    var td = info.tenorDetail || {};
    var subDp = Number(td.subsidiDp) || 0;
    var discCicil = Number(td.diskonCicilan) || 0;
    var cashDisc = Number(info.motorPromo.cashDiscount) || 0;
    var bayarDp = Math.max(0, Number(info.state.dp || 0) - subDp);
    var cicilanPromo = Math.max(0, Number(info.state.installment || 0) - discCicil);

    promoPanel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '<strong style="font-size:13.5px;color:#ffd166;">🎁 PROMO AKTIF • ' + info.state.motor + '</strong>' +
        '<button type="button" id="promo-close-btn" style="background:none;border:none;color:#fff;font-size:15px;cursor:pointer;">✕</button>' +
      '</div>' +
      '<div style="font-size:12px;line-height:1.5;color:rgba(255,255,255,0.9);">' +
        '• Tenor <strong>' + info.state.tenor + ' Bulan</strong><br>' +
        '• Subsidi DP: <strong>' + formatRp(subDp) + '</strong> (Cukup Bayar DP: <strong>' + formatRp(bayarDp) + '</strong>)<br>' +
        (discCicil > 0 ? '• Potongan Cicilan: <strong>' + formatRp(discCicil) + '/bln</strong> → Jadi <strong>' + formatRp(cicilanPromo) + '/bln</strong><br>' : '') +
        '• Diskon Pembelian Cash: <strong>' + formatRp(cashDisc) + '</strong>' +
      '</div>';

    var closeBtn = document.getElementById("promo-close-btn");
    if (closeBtn) {
      closeBtn.onclick = function () { promoPanel.style.display = "none"; };
    }
  }

  function togglePromoPanel() {
    if (!promoPanel) return;
    var info = getActivePromoData();
    if (!info) {
      promoPanel.style.display = "none";
      return;
    }
    renderPanelContent(info);
    promoPanel.style.display = (promoPanel.style.display === "block") ? "none" : "block";
  }

  function checkPromoEligibility() {
    ensureUI();
    if (!promoBtn) return;

    var info = getActivePromoData();
    if (info) {
      promoBtn.style.display = "inline-flex";
      if (promoPanel && promoPanel.style.display === "block") {
        renderPanelContent(info);
      }
    } else {
      promoBtn.style.display = "none";
      if (promoPanel) promoPanel.style.display = "none";
    }
  }

  window.checkPromoEligibility = checkPromoEligibility;
  window.addEventListener("honda:simulation-updated", checkPromoEligibility);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", checkPromoEligibility);
  } else {
    checkPromoEligibility();
  }
})();
