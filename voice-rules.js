/* =========================================================
   voice-rules.js — Otak Kepintaran (Terintegrasi Kamus)
   ========================================================= */
window.VOICE_RULES = (function () {
  'use strict';

  var AVAILABLE_TENORS = [11, 17, 23, 29, 35];

  var MOTOR_MAP = [
    { keys: ['vario evo nitro', 'vario 160 nitro', 'evo nitro'], name: 'VARIO EVO 160 CBS NITRO' },
    { keys: ['vario evo abs', 'vario 160 abs', 'evo abs'], name: 'VARIO EVO 160 ABS' },
    { keys: ['vario evo 160', 'vario evo', 'vario 160', 'evo'], name: 'VARIO EVO 160 CBS' },
    { keys: ['vario 125 iss', 'vario 125 is'], name: 'All New Vario 125 CBS ISS' },
    { keys: ['vario 125 street'], name: 'New Vario 125 Street' },
    { keys: ['vario 125 cbs', 'vario 125'], name: 'All New Vario 125 CBS' },
    { keys: ['vario'], name: 'All New Vario 125 CBS' },

    { keys: ['beat smartkey', 'beat smart key', 'beat remote', 'beat kunci', 'beat keyless', 'smartkey'], name: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['beat deluxe', 'beat deluks', 'beat iss deluxe', 'deluxe'], name: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat street', 'beat setrit', 'beat strit'], name: 'New BeAT Street' },
    { keys: ['beat cbs', 'beat'], name: 'New BeAT CBS' },

    { keys: ['adv roadsync', 'adv road', 'adv rs'], name: 'ADV 160 ABS ROADSYNC' },
    { keys: ['adv abs'], name: 'ADV 160 ABS' },
    { keys: ['adv cbs', 'adv'], name: 'ADV 160 CBS' },

    { keys: ['stylo abs se', 'stylo se', 'stilo abs se', 'stylo es e'], name: 'New Stylo 160 ABS SE' },
    { keys: ['stylo abs'], name: 'New Stylo 160 ABS' },
    { keys: ['stylo cbs', 'stylo'], name: 'New Stylo 160 CBS' },

    { keys: ['pcx roadsync', 'pcx road', 'pcx rs'], name: 'PCX 160 ABS ROADSYNC' },
    { keys: ['pcx abs'], name: 'PCX 160 ABS' },
    { keys: ['pcx cbs', 'pcx'], name: 'PCX 160 CBS' },

    { keys: ['scoopy prestige', 'scoopy stylish', 'prestige', 'stylish'], name: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy energetic', 'scoopy fashion', 'scoopy'], name: 'SCOOPY Energetic & Fashion' },

    { keys: ['genio iss'], name: 'GENIO CBS ISS' },
    { keys: ['genio'], name: 'GENIO CBS' },

    { keys: ['forza', 'forsa'], name: 'FORZA' },
    { keys: ['revo x'], name: 'NEW REVO X' },
    { keys: ['revo fit', 'revo'], name: 'NEW REVO FIT FI MMC' },
    { keys: ['supra gtr exclusive', 'supra exclusive'], name: 'New Supra GTR 150 Exclusive' },
    { keys: ['supra gtr sporty', 'supra gtr', 'gtr'], name: 'New Supra GTR 150 Sporty' },
    { keys: ['supra sw', 'supra cw', 'supra'], name: 'New Supra X 125 FI CW' },
    { keys: ['sonic se', 'sonic r se'], name: 'SONIC 150 R SE Racing Red & Matte Black' },
    { keys: ['sonic'], name: 'NEW SONIC 150 Standar MMC' },
    { keys: ['cb 150 x se', 'cbx se'], name: 'CB 150 X SE' },
    { keys: ['cb 150 x std', 'cbx'], name: 'CB 150 X STD' },
    { keys: ['streetfire se', 'cb 150 r se'], name: 'ALL NEW CB 150 R STREETFIRE SE' },
    { keys: ['streetfire', 'cb 150 r'], name: 'ALL NEW CB 150 R STREETFIRE STD' },
    { keys: ['cbr 250 rr qs', 'cbr 250 qs'], name: 'NEW CBR 250 RR QS RACING RED & TRI-COLOR' },
    { keys: ['cbr 250 abs'], name: 'NEW CBR 250 RR ABS MYSTIQUE BLUE' },
    { keys: ['cbr 250 std', 'cbr 250'], name: 'NEW CBR 250 RR STANDAR BLACK FREEDOM' },
    { keys: ['cbr 150 abs'], name: 'CBR 150 R ABS - BK' },
    { keys: ['cbr 150', 'cbr'], name: 'CBR 150 R STD - BK' },
    { keys: ['crf rally', 'crf 250 rally'], name: 'CRF 250 RALLY' },
    { keys: ['crf', 'crf 250'], name: 'CRF 250 L' },
    { keys: ['verza cw'], name: 'CB150 VERZA CW' },
    { keys: ['verza'], name: 'CB150 VERZA STD' },
    { keys: ['monkey'], name: 'MONKEY 125' },
    { keys: ['dax', 'st 125'], name: 'ST 125 DAX' },
    { keys: ['supercub', 'c125'], name: 'SUPERCUB C125' },
    { keys: ['ct 125', 'ct125'], name: 'CT 125' },
    { keys: ['em1'], name: 'EM1 e: + Charger' },
    { keys: ['cuv'], name: 'CUV eplus: + Charger' },
    { keys: ['icon e', 'icon'], name: 'ICON E' }
  ];

  function cleanText(text) {
    var res = String(text || '').toLowerCase();
    var fillers = /\b(bang|kak|mas|mba|min|gan|om|tante|pak|bu|kalau|kalo|berapa|cicilannya|dpnya|tenornya|ya|sih|nih|itu|yang|yg|tipe|model|varian|versi|dengan|pakai|punya|sebuah|motornya|motor|unit|adalah|dong|deh|aja|saja|nya|kah|toh|minta|tolong|info|tanya|mau|saya|aku|pesan|beli|kredit|simulasi)\b/g;
    res = res.replace(fillers, ' ');

    if (window.VOICE_DICTIONARY) {
      for (var typo in window.VOICE_DICTIONARY) {
        if (!Object.prototype.hasOwnProperty.call(window.VOICE_DICTIONARY, typo)) continue;
        var correctWord = window.VOICE_DICTIONARY[typo];
        var regexTypo = new RegExp('\\b' + typo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
        res = res.replace(regexTypo, correctWord);
      }
    }

    res = res.replace(/(\d+)\s*(jt|jeti)/g, '$1 juta');
    res = res.replace(/(\d+)\s*(rb|rebu)/g, '$1 ribu');
    return res.replace(/\s+/g, ' ').trim();
  }

  function normalizeAngka(text) {
    var res = String(text || '');
    res = res.replace(/\bsetahun\b/g, '1 tahun');
    res = res.replace(/\bsebulan\b/g, '1 bulan');
    res = res.replace(/\bsetengah tahun\b/g, '6 bulan');
    res = res.replace(/\bsetengah\b/g, '0.5');

    var puluhan = { 'dua puluh': '20', 'tiga puluh': '30', 'empat puluh': '40' };
    var satuan = { 'satu': '1', 'dua': '2', 'tiga': '3', 'empat': '4', 'lima': '5', 'enam': '6', 'tujuh': '7', 'delapan': '8', 'sembilan': '9' };
    var belasan = { 'sepuluh': '10', 'sebelas': '11', 'dua belas': '12', 'tiga belas': '13', 'empat belas': '14', 'lima belas': '15', 'enam belas': '16', 'tujuh belas': '17', 'delapan belas': '18', 'sembilan belas': '19' };

    for (var p in puluhan) {
      for (var s in satuan) {
        res = res.replace(new RegExp('\\b' + p + '\\s+' + s + '\\b', 'g'), (parseInt(puluhan[p], 10) + parseInt(satuan[s], 10)).toString());
      }
    }
    for (var p2 in puluhan) res = res.replace(new RegExp('\\b' + p2 + '\\b', 'g'), puluhan[p2]);
    for (var b in belasan) res = res.replace(new RegExp('\\b' + b + '\\b', 'g'), belasan[b]);
    for (var s2 in satuan) res = res.replace(new RegExp('\\b' + s2 + '\\b', 'g'), satuan[s2]);

    res = res.replace(/(\d+)\s*ratus/g, function(_, p1) { return (parseInt(p1, 10) * 100).toString(); });
    res = res.replace(/(\d+)\s*ribu/g, function(_, p1) { return (parseInt(p1, 10) * 1000).toString(); });
    res = res.replace(/(\d+)\s*juta/g, function(_, p1) { return (parseInt(p1, 10) * 1000000).toString(); });
    return res;
  }

  function detectMotor(text) {
    var clean = cleanText(text);
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      var item = MOTOR_MAP[i];
      for (var j = 0; j < item.keys.length; j++) {
        var safeKey = item.keys[j].replace(/\s+/g, '\\s+');
        var regex = new RegExp('\\b' + safeKey + '\\b', 'i');
        if (regex.test(clean)) return item.name;
      }
    }
    return null;
  }

  function parseTenor(text) {
    var normStr = normalizeAngka(cleanText(text));
    var t = null;

    var mTB = normStr.match(/(\d+)\s*(?:tahun|thn)\s*(\d+)\s*(bulan|bln)/);
    if (mTB) t = (parseInt(mTB[1], 10) * 12) + parseInt(mTB[2], 10);

    if (!t) {
      var mTK = normStr.match(/(\d+)\s*(?:tahun|thn)\s*kurang\s*(\d+)\s*(bulan|bln)/);
      if (mTK) t = (parseInt(mTK[1], 10) * 12) - parseInt(mTK[2], 10);
    }

    if (!t) {
      var mTL = normStr.match(/(\d+)\s*(?:tahun|thn)\s*lebih\s*(\d+)\s*(bulan|bln)/);
      if (mTL) t = (parseInt(mTL[1], 10) * 12) + parseInt(mTL[2], 10);
    }

    if (!t) {
      var mTS = normStr.match(/(\d+[.,]?\d*)\s*(?:tahun|thn)\s*setengah/);
      if (mTS) {
        t = (parseFloat(mTS[1].replace(',', '.')) * 12) + 6;
      } else {
        var mT = normStr.match(/(\d+[.,]\d+)\s*(tahun|thn)/);
        if (mT) t = Math.round(parseFloat(mT[1].replace(',', '.')) * 12);
      }
    }

    if (!t) {
      var mTahun = normStr.match(/(\d+)\s*(tahun|thn)/);
      if (mTahun) t = parseInt(mTahun[1], 10) * 12;
    }

    if (!t) {
      var mBulan = normStr.match(/(\d+)\s*(bulan|bln)/);
      if (mBulan) t = parseInt(mBulan[1], 10);
    }

    if (!t) {
      var textNoDp = normStr.replace(/\d+\s*(juta|jt|rb|ribu)/g, '');
      var mAngka = textNoDp.match(/\b(\d+)\b/);
      if (mAngka) {
        var val = parseInt(mAngka[1], 10);
        if (val >= 10 && val <= 40) t = val;
      }
    }

    if (t) {
      return AVAILABLE_TENORS.reduce(function (prev, curr) {
        return (Math.abs(curr - t) < Math.abs(prev - t) ? curr : prev);
      });
    }
    return null;
  }

  function parseNominal(text, keyword) {
    var normStr = normalizeAngka(cleanText(text));
    var hasDp = /\b(dp|uang muka|muka)\b/.test(normStr);
    var hasCicilan = /\b(cicilan|angsuran|cicil|angsur)\b/.test(normStr);

    var regex = /(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)/g;
    var match;
    var numbers = [];
    while ((match = regex.exec(normStr)) !== null) {
      var num = parseFloat(match[1].replace(',', '.'));
      var unit = match[2].toLowerCase();
      var val = (unit.indexOf('juta') !== -1 || unit.indexOf('jt') !== -1) ? Math.round(num * 1000000) : Math.round(num * 1000);
      numbers.push({ value: val, index: match.index });
    }

    if (numbers.length === 0) return null;
    if (numbers.length === 1) return numbers[0].value;

    var bestVal = null;
    var minDistance = Infinity;
    for (var i = 0; i < numbers.length; i++) {
      var dist = Infinity;
      if (keyword === 'dp' && hasDp) {
        dist = Math.abs(numbers[i].index - normStr.indexOf('dp'));
      } else if (keyword === 'cicilan' && hasCicilan) {
        dist = Math.abs(numbers[i].index - normStr.search(/cicilan|angsuran/));
      }
      if (dist < minDistance) {
        minDistance = dist;
        bestVal = numbers[i].value;
      }
    }
    return bestVal || numbers[0].value;
  }

  return {
    detectMotor: detectMotor,
    parseTenor: parseTenor,
    parseNominal: parseNominal,
    normalizeAngka: normalizeAngka
  };
})();
