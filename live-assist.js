/* =========================================================
   live-assist.js — Satu Pemilik Tata Letak Portrait & Landscape
   ========================================================= */
(function () {
  "use strict";

  function syncResponsiveErgonomics() {
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var isPortrait = vh > vw;
    var container = document.querySelector(".container");
    var dock = document.getElementById("liveBottomActions");

    document.body.classList.toggle("is-portrait-mode", isPortrait);
    document.body.classList.toggle("is-landscape-mode", !isPortrait);

    if (container) {
      if (isPortrait) {
        container.style.paddingLeft = "calc(16px + env(safe-area-inset-left))";
        container.style.paddingRight = "calc(16px + env(safe-area-inset-right))";
      } else {
        container.style.paddingLeft = "calc(22px + env(safe-area-inset-left))";
        container.style.paddingRight = "calc(22px + env(safe-area-inset-right))";
      }
    }

    if (dock) {
      dock.style.display = "flex";
      dock.style.justifyContent = "center";
      dock.style.gap = "8px";
    }
  }

  window.addEventListener("resize", syncResponsiveErgonomics);
  window.addEventListener("orientationchange", syncResponsiveErgonomics);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncResponsiveErgonomics);
  } else {
    syncResponsiveErgonomics();
  }
})();
