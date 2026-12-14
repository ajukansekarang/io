(function () {
  "use strict";

  var PROMO_CONFIG = {
    triggerDpMin: 3000000,
    badgeText: "🎁 Promo DP ≥ 3 Jt",
    title: "Paket Promo Spesial Bandung Raya",
    subtitle: "Berlaku untuk pengajuan DP mulai Rp 3.000.000",
    benefits: [
      "Potongan tenor / angsuran pilihan sesuai program leasing aktif",
      "Proses cepat & dibantu survey ke rumah",
      "Gratis oli awal & servis berkala sesuai ketentuan dealer"
    ]
  };

  var promoBtn = null;
  var promoPanel = null;

  function ensureUI() {
    var dock = document.getElementById("liveBottomActions");
    if (dock && !document.getElementById("promo-btn-float")) {
      promoBtn = document.createElement("button");
      promoBtn.type = "button";
      promoBtn.id = "promo-btn-float";
      promoBtn.className = "pill-btn";
      promoBtn.style.display = "none";
      promoBtn.style.background = "linear-gradient(135deg, rgba(228,5,33,0.45), rgba(255,193,7,0.25))";
      promoBtn.style.borderColor = "rgba(255, 210, 77, 0.55)";
      promoBtn.textContent = PROMO_CONFIG.badgeText;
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
        "bottom:74px",
        "transform:translateX(-50%)",
        "width:min(92vw, 420px)",
        "z-index:9995",
        "background:rgba(16, 20, 28, 0.94)",
        "backdrop-filter:blur(18px)",
        "-webkit-backdrop-filter:blur(18px)",
        "border:1px solid rgba(255,255,255,0.18)",
        "border-radius:18px",
        "padding:14px 16px",
        "color:#fff",
        "box-shadow:0 14px 36px rgba(0,0,0,0.55)"
      ].join(";");

      var listHtml = PROMO_CONFIG.benefits.map(function (b) {
        return "<li style='margin-bottom:6px;'>" + b + "</li>";
      }).join("");

      promoPanel.innerHTML =
        "<div style='display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;'>" +
          "<strong style='font-size:14px;'>" + PROMO_CONFIG.title + "</strong>" +
          "<button type='button' id='promo-close-btn' style='background:none;border:none;color:#fff;font-size:16px;cursor:pointer;'>✕</button>" +
        "</div>" +
        "<div style='font-size:12px;color:rgba(255,255,255,0.72);margin-bottom:10px;'>" + PROMO_CONFIG.subtitle + "</div>" +
        "<ul style='margin:0;padding-left:18px;font-size:12px;line-height:1.45;'>" + listHtml + "</ul>";

      document.body.appendChild(promoPanel);
      document.getElementById("promo-close-btn").addEventListener("click", function () {
        promoPanel.style.display = "none";
      });
    }
  }

  function togglePromoPanel() {
    if (!promoPanel) return;
    promoPanel.style.display = (promoPanel.style.display === "block") ? "none" : "block";
  }

  function checkPromoEligibility() {
    ensureUI();
    if (!promoBtn) return;

    var state = (typeof window.getSimulationState === "function") ? window.getSimulationState() : null;
    var dp = state ? Number(state.dp || 0) : 0;

    if (dp >= PROMO_CONFIG.triggerDpMin) {
      promoBtn.style.display = "inline-flex";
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
