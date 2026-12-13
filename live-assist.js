/* =========================================================
   live-assist.js — Kartu Merah + Tombol Promo, Rincian & Suara (1/2)
   ========================================================= */
(function () {
  'use strict';

  var SALES_NAME = 'Dion';
  var WA_NUMBER = '085155070692';
  var DEALER_NAME = 'Dealer Honda Bandung';
  var isRendering = false;

  function injectStyle() {
    if (document.getElementById('honda-live-assist-style')) return;
    var style = document.createElement('style');
    style.id = 'honda-live-assist-style';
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
      '}',
      '#honda-quick-dock {',
      '  position: fixed;',
      '  right: 14px;',
      '  bottom: 14px;',
      '  z-index: 9996;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '  padding: 6px 8px;',
      '  border-radius: 999px;',
      '  background: rgba(24, 24, 28, 0.82);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  border: 1px solid rgba(255, 255, 255, 0.2);',
      '  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.28);',
      '}',
      '#honda-quick-dock .hq-btn {',
      '  border: 0;',
      '  border-radius: 999px;',
      '  padding: 6px 11px;',
      '  font-size: 11.5px;',
      '  font-weight: 800;',
      '  line-height: 1.2;',
      '  color: #FFFFFF;',
      '  background: rgba(255, 255, 255, 0.12);',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '#honda-quick-dock .hq-btn.is-promo {',
      '  background: #E60012;',
      '  color: #FFFFFF;',
      '}',
      '#honda-quick-dock .hq-btn.is-active {',
      '  background: #1DA851;',
      '  color: #FFFFFF;',
      '}',
      '#honda-rincian-modal {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 10000;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 16px;',
      '  background: rgba(0, 0, 0, 0.55);',
      '  backdrop-filter: blur(6px);',
      '}',
      '#honda-rincian-modal .hrm-card {',
      '  width: min(380px, 92vw);',
      '  max-height: 82vh;',
      '  overflow: auto;',
      '  border-radius: 18px;',
      '  background: #1C1C20;',
      '  color: #FFFFFF;',
      '  border: 1px solid rgba(255, 255, 255, 0.18);',
      '  padding: 16px;',
      '  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);',
      '}',
      '#honda-rincian-modal .hrm-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  margin-bottom: 10px;',
      '  font-size: 14px;',
      '  font-weight: 900;',
      '}',
      '#honda-rincian-modal .hrm-close {',
      '  border: 0;',
      '  border-radius: 999px;',
      '  padding: 5px 10px;',
      '  background: rgba(255, 255, 255, 0.14);',
      '  color: #FFFFFF;',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  cursor: pointer;',
      '}',
      '#honda-rincian-modal .hrm-body {',
      '  font-size: 12.5px;',
      '  line-height: 1.5;',
      '  color: rgba(255, 255, 255, 0.92);',
      '  white-space: pre-line;',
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
      if (el.closest('#honda-quick-dock')) return;
      if (el.style.display !== 'none') {
        el.style.display = 'none';
      }
    });
  }

  function triggerPromoAction() {
    var promoTarget =
      document.getElementById('promoToggle') ||
      document.getElementById('btnPromo') ||
      document.querySelector('[data-action="promo"], .promo-btn, .btn-promo');

    if (promoTarget && typeof promoTarget.click === 'function') {
      promoTarget.click();
      return;
    }

    if (typeof window.togglePromoMode === 'function') {
      window.togglePromoMode();
      return;
    }

    if (typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent({
        type: 'live_event',
        event: 'join',
        label: 'Info Promo Honda Bandung Aktif'
      });
    }
  }

  function ensureRincianModal() {
    var modal = document.getElementById('honda-rincian-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'honda-rincian-modal';
    modal.innerHTML =
      '<div class="hrm-card">' +
        '<div class="hrm-head">' +
          '<span>Rincian Simulasi</span>' +
          '<button type="button" class="hrm-close" id="hondaRincianClose">Tutup</button>' +
        '</div>' +
        '<div class="hrm-body" id="hondaRincianBody"></div>' +
      '</div>';

    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.id === 'hondaRincianClose') {
        modal.style.display = 'none';
      }
    });

    document.body.appendChild(modal);
    return modal;
  }

  function buildSummaryText() {
    var resultCard = document.querySelector('.result');
    var cardText = resultCard ? resultCard.innerText.replace(/\n{2,}/g, '\n').trim() : '';
    var lines = [];
    if (cardText) lines.push(cardText);
    lines.push('Sales: ' + SALES_NAME + ' (' + DEALER_NAME + ')');
    lines.push('WA: ' + WA_NUMBER);
    return lines.join('\n');
  }

  function triggerRincianAction() {
    var rincianBtn =
      document.getElementById('rincianBtn') ||
      document.getElementById('btnRincian') ||
      document.querySelector('[data-action="rincian"], .rincian-btn, .btn-rincian');

    if (rincianBtn && typeof rincianBtn.click === 'function') {
      rincianBtn.click();
      return;
    }

    if (typeof window.openRincianModal === 'function') {
      window.openRincianModal();
      return;
    }

    var modal = ensureRincianModal();
    var body = document.getElementById('honda-rincian-body') || document.getElementById('hondaRincianBody');
    if (body) {
      body.textContent = buildSummaryText();
    }
    modal.style.display = 'flex';
  }

  function triggerSuaraAction(btnSuara) {
    var voiceBtn =
      document.getElementById('voiceBtn') ||
      document.getElementById('btnVoice') ||
      document.getElementById('micBtn') ||
      document.querySelector('[data-action="voice"], .voice-btn, .btn-voice');

    if (voiceBtn && typeof voiceBtn.click === 'function') {
      voiceBtn.click();
    } else if (typeof window.toggleVoiceControl === 'function') {
      window.toggleVoiceControl();
    }

    var text = buildSummaryText();
    if ('speechSynthesis' in window && text) {
      try {
        window.speechSynthesis.cancel();
        var utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'id-ID';
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }

    if (btnSuara) {
      btnSuara.classList.toggle('is-active');
      setTimeout(function () {
        btnSuara.classList.remove('is-active');
      }, 2200);
    }
  }

  function ensureQuickDock() {
    if (document.getElementById('honda-quick-dock')) return;

    var dock = document.createElement('div');
    dock.id = 'honda-quick-dock';

    var btnPromo = document.createElement('button');
    btnPromo.type = 'button';
    btnPromo.className = 'hq-btn is-promo';
    btnPromo.textContent = 'Promo';
    btnPromo.addEventListener('click', triggerPromoAction);

    var btnRincian = document.createElement('button');
    btnRincian.type = 'button';
    btnRincian.className = 'hq-btn';
    btnRincian.textContent = 'Rincian';
    btnRincian.addEventListener('click', triggerRincianAction);

    var btnSuara = document.createElement('button');
    btnSuara.type = 'button';
    btnSuara.className = 'hq-btn';
    btnSuara.textContent = 'Suara';
    btnSuara.addEventListener('click', function () {
      triggerSuaraAction(btnSuara);
    });

    dock.appendChild(btnPromo);
    dock.appendChild(btnRincian);
    dock.appendChild(btnSuara);
    document.body.appendChild(dock);
  }

  function renderInsideResult() {
    if (isRendering) return;
    var resultCard = document.querySelector('.result');

    isRendering = true;
    try {
      injectStyle();
      ensureQuickDock();
      hideOldWaOnly();

      if (resultCard) {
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
