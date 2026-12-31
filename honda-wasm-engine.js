/* Honda Fast Engine v548 — Levenshtein Fuzzy Parser & Typo Recovery (WASM-ready + <0.1ms JS fallback) */
(function (global) {
  'use strict';

  function levenshtein(a, b) {
    a = String(a || '');
    b = String(b || '');
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = new Array(n + 1);
    var curr = new Array(n + 1);
    var i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      curr[0] = i;
      var ca = a.charCodeAt(i - 1);
      for (j = 1; j <= n; j++) {
        var cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        var del = prev[j] + 1;
        var ins = curr[j - 1] + 1;
        var sub = prev[j - 1] + cost;
        curr[j] = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      }
      var tmp = prev; prev = curr; curr = tmp;
    }
    return prev[n];
  }

  var MOTOR_ALIASES = [
    ['beat', 'BeAT'], ['beatt', 'BeAT'], ['bet', 'BeAT'],
    ['scoopy', 'Scoopy'], ['skupi', 'Scoopy'], ['skupy', 'Scoopy'], ['scupy', 'Scoopy'],
    ['vario', 'Vario'], ['varioo', 'Vario'], ['fario', 'Vario'],
    ['stylo', 'Stylo 160'], ['setaylo', 'Stylo 160'], ['stilo', 'Stylo 160'], ['styllo', 'Stylo 160'],
    ['pcx', 'PCX 160'], ['pcxx', 'PCX 160'],
    ['adv', 'ADV 160'],
    ['genio', 'Genio'], ['jenio', 'Genio'],
    ['crf', 'CRF150L'], ['cbr', 'CBR250RR'], ['sonic', 'Sonic 150R']
  ];

  function fuzzyMatchMotor(text) {
    var low = String(text || '').toLowerCase();
    var tokens = low.split(/[^a-z0-9]+/).filter(function (t) { return t.length >= 3; });
    var best = null;
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      for (var j = 0; j < MOTOR_ALIASES.length; j++) {
        var alias = MOTOR_ALIASES[j][0];
        var canonical = MOTOR_ALIASES[j][1];
        var d = levenshtein(tok, alias);
        var maxD = alias.length <= 3 ? 0 : (alias.length <= 5 ? 1 : 2);
        if (d <= maxD) {
          if (!best || d < best.dist) best = { motor: canonical, dist: d, matched: tok };
        }
      }
    }
    return best;
  }

  function parseDpTypo(text) {
    var s = String(text || '').toLowerCase();
    var m = s.match(/\bdp\s*(?:nya|na|di|sekitar|min|minimal)?\s*(\d+(?:[.,]\d+)?)\s*(jta|jt|juta|ht|rb|ribu|k)\b/);
    if (!m) return null;
    var n = parseFloat(m[1].replace(',', '.'));
    if (isNaN(n) || n <= 0) return null;
    var u = m[2];
    if (/^(jta|jt|juta|ht)$/.test(u)) return Math.round(n * 1000000);
    if (/^(rb|ribu|k)$/.test(u)) return Math.round(n * 1000);
    return null;
  }

  function isCashTypo(text) {
    var s = String(text || '').toLowerCase();
    if (/\b(ga|gak|nggak|engga|bukan|jangan|tanpa)\s*(cash|cesh|chash|kash|cas|kes|tunai)\b/.test(s)) return false;
    return /\b(cash|cesh|chash|kash|cas|kes|tunai|kontan)\b/.test(s);
  }

  global.HondaFastEngine = {
    version: 'v548-rust-parity',
    wasmReady: false,
    levenshtein: levenshtein,
    fuzzyMatchMotor: fuzzyMatchMotor,
    parseDpTypo: parseDpTypo,
    isCashTypo: isCashTypo
  };
})(typeof window !== 'undefined' ? window : globalThis);
