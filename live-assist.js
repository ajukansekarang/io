/* =========================================================
   live-assist.js — Tampilan Hasil, Tombol & Info Dealer WA (1/2)
   ========================================================= */
(function () {
  'use strict';

  var DEALER_NAME = 'Honda Motor Bandung';
  var WA_DISPLAY = '08xx-xxxx-xxxx';
  var WA_LINK = 'https://wa.me/628xxxxxxxxxx';

  function injectAssistStyle() {
    if (document.getElementById('honda-live-assist-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-live-assist-style';
    style.textContent = [
      '#honda-wa-highlight-bar {',
      '  margin-top: 10px;',
      '  padding: 12px 14px;',
      '  border-radius: 15px;',
      '  background: linear-gradient(135deg, rgba(22, 22, 26, 0.94), rgba(68, 12, 20, 0.94));',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  border: 1px solid rgba(255, 255, 255, 0.22);',
      '  border-left: 4px solid #FF1F32;',
      '  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.24);',
      '  color: #FFFFFF;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  flex-wrap: wrap;',
      '}',
      '#honda-wa-highlight-bar .hwa-tag {',
      '  font-size: 10px;',
      '  font-weight: 800;',
      '  letter-spacing: 0.6px;',
      '  text-transform: uppercase;',
      '  color: #FF7582;',
      '}',
      '#honda-wa-highlight-bar .hwa-dealer {',
      '  font-size: 14px;',
      '  font-weight: 900;',
      '  line-height: 1.25;',
      '  margin-top: 2px;',
      '  color: #FFFFFF;',
      '}',
      '#honda-wa-highlight-bar .hwa-phone {',
      '  font-size: 14px;',
      '  font-weight: 900;',
      '  line-height: 1.3;',
      '  margin-top: 2px;',
      '  color: #7CF2B0;',
      '}',
      '#honda-wa-highlight-bar .hwa-cta {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  padding: 8px 13px;',
      '  border-radius: 999px;',
      '  background: #25D366;',
      '  color: #111111;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  text-decoration: none;',
      '  white-space: nowrap;',
      '  box-shadow: 0 4px 12px rgba(37, 211, 102, 0.3);',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }
  function hideOldDuplicateWa() {
    var candidates = document.querySelectorAll(
      'a[href*="wa.me"], a[href*="api.whatsapp.com"], [class*="wa-"], [id*="wa-"], [class*="whatsapp"], [id*="whatsapp"]'
    );
    candidates.forEach(function (el) {
      if (el.id === 'honda-wa-highlight-bar' || el.closest('#honda-wa-highlight-bar')) return;
      if (el.closest('.live-bottom-actions')) return;
      el.style.display = 'none';
    });
  }

  function renderDealerBar() {
    var resultCard = document.querySelector('.result');
    if (!resultCard || !resultCard.parentNode) return;

    injectAssistStyle();
    hideOldDuplicateWa();

    var bar = document.getElementById('honda-wa-highlight-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'honda-wa-highlight-bar';
      bar.innerHTML =
        '<div>' +
          '<div class="hwa-tag">Dealer Resmi & Kontak WA</div>' +
          '<div class="hwa-dealer">' + DEALER_NAME + '</div>' +
          '<div class="hwa-phone">WA: ' + WA_DISPLAY + '</div>' +
        '</div>' +
        '<a class="hwa-cta" href="' + WA_LINK + '" target="_blank" rel="noopener noreferrer">💬 Chat WA</a>';
    }

    var afterEl = document.querySelector('.live-bottom-actions');
    var anchor = (afterEl && afterEl.parentNode === resultCard.parentNode) ? afterEl : resultCard;

    if (bar.previousElementSibling !== anchor) {
      anchor.insertAdjacentElement('afterend', bar);
    }
  }

  function initAssist() {
    renderDealerBar();
    var root = document.body || document.documentElement;
    if (!root) return;
    var observer = new MutationObserver(function () {
      renderDealerBar();
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAssist);
  } else {
    initAssist();
  }
})();
