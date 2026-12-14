/**
 * parallax-overlay.js (Synced Edition)
 * Frosted Glass Mobile Landscape Overlay untuk Simulasi Kredit Motor Honda Bandung
 * Terintegrasi 2 arah dengan: data.js (DATA_MOTOR), index.html (setLiveSimulation),
 * tiktok-listener, voice-control, promo-rules, promo-control, virtual-host, & live-events.
 */
(function () {
  'use strict';

  if (window.__PLX_OVERLAY_INITIALIZED__) return;
  window.__PLX_OVERLAY_INITIALIZED__ = true;

  // =========================================================================
  // 1. KONFIGURASI & STATE UTAMA
  // =========================================================================
  const TENOR_DEFAULT_LIST = [11, 17, 23, 29, 35];
  const TENOR_FALLBACK_FACTORS = {
    11: 0.112,
    17: 0.081,
    23: 0.066,
    29: 0.057,
    35: 0.051
  };

  const STATE = {
    motorKey: '',
    otr: 19675000,
    minDp: 3000000,
    maxDp: 15000000,
    dp: 3000000,
    tenor: 35,
    availableTenors: [...TENOR_DEFAULT_LIST],
    cicilan: 0,
    dockMode: 'dp', // 'dp' | 'cicilan'
    promoApplied: false,
    promo: {
      eligible: false,
      title: '',
      subsidiDp: 0,
      diskonCicilan: 0,
      dpBayar: 3000000,
      cicilanPromo: 0,
      notes: ''
    },
    isSyncingFromEngine: false,
    overlayHidden: false
  };

  let origSetLiveSimulation = null;
  let origForceResetPromo = null;

  // =========================================================================
  // 2. HELPER FORMAT & PENCOCOKAN UNIT (DATA_MOTOR)
  // =========================================================================
  function formatRupiah(num) {
    const n = Math.max(0, Math.round(Number(num) || 0));
    return 'Rp ' + n.toLocaleString('id-ID');
  }

  function formatJutaRingkas(num) {
    const n = Math.max(0, Math.round(Number(num) || 0));
    if (n >= 1000000) {
      const jt = n / 1000000;
      return 'Rp ' + (Number.isInteger(jt) ? jt : jt.toFixed(2).replace(/\.?0+$/, '')) + ' jt';
    }
    return 'Rp ' + (n / 1000).toFixed(0) + ' rb';
  }

  function normalizeTokens(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w && !['new', 'all', 'honda', 'motor', 'tipe', 'type'].includes(w));
  }

  function getMotorCatalog() {
    const db = window.DATA_MOTOR;
    if (!db || typeof db !== 'object') return {};
    return db;
  }

  function getMotorKeys() {
    return Object.keys(getMotorCatalog());
  }
  function resolveMotorKey(query) {
    const keys = getMotorKeys();
    if (!keys.length) return query || 'New BeAT CBS';
    if (!query) return keys[0];

    // 1. Exact match
    if (Object.prototype.hasOwnProperty.call(getMotorCatalog(), query)) {
      return query;
    }

    // 2. Case-insensitive exact match
    const qLower = String(query).trim().toLowerCase();
    const exactCI = keys.find((k) => k.toLowerCase() === qLower);
    if (exactCI) return exactCI;

    // 3. Token-based fuzzy match (memperbaiki "beat deluxe" -> "New BeAT CBS ISS DELUXE")
    const qTokens = normalizeTokens(query);
    if (!qTokens.length) return keys[0];

    let bestKey = keys[0];
    let bestScore = -1;

    for (const key of keys) {
      const kLower = key.toLowerCase();
      const kTokens = normalizeTokens(key);
      let matched = 0;

      for (const qt of qTokens) {
        if (kTokens.includes(qt) || kLower.includes(qt)) {
          matched += 1;
        }
      }

      // Skor berdasarkan proporsi token query yang cocok + bonus kesamaan panjang token
      const recall = matched / qTokens.length;
      const precision = matched / Math.max(1, kTokens.length);
      const score = recall * 10 + precision;

      if (matched > 0 && score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    }

    return bestScore > 0 ? bestKey : keys[0];
  }

  function getMotorEntry(motorKey) {
    const db = getMotorCatalog();
    const resolved = resolveMotorKey(motorKey);
    const entry = db[resolved];

    if (!entry || typeof entry !== 'object') {
      const fallbackOtr = 19675000;
      const fallbackMinDp = Math.ceil((fallbackOtr * 0.15) / 50000) * 50000;
      return {
        key: resolved,
        otr: fallbackOtr,
        minDp: fallbackMinDp,
        maxDp: Math.round(fallbackOtr * 0.75),
        tabel: null,
        dpKeys: [],
        tenors: [...TENOR_DEFAULT_LIST]
      };
    }

    const otr = Number(entry.harga || entry.otr || entry.price || 19675000);
    const tabel = entry.tabel || entry.cicilan || entry.angsuran || null;
    const minDpRule = Math.ceil((otr * 0.15) / 50000) * 50000;

    let dpKeys = [];
    let tenors = [...TENOR_DEFAULT_LIST];

    if (tabel && typeof tabel === 'object') {
      dpKeys = Object.keys(tabel)
        .map((k) => Number(String(k).replace(/[^\d]/g, '')))
        .filter((n) => !isNaN(n) && n > 0)
        .sort((a, b) => a - b);

      if (dpKeys.length > 0) {
        const firstRow = tabel[dpKeys[0]] || tabel[String(dpKeys[0])];
        if (firstRow && typeof firstRow === 'object') {
          const parsedTenors = Object.keys(firstRow)
            .map((t) => Number(String(t).replace(/[^\d]/g, '')))
            .filter((n) => !isNaN(n) && n > 0)
            .sort((a, b) => a - b);
          if (parsedTenors.length > 0) {
            tenors = parsedTenors;
          }
        }
      }
    }

    const minDp = dpKeys.length > 0 ? Math.max(minDpRule, dpKeys[0]) : minDpRule;
    const maxDp = Math.max(
      minDp + 1000000,
      dpKeys.length > 0 ? Math.max(dpKeys[dpKeys.length - 1], Math.round(otr * 0.75)) : Math.round(otr * 0.75)
    );

    return {
      key: resolved,
      otr,
      minDp,
      maxDp,
      tabel,
      dpKeys,
      tenors
    };
  }

  function lookupRowInstallment(tabel, dpKey, tenor) {
    if (!tabel) return 0;
    const row = tabel[dpKey] || tabel[String(dpKey)];
    if (!row || typeof row !== 'object') return 0;
    return Number(row[tenor] || row[String(tenor)] || 0);
  }

  function calculateInstallment(motorKey, dp, tenor) {
    const info = getMotorEntry(motorKey);
    const safeDp = Math.max(info.minDp, Math.round(Number(dp) || info.minDp));
    const safeTenor = info.tenors.includes(Number(tenor))
      ? Number(tenor)
      : info.tenors[info.tenors.length - 1] || 35;

    if (info.tabel && info.dpKeys.length > 0) {
      const keys = info.dpKeys;

      // Exact DP key match di tabel FIFGROUP
      if (keys.includes(safeDp)) {
        const exactVal = lookupRowInstallment(info.tabel, safeDp, safeTenor);
        if (exactVal > 0) return exactVal;
      }

      // Di bawah baris DP pertama namun sudah >= 15% OTR
      if (safeDp <= keys[0]) {
        const c0 = lookupRowInstallment(info.tabel, keys[0], safeTenor);
        if (keys.length >= 2) {
          const c1 = lookupRowInstallment(info.tabel, keys[1], safeTenor);
          const slope = (c1 - c0) / (keys[1] - keys[0]);
          const est = c0 + slope * (safeDp - keys[0]);
          return Math.max(100000, Math.round(est / 1000) * 1000);
        }
        return c0;
      }

      // Di atas baris DP terakhir
      if (safeDp >= keys[keys.length - 1]) {
        const lastIdx = keys.length - 1;
        const cLast = lookupRowInstallment(info.tabel, keys[lastIdx], safeTenor);
        if (keys.length >= 2) {
          const cPrev = lookupRowInstallment(info.tabel, keys[lastIdx - 1], safeTenor);
          const slope = (cLast - cPrev) / (keys[lastIdx] - keys[lastIdx - 1]);
          const est = cLast + slope * (safeDp - keys[lastIdx]);
          return Math.max(100000, Math.round(est / 1000) * 1000);
        }
        return cLast;
      }

      // Interpolasi linear presisi di antara 2 baris DP tabel FIFGROUP
      for (let i = 0; i < keys.length - 1; i++) {
        const dLow = keys[i];
        const dHigh = keys[i + 1];
        if (safeDp >= dLow && safeDp <= dHigh) {
          const cLow = lookupRowInstallment(info.tabel, dLow, safeTenor);
          const cHigh = lookupRowInstallment(info.tabel, dHigh, safeTenor);
          if (cLow > 0 && cHigh > 0) {
            const ratio = (safeDp - dLow) / (dHigh - dLow);
            const interpolated = cLow + ratio * (cHigh - cLow);
            return Math.round(interpolated / 1000) * 1000;
          }
        }
      }
    }

    // Fallback formula jika DATA_MOTOR belum dimuat
    const principal = Math.max(1000000, info.otr - safeDp);
    const factor = TENOR_FALLBACK_FACTORS[safeTenor] || 0.052;
    return Math.round((principal * factor) / 1000) * 1000;
  }

  function reverseCalculateDpFromCicilan(motorKey, targetCicilan, tenor) {
    const info = getMotorEntry(motorKey);
    const target = Math.max(200000, Number(targetCicilan) || 800000);
    const safeTenor = info.tenors.includes(Number(tenor))
      ? Number(tenor)
      : info.tenors[info.tenors.length - 1] || 35;

    // Scan kelipatan Rp 100.000 dari minDp ke maxDp untuk mencari DP paling pas
    let bestDp = info.minDp;
    for (let candidateDp = info.minDp; candidateDp <= info.maxDp; candidateDp += 100000) {
      const inst = calculateInstallment(info.key, candidateDp, safeTenor);
      bestDp = candidateDp;
      if (inst <= target) {
        break;
      }
    }
    return bestDp;
  }
  // =========================================================================
  // 3. EVALUATOR PROMO (TERHUBUNG KE window.PROMO_RULES)
  // =========================================================================
  function evaluatePromoState() {
    const rulesSource = window.PROMO_RULES;
    const motorLower = String(STATE.motorKey || '').toLowerCase();
    const tenor = Number(STATE.tenor);
    const dp = Number(STATE.dp);

    let matchedRule = null;

    if (Array.isArray(rulesSource)) {
      matchedRule = rulesSource.find((r) => {
        if (!r || r.active === false) return false;
        const targetName = String(r.motor || r.unit || r.model || '').toLowerCase();
        const nameMatch =
          targetName === motorLower ||
          (targetName && motorLower.includes(targetName)) ||
          (targetName && resolveMotorKey(targetName).toLowerCase() === motorLower);
        const minDpReq = Number(r.minDp || r.dpMin || 0);
        return nameMatch && dp >= minDpReq;
      });
    } else if (rulesSource && typeof rulesSource === 'object') {
      // Cek direct key atau normalized key
      for (const [k, r] of Object.entries(rulesSource)) {
        if (!r || typeof r !== 'object' || r.active === false) continue;
        const kLower = k.toLowerCase();
        const nameMatch =
          kLower === motorLower ||
          motorLower.includes(kLower) ||
          resolveMotorKey(k).toLowerCase() === motorLower;
        const minDpReq = Number(r.minDp || r.dpMin || 0);
        if (nameMatch && dp >= minDpReq) {
          matchedRule = { title: r.title || r.nama || `Promo ${k}`, ...r };
          break;
        }
      }
    }

    if (!matchedRule) {
      STATE.promoApplied = false;
      STATE.promo = {
        eligible: false,
        title: '',
        subsidiDp: 0,
        diskonCicilan: 0,
        dpBayar: dp,
        cicilanPromo: STATE.cicilan,
        notes: ''
      };
      return;
    }

    // Ekstrak subsidi DP (bisa angka langsung atau map per tenor)
    let subsidiDp = 0;
    if (typeof matchedRule.subsidiDp === 'number') {
      subsidiDp = matchedRule.subsidiDp;
    } else if (matchedRule.subsidiDp && typeof matchedRule.subsidiDp === 'object') {
      subsidiDp = Number(matchedRule.subsidiDp[tenor] || matchedRule.subsidiDp[String(tenor)] || 0);
    }

    // Ekstrak diskon cicilan (bisa angka langsung atau map per tenor)
    let diskonCicilan = 0;
    if (typeof matchedRule.diskonCicilan === 'number') {
      diskonCicilan = matchedRule.diskonCicilan;
    } else if (matchedRule.diskonCicilan && typeof matchedRule.diskonCicilan === 'object') {
      diskonCicilan = Number(matchedRule.diskonCicilan[tenor] || matchedRule.diskonCicilan[String(tenor)] || 0);
    }

    const dpBayar = Math.max(0, dp - subsidiDp);
    const cicilanPromo = Math.max(0, STATE.cicilan - diskonCicilan);

    STATE.promo = {
      eligible: subsidiDp > 0 || diskonCicilan > 0,
      title: matchedRule.title || matchedRule.nama || `Promo Spesial ${STATE.motorKey}`,
      subsidiDp,
      diskonCicilan,
      dpBayar,
      cicilanPromo,
      notes: matchedRule.keterangan || matchedRule.syarat || 'Berlaku untuk pengajuan area Bandung Raya (S&K berlaku).'
    };

    if (!STATE.promo.eligible) {
      STATE.promoApplied = false;
    }
  }

  // =========================================================================
  // 4. SINKRONISASI 2 ARAH DENGAN ENGINE UTAMA (index.html / tiktok / voice)
  // =========================================================================
  function recalculateAndRender(pushToEngine) {
    const info = getMotorEntry(STATE.motorKey);
    STATE.motorKey = info.key;
    STATE.otr = info.otr;
    STATE.minDp = info.minDp;
    STATE.maxDp = info.maxDp;
    STATE.availableTenors = info.tenors;

    if (!STATE.availableTenors.includes(Number(STATE.tenor))) {
      STATE.tenor = STATE.availableTenors[STATE.availableTenors.length - 1] || 35;
    }

    STATE.dp = Math.min(STATE.maxDp, Math.max(STATE.minDp, Math.round(STATE.dp / 50000) * 50000));
    STATE.cicilan = calculateInstallment(STATE.motorKey, STATE.dp, STATE.tenor);

    evaluatePromoState();
    renderOverlayUI();

    if (pushToEngine && !STATE.isSyncingFromEngine) {
      syncToExternalEngine();
    }
  }

  function syncToExternalEngine() {
    STATE.isSyncingFromEngine = true;
    try {
      if (typeof origSetLiveSimulation === 'function') {
        origSetLiveSimulation(STATE.motorKey, STATE.dp, STATE.tenor);
      } else if (typeof window.setLiveSimulation === 'function' && !window.setLiveSimulation.__isPlxWrapper) {
        window.setLiveSimulation(STATE.motorKey, STATE.dp, STATE.tenor);
      }

      // Sinkronkan kontrol form standar di index.html jika ada
      const motorSel = document.querySelector('#motor, #select-motor, select[name="motor"]');
      if (motorSel) {
        const opt = Array.from(motorSel.options).find(
          (o) => o.value === STATE.motorKey || o.text.trim() === STATE.motorKey
        );
        if (opt && motorSel.value !== opt.value) {
          motorSel.value = opt.value;
          motorSel.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }

      const dpInput = document.querySelector('#dp, #input-dp, input[name="dp"]');
      if (dpInput && Number(dpInput.value) !== STATE.dp) {
        dpInput.value = STATE.dp;
        dpInput.dispatchEvent(new Event('input', { bubbles: true }));
        dpInput.dispatchEvent(new Event('change', { bubbles: true }));
      }

      const tenorSel = document.querySelector('#tenor, #select-tenor, select[name="tenor"]');
      if (tenorSel && Number(tenorSel.value) !== STATE.tenor) {
        tenorSel.value = String(STATE.tenor);
        tenorSel.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Sinkronkan status promo ke promo-control.js
      if (STATE.promoApplied && typeof window.applyPromo === 'function') {
        window.applyPromo();
      } else if (!STATE.promoApplied && typeof origForceResetPromo === 'function') {
        origForceResetPromo();
      }

      window.dispatchEvent(
        new CustomEvent('plx:simulationChanged', {
          detail: {
            motor: STATE.motorKey,
            otr: STATE.otr,
            dp: STATE.dp,
            tenor: STATE.tenor,
            cicilan: STATE.cicilan,
            promoApplied: STATE.promoApplied,
            promo: { ...STATE.promo }
          }
        })
      );
    } finally {
      STATE.isSyncingFromEngine = false;
    }
  }
  function syncFromExternalEngine(payload) {
    if (STATE.isSyncingFromEngine) return;
    STATE.isSyncingFromEngine = true;
    try {
      if (payload && payload.motor) {
        STATE.motorKey = resolveMotorKey(payload.motor);
      }
      const info = getMotorEntry(STATE.motorKey);
      STATE.motorKey = info.key;
      STATE.otr = info.otr;
      STATE.minDp = info.minDp;
      STATE.maxDp = info.maxDp;
      STATE.availableTenors = info.tenors;

      if (payload && payload.tenor) {
        const t = Number(payload.tenor);
        if (STATE.availableTenors.includes(t)) {
          STATE.tenor = t;
        }
      }

      if (payload && payload.targetCicilan) {
        STATE.dp = reverseCalculateDpFromCicilan(STATE.motorKey, payload.targetCicilan, STATE.tenor);
      } else if (payload && payload.dp !== undefined && payload.dp !== null) {
        const rawDp = Number(String(payload.dp).replace(/[^\d]/g, ''));
        if (!isNaN(rawDp) && rawDp > 0) {
          STATE.dp = Math.max(STATE.minDp, rawDp);
        }
      }

      STATE.promoApplied = false;
      recalculateAndRender(false);
    } finally {
      STATE.isSyncingFromEngine = false;
    }
  }

  function installEngineHooks() {
    // 1. Hook window.setLiveSimulation (dipanggil oleh tiktok-listener, voice-control, dll)
    if (typeof window.setLiveSimulation === 'function' && !window.setLiveSimulation.__isPlxWrapper) {
      origSetLiveSimulation = window.setLiveSimulation;
      const wrappedSetLiveSim = function (motor, dp, tenor, ...rest) {
        const res = origSetLiveSimulation.apply(this, [motor, dp, tenor, ...rest]);
        syncFromExternalEngine({ motor, dp, tenor });
        return res;
      };
      wrappedSetLiveSim.__isPlxWrapper = true;
      window.setLiveSimulation = wrappedSetLiveSim;
    }

    // 2. Hook window.forceResetPromo
    if (typeof window.forceResetPromo === 'function' && !window.forceResetPromo.__isPlxWrapper) {
      origForceResetPromo = window.forceResetPromo;
      const wrappedResetPromo = function (...args) {
        const res = origForceResetPromo.apply(this, args);
        if (!STATE.isSyncingFromEngine) {
          STATE.promoApplied = false;
          renderOverlayUI();
        }
        return res;
      };
      wrappedResetPromo.__isPlxWrapper = true;
      window.forceResetPromo = wrappedResetPromo;
    }

    // 3. Dengarkan perubahan manual pada form DOM index.html jika diklik langsung
    const motorSel = document.querySelector('#motor, #select-motor, select[name="motor"]');
    if (motorSel && !motorSel.__plxBound) {
      motorSel.__plxBound = true;
      motorSel.addEventListener('change', () => {
        if (!STATE.isSyncingFromEngine) {
          syncFromExternalEngine({ motor: motorSel.value });
        }
      });
    }

    const dpInput = document.querySelector('#dp, #input-dp, input[name="dp"]');
    if (dpInput && !dpInput.__plxBound) {
      dpInput.__plxBound = true;
      dpInput.addEventListener('change', () => {
        if (!STATE.isSyncingFromEngine) {
          syncFromExternalEngine({ dp: dpInput.value });
        }
      });
    }

    const tenorSel = document.querySelector('#tenor, #select-tenor, select[name="tenor"]');
    if (tenorSel && !tenorSel.__plxBound) {
      tenorSel.__plxBound = true;
      tenorSel.addEventListener('change', () => {
        if (!STATE.isSyncingFromEngine) {
          syncFromExternalEngine({ tenor: tenorSel.value });
        }
      });
    }
  }
  // =========================================================================
  // 5. STYLING (iOS FROSTED GLASS, LANDSCAPE SAFE-AREA CURVED SCREEN)
  // =========================================================================
  function injectStyles() {
    if (document.getElementById('plx-overlay-styles')) return;
    const style = document.createElement('style');
    style.id = 'plx-overlay-styles';
    style.textContent = `
      /* Pastikan notifikasi live-events & virtual-host tetap tampil di atas background overlay */
      #live-events-container, .live-toast-container, #virtual-host-container, .virtual-host-wrapper {
        z-index: 9996 !important;
      }

      #plx-root {
        position: fixed;
        inset: 0;
        z-index: 9990;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: max(10px, env(safe-area-inset-top, 10px))
                 max(18px, env(safe-area-inset-right, 18px))
                 max(10px, env(safe-area-inset-bottom, 10px))
                 max(18px, env(safe-area-inset-left, 18px));
        background: radial-gradient(circle at 22% 35%, rgba(220, 38, 38, 0.22), rgba(10, 12, 18, 0.86) 62%),
                    linear-gradient(135deg, rgba(14, 17, 26, 0.88), rgba(8, 10, 15, 0.94));
        backdrop-filter: blur(18px) saturate(155%);
        -webkit-backdrop-filter: blur(18px) saturate(155%);
        color: #f8fafc;
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
        user-select: none;
        -webkit-user-select: none;
        overflow: hidden;
        transition: opacity 0.25s ease, transform 0.25s ease;
      }

      #plx-root.plx-hidden {
        opacity: 0;
        pointer-events: none;
        transform: scale(0.98);
      }

      /* Floating restore button saat overlay disembunyikan */
      #plx-restore-btn {
        position: fixed;
        top: max(10px, env(safe-area-inset-top, 10px));
        right: max(18px, env(safe-area-inset-right, 18px));
        z-index: 9998;
        background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(255, 255, 255, 0.18);
        color: #f8fafc;
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        display: none;
      }

      .plx-glass {
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.14);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border-radius: 20px;
      }

      /* Top Bar */
      .plx-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        min-height: 36px;
      }

      .plx-unit-trigger {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.18);
        color: #fff;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.18s ease, transform 0.12s ease;
      }

      .plx-unit-trigger:active {
        transform: scale(0.97);
      }

      .plx-dot-live {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ef4444;
        box-shadow: 0 0 8px #ef4444;
      }

      .plx-top-actions {
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .plx-mini-pill {
        padding: 5px 11px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #e2e8f0;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }

      /* Main Grid (Landscape 2 Kolom) */
      .plx-main {
        display: grid;
        grid-template-columns: 0.92fr 1.08fr;
        gap: 12px;
        flex: 1;
        margin: 8px 0;
        min-height: 0;
      }

      /* Kolom Kiri: Visual Parallax Unit */
      .plx-stage-card {
        position: relative;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 14px 16px;
        overflow: hidden;
        transform-style: preserve-3d;
        transition: transform 0.15s ease-out;
      }

      .plx-stage-glow {
        position: absolute;
        width: 170px;
        height: 170px;
        right: -20px;
        bottom: -20px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(239, 68, 68, 0.35), transparent 70%);
        pointer-events: none;
      }

      .plx-otr-tag {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        width: fit-content;
        padding: 4px 10px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.55);
        border: 1px solid rgba(255, 255, 255, 0.12);
        font-size: 11px;
        color: #cbd5e1;
      }

      .plx-motor-hero {
        margin: auto 0;
      }

      .plx-motor-brand {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #f87171;
        font-weight: 700;
      }

      .plx-motor-title {
        font-size: clamp(17px, 2.3vw, 22px);
        font-weight: 800;
        line-height: 1.18;
        margin: 2px 0 4px;
        color: #ffffff;
      }

      .plx-motor-otr {
        font-size: 13px;
        font-weight: 600;
        color: #94a3b8;
      }

      .plx-stage-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        color: #94a3b8;
      }

      /* Kolom Kanan: Kartu Hasil Kredit */
      .plx-result-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 13px 16px;
      }

      .plx-metrics {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }

      .plx-metric-box {
        background: rgba(15, 23, 42, 0.45);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 14px;
        padding: 9px 12px;
      }

      .plx-metric-label {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #94a3b8;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .plx-strike {
        font-size: 11px;
        color: #94a3b8;
        text-decoration: line-through;
        margin-top: 2px;
        display: none;
      }

      .plx-strike.visible {
        display: block;
      }

      .plx-metric-val {
        font-size: clamp(16px, 2.1vw, 21px);
        font-weight: 800;
        color: #ffffff;
        font-variant-numeric: tabular-nums;
        margin-top: 2px;
      }

      .plx-metric-val.highlight {
        color: #4ade80;
      }

      .plx-metric-sub {
        font-size: 10px;
        color: #cbd5e1;
        margin-top: 2px;
      }
      /* Tenor Pills */
      .plx-tenor-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 8px 0;
      }

      .plx-tenor-pill {
        flex: 1;
        padding: 6px 4px;
        border-radius: 11px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #cbd5e1;
        font-size: 11px;
        font-weight: 700;
        text-align: center;
        cursor: pointer;
        transition: all 0.15s ease;
      }

      .plx-tenor-pill.active {
        background: rgba(239, 68, 68, 0.85);
        border-color: rgba(254, 202, 202, 0.5);
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(239, 68, 68, 0.35);
      }

      /* Action Row */
      .plx-card-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .plx-btn {
        flex: 1;
        padding: 7px 10px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.08);
        color: #f8fafc;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
      }

      .plx-btn-promo {
        display: none;
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.28), rgba(239, 68, 68, 0.35));
        border-color: rgba(251, 191, 36, 0.55);
        color: #fde68a;
      }

      .plx-btn-promo.eligible {
        display: block;
      }

      .plx-btn-promo.applied {
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(5, 150, 105, 0.45));
        border-color: rgba(110, 231, 183, 0.6);
        color: #a7f3d0;
      }

      /* Bottom Gesture Slider Dock */
      .plx-dock {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 14px;
        border-radius: 18px;
      }

      .plx-mode-switch {
        display: inline-flex;
        background: rgba(15, 23, 42, 0.6);
        border-radius: 12px;
        padding: 3px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }

      .plx-mode-btn {
        padding: 5px 10px;
        border-radius: 9px;
        border: none;
        background: transparent;
        color: #94a3b8;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      }

      .plx-mode-btn.active {
        background: rgba(255, 255, 255, 0.16);
        color: #ffffff;
      }

      .plx-slider-wrap {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .plx-range {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 8px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.16);
        outline: none;
      }

      .plx-range::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #ffffff;
        border: 3px solid #ef4444;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
        cursor: pointer;
      }

      .plx-step-btns {
        display: flex;
        gap: 5px;
      }

      .plx-step-btn {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }

      /* Modal Popover */
      .plx-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9995;
        background: rgba(5, 8, 15, 0.72);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }

      .plx-modal-backdrop.open {
        display: flex;
      }

      .plx-modal-card {
        width: min(440px, 92vw);
        max-height: 84vh;
        overflow-y: auto;
        padding: 16px 18px;
        border-radius: 22px;
        background: rgba(20, 26, 40, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.18);
        color: #f8fafc;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
      }

      .plx-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }

      .plx-modal-title {
        font-size: 15px;
        font-weight: 800;
      }

      .plx-modal-close {
        background: rgba(255, 255, 255, 0.1);
        border: none;
        color: #fff;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        font-size: 14px;
        cursor: pointer;
      }

      .plx-unit-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      .plx-unit-item {
        text-align: left;
        padding: 10px 12px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #f8fafc;
        cursor: pointer;
      }

      .plx-unit-item.active {
        background: rgba(239, 68, 68, 0.25);
        border-color: #ef4444;
      }

      .plx-detail-row {
        display: flex;
        justify-content: space-between;
        padding: 7px 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        font-size: 12px;
      }

      .plx-chat-input {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 12px;
        border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(15, 23, 42, 0.8);
        color: #fff;
        font-size: 13px;
        margin-bottom: 10px;
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 6. KONSTRUKSI DOM OVERLAY
  // =========================================================================
  function buildDOM() {
    if (document.getElementById('plx-root')) return;
    injectStyles();

    const restoreBtn = document.createElement('button');
    restoreBtn.id = 'plx-restore-btn';
    restoreBtn.textContent = '✨ Overlay';
    restoreBtn.onclick = () => toggleOverlayVisibility(false);
    document.body.appendChild(restoreBtn);

    const root = document.createElement('div');
    root.id = 'plx-root';
    root.innerHTML = `
      <!-- Top Bar -->
      <div class="plx-topbar">
        <button type="button" class="plx-unit-trigger" id="plx-btn-unit">
          <span class="plx-dot-live"></span>
          <span id="plx-top-motor-name">New BeAT CBS</span>
          <span style="opacity:0.7;font-size:11px;">▾</span>
        </button>
        <div class="plx-top-actions">
          <button type="button" class="plx-mini-pill" id="plx-btn-chat-sim">💬 Tes Chat</button>
          <button type="button" class="plx-mini-pill" id="plx-btn-hide">👁️ UI Asli</button>
        </div>
      </div>

      <!-- Main 2-Column Landscape Area -->
      <div class="plx-main">
        <!-- Kiri: Kartu Unit Parallax -->
        <div class="plx-glass plx-stage-card" id="plx-stage-card">
          <div class="plx-stage-glow"></div>
          <div class="plx-otr-tag">
            <span>OTR Bandung</span>
            <strong id="plx-otr-val" style="color:#fff;">Rp 19.675.000</strong>
          </div>
          <div class="plx-motor-hero">
            <div class="plx-motor-brand">HONDA • FIFGROUP</div>
            <div class="plx-motor-title" id="plx-hero-title">New BeAT CBS</div>
            <div class="plx-motor-otr" id="plx-mindp-hint">DP Min 15%: Rp 3.000.000</div>
          </div>
          <div class="plx-stage-footer">
            <span>Geser bar bawah untuk atur DP</span>
            <span id="plx-dp-percent-badge" style="color:#f87171;font-weight:700;">15.2% OTR</span>
          </div>
        </div>

        <!-- Kanan: Kartu Hasil Kredit -->
        <div class="plx-glass plx-result-card">
          <div class="plx-metrics">
            <div class="plx-metric-box">
              <div class="plx-metric-label">
                <span>Uang Muka (DP)</span>
                <span id="plx-promo-tag" style="color:#fbbf24;font-weight:800;"></span>
              </div>
              <div class="plx-strike" id="plx-dp-strike">Rp 3.000.000</div>
              <div class="plx-metric-val" id="plx-dp-val">Rp 3.000.000</div>
              <div class="plx-metric-sub" id="plx-dp-sub">DP Awal</div>
            </div>

            <div class="plx-metric-box">
              <div class="plx-metric-label">
                <span>Angsuran / Bln</span>
                <span id="plx-tenor-badge" style="color:#f87171;font-weight:800;">35x</span>
              </div>
              <div class="plx-strike" id="plx-cicilan-strike">Rp 850.000</div>
              <div class="plx-metric-val highlight" id="plx-cicilan-val">Rp 850.000</div>
              <div class="plx-metric-sub" id="plx-cicilan-sub">Tabel Resmi FIFGROUP</div>
            </div>
          </div>

          <div class="plx-tenor-row" id="plx-tenor-row"></div>

          <div class="plx-card-actions">
            <button type="button" class="plx-btn" id="plx-btn-detail">📊 Rincian</button>
            <button type="button" class="plx-btn plx-btn-promo" id="plx-btn-promo">🔥 Cek Promo</button>
          </div>
        </div>
      </div>

      <!-- Bottom Gesture Dock -->
      <div class="plx-glass plx-dock">
        <div class="plx-mode-switch">
          <button type="button" class="plx-mode-btn active" id="plx-mode-dp">Atur DP</button>
          <button type="button" class="plx-mode-btn" id="plx-mode-cicilan">Target Cicilan</button>
        </div>
        <div class="plx-slider-wrap">
          <input type="range" class="plx-range" id="plx-slider" min="3000000" max="15000000" step="100000" value="3000000" />
        </div>
        <div class="plx-step-btns">
          <button type="button" class="plx-step-btn" id="plx-step-minus">−</button>
          <button type="button" class="plx-step-btn" id="plx-step-plus">+</button>
        </div>
      </div>

      <!-- Modal Dinamis -->
      <div class="plx-modal-backdrop" id="plx-modal">
        <div class="plx-modal-card">
          <div class="plx-modal-head">
            <div class="plx-modal-title" id="plx-modal-title">Judul</div>
            <button type="button" class="plx-modal-close" id="plx-modal-close">✕</button>
          </div>
          <div id="plx-modal-body"></div>
        </div>
      </div>
    `;

    document.body.appendChild(root);
    bindEvents();
  }

  function toggleOverlayVisibility(hide) {
    STATE.overlayHidden = hide;
    const root = document.getElementById('plx-root');
    const restoreBtn = document.getElementById('plx-restore-btn');
    if (root) root.classList.toggle('plx-hidden', hide);
    if (restoreBtn) restoreBtn.style.display = hide ? 'block' : 'none';
  }
  // =========================================================================
  // 7. RENDER UI & MODAL
  // =========================================================================
  function renderOverlayUI() {
    const root = document.getElementById('plx-root');
    if (!root) return;

    const showPromo = STATE.promo.eligible && STATE.promoApplied;
    const activeDp = showPromo ? STATE.promo.dpBayar : STATE.dp;
    const activeCicilan = showPromo ? STATE.promo.cicilanPromo : STATE.cicilan;
    const dpPct = ((STATE.dp / Math.max(1, STATE.otr)) * 100).toFixed(1);

    document.getElementById('plx-top-motor-name').textContent = STATE.motorKey;
    document.getElementById('plx-hero-title').textContent = STATE.motorKey;
    document.getElementById('plx-otr-val').textContent = formatRupiah(STATE.otr);
    document.getElementById('plx-mindp-hint').textContent = `DP Min 15%: ${formatRupiah(STATE.minDp)}`;
    document.getElementById('plx-dp-percent-badge').textContent = `${dpPct}% OTR`;

    // DP Box
    const dpStrike = document.getElementById('plx-dp-strike');
    dpStrike.textContent = formatRupiah(STATE.dp);
    dpStrike.classList.toggle('visible', showPromo && STATE.promo.subsidiDp > 0);
    document.getElementById('plx-dp-val').textContent = formatRupiah(activeDp);
    document.getElementById('plx-dp-sub').textContent =
      showPromo && STATE.promo.subsidiDp > 0
        ? `Hemat DP ${formatRupiah(STATE.promo.subsidiDp)}`
        : `DP ${dpPct}% dari OTR`;

    // Cicilan Box
    const cicilanStrike = document.getElementById('plx-cicilan-strike');
    cicilanStrike.textContent = formatRupiah(STATE.cicilan);
    cicilanStrike.classList.toggle('visible', showPromo && STATE.promo.diskonCicilan > 0);
    document.getElementById('plx-cicilan-val').textContent = formatRupiah(activeCicilan);
    document.getElementById('plx-tenor-badge').textContent = `${STATE.tenor}x`;
    document.getElementById('plx-cicilan-sub').textContent =
      showPromo && STATE.promo.diskonCicilan > 0
        ? `Diskon ${formatRupiah(STATE.promo.diskonCicilan)}/bln`
        : 'Tabel Resmi FIFGROUP';

    // Promo Tag & Button
    document.getElementById('plx-promo-tag').textContent = STATE.promo.eligible
      ? showPromo
        ? 'PROMO AKTIF'
        : 'ADA PROMO'
      : '';

    const promoBtn = document.getElementById('plx-btn-promo');
    promoBtn.classList.toggle('eligible', STATE.promo.eligible);
    promoBtn.classList.toggle('applied', showPromo);
    promoBtn.textContent = showPromo ? '✅ Promo Aktif (Detail)' : '🔥 Cek Promo';

    // Tenor Pills
    const tenorRow = document.getElementById('plx-tenor-row');
    tenorRow.innerHTML = STATE.availableTenors
      .map(
        (t) =>
          `<button type="button" class="plx-tenor-pill ${Number(t) === Number(STATE.tenor) ? 'active' : ''}" data-tenor="${t}">${t} Bln</button>`
      )
      .join('');

    tenorRow.querySelectorAll('.plx-tenor-pill').forEach((btn) => {
      btn.onclick = () => {
        STATE.tenor = Number(btn.getAttribute('data-tenor'));
        recalculateAndRender(true);
      };
    });

    // Slider Dock Sync
    const slider = document.getElementById('plx-slider');
    if (STATE.dockMode === 'dp') {
      slider.min = String(STATE.minDp);
      slider.max = String(STATE.maxDp);
      slider.step = '100000';
      slider.value = String(STATE.dp);
    } else {
      const maxInst = calculateInstallment(STATE.motorKey, STATE.minDp, STATE.tenor);
      const minInst = calculateInstallment(STATE.motorKey, STATE.maxDp, STATE.tenor);
      slider.min = String(Math.min(minInst, maxInst));
      slider.max = String(Math.max(minInst, maxInst));
      slider.step = '25000';
      slider.value = String(STATE.cicilan);
    }
  }

  function openModal(title, htmlContent) {
    document.getElementById('plx-modal-title').textContent = title;
    document.getElementById('plx-modal-body').innerHTML = htmlContent;
    document.getElementById('plx-modal').classList.add('open');
  }

  function closeModal() {
    document.getElementById('plx-modal').classList.remove('open');
  }

  function openUnitModal() {
    const keys = getMotorKeys();
    const list = keys.length ? keys : ['New BeAT CBS', 'New BeAT CBS ISS DELUXE', 'New Stylo 160 ABS'];
    const html = `
      <div class="plx-unit-grid">
        ${list
          .map((k) => {
            const entry = getMotorEntry(k);
            const isActive = k === STATE.motorKey;
            return `
              <button type="button" class="plx-unit-item ${isActive ? 'active' : ''}" data-unit="${k.replace(/"/g, '&quot;')}">
                <div style="font-size:12px;font-weight:800;margin-bottom:2px;">${k}</div>
                <div style="font-size:11px;color:#94a3b8;">OTR ${formatJutaRingkas(entry.otr)} • DP Min ${formatJutaRingkas(entry.minDp)}</div>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
    openModal('Pilih Unit Motor Honda', html);
    document.querySelectorAll('.plx-unit-item').forEach((btn) => {
      btn.onclick = () => {
        STATE.motorKey = btn.getAttribute('data-unit');
        STATE.promoApplied = false;
        const info = getMotorEntry(STATE.motorKey);
        STATE.dp = info.minDp;
        recalculateAndRender(true);
        closeModal();
      };
    });
  }

  function openDetailModal() {
    const tenorsHtml = STATE.availableTenors
      .map((t) => {
        const inst = calculateInstallment(STATE.motorKey, STATE.dp, t);
        const highlight = Number(t) === Number(STATE.tenor) ? 'color:#4ade80;font-weight:800;' : '';
        return `
          <div class="plx-detail-row" style="${highlight}">
            <span>Tenor ${t} Bulan</span>
            <span>${formatRupiah(inst)} / bln</span>
          </div>
        `;
      })
      .join('');

    const html = `
      <div class="plx-detail-row"><span>Unit Motor</span><strong>${STATE.motorKey}</strong></div>
      <div class="plx-detail-row"><span>Harga OTR Bandung</span><strong>${formatRupiah(STATE.otr)}</strong></div>
      <div class="plx-detail-row"><span>DP Minimal (15%)</span><span>${formatRupiah(STATE.minDp)}</span></div>
      <div class="plx-detail-row"><span>DP Pilihan</span><strong>${formatRupiah(STATE.dp)}</strong></div>
      <div style="margin:10px 0 4px;font-size:11px;color:#94a3b8;font-weight:700;">PERBANDINGAN SEMUA TENOR</div>
      ${tenorsHtml}
    `;
    openModal('Rincian Simulasi Kredit', html);
  }
  function openPromoModal() {
    if (!STATE.promo.eligible) {
      openModal(
        'Info Promo',
        `<p style="font-size:13px;color:#cbd5e1;line-height:1.5;">Belum ada promo aktif untuk kombinasi <strong>${STATE.motorKey}</strong> dengan DP <strong>${formatRupiah(STATE.dp)}</strong>.</p>`
      );
      return;
    }

    const totalHemat = STATE.promo.subsidiDp + STATE.promo.diskonCicilan * STATE.tenor;
    const html = `
      <div style="padding:10px 12px;border-radius:14px;background:rgba(245,158,11,0.14);border:1px solid rgba(251,191,36,0.35);margin-bottom:10px;">
        <div style="font-size:13px;font-weight:800;color:#fde68a;">${STATE.promo.title}</div>
        <div style="font-size:11px;color:#cbd5e1;margin-top:4px;">${STATE.promo.notes}</div>
      </div>
      <div class="plx-detail-row"><span>DP Awal</span><span>${formatRupiah(STATE.dp)}</span></div>
      <div class="plx-detail-row"><span>Subsidi Potongan DP</span><strong style="color:#4ade80;">- ${formatRupiah(STATE.promo.subsidiDp)}</strong></div>
      <div class="plx-detail-row"><span>DP Cukup Bayar</span><strong>${formatRupiah(STATE.promo.dpBayar)}</strong></div>
      <div class="plx-detail-row"><span>Angsuran Normal (${STATE.tenor}x)</span><span>${formatRupiah(STATE.cicilan)}</span></div>
      <div class="plx-detail-row"><span>Diskon Angsuran / Bln</span><strong style="color:#4ade80;">- ${formatRupiah(STATE.promo.diskonCicilan)}</strong></div>
      <div class="plx-detail-row"><span>Angsuran Promo</span><strong style="color:#4ade80;">${formatRupiah(STATE.promo.cicilanPromo)} / bln</strong></div>
      <div class="plx-detail-row"><span>Estimasi Total Hemat</span><strong style="color:#fbbf24;">${formatRupiah(totalHemat)}</strong></div>
      <button type="button" id="plx-toggle-promo-apply" style="width:100%;margin-top:12px;padding:10px;border-radius:12px;border:none;background:${STATE.promoApplied ? '#475569' : '#16a34a'};color:#fff;font-weight:800;font-size:13px;cursor:pointer;">
        ${STATE.promoApplied ? 'Nonaktifkan Tampilan Promo' : 'Terapkan Promo ke Layar Live'}
      </button>
    `;
    openModal('Detail Promo Resmi', html);
    document.getElementById('plx-toggle-promo-apply').onclick = () => {
      STATE.promoApplied = !STATE.promoApplied;
      renderOverlayUI();
      syncToExternalEngine();
      closeModal();
    };
  }

  function openChatSimModal() {
    const html = `
      <p style="font-size:12px;color:#94a3b8;margin-top:0;">Uji parser chat penonton (contoh: <em>"beat deluxe dp 3jt tenor 35"</em> atau <em>"stylo cicilan 900rb"</em>):</p>
      <input type="text" class="plx-chat-input" id="plx-test-chat-input" placeholder="Ketik simulasi komentar penonton..." />
      <button type="button" id="plx-run-test-chat" style="width:100%;padding:10px;border-radius:12px;border:none;background:#ef4444;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">
        Jalankan Simulasi
      </button>
    `;
    openModal('Tes Simulasi Chat', html);
    const input = document.getElementById('plx-test-chat-input');
    const runBtn = document.getElementById('plx-run-test-chat');
    const execute = () => {
      const text = input.value.trim();
      if (!text) return;

      // Jika parser tiktok-listener atau voice-rules tersedia, gunakan langsung
      if (typeof window.handleTikTokComment === 'function') {
        window.handleTikTokComment({ uniqueId: 'Tester_Live', comment: text });
      } else {
        // Parser ringkas bawaan untuk pengujian cepat
        const resolvedUnit = resolveMotorKey(text);
        const tenorMatch = text.match(/\b(11|17|23|29|35)\b/);
        const jtMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:jt|juta)/i);
        const rbMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:rb|ribu)/i);
        const isCicilan = /cicil|angsur/i.test(text);

        const nextTenor = tenorMatch ? Number(tenorMatch[1]) : STATE.tenor;
        let nominal = 0;
        if (jtMatch) nominal = Math.round(parseFloat(jtMatch[1].replace(',', '.')) * 1000000);
        else if (rbMatch) nominal = Math.round(parseFloat(rbMatch[1].replace(',', '.')) * 1000);

        if (isCicilan && nominal > 0) {
          syncFromExternalEngine({ motor: resolvedUnit, tenor: nextTenor, targetCicilan: nominal });
        } else {
          syncFromExternalEngine({ motor: resolvedUnit, tenor: nextTenor, dp: nominal || undefined });
        }
        syncToExternalEngine();
      }
      closeModal();
    };
    runBtn.onclick = execute;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') execute();
    };
    setTimeout(() => input.focus(), 50);
  }

  // =========================================================================
  // 8. EVENT BINDINGS & GESTURE PARALLAX
  // =========================================================================
  function bindEvents() {
    document.getElementById('plx-btn-unit').onclick = openUnitModal;
    document.getElementById('plx-btn-detail').onclick = openDetailModal;
    document.getElementById('plx-btn-promo').onclick = openPromoModal;
    document.getElementById('plx-btn-chat-sim').onclick = openChatSimModal;
    document.getElementById('plx-btn-hide').onclick = () => toggleOverlayVisibility(true);
    document.getElementById('plx-modal-close').onclick = closeModal;
    document.getElementById('plx-modal').onclick = (e) => {
      if (e.target.id === 'plx-modal') closeModal();
    };

    const modeDpBtn = document.getElementById('plx-mode-dp');
    const modeCicilanBtn = document.getElementById('plx-mode-cicilan');
    modeDpBtn.onclick = () => {
      STATE.dockMode = 'dp';
      modeDpBtn.classList.add('active');
      modeCicilanBtn.classList.remove('active');
      renderOverlayUI();
    };
    modeCicilanBtn.onclick = () => {
      STATE.dockMode = 'cicilan';
      modeCicilanBtn.classList.add('active');
      modeDpBtn.classList.remove('active');
      renderOverlayUI();
    };

    const slider = document.getElementById('plx-slider');
    slider.oninput = () => {
      const val = Number(slider.value);
      if (STATE.dockMode === 'dp') {
        STATE.dp = val;
      } else {
        STATE.dp = reverseCalculateDpFromCicilan(STATE.motorKey, val, STATE.tenor);
      }
      recalculateAndRender(true);
    };

    document.getElementById('plx-step-minus').onclick = () => {
      if (STATE.dockMode === 'dp') {
        STATE.dp = Math.max(STATE.minDp, STATE.dp - 100000);
      } else {
        // Menurunkan target cicilan = menaikkan DP
        STATE.dp = Math.min(STATE.maxDp, STATE.dp + 100000);
      }
      recalculateAndRender(true);
    };

    document.getElementById('plx-step-plus').onclick = () => {
      if (STATE.dockMode === 'dp') {
        STATE.dp = Math.min(STATE.maxDp, STATE.dp + 100000);
      } else {
        // Menaikkan target cicilan = menurunkan DP
        STATE.dp = Math.max(STATE.minDp, STATE.dp - 100000);
      }
      recalculateAndRender(true);
    };

    // Efek tilt parallax ringan pada kartu unit kiri saat disentuh
    const stageCard = document.getElementById('plx-stage-card');
    stageCard.addEventListener('touchmove', (e) => {
      const touch = e.touches[0];
      if (!touch) return;
      const rect = stageCard.getBoundingClientRect();
      const nx = ((touch.clientX - rect.left) / rect.width - 0.5) * 8;
      const ny = ((touch.clientY - rect.top) / rect.height - 0.5) * -8;
      stageCard.style.transform = `perspective(700px) rotateY(${nx.toFixed(1)}deg) rotateX(${ny.toFixed(1)}deg)`;
    }, { passive: true });

    stageCard.addEventListener('touchend', () => {
      stageCard.style.transform = 'perspective(700px) rotateY(0deg) rotateX(0deg)';
    });
  }

  // =========================================================================
  // 9. INISIALISASI & RETRY SYNC DATA_MOTOR
  // =========================================================================
  function bootstrap() {
    buildDOM();
    installEngineHooks();

    const keys = getMotorKeys();
    if (keys.length > 0 && !STATE.motorKey) {
      STATE.motorKey = resolveMotorKey('New BeAT CBS');
    } else if (!STATE.motorKey) {
      STATE.motorKey = 'New BeAT CBS';
    }

    const info = getMotorEntry(STATE.motorKey);
    STATE.dp = info.minDp;
    recalculateAndRender(false);

    // Pastikan jika data.js atau skrip lain selesai dimuat belakangan, hook tetap terpasang
    let attempts = 0;
    const poll = setInterval(() => {
      attempts += 1;
      installEngineHooks();
      if (getMotorKeys().length > 0) {
        recalculateAndRender(false);
      }
      if (attempts >= 10) clearInterval(poll);
    }, 400);
  }

  // Ekspos API publik agar mudah dipanggil dari konsol atau modul lain
  window.PARALLAX_OVERLAY = {
    syncFromEngine: syncFromExternalEngine,
    getState: () => ({ ...STATE }),
    show: () => toggleOverlayVisibility(false),
    hide: () => toggleOverlayVisibility(true)
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
