(function () {
  "use strict";

  function applyLayoutMode() {
    var isPortrait = window.innerHeight > window.innerWidth;
    var dock = document.getElementById("liveBottomActions");
    var cardOutput = document.getElementById("cardOutput");

    document.body.classList.toggle("is-portrait-mode", isPortrait);

    if (dock && cardOutput) {
      if (isPortrait) {
        dock.style.position = "sticky";
        dock.style.bottom = "8px";
        dock.style.zIndex = "50";
      } else {
        dock.style.position = "static";
        dock.style.bottom = "auto";
        dock.style.zIndex = "auto";
      }
    }
  }

  window.addEventListener("resize", applyLayoutMode);
  window.addEventListener("orientationchange", applyLayoutMode);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyLayoutMode);
  } else {
    applyLayoutMode();
  }
})();
