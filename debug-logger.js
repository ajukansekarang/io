/* =========================================================
   debug-logger.js — Perekam Log Aktivitas & Bug Simulator
   Akses panel tersembunyi: ketuk logo "H" 5x cepat
   ========================================================= */
(function () {
  'use strict';

  var STORAGE_KEY = 'honda-live-debug-log-v1';
  var MAX_ENTRIES = 2000;
  var APP_VERSION = 'v536';

  var entries = [];
  var activeFilter = 'all';
  var tapCount = 0;
  var tapTimer = null;

  function loadEntries() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(-MAX_ENTRIES) : [];
    } catch (e) {
      return [];
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
    } catch (e) {
      // Jika storage penuh, buang separuh entri terlama lalu coba simpan ulang
      entries = entries.slice(-Math.max(100, Math.floor(MAX_ENTRIES / 2)));
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch (e2) {}
    }
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function formatTime(d) {
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function formatFilenameTime(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      '_' + pad2(d.getHours()) + pad2(d.getMinutes());
  }

  function trimState(st) {
    if (!st || typeof st !== 'object') return null;
    return {
      motorName: st.motorName || null,
      dp: typeof st.dp === 'number' ? st.dp : null,
      tenor: typeof st.tenor === 'number' ? st.tenor : null,
      cicilan: typeof st.cicilan === 'number' ? st.cicilan : null,
      isCash: !!st.isCash
    };
  }

  function sameState(a, b) {
    if (!a || !b) return false;
    return a.motorName === b.motorName &&
      a.dp === b.dp &&
      a.tenor === b.tenor &&
      a.cicilan === b.cicilan &&
      !!a.isCash === !!b.isCash;
  }

  function record(type, data) {
    var d = new Date();
    var entry = Object.assign({
      id: d.getTime().toString(36) + '-' + Math.floor(Math.random() * 1000).toString(36),
      ts: d.toISOString(),
      t: formatTime(d),
      type: String(type || 'log'),
      account: String((data && data.account) || window.__activeTikTokAccount || '').replace(/^@/, '').toLowerCase() || 'umum',
      mode: (document.body && document.body.classList.contains('has-live-cam')) ? 'kamera' : ((document.body && document.body.classList.contains('has-game-mode')) ? 'game' : ((document.body && document.body.classList.contains('has-compact-mode')) ? 'kalkulator' : 'live'))
    }, data || {});

    entries.push(entry);
    if (entries.length > MAX_ENTRIES) {
      entries = entries.slice(-MAX_ENTRIES);
    }
    saveEntries();

    var panel = document.getElementById('honda-debug-modal');
    if (panel && panel.classList.contains('is-open')) {
      renderPanelContent();
    }
    return entry;
  }

  function getStats() {
    var s = { total: entries.length, sim: 0, changed: 0, noChange: 0, unrecognized: 0, info: 0, dropped: 0, error: 0 };
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.type === 'sim') {
        s.sim++;
        if (e.changed === false) s.noChange++;
        else if (e.changed === true) s.changed++;
      } else if (e.type === 'unrecognized') {
        s.unrecognized++;
      } else if (e.type === 'info') {
        s.info++;
      } else if (e.type === 'dropped') {
        s.dropped++;
      } else if (e.type === 'error') {
        s.error++;
      }
    }
    return s;
  }

  function exportJson() {
    var d = new Date();
    var exportAcc = (activeFilter.indexOf('acc:') === 0) ? activeFilter.slice(4) : '';
    var exportEntries = exportAcc ? entries.filter(function (e) { return String(e.account || '').replace(/^@/, '').toLowerCase() === exportAcc; }) : entries;
    var payload = {
      app: 'honda-live-log',
      version: APP_VERSION,
      accountFilter: exportAcc || 'all',
      exportedAt: d.toISOString(),
      userAgent: navigator.userAgent,
      screen: { width: window.innerWidth, height: window.innerHeight },
      stats: getStats(),
      entries: exportEntries
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'honda-live-log-' + (exportAcc ? (exportAcc + '-') : '') + formatFilenameTime(d) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  function clear() {
    entries = [];
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    renderPanelContent();
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtMoneyShort(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '-';
    return 'Rp ' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function fmtStateLine(st) {
    if (!st) return '-';
    if (st.isCash) return (st.motorName || '?') + ' · CASH';
    return (st.motorName || '?') + ' · DP ' + fmtMoneyShort(st.dp) + ' · ' + (st.tenor || '-') + 'bln · ' + fmtMoneyShort(st.cicilan);
  }

  function matchesFilter(e) {
    if (activeFilter === 'all') return true;
    var isGameEntry = (e.mode === 'game') || /KANG_GAS/i.test(String(e.type || ''));
    if (activeFilter === 'mode_live') return (!isGameEntry && (!e.mode || e.mode === 'live' || e.mode === 'kalkulator'));
    if (activeFilter === 'mode_kamera') return !isGameEntry && e.mode === 'kamera';
    if (activeFilter === 'mode_game') return isGameEntry;
    if (activeFilter.indexOf('acc:') === 0) return String(e.account || '').replace(/^@/, '').toLowerCase() === activeFilter.slice(4);
    if (activeFilter === 'no_change') return e.type === 'sim' && e.changed === false;
    return e.type === activeFilter;
  }

  function badgeInfo(e) {
    if (e.type === 'unrecognized') return { label: 'TAK DIPAHAMI', bg: '#FF9500', color: '#fff' };
    if (e.type === 'sim' && e.changed === false) return { label: 'TIDAK BERUBAH', bg: '#FF3B30', color: '#fff' };
    if (e.type === 'sim') return { label: e.contextCarryover ? 'LANJUT KONTEKS' : 'BERUBAH', bg: '#34C759', color: '#fff' };
    if (e.type === 'info') return { label: 'INFO: ' + String(e.topic || '').toUpperCase(), bg: '#1D1D1F', color: '#fff' };
    if (e.type === 'dropped') return { label: 'SPAM/DUP', bg: '#8E8E93', color: '#fff' };
    if (e.type === 'error') return { label: 'ERROR', bg: '#D70015', color: '#fff' };
    if (e.type === 'ws') return { label: 'WS', bg: '#5856D6', color: '#fff' };
    return { label: String(e.type || 'LOG').toUpperCase(), bg: '#64748B', color: '#fff' };
  }

  function injectStyles() {
    if (document.getElementById('honda-debug-style')) return;
    var st = document.createElement('style');
    st.id = 'honda-debug-style';
    st.textContent = [
      '#honda-debug-modal{position:fixed;inset:0;z-index:2147483645;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.48);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:12px;}',
      '#honda-debug-modal.is-open{display:flex;}',
      '.hdbg-card{width:100%;max-width:560px;max-height:84vh;background:#1C1C1E;color:#F5F5F7;border:1px solid rgba(255,255,255,0.10);border-radius:22px 22px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,0.55);display:flex;flex-direction:column;overflow:hidden;}',
      '.hdbg-head{flex-shrink:0;display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#1C1C1E;border-bottom:1px solid rgba(255,255,255,0.08);}',
      '.hdbg-title{font-size:14px;font-weight:800;letter-spacing:-0.01em;}',
      '.hdbg-sub{font-size:10.5px;opacity:0.68;font-weight:600;}',
      '.hdbg-close{border:1px solid rgba(255,255,255,0.09);background:#2C2C2E;color:#F5F5F7;width:28px;height:28px;border-radius:999px;font-size:16px;font-weight:700;cursor:pointer;display:grid;place-items:center;}',
      '.hdbg-stats{flex-shrink:0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:10px 14px 6px;}',
      '.hdbg-stat{background:#252528;border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:7px 4px;text-align:center;color:#F5F5F7;}',
      '.hdbg-stat strong{display:block;font-size:15px;font-weight:800;line-height:1.1;}',
      '.hdbg-stat span{font-size:9.5px;opacity:0.72;font-weight:600;}',
      '.hdbg-filters{flex-shrink:0;display:flex;align-items:center;gap:5px;padding:6px 14px 8px;min-height:36px;overflow-x:auto;-webkit-overflow-scrolling:touch;}',
      '.hdbg-pill{flex-shrink:0;border:1px solid rgba(255,255,255,0.10);background:#2C2C2E;color:#D1D1D6;padding:4px 10px;border-radius:999px;font-size:10.5px;font-weight:600;white-space:nowrap;cursor:pointer;}',
      '.hdbg-pill.is-active{background:#F5F5F7;border-color:#F5F5F7;color:#121214;}',
      '.hdbg-list{flex:1;overflow-y:auto;padding:4px 14px 10px;display:flex;flex-direction:column;gap:6px;min-height:160px;}',
      '.hdbg-empty{text-align:center;opacity:0.55;font-size:12px;padding:28px 10px;}',
      '.hdbg-item{background:#252528;border:1px solid rgba(255,255,255,0.07);border-radius:11px;padding:8px 10px;font-size:11px;line-height:1.35;color:#F5F5F7;}',
      '.hdbg-item-top{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:3px;}',
      '.hdbg-badge{font-size:8.5px;font-weight:800;padding:2px 6px;border-radius:999px;letter-spacing:0.2px;}',
      '.hdbg-time{font-size:9.5px;opacity:0.6;font-weight:600;}',
      '.hdbg-msg{font-weight:700;word-break:break-word;}',
      '.hdbg-diff{font-size:10px;opacity:0.78;margin-top:2px;word-break:break-word;}',
      '.hdbg-foot{flex-shrink:0;display:flex;gap:8px;padding:10px 14px 14px;background:#1C1C1E;border-top:1px solid rgba(255,255,255,0.08);}',
      '.hdbg-btn{flex:1;border:none;border-radius:11px;padding:9px 10px;font-size:12px;font-weight:800;cursor:pointer;}',
      '.hdbg-btn-dl{background:#DC2626;color:#FFFFFF;}',
      '.hdbg-btn-clear{background:#2C2C2E;color:#F5F5F7;border:1px solid rgba(255,255,255,0.09);flex:0 0 auto;padding:9px 14px;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ensureModal() {
    var modal = document.getElementById('honda-debug-modal');
    if (modal) return modal;
    injectStyles();
    modal = document.createElement('div');
    modal.id = 'honda-debug-modal';
    modal.innerHTML = [
      '<div class="hdbg-card" role="dialog" aria-label="Log Diagnostik Live">',
      '  <div class="hdbg-head">',
      '    <div><div class="hdbg-title">Log Aktivitas &amp; Bug</div><div class="hdbg-sub">Tahan logo H ~1 detik untuk buka · Maks ' + MAX_ENTRIES + ' entri</div></div>',
      '    <button type="button" class="hdbg-close" id="hdbgClose" aria-label="Tutup">×</button>',
      '  </div>',
      '  <div id="hdbgSfxRow" style="flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 14px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:11px;font-weight:700;">' +
      '    <span>Efek Suara iOS</span>' +
      '    <div style="display:flex;align-items:center;gap:6px;">' +
      '      <input type="range" id="hdbgSfxVol" min="0" max="100" step="5" value="45" style="width:74px;accent-color:#F5F5F7;" aria-label="Volume SFX">' +
      '      <button type="button" id="hdbgSfxTest" style="border:none;border-radius:8px;padding:4px 8px;font-size:10px;font-weight:800;background:#2C2C2E;color:#F5F5F7;border:1px solid rgba(255,255,255,0.09);cursor:pointer;">Tes</button>' +
      '      <button type="button" id="hdbgSfxToggle" style="border:0;border-radius:8px;padding:4px 9px;font-size:10px;font-weight:700;background:#30D158;color:#121214;cursor:pointer;">ON</button>' +
      '    </div>' +
      '  </div>',
      '  <div id="hdbgShowcaseRow" style="flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:11px;font-weight:700;">' +
      '    <span>Auto-Showcase (sepi)</span>' +
      '    <div style="display:flex;align-items:center;gap:6px;">' +
      '      <button type="button" id="hdbgScNext" style="border:none;border-radius:8px;padding:4px 8px;font-size:10px;font-weight:800;background:#2C2C2E;color:#F5F5F7;border:1px solid rgba(255,255,255,0.09);cursor:pointer;">Putar</button>' +
      '      <button type="button" id="hdbgScToggle" style="border:0;border-radius:8px;padding:4px 9px;font-size:10px;font-weight:700;background:#30D158;color:#121214;cursor:pointer;">ON</button>' +
      '    </div>' +
      '  </div>',
      '  <div id="hdbgAfkRow" style="flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 14px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:11px;font-weight:700;flex-wrap:wrap;">' +
      '    <span>Mode AFK (Istirahat)</span>' +
      '    <div style="display:flex;align-items:center;gap:5px;">' +
      '      <button type="button" id="hdbgAfkTest" style="border:none;border-radius:8px;padding:4px 7px;font-size:10px;font-weight:800;background:#2C2C2E;color:#F5F5F7;border:1px solid rgba(255,255,255,0.09);cursor:pointer;">Tes Suara</button>' +
      '      <button type="button" id="hdbgAfkTts" style="border:none;border-radius:8px;padding:4px 8px;font-size:10px;font-weight:800;background:#8E8E93;color:#fff;cursor:pointer;">Suara OFF</button>' +
      '      <button type="button" id="hdbgAfkToggle" style="border:none;border-radius:8px;padding:4px 9px;font-size:10px;font-weight:800;background:#8E8E93;color:#fff;cursor:pointer;">OFF</button>' +
      '    </div>' +
      '  </div>',
      '  <div id="hdbgAfkStatus" style="flex-shrink:0;padding:3px 14px 6px;border-bottom:1px solid rgba(255,255,255,0.08);font-size:10px;color:#8E8E93;">Suara: Siap · Zephyr Bandung (32 klip)</div>',
      '  <div class="hdbg-stats" id="hdbgStats"></div>',
      '  <div class="hdbg-filters" id="hdbgFilters"></div>',
      '  <div class="hdbg-list" id="hdbgList"></div>',
      '  <div class="hdbg-foot">',
      '    <button type="button" class="hdbg-btn" id="hdbgInsight" style="background:#2C2C2E;color:#F5F5F7;border:1px solid rgba(255,255,255,0.09)">Insight</button>',
      '    <button type="button" class="hdbg-btn hdbg-btn-dl" id="hdbgDownload">Download JSON</button>',
      '    <button type="button" class="hdbg-btn hdbg-btn-clear" id="hdbgClear">Reset</button>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closePanel();
    });
    modal.querySelector('#hdbgClose').addEventListener('click', closePanel);
    (function () {
      var scTog = modal.querySelector('#hdbgScToggle');
      var scNext = modal.querySelector('#hdbgScNext');
      function syncScUI() {
        if (!window.HondaLiveBoost || !scTog) return;
        var on = window.HondaLiveBoost.isShowcaseEnabled();
        scTog.textContent = on ? 'ON' : 'OFF';
        scTog.style.background = on ? '#34C759' : '#8E8E93';
      }
      if (scTog) scTog.addEventListener('click', function () {
        if (!window.HondaLiveBoost) return;
        window.HondaLiveBoost.setShowcaseEnabled(!window.HondaLiveBoost.isShowcaseEnabled());
        syncScUI();
        if (window.HondaSoundFX && window.HondaSoundFX.play) {
          window.HondaSoundFX.play(window.HondaLiveBoost.isShowcaseEnabled() ? 'toggleOn' : 'toggleOff');
        }
      });
      if (scNext) scNext.addEventListener('click', function () {
        if (!window.HondaLiveBoost) return;
        window.HondaLiveBoost.stepShowcaseNow();
      });
      syncScUI();
    })();
    (function () {
      var afkTog = modal.querySelector('#hdbgAfkToggle');
      var afkTts = modal.querySelector('#hdbgAfkTts');
      var afkTest = modal.querySelector('#hdbgAfkTest');
      function syncAfkUI() {
        if (!window.HondaAfkMode || !afkTog || !afkTts) return;
        var on = window.HondaAfkMode.isEnabled();
        var tts = window.HondaAfkMode.isTtsEnabled();
        afkTog.textContent = on ? 'ON' : 'OFF';
        afkTog.style.background = on ? '#FF9F0A' : '#8E8E93';
        afkTts.textContent = tts ? 'Suara ON' : 'Suara OFF';
        afkTts.style.background = tts ? '#34C759' : '#8E8E93';
      }
      if (afkTog) afkTog.addEventListener('click', function () {
        if (!window.HondaAfkMode) return;
        window.HondaAfkMode.toggle();
        syncAfkUI();
      });
      if (afkTts) afkTts.addEventListener('click', function () {
        if (!window.HondaAfkMode) return;
        window.HondaAfkMode.setTtsEnabled(!window.HondaAfkMode.isTtsEnabled());
        syncAfkUI();
      });
      if (afkTest) afkTest.addEventListener('click', function () {
        if (!window.HondaAfkMode) return;
        window.HondaAfkMode.speakCurrent(true);
      });
      window.addEventListener('honda:afk-change', syncAfkUI);
      var afkSt = modal.querySelector('#hdbgAfkStatus');
      window.addEventListener('honda:afk-status', function (ev) {
        if (afkSt && ev && ev.detail && ev.detail.status) afkSt.textContent = 'Suara: ' + ev.detail.status;
      });
      syncAfkUI();
    })();
    (function () {
      var tog = modal.querySelector('#hdbgSfxToggle');
      var vol = modal.querySelector('#hdbgSfxVol');
      var tst = modal.querySelector('#hdbgSfxTest');
      function syncSfxUI() {
        if (!window.HondaSoundFX || !tog || !vol) return;
        var on = window.HondaSoundFX.isEnabled();
        tog.textContent = on ? 'ON' : 'OFF';
        tog.style.background = on ? '#34C759' : '#8E8E93';
        vol.value = Math.round((window.HondaSoundFX.getVolume() || 0) * 100);
      }
      if (tog) tog.addEventListener('click', function () {
        if (!window.HondaSoundFX) return;
        window.HondaSoundFX.unlock();
        window.HondaSoundFX.setEnabled(!window.HondaSoundFX.isEnabled());
        syncSfxUI();
        if (window.HondaSoundFX.isEnabled()) window.HondaSoundFX.play('info');
      });
      if (vol) vol.addEventListener('input', function () {
        if (!window.HondaSoundFX) return;
        window.HondaSoundFX.unlock();
        window.HondaSoundFX.setVolume(Number(vol.value) / 100);
      });
      if (tst) tst.addEventListener('click', function () {
        if (!window.HondaSoundFX) return;
        window.HondaSoundFX.unlock();
        window.HondaSoundFX.play('info');
      });
      syncSfxUI();
    })();
    modal.querySelector('#hdbgInsight').addEventListener('click', function () {
      if (window.HondaConsumerInsights && typeof window.HondaConsumerInsights.openPanel === 'function') {
        window.HondaConsumerInsights.openPanel();
      }
    });
    modal.querySelector('#hdbgDownload').addEventListener('click', exportJson);
    modal.querySelector('#hdbgClear').addEventListener('click', function () {
      if (window.confirm('Hapus semua log yang tersimpan?')) clear();
    });
    modal.querySelector('#hdbgFilters').addEventListener('click', function (e) {
      var btn = e.target.closest('.hdbg-pill');
      if (!btn) return;
      activeFilter = btn.getAttribute('data-filter') || 'all';
      renderPanelContent();
    });
    return modal;
  }

  function renderPanelContent() {
    var modal = document.getElementById('honda-debug-modal');
    if (!modal) return;
    var s = getStats();
    modal.querySelector('#hdbgStats').innerHTML = [
      '<div class="hdbg-stat"><strong>' + s.total + '</strong><span>Total</span></div>',
      '<div class="hdbg-stat"><strong style="color:#FF9500">' + s.unrecognized + '</strong><span>Tak Dipahami</span></div>',
      '<div class="hdbg-stat"><strong style="color:#FF3B30">' + s.noChange + '</strong><span>Tdk Berubah</span></div>',
      '<div class="hdbg-stat"><strong style="color:#D70015">' + s.error + '</strong><span>Error JS</span></div>'
    ].join('');

    var filters = [
      { id: activeFilter.indexOf('mode_') === 0 ? activeFilter : 'all', label: (activeFilter === 'mode_game' ? 'Game' : (activeFilter === 'mode_kamera' ? 'Kamera' : 'Live')) },
      { id: 'unrecognized', label: 'Tak Dipahami' },
      { id: 'no_change', label: 'Tdk Berubah' },
      { id: 'acc:bandung_honda', label: '@bandung_honda' },
      { id: 'acc:bintang_honda', label: '@bintang_honda' },
      { id: 'sim', label: 'Hitungan' },
      { id: 'info', label: 'Info' },
      { id: 'error', label: 'Error' }
    ];
    modal.querySelector('#hdbgFilters').innerHTML = filters.map(function (f) {
      return '<button type="button" class="hdbg-pill' + (activeFilter === f.id ? ' is-active' : '') + '" data-filter="' + f.id + '">' + f.label + '</button>';
    }).join('');

    var listEl = modal.querySelector('#hdbgList');
    var shown = entries.filter(matchesFilter).slice(-80).reverse();
    if (!shown.length) {
      listEl.innerHTML = '<div class="hdbg-empty">Belum ada entri untuk filter ini.</div>';
      return;
    }
    listEl.innerHTML = shown.map(function (e) {
      var b = badgeInfo(e);
      var msg = '';
      var diff = '';
      if (e.type === 'error') {
        msg = escHtml(e.message || 'Unknown error');
        diff = escHtml((e.source || '') + (e.line ? ':' + e.line : ''));
      } else if (e.type === 'ws') {
        var _we = e.event === 'connected' ? 'Terhubung' : (e.event === 'disconnected' ? 'Terputus' : (e.event || '-')); msg = 'WebSocket: ' + escHtml(_we);
      } else {
        msg = (e.user ? '@' + escHtml(e.user) + ': ' : '') + escHtml(e.comment || '');
        if (e.merged) msg += ' <span style="opacity:0.6;font-weight:600">(gabung ' + e.fragmentsCount + ' chat)</span>';
      }
      if (e.type === 'sim') {
        diff = 'Sebelum: ' + escHtml(fmtStateLine(e.before)) + '<br>Sesudah: ' + escHtml(fmtStateLine(e.after));
      } else if (e.type === 'unrecognized') {
        diff = 'Posisi saat ini: ' + escHtml(fmtStateLine(e.currentState));
      } else if (e.type === 'dropped') {
        diff = 'Alasan: ' + escHtml(e.reason || 'duplikat/spam');
      }
      return '<div class="hdbg-item">' +
        '<div class="hdbg-item-top"><span class="hdbg-badge" style="background:' + b.bg + ';color:' + b.color + '">' + b.label + '</span><span class="hdbg-time">' + escHtml(e.t || '') + '</span></div>' +
        '<div class="hdbg-msg">' + msg + '</div>' +
        (diff ? '<div class="hdbg-diff">' + diff + '</div>' : '') +
        '</div>';
    }).join('');
  }

  function detectActiveMode() {
    if (document.body && document.body.classList.contains('has-game-mode')) return 'game';
    if (document.body && document.body.classList.contains('has-live-cam')) return 'kamera';
    return 'live';
  }
  function openPanel(forceMode) {
    var m = forceMode || detectActiveMode();
    activeFilter = (m === 'game') ? 'mode_game' : ((m === 'kamera') ? 'mode_kamera' : 'mode_live');
    var modal = ensureModal();
    var h = modal.querySelector('.hdbg-head strong, .hdbg-title');
    if (h) h.textContent = (m === 'game') ? 'Log Mode Game' : ((m === 'kamera') ? 'Log Mode Live Kamera' : 'Log Mode Live');
    renderPanelContent();
    modal.classList.add('is-open');
    if (window.HondaSoundFX && window.HondaSoundFX.play) window.HondaSoundFX.play('peek');
  }

  function closePanel() {
    var modal = document.getElementById('honda-debug-modal');
    if (modal) modal.classList.remove('is-open');
  }

  function togglePanel() {
    var modal = document.getElementById('honda-debug-modal');
    if (modal && modal.classList.contains('is-open')) closePanel();
    else openPanel();
  }

  function attachSecretTap() {
    var logo = document.querySelector('.brand-logo');
    if (!logo || logo.dataset.dbgBound) return;
    logo.dataset.dbgBound = '1';
    logo.style.cursor = 'pointer';
    logo.style.userSelect = 'none';
    logo.style.webkitUserSelect = 'none';
    logo.style.webkitTouchCallout = 'none';
    logo.style.transition = 'transform 0.18s ease';

    var holdTimer = null;
    var holdTriggered = false;
    var HOLD_MS = 800;

    function startHold() {
      cancelHold();
      holdTriggered = false;
      logo.style.transform = 'scale(0.92)';
      holdTimer = setTimeout(function () {
        holdTriggered = true;
        logo.style.transform = '';
        if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) {}
        openPanel();
      }, HOLD_MS);
    }

    function cancelHold() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      logo.style.transform = '';
    }

    logo.addEventListener('touchstart', startHold, { passive: true });
    logo.addEventListener('touchend', cancelHold, { passive: true });
    logo.addEventListener('touchcancel', cancelHold, { passive: true });
    logo.addEventListener('touchmove', cancelHold, { passive: true });
    logo.addEventListener('mousedown', function (e) {
      if (e.button === 0) startHold();
    });
    logo.addEventListener('mouseup', cancelHold);
    logo.addEventListener('mouseleave', cancelHold);
    logo.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    logo.addEventListener('click', function (e) {
      if (holdTriggered) {
        e.preventDefault();
        e.stopPropagation();
        holdTriggered = false;
      }
    });
  }

  // Tangkap error JS global otomatis
  window.addEventListener('error', function (ev) {
    record('error', {
      message: ev.message || 'Script error',
      source: ev.filename ? String(ev.filename).split('/').pop() : '',
      line: ev.lineno || 0,
      col: ev.colno || 0
    });
  });

  window.addEventListener('unhandledrejection', function (ev) {
    var reason = ev.reason;
    record('error', {
      message: 'Promise: ' + (reason && reason.message ? reason.message : String(reason || 'unknown')),
      source: 'promise',
      line: 0
    });
  });

  entries = loadEntries();

  window.HondaDebugLog = {
    record: record,
    trimState: trimState,
    sameState: sameState,
    getEntries: function () { return entries.slice(); },
    getStats: getStats,
    clear: clear,
    exportJson: exportJson,
    openPanel: openPanel,
    closePanel: closePanel,
    togglePanel: togglePanel
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attachSecretTap);
  else attachSecretTap();
})();
