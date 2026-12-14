/* =========================================================
   virtual-host.js — Satu Pemilik Kapsul Asisten Virtual (#honda-header-right-slot)
   ========================================================= */
(function () {
  "use strict";

  var SUNDA_LINES = [
    "Mangga disimulasikeun, DP 15% geus tiasa diproses!",
    "Cicilan enteng pisan keur harian di Bandung Raya.",
    "Syarat gampang KTP & KK, dibantos nepi ka ACC!"
  ];
  var lineIndex = 0;

  function ensureAssistantHost() {
    var slot = document.getElementById("honda-header-right-slot");
    if (!slot) return null;

    var host = document.getElementById("honda-dynamic-island-host");
    if (!host) {
      host = document.createElement("button");
      host.type = "button";
      host.id = "honda-dynamic-island-host";
      host.style.cssText = [
        "display:inline-flex",
        "align-items:center",
        "gap:8px",
        "padding:6px 12px",
        "border-radius:999px",
        "background:rgba(255,255,255,0.10)",
        "border:1px solid rgba(255,255,255,0.20)",
        "color:#ffffff",
        "font-size:11px",
        "font-weight:700",
        "cursor:pointer",
        "max-width:215px",
        "transition:transform 0.2s ease, border-color 0.2s ease"
      ].join(";");

      host.innerHTML =
        '<span id="vh-eye-capsule" style="display:inline-flex;align-items:center;gap:3px;flex:0 0 auto;">' +
          '<span style="width:6px;height:6px;border-radius:50%;background:#2ecc71;"></span>' +
          '<span style="width:6px;height:6px;border-radius:50%;background:#2ecc71;"></span>' +
        '</span>' +
        '<span id="vh-capsule-text" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + SUNDA_LINES[0] + '</span>';

      host.addEventListener("click", function () {
        lineIndex = (lineIndex + 1) % SUNDA_LINES.length;
        setCapsuleText(SUNDA_LINES[lineIndex]);
      });

      slot.appendChild(host);
    } else if (host.parentNode !== slot) {
      slot.appendChild(host);
    }
    return host;
  }

  function setCapsuleText(msg) {
    ensureAssistantHost();
    var el = document.getElementById("vh-capsule-text");
    if (el && msg) el.textContent = msg;
  }

  window.addEventListener("honda:assistant-reaction", function (e) {
    var d = e.detail || {};
    var host = ensureAssistantHost();
    if (!host) return;

    if (d.mode === "tada") {
      host.style.borderColor = "#ffd166";
      setCapsuleText("Tah ieu angsuranna, enteng pisan!");
      setTimeout(function () { host.style.borderColor = "rgba(255,255,255,0.20)"; }, 900);
    } else if (d.mode === "floor15") {
      setCapsuleText("Minimal DP 15% nya Kang/Teh!");
    } else if (d.mode === "reading" && d.user) {
      setCapsuleText("Ngitung request @" + d.user + "...");
    }
  });

  window.addEventListener("honda:simulation-updated", function (e) {
    var d = e.detail;
    if (d && d.motor) {
      var dpJt = Math.round((Number(d.dp) || 0) / 100000) / 10;
      setCapsuleText(d.motor + " • DP " + dpJt + "jt");
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureAssistantHost);
  } else {
    ensureAssistantHost();
  }
})();
