/* =========================================================
   voice-rules.js — Otak Parser Pusat (Suara & Chat TikTok)
   ========================================================= */
window.VOICE_RULES = (function () {
  'use strict';

  var DEFAULT_TENORS = [11, 17, 23, 29, 35];

  var MOTOR_ALIAS_RULES = [
    // VARIO
    { keys: ['vario', 'nitro'], target: 'VARIO EVO 160 CBS NITRO' },
    { keys: ['vario', 'abs'], target: 'VARIO EVO 160 ABS' },
    { keys: ['vario', 'evo'], target: 'VARIO EVO 160 CBS' },
    { keys: ['vario', '160'], target: 'VARIO EVO 160 CBS' },
    { keys: ['vario', 'iss'], target: 'All New Vario 125 CBS ISS' },
    { keys: ['vario', 'street'], target: 'New Vario 125 Street' },
    { keys: ['vario'], target: 'All New Vario 125 CBS' },

    // BEAT
    { keys: ['smartkey'], target: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['beat', 'keyless'], target: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['beat', 'remote'], target: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['deluxe'], target: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat', 'iss'], target: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat', 'street'], target: 'New BeAT Street' },
    { keys: ['beat'], target: 'New BeAT CBS' },

    // ADV
    { keys: ['adv', 'roadsync'], target: 'ADV 160 ABS ROADSYNC' },
    { keys: ['adv', 'abs'], target: 'ADV 160 ABS' },
    { keys: ['adv'], target: 'ADV 160 CBS' },

    // STYLO
    { keys: ['stylo', 'se'], target: 'New Stylo 160 ABS SE' },
    { keys: ['stylo', 'burgundy'], target: 'New Stylo 160 ABS SE' },
    { keys: ['stylo', 'abs'], target: 'New Stylo 160 ABS' },
    { keys: ['stylo'], target: 'New Stylo 160 CBS' },

    // PCX
    { keys: ['pcx', 'roadsync'], target: 'PCX 160 ABS ROADSYNC' },
    { keys: ['pcx', 'abs'], target: 'PCX 160 ABS' },
    { keys: ['pcx'], target: 'PCX 160 CBS' },

    // SCOOPY
    { keys: ['prestige'], target: 'SCOOPY Prestige & Stylish' },
    { keys: ['stylish'], target: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy'], target: 'SCOOPY Energetic & Fashion' },

    // GENIO
    { keys: ['genio', 'white'], target: 'GENIO CBS White & White Red Blue' },
    { keys: ['genio', 'putih'], target: 'GENIO CBS White & White Red Blue' },
    { keys: ['genio', 'iss'], target: 'GENIO CBS ISS' },
    { keys: ['genio'], target: 'GENIO CBS' },

    // BEBEK, SPORT & EV
    { keys: ['forza'], target: 'FORZA' },
    { keys: ['revo', 'x'], target: 'NEW REVO X' },
    { keys: ['revo'], target: 'NEW REVO FIT FI MMC' },
    { keys: ['gtr', 'exclusive'], target: 'New Supra GTR 150 Exclusive' },
    { keys: ['gtr'], target: 'New Supra GTR 150 Sporty' },
    { keys: ['supra', 'sw'], target: 'New Supra X 125 FI SW' },
    { keys: ['supra'], target: 'New Supra X 125 FI CW' },
    { keys: ['sonic', 'se'], target: 'SONIC 150 R SE Racing Red & Matte Black' },
    { keys: ['sonic'], target: 'NEW SONIC 150 Standar MMC' },
    { keys: ['cb', '150', 'x', 'se'], target: 'CB 150 X SE' },
    { keys: ['cbx', 'se'], target: 'CB 150 X SE' },
    { keys: ['cb', '150', 'x'], target: 'CB 150 X STD' },
    { keys: ['cbx'], target: 'CB 150 X STD' },
    { keys: ['streetfire', 'se'], target: 'ALL NEW CB 150 R STREETFIRE SE' },
    { keys: ['streetfire'], target: 'ALL NEW CB 150 R STREETFIRE STD' },
    { keys: ['cbr', '250', 'qs'], target: 'NEW CBR 250 RR QS RACING RED & TRI-COLOR' },
    { keys: ['cbr', '250', 'abs'], target: 'NEW CBR 250 RR ABS MYSTIQUE BLUE' },
    { keys: ['cbr', '250'], target: 'NEW CBR 250 RR STANDAR BLACK FREEDOM' },
    { keys: ['cbr', 'abs'], target: 'CBR 150 R ABS - BK' },
    { keys: ['cbr'], target: 'CBR 150 R STD - BK' },
    { keys: ['crf', 'rally'], target: 'CRF 250 RALLY' },
    { keys: ['crf'], target: 'CRF 250 L' },
    { keys: ['verza', 'cw'], target: 'CB150 VERZA CW' },
    { keys: ['verza'], target: 'CB150 VERZA STD' },
    { keys: ['monkey'], target: 'MONKEY 125' },
    { keys: ['dax'], target: 'ST 125 DAX' },
    { keys: ['supercub'], target: 'SUPERCUB C125' },
    { keys: ['ct', '125'], target: 'CT 125' },
    { keys: ['em1'], target: 'EM1 e: + Charger' },
    { keys: ['cuv'], target: 'CUV eplus: + Charger' },
    { keys: ['icon'], target: 'ICON E' }
  ];

  function getMotorDatabase() {
    if (window.DATA_MOTOR && typeof window.DATA_MOTOR === 'object') return window.DATA_MOTOR;
    try { if (typeof DATA_MOTOR !== 'undefined' && DATA_MOTOR) return DATA_MOTOR; } catch (e) {}
    return {};
  }

  function getTenorsForMotor(motorName) {
    var db = getMotorDatabase();
    var m = motorName ? db[motorName] : null;
    if (m && m.tabel) {
      var dpKeys = Object.keys(m.tabel);
      if (dpKeys.length) {
        var list = Object.keys(m.tabel[dpKeys[0]]).map(Number).filter(Boolean).sort(function (a, b) { return a - b; });
        if (list.length) return list;
      }
    }
    return DEFAULT_TENORS;
  }

  function normalizeText(text) {
    var s = (' ' + String(text || '').toLowerCase() + ' ')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/[^a-z0-9.\s%]/g, ' ')
      .replace(/\s+/g, ' ');

    if (window.VOICE_DICTIONARY && typeof window.VOICE_DICTIONARY === 'object') {
      var dictKeys = Object.keys(window.VOICE_DICTIONARY).sort(function (a, b) {
        return b.length - a.length;
      });
      for (var i = 0; i < dictKeys.length; i++) {
        var wrong = dictKeys[i].toLowerCase().trim();
        var right = window.VOICE_DICTIONARY[dictKeys[i]].toLowerCase().trim();
        var escaped = wrong.replace(/[.*+?^${}()|[\]\]/g, '\$&');
        s = s.replace(new RegExp('\b' + escaped + '\b', 'g'), ' ' + right + ' ');
      }
    }

    s = s
      .replace(/(^|[^a-z])dp/g, '$1 dp ')
      .replace(/dp(\d|min|berapa|nya|awal|kecil|ringan|besar)/g, 'dp $1')
      .replace(/([a-z])(\d)/g, '$1 $2')
      .replace(/(\d)([a-z])/g, '$1 $2')
      .replace(/(setahun)\s+setengah/g, '1.5 tahun')
      .replace(/(\d+(?:\.\d+)?)\s*(?:thn|tahun)\s*setengah/g, function (_, y) {
        return (parseFloat(y) + 0.5) + ' tahun';
      })
      .replace(/setahun/g, '1 tahun')
      .replace(/sebulan/g, '1 bulan')
      .replace(/setengah\s+(?:thn|tahun)/g, '0.5 tahun')
      .replace(/(\d+)\s*(?:jt|juta)\s*(\d{3})/g, function (_, j, r) {
        return (parseInt(j, 10) + parseInt(r, 10) / 1000) + ' juta';
      })
      .replace(/(\d+(?:\.\d+)?)\s*(jt|jeti)/g, '$1 juta')
      .replace(/(\d+(?:\.\d+)?)\s*(rb|rebu|k)/g, '$1 ribu')
      .replace(/satu/g, '1')
      .replace(/dua/g, '2')
      .replace(/tiga/g, '3')
      .replace(/empat/g, '4')
      .replace(/lima/g, '5')
      .replace(/enam/g, '6')
      .replace(/tujuh/g, '7')
      .replace(/delapan/g, '8')
      .replace(/sembilan/g, '9')
      .replace(/sepuluh/g, '10')
      .replace(/sebelas/g, '11')
      .replace(/dua belas/g, '12')
      .replace(/\s+/g, ' ')
      .trim();

    return s;
  }

  function resolveKeyInData(candidateName, normSpeech) {
    var db = getMotorDatabase();
    var keys = Object.keys(db);
    if (!keys.length) return candidateName;
    if (db[candidateName]) return candidateName;

    var targetLow = candidateName.toLowerCase();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === targetLow) return keys[i];
    }

    var wantABS = /abs/.test(normSpeech);
    var wantCBS = /cbs/.test(normSpeech);
    var wantSE = /(se|burgundy)/.test(normSpeech);
    var wantRoadSync = /roadsync/.test(normSpeech);

    var tokens = targetLow.split(/\s+/).filter(function (w) {
      return ['new', 'all', 'honda', 'std', 'fi', 'mmc'].indexOf(w) === -1;
    });
    var mainToken = tokens[0] || '';

    var bestKey = null;
    var bestScore = -999;
    for (var j = 0; j < keys.length; j++) {
      var kLow = keys[j].toLowerCase();
      if (mainToken && kLow.indexOf(mainToken) === -1) continue;
      var score = 10;
      for (var t = 0; t < tokens.length; t++) {
        if (kLow.indexOf(tokens[t]) !== -1) score += 6;
      }
      if (wantSE && (kLow.indexOf('se') !== -1 || kLow.indexOf('burgundy') !== -1)) score += 10;
      if (wantRoadSync && kLow.indexOf('roadsync') !== -1) score += 10;
      if (wantABS && kLow.indexOf('abs') !== -1) score += 8;
      if (wantCBS && !wantABS && kLow.indexOf('cbs') !== -1) score += 8;
      if (score > bestScore) {
        bestScore = score;
        bestKey = keys[j];
      }
    }
    return bestKey || candidateName;
  }

  function detectMotor(text) {
    var norm = normalizeText(text);
    for (var i = 0; i < MOTOR_ALIAS_RULES.length; i++) {
      var rule = MOTOR_ALIAS_RULES[i];
      var allMatch = rule.keys.every(function (tok) {
        return new RegExp('\b' + tok + '\b', 'i').test(norm);
      });
      if (allMatch) {
        return resolveKeyInData(rule.target, norm);
      }
    }
    return null;
  }

  function parseTenor(text, motorName) {
    var norm = normalizeText(text);
    var rawMonths = null;

    var mTB = norm.match(/(\d+)\s*(?:tahun|thn)\s*(\d+)\s*(?:bulan|bln)/);
    if (mTB) rawMonths = (parseInt(mTB[1], 10) * 12) + parseInt(mTB[2], 10);

    if (!rawMonths) {
      var mYear = norm.match(/(\d+(?:\.\d+)?)\s*(?:tahun|thn)/);
      if (mYear) {
        var yrs = parseFloat(mYear[1]);
        if (!isNaN(yrs) && yrs > 0 && yrs <= 6) rawMonths = Math.round(yrs * 12);
      }
    }

    if (!rawMonths) {
      var mMonth = norm.match(/(\d{1,2})\s*(?:bulan|bln|x|kali)/);
      if (mMonth) {
        var mVal = parseInt(mMonth[1], 10);
        if (mVal >= 6 && mVal <= 60) rawMonths = mVal;
      }
    }

    if (!rawMonths) {
      var mExp = norm.match(/(?:tenor|jangka|lama)[^\d]{0,8}(\d{1,2})/);
      if (mExp) {
        var eVal = parseInt(mExp[1], 10);
        if (eVal > 0 && eVal <= 60) rawMonths = eVal <= 5 ? eVal * 12 : eVal;
      }
    }

    if (!rawMonths) {
      var noMoney = norm.replace(/\d+(?:\.\d+)?\s*(?:juta|ribu|ratus)/g, '');
      var mBare = noMoney.match(/(11|17|23|27|29|33|35|47)/);
      if (mBare) rawMonths = parseInt(mBare[1], 10);
    }

    if (!rawMonths) return null;

    var tenors = getTenorsForMotor(motorName);
    return tenors.reduce(function (prev, curr) {
      return Math.abs(curr - rawMonths) < Math.abs(prev - rawMonths) ? curr : prev;
    });
  }

  function parseMoneySegment(seg, allowBareDecimalMillion) {
    if (!seg) return null;
    var mJt = seg.match(/(\d+(?:\.\d+)?)\s*juta/);
    if (mJt) return Math.round(parseFloat(mJt[1]) * 1000000);

    var mRb = seg.match(/(\d+(?:\.\d+)?)\s*ribu/);
    if (mRb) return Math.round(parseFloat(mRb[1]) * 1000);

    var mRt = seg.match(/(\d+(?:\.\d+)?)\s*ratus/);
    if (mRt) return Math.round(parseFloat(mRt[1]) * 100000);

    var mRaw = seg.match(/(\d{6,9})/);
    if (mRaw) return parseInt(mRaw[1], 10);

    var mThree = seg.match(/(\d{3,4})/);
    if (mThree) {
      var n = parseInt(mThree[1], 10);
      var reserved = [110, 125, 150, 160, 250];
      if (reserved.indexOf(n) === -1 && n >= 300 && n <= 9500) return n * 1000;
    }

    if (allowBareDecimalMillion) {
      var mDec = seg.match(/(\d{1,2}\.\d)/);
      if (mDec) {
        var f = parseFloat(mDec[1]);
        if (f >= 1 && f <= 30) return Math.round(f * 1000000);
      }
    }
    return null;
  }

  function parseQuery(text, hasActiveContext) {
    var norm = normalizeText(text);
    var motorName = detectMotor(norm);
    var isCash = /(cash|tunai|kontan|otr)/.test(norm);
    var dpMin = /dp\s*(minim|minimal|terendah|paling kecil|kecil|ringan|15\s*%|15\s*persen)/.test(norm);
    var askDp = /dp\s*(berapa|nya berapa)?/.test(norm) || /berapa\s*dp/.test(norm) || /uang muka\s*berapa/.test(norm);

    var dp = null;
    var cicilan = null;

    var mCicil = norm.match(/(?:cicilan|cicil|nyicil|angsuran|per\s*bulan|sebulan|budget|maksimal)[^\d]{0,12}(\d+(?:\.\d+)?\s*(?:juta|ribu|ratus)?|\d{6,9})/);
    if (mCicil) {
      var cVal = parseMoneySegment(mCicil[1], false);
      if (cVal && cVal >= 250000) cicilan = cVal;
    }

    var mDp = norm.match(/(?:dp|uang muka)[^\d]{0,12}(\d+(?:\.\d+)?\s*(?:juta|ribu|ratus)?|\d{6,9})/);
    if (mDp) {
      var dVal = parseMoneySegment(mDp[1], true);
      if (dVal && dVal >= 100000) dp = dVal;
    }

    if (dp === null && cicilan === null) {
      var anyVal = parseMoneySegment(norm, !!hasActiveContext);
      if (anyVal && anyVal >= 300000) {
        if (anyVal < 1450000 && !/dp/.test(norm)) cicilan = anyVal;
        else dp = anyVal;
      }
    }

    var tenor = parseTenor(norm, motorName);
    var hasSimIntent = !!(
      motorName ||
      isCash ||
      dpMin ||
      askDp ||
      dp !== null ||
      cicilan !== null ||
      tenor !== null ||
      /(cicilan|angsuran|kredit|simulasi)/.test(norm)
    );

    return {
      norm: norm,
      motorName: motorName,
      tenor: tenor,
      dp: dp,
      cicilan: cicilan,
      dpMin: dpMin,
      askDp: askDp,
      isCash: isCash,
      hasSimIntent: hasSimIntent
    };
  }

  return {
    normalizeText: normalizeText,
    detectMotor: detectMotor,
    parseTenor: parseTenor,
    parseQuery: parseQuery,
    getTenorsForMotor: getTenorsForMotor
  };
})();
