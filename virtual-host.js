(function () {
  "use strict";

  var LINES = [
    "Mangga disimulasikeun, DP 15% geus bisa diproses!",
    "Cek angsuran di layar, enteng pisan keur harian.",
    "Area Bandung & sakitarna, syarat gampang & dibantos."
  ];
  var lineIdx = 0;

  function mountCapsule() {
    var slot = document.getElementById("honda-header-right-slot");
    if (!slot || document.getElementById("vh-eye-capsule")) return;

    var capsule = document.createElement("button");
    capsule.type = "button";
    capsule.id = "vh-eye-capsule";
    capsule.title = "Asisten Virtual Honda";
    capsule.style.cssText = [
      "display:inline-flex",
      "align-items:center",
      "gap:8px",
      "padding:6px 12px",
      "border-radius:999px",
      "background:rgba(255,255,255,0.10)",
      "border:1px solid rgba(255,255,255,0.20)",
      "color:#fff",
      "font-size:11px",
      "font-weight:700",
      "cursor:pointer",
      "max-width:210px"
    ].join(";");

    capsule.innerHTML =
      "<span id='vh-eye-dot' style='width:8px;height:8px;border-radius:50%;background:#2ecc71;flex:0 0 auto;'></span>" +
      "<span id='vh-eye-text' style='white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" + LINES[0] + "</span>";

    capsule.addEventListener("click", function () {
      lineIdx = (lineIdx + 1) % LINES.length;
      var txt = document.getElementById("vh-eye-text");
      if (txt) txt.textContent = LINES[lineIdx];
    });

    slot.appendChild(capsule);
  }

  window.addEventListener("honda:simulation-updated", function (e) {
    mountCapsule();
    var txt = document.getElementById("vh-eye-text");
    var d = e.detail;
    if (txt && d && d.motor) {
      txt.textContent = d.motor + " • DP " + Math.round((d.dp || 0) / 1000000 * 10) / 10 + "jt";
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountCapsule);
  } else {
    mountCapsule();
  }
})();
