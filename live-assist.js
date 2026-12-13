/* =========================================================
   live-assist.js — Info Dion, No WA & Dealer di Kartu Merah (1/2)
   ========================================================= */
(function () {
  'use strict';

  var SALES_NAME = 'Dion';
  var WA_NUMBER = '085155070692';
  var DEALER_NAME = 'Dealer Honda Bandung';
  var isRendering = false;

  function injectStyle() {
    if (document.getElementById('honda-sales-card-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-sales-card-style';
    style.textContent = [
      '#honda-sales-inside-card {',
      '  margin-top: 12px;',
      '  padding-top: 10px;',
      '  border-top: 1px solid rgba(255, 255, 255, 0.24);',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  flex-wrap: wrap;',
      '  color: #FFFFFF;',
      '}',
      '#honda-sales-inside-card .hsc-left {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 2px;',
      '}',
      '#honda-sales-inside-card .hsc-name {',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  letter-spacing: 0.2px;',
      '  color: #FFFFFF;',
      '}',
      '#honda-sales-inside-card .hsc-dealer {',
      '  font-size: 11px;',
      '  font-weight: 700;',
      '  color: rgba(255, 255, 255, 0.88);',
      '}',
      '#honda-sales-inside-card .hsc-wa {',
      '  font-size: 12.5px;',
      '  font-weight: 900;',
      '  letter-spacing: 0.3px;',
      '  color: #FFFFFF;',
      '  background: rgba(0, 0, 0, 0.22);',
      '  padding: 5px 10px;',
      '  border-radius: 999px;',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  user-select: all;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function hideOldWaOnly() {
    var waEls = document.querySelectorAll(
      'a[href*="wa.me"], a[href*="api.whatsapp.com"], [id*="waBtn"], [id*="wa-btn"], [class*="wa-btn"], [class*="waBtn"]'
    );
    waEls.forEach(function (el) {
      if (el.id === 'honda-sales-inside-card' || el.closest('#honda-sales-inside-card')) return;
      if (el.closest('.live-bottom-actions')) return;
      if (el.style.display !== 'none') {
        el.style.display = 'none';
      }
    });
  }

  function renderInsideResult() {
    if (isRendering) return;
    var resultCard = document.querySelector('.result');
    if (!resultCard) return;

    isRendering = true;
    try {
      injectStyle();
      hideOldWaOnly();

      var box = document.getElementById('honda-sales-inside-card');
      if (!box) {
        box = document.createElement('div');
        box.id = 'honda-sales-inside-card';
        box.innerHTML =
          '<div class="hsc-left">' +
            '<div class="hsc-name">' + SALES_NAME + '</div>' +
            '<div class="hsc-dealer">' + DEALER_NAME + '</div>' +
          '</div>' +
          '<div class="hsc-wa">WA ' + WA_NUMBER + '</div>';
      }

      if (box.parentElement !== resultCard) {
        resultCard.appendChild(box);
      }
    } finally {
      isRendering = false;
    }
  }

  function startAssist() {
    renderInsideResult();
    var target = document.body || document.documentElement;
    if (!target) return;
    new MutationObserver(function () {
      renderInsideResult();
    }).observe(target, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAssist);
  } else {
    startAssist();
  }
})();
