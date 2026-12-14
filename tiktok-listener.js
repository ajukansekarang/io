/* =========================================================
   tiktok-listener.js — 15% OTR Floor & Anti-Reset Sim (1/3)
   ========================================================= */
(function () {
  'use strict';

  var WS_URL = 'ws://127.0.0.1:8080';
  var RECONNECT_MS = 4000;
  var SIM_POPUP_DEDUP_MS = 2000;
  var CONTEXT_TTL_MS = 30000;
  var EXEC_COOLDOWN_MS = 900;
  var AUTO_SIM_KEY = 'honda_live_auto_sim_enabled';
  var MIN_DP_RATIO = 0.15;

  var ws = null;
  var reconnectTimer = null;
  var isLiveConnected = false;
  var autoSimEnabled = true;
  var lastSimPopupKey = '';
  var lastSimPopupAt = 0;
  var lastExecAt = 0;
  var queuedDispatchTimer = null;
  var isApplyingAutoSim = false;

  var userContextMap = {};
  var globalContext = {
    motorTokens: [],
    variantTokens: [],
    tenor: null,
    dp: null,
    cicilan: null,
    updatedAt: 0
  };

  try {
    var saved = localStorage.getItem(AUTO_SIM_KEY);
    if (saved !== null) autoSimEnabled = saved === '1';
  } catch (e) {}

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
    }
    try {
      localStorage.setItem(AUTO_SIM_KEY, autoSimEnabled ? '1' : '0');
    } catch (e) {}
    renderStatusBar();
    emitAutoSimState();
  }

  function getRangeSliders() {
    var all = document.querySelectorAll('input[type="range"]');
    var dpSlider = null;
    var cicilanSlider = null;

    for (var i = 0; i < all.length; i++) {
      var s = all[i];
      if (s.closest('#honda-virtual-host, #liveModal')) continue;
      var box = s.closest('.vh-ios-card, .card, section, article, div');
      var labelTxt = box ? String(box.textContent || '').toLowerCase() : '';
      if (!dpSlider && (labelTxt.indexOf('uang muka') !== -1 || /\bdp\b/.test(labelTxt))) {
        dpSlider = s;
      } else if (!cicilanSlider && (labelTxt.indexOf('cicilan') !== -1 || labelTxt.indexOf('angsuran') !== -1)) {
        cicilanSlider = s;
      }
    }

    if (!dpSlider && all.length > 0) dpSlider = all[0];
    if (!cicilanSlider && all.length > 1) cicilanSlider = all[1];

    return { dpSlider: dpSlider, cicilanSlider: cicilanSlider };
  }

  function findLeftCicilanSliderCard() {
    var sliders = getRangeSliders();
    var targetRange = sliders.cicilanSlider || sliders.dpSlider;
    if (!targetRange) return null;
    return targetRange.closest('.vh-ios-card, .card, section, article, div');
  }

  function findRightResultPanel() {
    var marked = document.querySelector('.vh-ios-result-panel');
    if (marked) return marked;
    var resVal = document.getElementById('resultValue');
    if (!resVal) return null;
    var node = resVal.parentElement;
    while (node && node !== document.body) {
      var r = node.getBoundingClientRect();
      if (r.width >= 240 && r.height >= 240) return node;
      node = node.parentElement;
    }
    return null;
  }

  function positionFloatingControls() {
    var dotsPill = document.getElementById('honda-ws-dots-pill');
    var simBtn = document.getElementById('honda-auto-sim-btn');

    var leftCard = findLeftCicilanSliderCard();
    if (dotsPill) {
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

    var rightPanel = findRightResultPanel();
    if (simBtn) {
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
        'position:fixed;',
        'bottom:16px;',
        'left:28px;',
        'z-index:9997;',
        'display:inline-flex;',
        'align-items:center;',
        'gap:6px;',
        'padding:5px 9px;',
        'border-radius:999px;',
        'background:rgba(241, 245, 249, 0.96);',
        'backdrop-filter:blur(12px);',
        '-webkit-backdrop-filter:blur(12px);',
        'border:1px solid #CBD5E1;',
        'box-shadow:0 2px 8px rgba(15, 23, 42, 0.08);',
        'pointer-events:auto;'
      ].join('');

      var dotRed = document.createElement('span');
      dotRed.id = 'honda-dot-red';
      dotRed.style.cssText = 'width:8.5px;height:8.5px;border-radius:50%;background:#FF3B30;transition:all 0.22s ease;';

      var dotYellow = document.createElement('span');
      dotYellow.id = 'honda-dot-yellow';
      dotYellow.style.cssText = 'width:8.5px;height:8.5px;border-radius:50%;background:#FFCC00;transition:all 0.22s ease;';

      var dotGreen = document.createElement('span');
      dotGreen.id = 'honda-dot-green';
      dotGreen.style.cssText = 'width:8.5px;height:8.5px;border-radius:50%;background:#34C759;transition:all 0.22s ease;';

      dotsPill.appendChild(dotRed);
      dotsPill.appendChild(dotYellow);
      dotsPill.appendChild(dotGreen);
      document.body.appendChild(dotsPill);
    }

    var toggleBtn = document.getElementById('honda-auto-sim-btn');
    if (!toggleBtn) {
      toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'honda-auto-sim-btn';
      toggleBtn.style.cssText = [
        'position:fixed;',
        'bottom:18px;',
        'right:32px;',
        'z-index:9997;',
        'min-width:48px;',
        'padding:4px 12px;',
        'border-radius:999px;',
        'font-size:10.5px;',
        'font-weight:800;',
        'letter-spacing:0.4px;',
        'cursor:pointer;',
        'border:1px solid rgba(255,255,255,0.45);',
        'box-shadow:0 3px 10px rgba(90, 0, 10, 0.2);',
        'transition:transform 0.15s ease, background 0.2s ease, color 0.2s ease;'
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

    if (dRed && dYellow && dGreen) {
      dRed.style.opacity = '0.32';
      dRed.style.transform = 'scale(0.92)';
      dRed.style.boxShadow = 'none';

      dYellow.style.opacity = '0.32';
      dYellow.style.transform = 'scale(0.92)';
      dYellow.style.boxShadow = 'none';

      dGreen.style.opacity = '0.32';
      dGreen.style.transform = 'scale(0.92)';
      dGreen.style.boxShadow = 'none';

      if (!wsReady) {
        dRed.style.opacity = '1';
        dRed.style.transform = 'scale(1.16)';
        dRed.style.boxShadow = '0 0 7px rgba(255, 59, 48, 0.75)';
        if (dotsPill) dotsPill.title = 'WS Off';
      } else if (isLiveConnected) {
        dGreen.style.opacity = '1';
        dGreen.style.transform = 'scale(1.16)';
        dGreen.style.boxShadow = '0 0 7px rgba(52, 199, 89, 0.75)';
        if (dotsPill) dotsPill.title = 'Live Aktif';
      } else {
        dYellow.style.opacity = '1';
        dYellow.style.transform = 'scale(1.16)';
        dYellow.style.boxShadow = '0 0 7px rgba(255, 204, 0, 0.85)';
        if (dotsPill) dotsPill.title = 'Menunggu Live...';
      }
    }

    if (btn) {
      if (autoSimEnabled) {
        btn.textContent = 'ON';
        btn.style.background = '#34C759';
        btn.style.color = '#FFFFFF';
        btn.style.borderColor = 'rgba(255, 255, 255, 0.55)';
      } else {
        btn.textContent = 'OFF';
        btn.style.background = '#CBD5E1';
        btn.style.color = '#334155';
        btn.style.borderColor = 'rgba(255, 255, 255, 0.7)';
      }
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
    return String(str || '')
      .toLowerCase()
      .replace(/,/g, '.')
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
      .replace(/\b(\d)(jt|juta|rb|ribu|k)\b/g, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseMoneyAmount(segment) {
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
      var reserved = [11, 12, 17, 18, 23, 24, 29, 35, 36, 47, 48, 110, 125, 150, 160];
      if (reserved.indexOf(n) === -1 && n >= 300 && n <= 4500) {
        return n * 1000;
      }
    }

    return null;
  }

  function getAvailableTenorsFromDom() {
    var found = [];
    var btns = document.querySelectorAll('[data-tenor], .tenor-btn, .tenor-chip, button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest('#honda-virtual-host, #honda-ws-dots-pill, #honda-auto-sim-btn, #liveModal, .result')) continue;
      var raw = b.getAttribute('data-tenor') || (b.textContent || '').trim();
      var m = String(raw).match(/^(\d{1,2})\s*(?:bln|bulan)?$/i);
      if (m) {
        var val = parseInt(m[1], 10);
        if (val >= 6 && val <= 60 && found.indexOf(val) === -1) {
          found.push(val);
        }
      }
    }
    if (found.length >= 2) {
      found.sort(function (a, b) { return a - b; });
      return found;
    }
    return [11, 17, 23, 29, 35];
  }

  function snapToAvailableTenor(targetMonths) {
    var list = getAvailableTenorsFromDom();
    var best = list[0];
    var minDiff = Math.abs(targetMonths - best);
    for (var i = 1; i < list.length; i++) {
      var diff = Math.abs(targetMonths - list[i]);
      if (diff < minDiff) {
        minDiff = diff;
        best = list[i];
      }
    }
    return best;
  }

  function parseTenorFromText(norm) {
    var mYear = norm.match(/\b(\d+(?:\.\d+)?)\s*(?:thn|tahun)\b/);
    if (mYear) {
      var yrs = parseFloat(mYear[1]);
      if (!isNaN(yrs) && yrs > 0 && yrs <= 6) {
        return snapToAvailableTenor(Math.round(yrs * 12));
      }
    }

    var mExplicit = norm.match(/\b(?:tenor|jangka|lama)\b[^\d]{0,8}(\d{1,2})\b/);
    if (mExplicit) {
      var tExp = parseInt(mExplicit[1], 10);
      if (tExp > 0 && tExp <= 60) {
        return snapToAvailableTenor(tExp <= 5 ? tExp * 12 : tExp);
      }
    }

    var mUnit = norm.match(/\b(\d{1,2})\s*(?:bln|bulan|x|kali)\b/);
    if (mUnit) {
      var tUnit = parseInt(mUnit[1], 10);
      if (tUnit >= 6 && tUnit <= 60) {
        return snapToAvailableTenor(tUnit);
      }
    }

    var mBare = norm.match(/\b(11|17|23|29|35|47)\b/);
    if (mBare) {
      return snapToAvailableTenor(parseInt(mBare[1], 10));
    }

    return null;
  }

  function parseQueryIntent(norm) {
    var intent = {
      motorTokens: [],
      variantTokens: [],
      dp: null,
      dpMin: false,
      askDp: false,
      cicilan: null,
      tenor: null,
      isFollowUpFragment: false,
      hasSimIntent: false
    };

    var motorMap = [
      { re: /\badv\b|\badeve\b|\badp\b/, key: 'adv' },
      { re: /\bstylo\b|\bstaylo\b|\bstilo\b|\bstailo\b/, key: 'stylo' },
      { re: /\bpcx\b|\bpisex\b|\bpicek\b/, key: 'pcx' },
      { re: /\bvario\b|\bfario\b/, key: 'vario' },
      { re: /\bscoopy\b|\bskupi\b|\bskopi\b|\bscupi\b/, key: 'scoopy' },
      { re: /\bgenio\b|\bjenio\b|\bgeniyo\b/, key: 'genio' },
      { re: /\bbeat\b|\bbit\b|\bbet\b|\bbiat\b/, key: 'beat' }
    ];

    for (var i = 0; i < motorMap.length; i++) {
      if (motorMap[i].re.test(norm)) {
        intent.motorTokens.push(motorMap[i].key);
        intent.hasSimIntent = true;
      }
    }

    if (/\b160\b/.test(norm)) intent.variantTokens.push('160');
    if (/\b125\b/.test(norm)) intent.variantTokens.push('125');
    if (/\ba\s*b\s*e\s*s\b|\babs\b/.test(norm)) intent.variantTokens.push('abs');
    if (/\bc\s*e\s*b\s*e\s*s\b|\bcbs\b/.test(norm)) intent.variantTokens.push('cbs');
    if (/\broadsync\b|\broadsing\b/.test(norm)) intent.variantTokens.push('roadsync');
    if (/\bdeluxe\b|\bdelux\b/.test(norm)) intent.variantTokens.push('deluxe');
    if (/\bprestige\b|\bprestis\b/.test(norm)) intent.variantTokens.push('prestige');
    if (/\bstylish\b|\bstailis\b/.test(norm)) intent.variantTokens.push('stylish');
    if (/\bfashion\b/.test(norm)) intent.variantTokens.push('fashion');
    if (/\benergetic\b/.test(norm)) intent.variantTokens.push('energetic');
    if (/\bstreet\b/.test(norm)) intent.variantTokens.push('street');

    if (/\bdp\s*(minim|minimal|terendah|paling kecil|kecil|15\s*%|15\s*persen)\b/.test(norm)) {
      intent.dpMin = true;
      intent.hasSimIntent = true;
    }

    if (/\bdp\s*(berapa|sabaraha|brp|nya berapa)?\b/.test(norm) || /\b(berapa|sabaraha|brp)\s*dp\b/.test(norm) || /\buang muka\s*(berapa|sabaraha|brp)\b/.test(norm)) {
      intent.askDp = true;
      intent.hasSimIntent = true;
    }

    var mCicil = norm.match(/\b(?:cicilan|cicil|nyicil|angsuran|perbulan|per bulan|sebulan|budget)\b[^\d]{0,10}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mCicil) {
      var cVal = parseMoneyAmount(mCicil[1]);
      if (cVal && cVal >= 250000) {
        intent.cicilan = cVal;
        intent.hasSimIntent = true;
      }
    } else if (/\b(?:cicilan|angsuran|perbulan|per bulan)\s*(?:berapa|sabaraha|brp)?\b/.test(norm)) {
      intent.hasSimIntent = true;
    }

    var mDp = norm.match(/\b(?:dp|uang muka)\b[^\d]{0,10}(\d+(?:\.\d+)?\s*(?:jt|juta|rb|ribu|k)?|[\d.]{5,})/);
    if (mDp) {
      var dVal = parseMoneyAmount(mDp[1]);
      if (dVal && dVal >= 100000) {
        intent.dp = dVal;
        intent.hasSimIntent = true;
      }
    } else if (!intent.cicilan) {
      var anyMoney = parseMoneyAmount(norm);
      if (anyMoney && anyMoney >= 300000) {
        if (anyMoney < 1400000 && !/\bdp\b/.test(norm)) {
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
    } else if (intent.isFollowUpFragment) {
      var sourceCtx = (hasFreshUserCtx && uCtx.motorTokens.length > 0)
        ? uCtx
        : ((hasFreshGlobalCtx && globalContext.motorTokens.length > 0) ? globalContext : null);

      if (sourceCtx) {
        intent.motorTokens = sourceCtx.motorTokens.slice();
        intent.variantTokens = sourceCtx.variantTokens.slice();
        if (intent.tenor === null && sourceCtx.tenor !== null) {
          intent.tenor = sourceCtx.tenor;
        }
        sourceCtx.updatedAt = now;
        globalContext.updatedAt = now;
      }
    }

    if ((intent.askDp || intent.dpMin) && intent.dp === null && intent.cicilan === null) {
      intent.dpMin = true;
    }

    if (intent.hasSimIntent) {
      if (!userContextMap[uKey]) {
        userContextMap[uKey] = { motorTokens: [], variantTokens: [], tenor: null, dp: null, cicilan: null, updatedAt: now };
      }
      if (intent.tenor !== null) userContextMap[uKey].tenor = intent.tenor;
      if (intent.dp !== null) userContextMap[uKey].dp = intent.dp;
      if (intent.cicilan !== null) userContextMap[uKey].cicilan = intent.cicilan;
      userContextMap[uKey].updatedAt = now;
      globalContext.updatedAt = now;
    }

    return intent;
  }
  function readActiveOtrRupiah() {
    var motorNameEl = document.getElementById('motorName');
    var card = motorNameEl ? motorNameEl.closest('.vh-ios-card, .card, section, article, div') : null;
    var scopes = [card, card ? card.parentElement : null, document.body];

    for (var s = 0; s < scopes.length; s++) {
      var sc = scopes[s];
      if (!sc) continue;
      var txt = String(sc.textContent || '');
      var m = txt.match(/otr\s*(?:rp\.?\s*)?(\d{2,3}(?:[.,]\d{3}){1,2})/i);
      if (m && m[1]) {
        var digits = m[1].replace(/[.,]/g, '');
        var val = parseInt(digits, 10);
        if (!isNaN(val) && val >= 10000000 && val <= 200000000) {
          return val;
        }
      }
    }
    return null;
  }

  /* Hitung minimal DP 15% OTR (dibulatkan ke atas ke kelipatan 100rb -> BeAT CBS 19.675.000 = 3.000.000) */
  function getMinDp15Rupiah() {
    var otr = readActiveOtrRupiah();
    if (!otr) return 0;
    var raw15 = otr * MIN_DP_RATIO;
    return Math.ceil(raw15 / 100000) * 100000;
  }

  function scaleRupiahToSlider(slider, rupiahVal) {
    var min = parseFloat(slider.min);
    var max = parseFloat(slider.max);
    if (isNaN(min)) min = 0;
    if (isNaN(max)) max = rupiahVal || 0;

    if (max > 0 && max < 1000 && rupiahVal >= 100000) {
      return rupiahVal / 1000000;
    }
    if (max >= 1000 && max < 100000 && rupiahVal >= 100000) {
      return rupiahVal / 1000;
    }
    return rupiahVal;
  }

  function sliderValueToRupiah(slider, rawVal) {
    var max = parseFloat(slider.max);
    var v = parseFloat(rawVal);
    if (isNaN(v)) return 0;
    if (max > 0 && max < 1000) return Math.round(v * 1000000);
    if (max >= 1000 && max < 100000) return Math.round(v * 1000);
    return Math.round(v);
  }

  function writeNativeRange(slider, targetSliderVal) {
    if (!slider) return;
    var strVal = String(targetSliderVal);

    var desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
    if (desc && desc.set) {
      desc.set.call(slider, strVal);
    } else {
      slider.value = strVal;
    }

    try {
      slider.dispatchEvent(new InputEvent('input', { bubbles: true, data: strVal }));
    } catch (e) {
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    slider.dispatchEvent(new Event('change', { bubbles: true }));
    slider.dispatchEvent(new Event('mouseup', { bubbles: true }));
    slider.dispatchEvent(new Event('touchend', { bubbles: true }));
  }

  function setDpSliderSafe15(dpSlider, requestedDpRp, forceMin15) {
    if (!dpSlider) return false;
    var min = parseFloat(dpSlider.min);
    var max = parseFloat(dpSlider.max);
    var step = parseFloat(dpSlider.step) || 1;
    if (isNaN(min)) min = 0;
    if (isNaN(max)) max = 0;

    var min15Rp = getMinDp15Rupiah();
    var floorSlider = min;
    if (min15Rp > 0) {
      var scaledFloor = scaleRupiahToSlider(dpSlider, min15Rp);
      if (scaledFloor > floorSlider) {
        floorSlider = scaledFloor;
      }
      if (min < floorSlider) {
        dpSlider.min = String(floorSlider);
        min = floorSlider;
      }
    }

    var target = floorSlider;
    if (!forceMin15 && requestedDpRp !== null && requestedDpRp > 0) {
      var scaledReq = scaleRupiahToSlider(dpSlider, requestedDpRp);
      target = scaledReq < floorSlider ? floorSlider : scaledReq;
    }

    var clamped = Math.min(Math.max(target, floorSlider), max);
    if (step > 0) {
      clamped = Math.round((clamped - min) / step) * step + min;
      if (clamped < floorSlider) {
        clamped = Math.ceil((floorSlider - min) / step) * step + min;
      }
      clamped = Math.min(Math.max(clamped, floorSlider), max);
    }

    writeNativeRange(dpSlider, clamped);
    return true;
  }

  function setInstallmentSliderReverse(cicilanSlider, dpSlider, targetCicilanRp) {
    if (!cicilanSlider || !targetCicilanRp) return false;
    var min = parseFloat(cicilanSlider.min);
    var max = parseFloat(cicilanSlider.max);
    var step = parseFloat(cicilanSlider.step) || 1;
    if (isNaN(min)) min = 0;
    if (isNaN(max)) max = 0;

    var scaled = scaleRupiahToSlider(cicilanSlider, targetCicilanRp);
    var clamped = Math.min(Math.max(scaled, min), max);
    if (step > 0) {
      clamped = Math.round((clamped - min) / step) * step + min;
      clamped = Math.min(Math.max(clamped, min), max);
    }

    writeNativeRange(cicilanSlider, clamped);

    if (dpSlider) {
      setTimeout(function () {
        var min15Rp = getMinDp15Rupiah();
        var currentDpRp = sliderValueToRupiah(dpSlider, dpSlider.value);
        if (min15Rp > 0 && currentDpRp < min15Rp) {
          setDpSliderSafe15(dpSlider, min15Rp, true);
        }
      }, 70);
    }

    return true;
  }

  function enforceMinDp15FloorOnCurrentUnit() {
    if (isApplyingAutoSim) return;
    var sliders = getRangeSliders();
    if (!sliders.dpSlider) return;
    var min15Rp = getMinDp15Rupiah();
    if (!min15Rp) return;
    var currentDpRp = sliderValueToRupiah(sliders.dpSlider, sliders.dpSlider.value);
    if (currentDpRp < min15Rp) {
      setDpSliderSafe15(sliders.dpSlider, min15Rp, true);
    }
  }

  function findBestMotorOptionElement(motorTokens, variantTokens) {
    var motorNameEl = document.getElementById('motorName');
    var triggerCard = motorNameEl ? motorNameEl.closest('button, [role="button"], .vh-ios-card, .card, .motor-card, div') : null;
    var candidates = document.querySelectorAll('button, [role="option"], [data-motor], [data-model], .motor-item, .unit-item, .model-item, li, div');
    var bestEl = null;
    var bestScore = 0;

    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el === motorNameEl || el === triggerCard) continue;
      if (motorNameEl && el.contains(motorNameEl)) continue;
      if (el.closest('#honda-virtual-host, #honda-ws-dots-pill, #honda-auto-sim-btn, #liveModal, .result, .vh-ios-result-panel')) continue;

      var txt = normalizeText(el.textContent);
      if (!txt || txt.length > 95) continue;
      if (txt.indexOf(motorTokens[0]) === -1) continue;

      var score = 10;
      for (var v = 0; v < variantTokens.length; v++) {
        if (txt.indexOf(variantTokens[v]) !== -1) score += 6;
      }
      if (el.children.length <= 4) score += 2;

      if (score > bestScore) {
        bestScore = score;
        bestEl = el;
      }
    }
    return bestEl;
  }

  function waitUntilOtrStabilized(prevOtr, onReady) {
    var attempts = 0;
    var maxAttempts = 10;
    function check() {
      attempts += 1;
      var nowOtr = readActiveOtrRupiah();
      if ((nowOtr && nowOtr !== prevOtr) || attempts >= maxAttempts) {
        setTimeout(onReady, 60);
      } else {
        setTimeout(check, 50);
      }
    }
    setTimeout(check, 70);
  }

  function applyMotorSelection(intent, onDone) {
    if (!intent.motorTokens.length) {
      onDone(false);
      return;
    }

    var prevOtr = readActiveOtrRupiah();

    var selects = document.querySelectorAll('select');
    for (var s = 0; s < selects.length; s++) {
      var sel = selects[s];
      for (var o = 0; o < sel.options.length; o++) {
        var optTxt = normalizeText(sel.options[o].textContent || sel.options[o].value);
        if (optTxt.indexOf(intent.motorTokens[0]) !== -1) {
          var vOk = true;
          for (var vt = 0; vt < intent.variantTokens.length; vt++) {
            if (optTxt.indexOf(intent.variantTokens[vt]) === -1) vOk = false;
          }
          if (vOk || intent.variantTokens.length === 0) {
            sel.selectedIndex = o;
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            waitUntilOtrStabilized(prevOtr, function () { onDone(true); });
            return;
          }
        }
      }
    }

    var currentMotor = normalizeText((document.getElementById('motorName') && document.getElementById('motorName').textContent) || '');
    var alreadySame = currentMotor.indexOf(intent.motorTokens[0]) !== -1;
    if (alreadySame && intent.variantTokens.length > 0) {
      for (var v = 0; v < intent.variantTokens.length; v++) {
        if (currentMotor.indexOf(intent.variantTokens[v]) === -1) {
          alreadySame = false;
          break;
        }
      }
    }
    if (alreadySame) {
      onDone(false);
      return;
    }

    var directOption = findBestMotorOptionElement(intent.motorTokens, intent.variantTokens);
    if (directOption) {
      directOption.click();
      waitUntilOtrStabilized(prevOtr, function () { onDone(true); });
      return;
    }

    var motorNameEl = document.getElementById('motorName');
    var trigger = motorNameEl ? (motorNameEl.closest('button, [role="button"], .vh-ios-card, .card, .motor-selector') || motorNameEl.parentElement) : null;
    if (trigger && typeof trigger.click === 'function') {
      trigger.click();
      var modalTry = 0;
      var tryPickModal = function () {
        modalTry += 1;
        var modalOption = findBestMotorOptionElement(intent.motorTokens, intent.variantTokens);
        if (modalOption) {
          modalOption.click();
          waitUntilOtrStabilized(prevOtr, function () { onDone(true); });
        } else if (modalTry < 4) {
          setTimeout(tryPickModal, 85);
        } else {
          onDone(false);
        }
      };
      setTimeout(tryPickModal, 110);
      return;
    }

    onDone(false);
  }

  function clickTenorButton(tenorVal) {
    if (tenorVal === null) return false;
    var btns = document.querySelectorAll('[data-tenor], .tenor-btn, .tenor-chip, button');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest('#honda-virtual-host, #honda-ws-dots-pill, #honda-auto-sim-btn, #liveModal, .result, .vh-ios-result-panel')) continue;
      var dt = b.getAttribute('data-tenor');
      var t = (b.textContent || '').trim();
      if ((dt && parseInt(dt, 10) === tenorVal) || t === String(tenorVal) || t === tenorVal + ' bln') {
        b.click();
        return true;
      }
    }
    return false;
  }

  function applySlidersPass(intent, motorChanged) {
    var sliders = getRangeSliders();
    var dpSlider = sliders.dpSlider;
    var cicilanSlider = sliders.cicilanSlider;
    var changed = false;

    if (intent.cicilan !== null && cicilanSlider) {
      if (setInstallmentSliderReverse(cicilanSlider, dpSlider, intent.cicilan)) {
        changed = true;
      }
    } else if (dpSlider) {
      var forceMin = intent.dpMin || intent.askDp || (motorChanged && intent.dp === null);
      if (intent.dp !== null || forceMin) {
        if (setDpSliderSafe15(dpSlider, intent.dp, forceMin)) {
          changed = true;
        }
      } else {
        var min15Rp = getMinDp15Rupiah();
        var curDpRp = sliderValueToRupiah(dpSlider, dpSlider.value);
        if (min15Rp > 0 && curDpRp < min15Rp) {
          if (setDpSliderSafe15(dpSlider, min15Rp, true)) {
            changed = true;
          }
        }
      }
    }
    return changed;
  }

  function applyTenorAndSliders(intent, motorChanged, onComplete) {
    var tenorChanged = clickTenorButton(intent.tenor);

    setTimeout(function () {
      var p1 = applySlidersPass(intent, motorChanged);

      /* Verifikasi ulang 180ms & 360ms agar tidak tertimpa reset default katalog (2,3jt) */
      setTimeout(function () {
        if (intent.tenor !== null) clickTenorButton(intent.tenor);
        applySlidersPass(intent, motorChanged);
      }, 180);

      setTimeout(function () {
        applySlidersPass(intent, motorChanged);
        isApplyingAutoSim = false;
        if (typeof onComplete === 'function') onComplete(tenorChanged || p1);
      }, 360);
    }, tenorChanged ? 80 : 25);
  }

  function executeSimPipeline(text, user, intent) {
    if (!autoSimEnabled) return;
    lastExecAt = Date.now();
    isApplyingAutoSim = true;

    applyMotorSelection(intent, function (motorChanged) {
      applyTenorAndSliders(intent, motorChanged, function (paramChanged) {
        var fnNames = [
          'handleIncomingSimChat', 'processSimulationQuery', 'parseLiveComment', 'applyLiveComment',
          'updateSimulation', 'hitungSimulasi', 'calculateInstallment', 'recalculate'
        ];
        for (var i = 0; i < fnNames.length; i++) {
          var fn = window[fnNames[i]];
          if (typeof fn === 'function') {
            try { fn(text, user); } catch (e) {}
          }
        }

        try {
          window.dispatchEvent(new CustomEvent('honda:live-chat', {
            detail: {
              user: user || 'penonton',
              comment: text,
              intent: intent,
              autoApplied: motorChanged || paramChanged
            }
          }));
        } catch (eEv) {}
      });
    });
  }

  function dispatchCommentToSim(text, user) {
    if (!autoSimEnabled) return;

    var norm = normalizeText(text);
    var parsed = parseQueryIntent(norm);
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

  function installMotorFloorObserver() {
    var motorNameEl = document.getElementById('motorName');
    if (!motorNameEl || typeof MutationObserver === 'undefined') return;
    var obs = new MutationObserver(function () {
      setTimeout(enforceMinDp15FloorOnCurrentUnit, 140);
    });
    obs.observe(motorNameEl, { childList: true, characterData: true, subtree: true });
  }

  window.setHondaAutoSim = setAutoSimEnabled;
  window.testHondaSimChat = function (sampleText, sampleUser) {
    dispatchCommentToSim(sampleText || 'beat cbs dp 10jt', sampleUser || 'tester');
  };

  window.addEventListener('resize', positionFloatingControls);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      renderStatusBar();
      installMotorFloorObserver();
      setTimeout(function () {
        positionFloatingControls();
        enforceMinDp15FloorOnCurrentUnit();
      }, 350);
      connectWS();
    });
  } else {
    renderStatusBar();
    installMotorFloorObserver();
    setTimeout(function () {
      positionFloatingControls();
      enforceMinDp15FloorOnCurrentUnit();
    }, 350);
    connectWS();
  }
})();
