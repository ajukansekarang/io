/* =========================================================
   voice-rules.js — Otak Kepintaran (Kamus & Parser)
   ========================================================= */
window.VOICE_RULES = (function () {
  'use strict';

  // Tenor yang tersedia di sistem (data.js)
  var AVAILABLE_TENORS = [11, 17, 23, 29, 35];

  // === KAMUS MOTOR LENGKAP (Berdasarkan data.js) ===
  // Diurutkan dari yang paling SPESIFIK ke yang paling UMUM
  var MOTOR_MAP = [
    // 1. Beat Series
    { keys: ['smartkey', 'smart key', 'smardkey', 'smartki'], name: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['street', 'setrit', 'strit', 'striet'], name: 'New BeAT Street' },
    { keys: ['deluxe', 'deluks', 'delux', 'deluks'], name: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat', 'bit', 'biit', 'bat', 'bead'], name: 'New BeAT CBS' },

    // 2. Scoopy
    { keys: ['prestige', 'prestise', 'prestij', 'stylish'], name: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy', 'skupi', 'skopy', 'scopy', 'skupy', 'skupi'], name: 'SCOOPY Energetic & Fashion' },

    // 3. Genio
    { keys: ['genio iss', 'geniyo iss', 'genio is'], name: 'GENIO CBS ISS' },
    { keys: ['genio', 'geniyo', 'geniow'], name: 'GENIO CBS' },

    // 4. Vario Series
    { keys: ['vario evo nitro', 'evo nitro'], name: 'VARIO EVO 160 CBS NITRO' },
    { keys: ['vario evo abs', 'evo abs'], name: 'VARIO EVO 160 ABS' },
    { keys: ['vario evo', 'vario 160 evo', 'evo', 'bario evo'], name: 'VARIO EVO 160 CBS' },
    { keys: ['vario 160 abs', 'varyo 160 abs'], name: 'All New Vario 160 ABS' },
    { keys: ['vario 160 iss', 'varyo 160 iss'], name: 'All New Vario 160 CBS ISS SP' },
    { keys: ['vario 160', 'varyo 160'], name: 'All New Vario 160 CBS' },
    { keys: ['vario 125 street'], name: 'New Vario 125 Street' },
    { keys: ['vario 125 iss'], name: 'All New Vario 125 CBS ISS' },
    { keys: ['vario 125', 'varyo 125', 'vario seratus'], name: 'All New Vario 125 CBS' },
    { keys: ['vario', 'varyo', 'bario'], name: 'All New Vario 125 CBS' },

    // 5. PCX Series
    { keys: ['pcx roadsync', 'pcx road', 'pcx rs'], name: 'PCX 160 ABS ROADSYNC' },
    { keys: ['pcx abs'], name: 'PCX 160 ABS' },
    { keys: ['pcx', 'pecs', 'pece', 'p c x', 'pesi x'], name: 'PCX 160 CBS' },

    // 6. ADV Series
    { keys: ['adv roadsync', 'adv road', 'adv rs', 'adf roadsync'], name: 'ADV 160 ABS ROADSYNC' },
    { keys: ['adv abs', 'adf abs'], name: 'ADV 160 ABS' },
    { keys: ['adv', 'adf', 'ad ef', 'ade v', 'adve', 'adi v', 'ab'], name: 'ADV 160 CBS' },

    // 7. Stylo Series
    { keys: ['stylo se', 'stilo se', 'stylo abs se'], name: 'New Stylo 160 ABS SE' },
    { keys: ['stylo abs', 'stilo abs'], name: 'New Stylo 160 ABS' },
    { keys: ['stylo', 'stilo', 'stailo', 'stailow', 'style'], name: 'New Stylo 160 CBS' },

    // 8. Forza
    { keys: ['forza', 'forsa'], name: 'FORZA' },

    // 9. Bebek (Revo, Supra, Sonic)
    { keys: ['revo x', 'rebo x'], name: 'NEW REVO X' },
    { keys: ['revo', 'rebo'], name: 'NEW REVO FIT FI MMC' },
    { keys: ['supra gtr exclusive', 'gtr exclusive'], name: 'New Supra GTR 150 Exclusive' },
    { keys: ['supra gtr sporty', 'gtr sporty'], name: 'New Supra GTR 150 Sporty' },
    { keys: ['supra gtr', 'gtr'], name: 'New Supra GTR 150 Sporty' },
    { keys: ['supra sw'], name: 'New Supra X 125 FI SW' },
    { keys: ['supra', 'suprax', 'supra cw'], name: 'New Supra X 125 FI CW' },
    { keys: ['sonic se', 'sonik se'], name: 'SONIC 150 R SE Racing Red & Matte Black' },
    { keys: ['sonic', 'sonik'], name: 'NEW SONIC 150 Standar MMC' },

    // 10. Sport (CB, CBR, CRF)
    { keys: ['cb 150 x se', 'cbx se', 'cb150x se'], name: 'CB 150 X SE' },
    { keys: ['cb 150 x', 'cbx', 'cb150x'], name: 'CB 150 X STD' },
    { keys: ['cb 150 r se', 'streetfire se'], name: 'ALL NEW CB 150 R STREETFIRE SE' },
    { keys: ['cb 150 r', 'streetfire', 'cb150r'], name: 'ALL NEW CB 150 R STREETFIRE STD' },
    { keys: ['cbr 250 rr qs', 'cbr 250 qs'], name: 'NEW CBR 250 RR QS RACING RED & TRI-COLOR' },
    { keys: ['cbr 250 rr abs', 'cbr 250 abs'], name: 'NEW CBR 250 RR ABS MYSTIQUE BLUE' },
    { keys: ['cbr 250', 'cbr250'], name: 'NEW CBR 250 RR STANDAR BLACK FREEDOM' },
    { keys: ['cbr 150 abs', 'cbr150 abs'], name: 'CBR 150 R ABS - BK' },
    { keys: ['cbr 150', 'cbr150', 'ciber'], name: 'CBR 150 R STD - BK' },
    { keys: ['crf rally', 'crf 250 rally'], name: 'CRF 250 RALLY' },
    { keys: ['crf', 'crf 250'], name: 'CRF 250 L' },
    { keys: ['verza cw'], name: 'CB150 VERZA CW' },
    { keys: ['verza'], name: 'CB150 VERZA STD' },

    // 11. Lifestyle & EV
    { keys: ['monkey'], name: 'MONKEY 125' },
    { keys: ['dax', 'st 125'], name: 'ST 125 DAX' },
    { keys: ['supercub', 'c125'], name: 'SUPERCUB C125' },
    { keys: ['ct 125', 'ct125'], name: 'CT 125' },
    { keys: ['em1'], name: 'EM1 e: + Charger' },
    { keys: ['cuv'], name: 'CUV eplus: + Charger' },
    { keys: ['icon e', 'icon'], name: 'ICON E' }
  ];

  // === 1. PENERJEMAH ANGKA (Teks ke Angka) ===
  function normalizeAngka(text) {
    var res = text;
    res = res.replace(/\bsetahun\b/g, '1 tahun');
    res = res.replace(/\bsebulan\b/g, '1 bulan');
    res = res.replace(/\bsetengah tahun\b/g, '6 bulan');
    res = res.replace(/\bsetengah\b/g, '0.5');

    var puluhan = { 'dua puluh': '20', 'tiga puluh': '30', 'empat puluh': '40' };
    var satuan = { 'satu': '1', 'dua': '2', 'tiga': '3', 'empat': '4', 'lima': '5', 'enam': '6', 'tujuh': '7', 'delapan': '8', 'sembilan': '9' };
    var belasan = { 'sepuluh': '10', 'sebelas': '11', 'dua belas': '12', 'tiga belas': '13', 'empat belas': '14', 'lima belas': '15', 'enam belas': '16', 'tujuh belas': '17', 'delapan belas': '18', 'sembilan belas': '19' };

    for (var p in puluhan) {
      for (var s in satuan) {
        res = res.replace(new RegExp('\\b' + p + '\\s+' + s + '\\b', 'g'), (parseInt(puluhan[p]) + parseInt(satuan[s])).toString());
      }
    }
    for (var p2 in puluhan) res = res.replace(new RegExp('\\b' + p2 + '\\b', 'g'), puluhan[p2]);
    for (var b in belasan) res = res.replace(new RegExp('\\b' + b + '\\b', 'g'), belasan[b]);
    for (var s2 in satuan) res = res.replace(new RegExp('\\b' + s2 + '\\b', 'g'), satuan[s2]);

    res = res.replace(/(\d+)\s*ratus/g, function(match, p1) { return (parseInt(p1) * 100).toString(); });
    res = res.replace(/(\d+)\s*ribu/g, function(match, p1) { return (parseInt(p1) * 1000).toString(); });
    res = res.replace(/(\d+)\s*juta/g, function(match, p1) { return (parseInt(p1) * 1000000).toString(); });
    
    return res;
  }

  // === 2. DETEKSI MOTOR (REGEX KETAT) ===
  function detectMotor(text) {
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      var item = MOTOR_MAP[i];
      for (var j = 0; j < item.keys.length; j++) {
        var key = item.keys[j];
        var safeKey = key.replace(/\s+/g, '\\s+');
        var regex = new RegExp('\\b' + safeKey + '\\b', 'i');
        if (regex.test(text)) {
          return item.name;
        }
      }
    }
    return null;
  }

  // === 3. PENERJEMAH TENOR ===
  function parseTenor(text) {
    var cleanText = normalizeAngka(text);
    var t = null;

    var mTB = cleanText.match(/(\d+)\s*(?:tahun|thn)\s*(\d+)\s*(bulan|bln)/);
    if (mTB) t = (parseInt(mTB[1], 10) * 12) + parseInt(mTB[2], 10);

    if (!t) {
      var mTK = cleanText.match(/(\d+)\s*(?:tahun|thn)\s*kurang\s*(\d+)\s*(bulan|bln)/);
      if (mTK) t = (parseInt(mTK[1], 10) * 12) - parseInt(mTK[2], 10);
    }

    if (!t) {
      var mTL = cleanText.match(/(\d+)\s*(?:tahun|thn)\s*lebih\s*(\d+)\s*(bulan|bln)/);
      if (mTL) t = (parseInt(mTL[1], 10) * 12) + parseInt(mTL[2], 10);
    }

    if (!t) {
      var mTS = cleanText.match(/(\d+[.,]?\d*)\s*(?:tahun|thn)\s*setengah/);
      if (mTS) {
        var thn = parseFloat(mTS[1].replace(',', '.'));
        t = (thn * 12) + 6;
      } else {
        var mT = cleanText.match(/(\d+[.,]\d+)\s*(tahun|thn)/);
        if (mT) t = Math.round(parseFloat(mT[1].replace(',', '.')) * 12);
      }
    }

    if (!t) {
      var mTahun = cleanText.match(/(\d+)\s*(tahun|thn)/);
      if (mTahun) t = parseInt(mTahun[1], 10) * 12;
    }

    if (!t) {
      var mBulan = cleanText.match(/(\d+)\s*(bulan|bln)/);
      if (mBulan) t = parseInt(mBulan[1], 10);
    }

    if (!t) {
      var textNoDp = cleanText.replace(/\d+\s*(juta|jt|rb|ribu)/g, '');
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

  // === 4. PENERJEMAH NOMINAL ===
  function parseNominal(text, keyword) {
    var cleanText = normalizeAngka(text);
    var idx = cleanText.indexOf(keyword);
    if (idx === -1) return null;
    
    var sub = cleanText.substring(idx + keyword.length);
    var m = sub.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)?/);
    
    if (m) {
      var num = parseFloat(m[1].replace(',', '.'));
      var unit = (m[2] || '').toLowerCase();
      if (unit.includes('juta') || unit.includes('jt')) return Math.round(num * 1000000);
      if (unit.includes('rb') || unit.includes('ribu')) return Math.round(num * 1000);
      
      if (num < 10) return Math.round(num * 1000000);
      if (num < 1000) return Math.round(num * 1000);
      return num;
    }
    return null;
  }

  return {
    detectMotor: detectMotor,
    parseTenor: parseTenor,
    parseNominal: parseNominal,
    normalizeAngka: normalizeAngka
  };
})();
