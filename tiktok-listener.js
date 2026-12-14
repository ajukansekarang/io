/* =========================================================
   tiktok-listener.js (1/2) — Safe Portrait Layout & Adaptive Controls
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var SIM_POPUP_DEDUP_MS = 2000;
  var CONTEXT_TTL_MS = 45000;
  var EXEC_COOLDOWN_MS = 700;
  var GUARD_TTL_MS = 950;

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var autoSimEnabled = true;
  var lastSimPopupKey = '';
  var lastSimPopupAt = 0;
  var lastExecAt = 0;
  var queuedDispatchTimer = null;

  var activeSimGuard = null;
  var guardInstalled = false;

  var userContextMap = {};
  var globalContext = {
    motorTokens: [],
    variantTokens: [],
    tenor: null,
    dp: null,
    cicilan: null,
    updatedAt: 0
  };

  function injectPortraitSafeLayoutStyles() {
    if (document.getElementById('honda-portrait-safe-layout')) return;
    var style = document.createElement('style');
    style.id = 'honda-portrait-safe-layout';
    style.textContent = [
      '@media (orientation: portrait), (min-height: 601px) {',
      '  .main {',
      '    padding: 14px 16px !important;',
      '  }',
      '  .stack {',
      '    display: flex !important;',
      '    flex-direction: column !important;',
      '    gap: 12px !important;',
      '  }',
      '  #openPicker {',
      '    order: 1 !important;',
      '    position: relative !important;',
      '    padding-bottom: 34px !important;',
      '  }',
      '  #resultCard {',
      '    order: 2 !important;',
      '    padding: 20px 18px !important;',
      '  }',
      '  .stack > .card:nth-of-type(1) {',
      '    order: 3 !important;',
      '  }',
      '  .stack > .card:nth-of-type(2) {',
      '    order: 4 !important;',
      '  }',
      '  .stack > .card:nth-of-type(3) {',
      '    order: 5 !important;',
      '  }',
      '  .disclaimer {',
      '    order: 6 !important;',
      '  }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function clearSimGuard() {
    activeSimGuard = null;
  }

  function installSetLiveSimulationGuard() {
    if (guardInstalled) return;
    if (typeof window.setLiveSimulation !== 'function') return;

    var origSetLiveSim = window.setLiveSimulation;
    window.setLiveSimulation = function (motorName, tenorBulan, dpTarget, cicilanTarget, isCashRequest) {
      var now = Date.now();
      if (activeSimGuard && now <= activeSimGuard.expiresAt) {
        if (
          dpTarget == null &&
          cicilanTarget == null &&
          !isCashRequest &&
          (!motorName || motorName === activeSimGuard.motorName)
        ) {
          motorName = activeSimGuard.motorName;
          tenorBulan = activeSimGuard.tenorBulan;
          dpTarget = activeSimGuard.dpTarget;
          cicilanTarget = activeSimGuard.cicilanTarget;
          isCashRequest = activeSimGuard.isCashRequest;
        }
      }
      return origSetLiveSim.call(this, motorName, tenorBulan, dpTarget, cicilanTarget, isCashRequest);
    };
    guardInstalled = true;
  }

  function bindManualInteractionRelease() {
    ['pointerdown', 'touchstart'].forEach(function (evName) {
      document.addEventListener(evName, function (e) {
        if (e.target && e.target.closest('#dpSlider, #cicilanSlider, #tenorChips, #motorList, #openPicker')) {
          clearSimGuard();
        }
      }, { passive: true });
    });
  }

  function emitAutoSimState() {
    try {
      window.dispatchEvent(new CustomEvent('honda:auto-sim-toggle', {
        detail: { enabled: autoSimEnabled }
      }));
    } catch (e) {}
  }

  function setAutoSimEnabled(val) {
    autoSimEnabled = !!val;
    if (!autoSimEnabled) {
      clearTimeout(queuedDispatchTimer);
      clearSimGuard();
    }
    renderStatusBar();
    emitAutoSimState();
  }

  function isLandscapeCompact() {
    return window.innerWidth > window.innerHeight && window.innerHeight <= 600;
  }

  function positionFloatingControls() {
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    var simBtn = document.getElementById('honda-auto-sim-btn');
    var pickerCard = document.getElementById('openPicker');
    var cicilanSlider = document.getElementById('cicilanSlider');
    var leftCard = cicilanSlider ? cicilanSlider.closest('.card') : null;
    var rightPanel = document.getElementById('resultCard');

    /* --- MODE PORTRAIT: Indikator Live & Tombol ON/OFF menempel di Tipe Motor --- */
    if (!isLandscapeCompact() && pickerCard) {
      var pRect = pickerCard.getBoundingClientRect();
      if (pRect.width > 60 && pRect.height > 20) {
        var topPos = Math.round(pRect.bottom - 26);
        var isVisibleInView = pRect.bottom > 24 && pRect.top < window.innerHeight;

        if (dotsPill) {
          dotsPill.style.position = 'fixed';
          dotsPill.style.top = topPos + 'px';
          dotsPill.style.bottom = 'auto';
          dotsPill.style.left = Math.max(12, Math.round(pRect.left + 14)) + 'px';
          dotsPill.style.right = 'auto';
          dotsPill.style.opacity = isVisibleInView ? '1' : '0';
          dotsPill.style.pointerEvents = isVisibleInView ? 'auto' : 'none';
        }

        if (simBtn) {
          simBtn.style.position = 'fixed';
          simBtn.style.top = (topPos - 1) + 'px';
          simBtn.style.bottom = 'auto';
          simBtn.style.right = Math.max(12, Math.round(window.innerWidth - pRect.right + 14)) + 'px';
          simBtn.style.left = 'auto';
          simBtn.style.opacity = isVisibleInView ? '1' : '0';
          simBtn.style.pointerEvents = isVisibleInView ? 'auto' : 'none';
        }
        return;
      }
    }

    /* --- MODE LANDSCAPE: Tetap aman seperti semula --- */
    if (dotsPill) {
      dotsPill.style.opacity = '1';
      dotsPill.style.pointerEvents = 'auto';
      dotsPill.style.top = 'auto';
      dotsPill.style.right = 'auto';
      if (leftCard) {
        var lRect = leftCard.getBoundingClientRect();
        if (lRect.width > 40 && lRect.height > 20) {
          dotsPill.style.left = Math.max(12, Math.round(lRect.left + 14)) + 'px';
          dotsPill.style.bottom = Math.max(8, Math.round(window.innerHeight - lRect.bottom + 7)) + 'px';
        }
      } else {
        dotsPill.style.left = '28px';
        dotsPill.style.bottom = '16px';
      }
    }

    if (simBtn) {
      simBtn.style.opacity = '1';
      simBtn.style.pointerEvents = 'auto';
      simBtn.style.top = 'auto';
      simBtn.style.left = 'auto';
      if (rightPanel) {
        var rRect = rightPanel.getBoundingClientRect();
        if (rRect.width > 60 && rRect.height > 60) {
          var rightInset = Math.max(24, Math.round(window.innerWidth - rRect.right + 20));
          var bottomInset = Math.max(14, Math.round(window.innerHeight - rRect.bottom + 11));
          simBtn.style.right = rightInset + 'px';
          simBtn.style.bottom = bottomInset + 'px';
        }
      } else {
        simBtn.style.right = '32px';
        simBtn.style.bottom = '18px';
      }
    }
  }

  function ensureStatusBar() {
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    if (!dotsPill) {
      dotsPill = document.createElement('div');
      dotsPill.id = 'honda-ws-dots-pill';
      dotsPill.style.cssText = [
        'position:fixed;bottom:16px;left:28px;z-index:9997;',
        'display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:999px;',
        'background:rgba(241,245,249,0.96);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);',
        'border:1px solid #CBD5E1;box-shadow:0 2px 8px rgba(15,23,42,0.08);pointer-events:auto;',
        'transition:opacity 0.18s ease;'
      ].join('');

      ['red:#FF3B30', 'yellow:#FFCC00', 'green:#34C759'].forEach(function (item) {
        var parts = item.split(':');
        var dot = document.createElement('span');
        dot.id = 'honda-dot-' + parts[0];
        dot.style.cssText = 'width:7.5px;height:7.5px;border-radius:50%;background:' + parts[1] + ';transition:all 0.22s ease;';
        dotsPill.appendChild(dot);
      });
      document.body.appendChild(dotsPill);
    }

    var toggleBtn = document.getElementById('honda-auto-sim-btn');
    if (!toggleBtn) {
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'honda-auto-sim-btn';
      toggleBtn.style.cssText = [
        'position:fixed;bottom:18px;right:32px;z-index:9997;min-width:44px;padding:3px 10px;',
        'border-radius:999px;font-size:10px;font-weight:800;letter-spacing:0.4px;cursor:pointer;',
        'border:1px solid rgba(255,255,255,0.45);box-shadow:0 2px 8px rgba(15,23,42,0.14);',
        'transition:transform 0.15s ease,background 0.2s ease,color 0.2s ease,opacity 0.18s ease;'
      ].join('');
      toggleBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        setAutoSimEnabled(!autoSimEnabled);
      });
      document.body.appendChild(toggleBtn);
    }

    positionFloatingControls();
  }

  function renderStatusBar() {
    ensureStatusBar();
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    var dRed = document.getElementById('honda-dot-red');
    var dYellow = document.getElementById('honda-dot-yellow');
    var dGreen = document.getElementById('honda-dot-green');
    var btn = document.getElementById('honda-auto-sim-btn');
    var wsReady = ws && ws.readyState === 1;

    [dRed, dYellow, dGreen].forEach(function (d) {
      if (!d) return;
      d.style.opacity = '0.32';
      d.style.transform = 'scale(0.92)';
      d.style.boxShadow = 'none';
    });

    if (!wsReady && dRed) {
      dRed.style.opacity = '1';
      dRed.style.transform = 'scale(1.16)';
      dRed.style.boxShadow = '0 0 7px rgba(255,59,48,0.75)';
      if (dotsPill) dotsPill.title = 'WS Off';
    } else if (isLiveConnected && dGreen) {
      dGreen.style.opacity = '1';
      dGreen.style.transform = 'scale(1.16)';
      dGreen.style.boxShadow = '0 0 7px rgba(52,199,89,0.75)';
      if (dotsPill) dotsPill.title = 'Live Aktif';
    } else if (dYellow) {
      dYellow.style.opacity = '1';
      dYellow.style.transform = 'scale(1.16)';
      dYellow.style.boxShadow = '0 0 7px rgba(255,204,0,0.85)';
      if (dotsPill) dotsPill.title = 'Menunggu Live...';
    }

    if (btn) {
      btn.textContent = autoSimEnabled ? 'ON' : 'OFF';
      btn.style.background = autoSimEnabled ? '#34C759' : '#CBD5E1';
      btn.style.color = autoSimEnabled ? '#FFFFFF' : '#334155';
    }
    positionFloatingControls();
  }

  function triggerSimPopupOnce(user, comment) {
    if (typeof window.showHondaSimChat !== 'function' || !comment) return;
    var key = String(user || 'penonton').trim().toLowerCase() + '::' + String(comment).trim().toLowerCase();
    var now = Date.now();
    if (key === lastSimPopupKey && now - lastSimPopupAt < SIM_POPUP_DEDUP_MS) return;
    lastSimPopupKey = key;
    lastSimPopupAt = now;
    window.showHondaSimChat(user, comment);
  }

  function normalizeText(str) {
    var s = String(str || '').toLowerCase();

    s = s.replace(/(\d),(\d)/g, '$1.$2');
    s = s.replace(/[^a-z0-9.\s%]/g, ' ');

    s = s
      .replace(/adeve|adp/g, 'adv')
      .replace(/staylo|stilo|stailo/g, 'stylo')
      .replace(/pisex|picek/g, 'pcx')
      .replace(/fario/g, 'vario')
      .replace(/skupi|skopi|scupi/g, 'scoopy')
      .replace(/jenio|geniyo/g, 'genio')
      .replace(/biat/g, 'beat')
      .replace(/delux\b|dlx/g, 'deluxe')
      .replace(/prestis/g, 'prestige')
      .replace(/stailis/g, 'stylish')
      .replace(/roadsing/g, 'roadsync')
      .replace(/angsrn|angs\b/g, 'angsuran')
      .replace(/ccl\b/g, 'cicil')
      .replace(/tnr\b/g, 'tenor')
      .replace(/sbrh|sabaraha/g, 'berapa')
      .replace(/stgh/g, 'setengah');

    s = s.replace(
      /(beat|vario|scoopy|genio|stylo|pcx|adv|cbr|crf|sonic|supra|revo|forza|verza|deluxe|street|prestige|stylish|fashion|energetic|roadsync|cbs|abs|iss|uangmuka|cicilan|cicil|nyicil|angsuran|perbulan|sebulan|budget|tenor|jangka|minimal|minim|terendah|berapa|cash|tunai|otr|juta|ribu|tahun|bulan|persen)/g,
      ' $1 '
    );

    s = s
      .replace(/(^|[^a-z])dp/g, '$1 dp ')
      .replace(/dp(\d|min|brp|berapa|nya|awal|kecil|ringan|besar)/g, 'dp $1');

    s = s
      .replace(/([a-z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-z])/g, '$1 $2');

    s = s
      .replace(/(\d+)\s*(?:jt|juta)\s*(\d{3})\b/g, function (_, j, r) {
        return (parseInt(j, 10) + parseInt(r, 10) / 1000) + ' jt';
      })
      .replace(/(\d+)\s*(jt|juta)\s*setengah\b/g, '$1.5 $2')
      .replace(/(\d+)\s*(thn|tahun)\s*setengah\b/g, '$1.5 tahun')
      .replace(/\b(setahun|sataun)\s+setengah\b/g, '1.5 tahun')
      .replace(/\bsatu\s+setengah\s+(?:thn|tahun)\b/g, '1.5 tahun')
      .replace(/\bdua\s+setengah\s+(?:thn|tahun)\b/g, '2.5 tahun')
      .replace(/\btiga\s+setengah\s+(?:thn|tahun)\b/g, '3.5 tahun')
      .replace(/\bsetahun\b|\bsataun\b/g, '1 tahun')
      .replace(/\bsetengah\s+(?:thn|tahun)\b/g, '0.5 tahun')
      .replace(/\bsatu\b|\bsiji\b|\bhiji\b/g, '1')
      .replace(/\bdua\b/g, '2')
      .replace(/\btiga\b|\btilu\b/g, '3')
      .replace(/\bempat\b|\bopat\b/g, '4')
      .replace(/\blima\b/g, '5')
      .replace(/\benam\b|\bgenep\b/g, '6')
      .replace(/\s+/g, ' ')
      .trim();

    return s;
  }
  /* =========================================================
     tiktok-listener.js (2/2) — Parser, Context & Scroll Sync
     ========================================================= */

  function parseMoneyAmount(segment, allowBareDecimalDp) {
    if (!segment) return null;

    var mJt = segment.match(/(\d+(?:\.\d+)?)\s*(jt|juta)\b/);
    if (mJt) {
      var vJt = parseFloat(mJt[1]);
      if (!isNaN(vJt) && vJt > 0) return Math.round(vJt * 1000000);
    }

    var mRb = segment.match(/(\d+(?:\.\d+)?)\s*(rb|ribu|k)\b/);
    if (mRb) {
      var vRb = parseFloat(mRb[1]);
      if (!isNaN(vRb) && vRb > 0) return Math.round(vRb * 1000);
    }

    var mRaw = segment.match(/rp?\s*(\d[\d.]{4,})\b/);
    if (mRaw) {
      var vRaw = parseInt(mRaw[1].replace(/\./g, ''), 10);
      if (!isNaN(vRaw) && vRaw > 0) return vRaw;
    }

    var mPlain = segment.match(/\b(\d{3,4})\b/);
    if (mPlain) {
      var n = parseInt(mPlain[1], 10);
      var reserved = [11, 12, 17, 18, 23, 24, 29, 35, 36, 47, 48, 110, 125, 150, 160, 250];
      if (reserved.indexOf(n) === -1 && n >= 300 && n <= 4500) {
        return n * 1000;
      }
    }

    if (allowBareDecimalDp) {
      var mDec = segment.match(/\b(\d{1,2}\.\d)\b/);
      if (mDec) {
        var f = parseFloat(mDec[1]);
        if (!isNaN(f) && f >= 1.5 && f <= 25) return Math.round(f * 1000000);
      }
    }

    return null;
  }

  function parseTenorFromText(norm) {
    var mYear = norm.match(/\b(\d+(?:\.\d+)?)\s*(?:thn|tahun)\b/);
    if (mYear) {
      var yrs = parseFloat(mYear[1]);
      if (!isNaN(yrs) && yrs > 0 && yrs <= 6) return Math.round(yrs * 12);
    }

    var mExplicit = norm.match(/\b(?:tenor|jangka|lama)\b[^\d]{0,8}(\d{1,2})\b/);
    if (mExplicit) {
      var tExp = parseInt(mExplicit[1], 10);
      if (tExp > 0 && tExp <= 60) return tExp <= 5 ? tExp * 12 : tExp;
    }

    var mUnit = norm.match(/\b(\d{1,2})\s*(?:bln|bulan|x|kali)\b/);
    if (mUnit) {
      var tUnit = parseInt(mUnit[1], 10);
      if (tUnit >= 6 && tUnit <= 60) return tUnit;
    }

    var mBare = norm.match(/\b(11|17|23|29|35|47)\b/);
    if (mBare) return parseInt(mBare[1], 10);

    return null;
  }

  function parseQueryIntent(norm, hasActiveContext) {
    var intent = {
      motorTokens: [],
      variantTokens: [],
      dp: null,
      dpMin: false,
      askDp: false,
      cicilan: null,
      tenor: null,
      isCash: false,
      isFollowUpFragment: false,
      hasSimIntent: false
    };

    var motorMap = [
      { re: /\badv\b/, key: 'adv' },
      { re: /\bstylo\b/, key: 'stylo' },
      { re: /\bpcx\b/, key: 'pcx' },
      { re: /\bvario\b/, key: 'vario' },
      { re: /\bscoopy\b/, key: 'scoopy' },
      { re: /\bgenio\b/, key: 'genio' },
      { re: /\bbeat\b|\bbit\b|\bbet\b/, key: 'beat' },
      { re: /\bcbr\b/, key: 'cbr' },
      { re: /\bcrf\b/, key: 'crf' },
      { re: /\bcb\s*150\b|\bverza\b/, key: 'cb' },
      { re: /\bsonic\b/, key: 'sonic' },
      { re: /\bsupra\b|\bgtr\b/, key: 'supra' },
      { re: /\brevo\b/, key: 'revo' },
      { re: /\bforza\b/, key: 'forza' },
      { re: /\bem\s*1\b|\bicon\b|\bcuv\b/, key: 'em1' }
    ];

    for (var i = 0; i < motorMap.length; i++) {
      if (motorMap[i].re.test(norm)) {
        intent.motorTokens.push(motorMap[i].key);
        intent.hasSimIntent = true;
      }
    }

    if (/\b160\b/.test(norm)) intent.variantTokens.push('160');
    if (/\b150\b/.test(norm)) intent.variantTokens.push('150');
    if (/\b125\b/.test(norm)) intent.variantTokens.push('125');
    if (/\b250\b/.test(norm)) intent.variantTokens.push('250');
    if (/\babs\b/.test(norm)) intent.variantTokens.push('abs');
    if (/\bcbs\b/.test(norm)) intent.variantTokens.push('cbs');
    if (/\broadsync\b/.test(norm)) intent.variantTokens.push('roadsync');
    if (/\bdeluxe\b/.test(norm)) intent.variantTokens.push('deluxe');
    if (/\bprestige\b/.test(norm)) intent.variantTokens.push('prestige');
    if (/\bstylish\b/.test(norm)) intent.variantTokens.push('stylish');
    if (/\bfashion\b/.test(norm)) intent.variantTokens.push('fashion');
    if (/\benergetic\b/.test(norm)) intent.variantTokens.push('energetic');
    if (/\bstreet\b/.test(norm)) intent.variantTokens.push('street');
    if (/\biss\b/.test(norm)) intent.variantTokens.push('iss');

    if (intent.variantTokens.length > 0) {
      intent.hasSimIntent = true;
    }

    if (/\b(cash|tunai|otr)\b/.test(norm)) {
      intent.isCash = true;
      intent.hasSimIntent = true;
    }

    if (/\bdp\s*(minim|minimal|terendah|paling kecil|kecil|ringan|15\s*%|15\s*persen)\b/.test(norm)) {
      intent.dpMin = true;
      intent.hasSimIntent = true;
    }

    if (/\bdp\s*(berapa|brp|nya berapa)?\b/.test(norm) || /\b(berapa|brp)\s*dp\b/.test(norm) || /\buang muka\s*(berapa|brp)\b/.test(norm)) {
      intent.askDp = true;
      intent.hasSimIntent = true;
    }

    var mCicil = norm.match(/\b(?:cicilan|cicil|nyicil|angsuran|perbulan|per bulan|sebulan|budget)\b[^\d]{0,10}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mCicil) {
      var cVal = parseMoneyAmount(mCicil[1], false);
      if (cVal && cVal >= 250000) {
        intent.cicilan = cVal;
        intent.hasSimIntent = true;
      }
    } else if (/\b(?:cicilan|angsuran|perbulan|per bulan)\s*(?:berapa|brp)?\b/.test(norm)) {
      intent.hasSimIntent = true;
    }

    var mDp = norm.match(/\b(?:dp|uang muka)\b[^\d]{0,10}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mDp) {
      var dVal = parseMoneyAmount(mDp[1], true);
      if (dVal && dVal >= 100000) {
        intent.dp = dVal;
        intent.hasSimIntent = true;
      }
    } else if (!intent.cicilan) {
      var anyMoney = parseMoneyAmount(norm, hasActiveContext);
      if (anyMoney && anyMoney >= 300000) {
        if (anyMoney < 1450000 && !/\bdp\b/.test(norm)) {
          intent.cicilan = anyMoney;
        } else {
          intent.dp = anyMoney;
        }
        intent.hasSimIntent = true;
      }
    }

    var parsedTenor = parseTenorFromText(norm);
    if (parsedTenor !== null) {
      intent.tenor = parsedTenor;
      intent.hasSimIntent = true;
    }

    if (intent.hasSimIntent && intent.motorTokens.length === 0) {
      intent.isFollowUpFragment = true;
    }

    return intent;
  }

  function hasAnyFreshContext(user) {
    var now = Date.now();
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var uCtx = userContextMap[uKey];
    if (uCtx && (now - uCtx.updatedAt) <= CONTEXT_TTL_MS && uCtx.motorTokens.length > 0) return true;
    if ((now - globalContext.updatedAt) <= CONTEXT_TTL_MS && globalContext.motorTokens.length > 0) return true;
    return false;
  }

  function mergeWithSplitChatContext(intent, user) {
    var now = Date.now();
    var uKey = String(user || 'penonton').trim().toLowerCase();
    var uCtx = userContextMap[uKey];
    var hasFreshUserCtx = uCtx && (now - uCtx.updatedAt) <= CONTEXT_TTL_MS;
    var hasFreshGlobalCtx = (now - globalContext.updatedAt) <= CONTEXT_TTL_MS;

    if (intent.motorTokens.length > 0) {
      var snapMotor = {
        motorTokens: intent.motorTokens.slice(),
        variantTokens: intent.variantTokens.slice(),
        tenor: intent.tenor,
        dp: intent.dp,
        cicilan: intent.cicilan,
        updatedAt: now
      };
      userContextMap[uKey] = snapMotor;
      globalContext = Object.assign({}, snapMotor);
      return intent;
    }

    if (intent.isFollowUpFragment) {
      var sourceCtx = (hasFreshUserCtx && uCtx.motorTokens.length > 0)
        ? uCtx
        : ((hasFreshGlobalCtx && globalContext.motorTokens.length > 0) ? globalContext : null);

      if (sourceCtx) {
        intent.motorTokens = sourceCtx.motorTokens.slice();

        if (intent.variantTokens.length === 0 && sourceCtx.variantTokens.length > 0) {
          intent.variantTokens = sourceCtx.variantTokens.slice();
        } else if (intent.variantTokens.length > 0 && sourceCtx.variantTokens.length > 0) {
          for (var i = 0; i < sourceCtx.variantTokens.length; i++) {
            var vt = sourceCtx.variantTokens[i];
            if (intent.variantTokens.indexOf(vt) === -1) {
              intent.variantTokens.push(vt);
            }
          }
        }

        if (intent.tenor === null && sourceCtx.tenor !== null) {
          intent.tenor = sourceCtx.tenor;
        }

        if (intent.dp === null && intent.cicilan === null && !intent.dpMin && !intent.askDp) {
          if (sourceCtx.dp !== null) intent.dp = sourceCtx.dp;
          else if (sourceCtx.cicilan !== null) intent.cicilan = sourceCtx.cicilan;
        }

        var updatedSnap = {
          motorTokens: intent.motorTokens.slice(),
          variantTokens: intent.variantTokens.slice(),
          tenor: intent.tenor,
          dp: intent.dpMin ? null : intent.dp,
          cicilan: intent.dpMin ? null : intent.cicilan,
          updatedAt: now
        };
        userContextMap[uKey] = updatedSnap;
        globalContext = Object.assign({}, updatedSnap);
      }
    }

    if ((intent.askDp || intent.dpMin) && intent.dp === null && intent.cicilan === null) {
      intent.dpMin = true;
    }

    return intent;
  }

  function getAllMotorKeys() {
    if (window.DATA_MOTOR && typeof window.DATA_MOTOR === 'object') {
      return Object.keys(window.DATA_MOTOR);
    }
    try {
      if (typeof DATA_MOTOR !== 'undefined' && DATA_MOTOR) {
        return Object.keys(DATA_MOTOR);
      }
    } catch (e) {}
    return [];
  }

  function resolveMotorKeyFromData(motorTokens, variantTokens) {
    var keys = getAllMotorKeys();
    var activeEl = document.getElementById('motorName');
    var activeName = activeEl ? activeEl.textContent.trim() : '';

    if (!motorTokens || !motorTokens.length) {
      if (activeName && keys.indexOf(activeName) !== -1) return activeName;
      return keys[0] || activeName || null;
    }

    var baseToken = motorTokens[0];
    var bestKey = null;
    var bestScore = -999;

    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var kNorm = normalizeText(k);
      if (kNorm.indexOf(baseToken) === -1) continue;

      var score = 20 - i * 0.01;
      for (var v = 0; v < variantTokens.length; v++) {
        if (kNorm.indexOf(variantTokens[v]) !== -1) {
          score += 14;
        } else {
          score -= 5;
        }
      }

      if (variantTokens.length === 0) {
        if (/\b(deluxe|street|abs|roadsync|prestige|stylish)\b/.test(kNorm)) {
          score -= 3;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestKey = k;
      }
    }

    return bestKey || activeName || keys[0] || null;
  }

  function getActiveTenorFromDom() {
    var activeChip = document.querySelector('#tenorChips .tenor-chip.is-active');
    if (activeChip && activeChip.dataset.tenor) {
      var t = parseInt(activeChip.dataset.tenor, 10);
      if (!isNaN(t) && t > 0) return t;
    }
    return 35;
  }

  function executeSimPipeline(text, user, intent) {
    if (!autoSimEnabled) return;
    installSetLiveSimulationGuard();
    lastExecAt = Date.now();

    var resolvedMotor = resolveMotorKeyFromData(intent.motorTokens, intent.variantTokens);
    var targetTenor = intent.tenor !== null ? intent.tenor : getActiveTenorFromDom();
    var dpTarget = intent.dp !== null ? intent.dp : null;
    var cicilanTarget = (intent.cicilan !== null && dpTarget === null) ? intent.cicilan : null;
    var isCashRequest = !!intent.isCash;

    if (resolvedMotor) {
      activeSimGuard = {
        motorName: resolvedMotor,
        tenorBulan: targetTenor,
        dpTarget: dpTarget,
        cicilanTarget: cicilanTarget,
        isCashRequest: isCashRequest,
        expiresAt: Date.now() + GUARD_TTL_MS
      };
    }

    var applied = false;
    if (resolvedMotor && typeof window.setLiveSimulation === 'function') {
      try {
        applied = !!window.setLiveSimulation(
          resolvedMotor,
          targetTenor,
          dpTarget,
          cicilanTarget,
          isCashRequest
        );
      } catch (err) {
        console.error('[tiktok-listener] Error setLiveSimulation:', err);
      }
    }

    try {
      window.dispatchEvent(new CustomEvent('honda:live-chat', {
        detail: {
          user: user || 'penonton',
          comment: text,
          motorName: resolvedMotor,
          intent: intent,
          autoApplied: applied
        }
      }));
    } catch (eEv) {}
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled) return;

    var hasCtx = hasAnyFreshContext(user);
    var norm = normalizeText(text);
    var parsed = parseQueryIntent(norm, hasCtx);
    var intent = mergeWithSplitChatContext(parsed, user);
    if (!intent.hasSimIntent) return;

    var now = Date.now();
    var elapsed = now - lastExecAt;

    if (elapsed >= EXEC_COOLDOWN_MS) {
      clearTimeout(queuedDispatchTimer);
      executeSimPipeline(text, user, intent);
    } else {
      clearTimeout(queuedDispatchTimer);
      queuedDispatchTimer = setTimeout(function () {
        executeSimPipeline(text, user, intent);
      }, EXEC_COOLDOWN_MS - elapsed);
    }
  }

  function handleServerMessage(raw) {
    var msg = null;
    try {
      msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
    } catch (e) {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'live_event' && typeof window.showHondaLiveEvent === 'function') {
      window.showHondaLiveEvent(msg);
      try {
        window.dispatchEvent(new CustomEvent('honda:live-event', { detail: msg }));
      } catch (e) {}
      return;
    }

    if (msg.type === 'status') {
      isLiveConnected = !!msg.tiktokConnected;
      renderStatusBar();
      return;
    }

    if (msg.type === 'chat' && msg.comment) {
      var cleanComment = String(msg.comment).trim();
      if (!cleanComment) return;
      triggerSimPopupOnce(msg.user, cleanComment);
      dispatchCommentToSim(cleanComment, msg.user || 'penonton');
    }
  }

  function scheduleReconnect() {
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connectWS, RECONNECT_MS);
  }

  function connectWS() {
    clearTimeout(reconnectTimer);
    renderStatusBar();

    try {
      ws = new WebSocket(WS_URL);
    } catch (e) {
      scheduleReconnect();
      return;
    }

    ws.onopen = function () { renderStatusBar(); };
    ws.onmessage = function (event) { handleServerMessage(event.data); };
    ws.onerror = function () { renderStatusBar(); };
    ws.onclose = function () {
      isLiveConnected = false;
      renderStatusBar();
      scheduleReconnect();
    };
  }

  window.setHondaAutoSim = setAutoSimEnabled;
  window.testHondaSimChat = function (sampleText, sampleUser) {
    dispatchCommentToSim(sampleText || 'pcx cbs dp 10jt cicilan 3tahun', sampleUser || 'tester');
  };

  window.addEventListener('resize', positionFloatingControls);
  window.addEventListener('scroll', positionFloatingControls, { passive: true });

  function boot() {
    injectPortraitSafeLayoutStyles();
    installSetLiveSimulationGuard();
    bindManualInteractionRelease();
    renderStatusBar();
    setTimeout(positionFloatingControls, 300);
    connectWS();
  }

  injectPortraitSafeLayoutStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
