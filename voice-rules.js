/* =========================================================
   voice-rules.js — Otak Kepintaran (Kamus Typo Ekstrem)
   ========================================================= */
window.VOICE_RULES = (function () {
  'use strict';

  var AVAILABLE_TENORS = [11, 17, 23, 29, 35];

  // === KAMUS MOTOR (Super Lengkap + Typo Mikrofon) ===
  var MOTOR_MAP = [
    // ================= VARIO EVO =================
    { keys: ['vario evo nitro', 'vario 160 nitro', 'evo nitro', 'bario evo nitro', 'varyo evo nitro'], name: 'VARIO EVO 160 CBS NITRO' },
    { keys: ['vario evo abs', 'vario 160 abs', 'evo abs', 'bario evo abs', 'varyo evo abs'], name: 'VARIO EVO 160 ABS' },
    { keys: ['vario evo 160', 'vario evo', 'vario 160', 'evo', 'bario evo', 'varyo evo', 'pario evo', 'fario evo'], name: 'VARIO EVO 160 CBS' },
    
    // ================= VARIO 125 =================
    { keys: ['vario 125 iss', 'vario 125 is', 'bario 125 iss', 'varyo 125 iss'], name: 'All New Vario 125 CBS ISS' },
    { keys: ['vario 125 street', 'bario 125 street'], name: 'New Vario 125 Street' },
    { keys: ['vario 125 cbs', 'vario 125', 'bario 125', 'varyo 125', 'pario 125', 'fario 125'], name: 'All New Vario 125 CBS' },
    { keys: ['vario', 'varyo', 'bario', 'pario', 'fario'], name: 'All New Vario 125 CBS' },

    // ================= BEAT =================
    { keys: ['beat smartkey', 'beat smart key', 'beat remote', 'beat kunci', 'beat keyless', 'beat smardkey', 'beat smartki', 'bit smartkey'], name: 'New BeAT CBS ISS DELUXE SMARTKEY' },
    { keys: ['beat deluxe', 'beat deluks', 'beat diluks', 'beat iss deluxe', 'deluxe', 'bit deluks'], name: 'New BeAT CBS ISS DELUXE' },
    { keys: ['beat street', 'beat setrit', 'beat strit', 'bit street'], name: 'New BeAT Street' },
    { keys: ['beat cbs', 'beat', 'bit', 'biit', 'bat', 'biat'], name: 'New BeAT CBS' },

    // ================= ADV =================
    { keys: ['adv roadsync', 'adv road', 'adv rs', 'adive roadsync', 'adivi roadsync', 'adeve roadsync', 'adipi roadsync', 'adif roadsync'], name: 'ADV 160 ABS ROADSYNC' },
    { keys: ['adv abs', 'adf abs', 'adive abs', 'adivi abs', 'adeve abs', 'adipi abs', 'adif abs'], name: 'ADV 160 ABS' },
    { keys: ['adv cbs', 'adv', 'adf', 'ade v', 'adve', 'adi v', 'ab', 'adive', 'adivi', 'adipi', 'adeve', 'ad ev', 'a d v', 'adevi', 'adiv', 'adif'], name: 'ADV 160 CBS' },

    // ================= STYLO =================
    { keys: ['stylo abs se', 'stylo se', 'stilo abs se', 'stylo es e', 'stilo es e', 'stailo se'], name: 'New Stylo 160 ABS SE' },
    { keys: ['stylo abs', 'stilo abs', 'stailo abs'], name: 'New Stylo 160 ABS' },
    { keys: ['stylo cbs', 'stylo', 'stilo', 'stailo', 'style', 'stelo', 'steylo'], name: 'New Stylo 160 CBS' },

    // ================= PCX =================
    { keys: ['pcx roadsync', 'pcx road', 'pcx rs', 'pecs roadsync', 'pece roadsync', 'piksi roadsync'], name: 'PCX 160 ABS ROADSYNC' },
    { keys: ['pcx abs', 'pecs abs', 'pece abs', 'piksi abs'], name: 'PCX 160 ABS' },
    { keys: ['pcx cbs', 'pcx', 'pecs', 'pece', 'piksi', 'peci', 'pecek', 'pecah', 'p c x', 'pesi x'], name: 'PCX 160 CBS' },

    // ================= SCOOPY =================
    { keys: ['scoopy prestige', 'scoopy stylish', 'prestige', 'stylish', 'skupi prestige'], name: 'SCOOPY Prestige & Stylish' },
    { keys: ['scoopy energetic', 'scoopy fashion', 'scoopy', 'skupi', 'skopy', 'scopy', 'skupy', 'skufi', 'skup'], name: 'SCOOPY Energetic & Fashion' },

    // ================= GENIO =================
    { keys: ['genio iss', 'geniyo iss', 'jenio iss'], name: 'GENIO CBS ISS' },
    { keys: ['genio', 'geniyo', 'geniow', 'jenio', 'jiniyo', 'geniu'], name: 'GENIO CBS' },

    // ================= LAINNYA =================
    { keys: ['forza', 'forsa'], name: 'FORZA' },
    
    { keys: ['revo x', 'rebo x', 'refo x'], name: 'NEW REVO X' },
    { keys: ['revo fit', 'revo', 'rebo', 'refo'], name: 'NEW REVO FIT FI MMC' },
    
    { keys: ['supra gtr exclusive', 'supra exclusive', 'gtr exclusive', 'supra gtr ex'], name: 'New Supra GTR 150 Exclusive' },
    { keys: ['supra gtr sporty', 'supra gtr', 'gtr'], name: 'New Supra GTR 150 Sporty' },
    { keys: ['supra sw'], name: 'New Supra X 125 FI SW' },
    { keys: ['supra cw', 'supra', 'supra x', 'suprax'], name: 'New Supra X 125 FI CW' },
    
    { keys: ['sonic se', 'sonic r se', 'sonik se', 'sonik r se'], name: 'SONIC 150 R SE Racing Red & Matte Black' },
    { keys: ['sonic', 'sonik'], name: 'NEW SONIC 150 Standar MMC' },
    
    { keys: ['cb 150 x se', 'cbx se', 'cb 150 x'], name: 'CB 150 X SE' },
    { keys: ['cb 150 x std', 'cbx std', 'cbx'], name: 'CB 150 X STD' },
    
    { keys: ['streetfire se', 'cb 150 r se'], name: 'ALL NEW CB 150 R STREETFIRE SE' },
    { keys: ['streetfire', 'cb 150 r', 'cb150r'], name: 'ALL NEW CB 150 R STREETFIRE STD' },
    
    { keys: ['cbr 250 rr qs', 'cbr 250 qs'], name: 'NEW CBR 250 RR QS RACING RED & TRI-COLOR' },
    { keys: ['cbr 250 abs', 'cbr 250 rr abs'], name: 'NEW CBR 250 RR ABS MYSTIQUE BLUE' },
    { keys: ['cbr 250 std', 'cbr 250', 'cbr250'], name: 'NEW CBR 250 RR STANDAR BLACK FREEDOM' },
    
    { keys: ['cbr 150 abs', 'cbr 150 r abs'], name: 'CBR 150 R ABS - BK' },
    { keys: ['cbr 150', 'cbr', 'ciber', 'cibi ar', 'seber'], name: 'CBR 150 R STD - BK' },
    
    { keys: ['crf rally', 'crf 250 rally'], name: 'CRF 250 RALLY' },
    { keys: ['crf', 'crf 250', 'sirf'], name: 'CRF 250 L' },
    
    { keys: ['verza cw'], name: 'CB150 VERZA CW' },
    { keys: ['verza'], name: 'CB150 VERZA STD' },
    
    { keys: ['monkey', 'monki'], name: 'MONKEY 125' },
    { keys: ['dax', 'st 125'], name: 'ST 125 DAX' },
    { keys: ['supercub', 'c125'], name: 'SUPERCUB C125' },
    { keys: ['ct 125', 'ct125'], name: 'CT 125' },
    { keys: ['em1', 'em satu', 'e m satu'], name: 'EM1 e: + Charger' },
    { keys: ['cuv'], name: 'CUV eplus: + Charger' },
    { keys: ['icon e', 'icon'], name: 'ICON E' }
  ];

  // === 1. FILTER KATA PENGISI (Stop Words) ===
  function cleanText(text) {
    var res = text.toLowerCase();
    var fillers = /\b(bang|kak|mas|mba|min|gan|om|tante|pak|bu|kalau|kalo|berapa|cicilannya|dpnya|tenornya|ya|sih|nih|itu|yang|yg|tipe|model|varian|versi|dengan|pakai|punya|sebuah|motornya|motor|unit|adalah|dong|deh|aja|saja|nya|kah|toh|minta|tolong|info|tanya|mau|saya|aku|mau|pesan|beli|kredit|simulasi)\b/g;
    res = res.replace(fillers, ' ');
    
    res = res.replace(/(\d+)\s*(jt|jeti)/g, '$1 juta');
    res = res.replace(/(\d+)\s*(rb|rebu)/g, '$1 ribu');
    
    return res.replace(/\s+/g, ' ').trim();
  }

  // === 2. PENERJEMAH ANGKA ===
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

  // === 3. DETEKSI MOTOR ===
  function detectMotor(text) {
    var clean = cleanText(text);
    
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      var item = MOTOR_MAP[i];
      for (var j = 0; j < item.keys.length; j++) {
        var key = item.keys[j];
        var safeKey = key.replace(/\s+/g, '\\s+');
        var regex = new RegExp('\\b' + safeKey + '\\b', 'i');
        if (regex.test(clean)) {
          return item.name;
        }
      }
    }
    return null;
  }

  // === 4. PENERJEMAH TENOR ===
  function parseTenor(text) {
    var clean = cleanText(text);
    var cleanText = normalizeAngka(clean);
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

  // === 5. PENERJEMAH NOMINAL ===
  function parseNominal(text, keyword) {
    var clean = cleanText(text);
    var cleanText = normalizeAngka(clean);
    
    var hasDp = /\b(dp|uang muka|muka)\b/.test(cleanText);
    var hasCicilan = /\b(cicilan|angsuran|cicil|angsur)\b/.test(cleanText);
    
    var regex = /(\d+(?:[.,]\d+)?)\s*(juta|jt|rb|ribu)/g;
    var match;
    var numbers = [];
    while ((match = regex.exec(cleanText)) !== null) {
      var num = parseFloat(match[1].replace(',', '.'));
      var unit = match[2].toLowerCase();
      var val = (unit.includes('juta') || unit.includes('jt')) ? Math.round(num * 1000000) : Math.round(num * 1000);
      numbers.push({ value: val, index: match.index });
    }

    if (numbers.length === 0) return null;
    if (numbers.length === 1) return numbers[0].value;

    var bestVal = null;
    var minDistance = Infinity;
    
    for (var i = 0; i < numbers.length; i++) {
      var dist = Infinity;
      if (keyword === 'dp' && hasDp) {
        var dpIdx = cleanText.indexOf('dp');
        dist = Math.abs(numbers[i].index - dpIdx);
      } else if (keyword === 'cicilan' && hasCicilan) {
        var cIdx = cleanText.search(/cicilan|angsuran/);
        dist = Math.abs(numbers[i].index - cIdx);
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
