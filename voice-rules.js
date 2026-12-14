/* =========================================================
   voice-rules.js — Satu Sumber Kamus Motor, Tenor & Nominal DP
   ========================================================= */
(function () {
  "use strict";

  var AVAILABLE_TENORS = [11, 17, 23, 29, 35];

  var MOTOR_MAP = [
    { match: /new\s*beat\s*cbs|beat\s*cbs/i, name: "New BeAT CBS" },
    { match: /new\s*beat\s*deluxe|beat\s*deluxe/i, name: "New BeAT Deluxe" },
    { match: /beat\s*street/i, name: "New BeAT Street" },
    { match: /beat/i, name: "New BeAT CBS" },
    { match: /genio\s*cbs\s*iss|genio\s*iss/i, name: "GENIO CBS ISS" },
    { match: /genio\s*cbs|genio/i, name: "GENIO CBS" },
    { match: /scoopy\s*fashion|scoopy\s*stylish|scoopy\s*prestige|scoopy/i, name: "New Scoopy" },
    { match: /vario\s*160\s*cbs/i, name: "VARIO 160 CBS" },
    { match: /vario\s*160\s*abs/i, name: "VARIO 160 ABS" },
    { match: /vario\s*125\s*cbs\s*iss|vario\s*125\s*iss/i, name: "VARIO 125 CBS ISS" },
    { match: /vario\s*125\s*cbs|vario\s*125/i, name: "VARIO 125 CBS" },
    { match: /stylo\s*160\s*abs/i, name: "STYLO 160 ABS" },
    { match: /stylo\s*160\s*cbs|stylo/i, name: "STYLO 160 CBS" },
    { match: /pcx\s*160\s*roadsync/i, name: "PCX 160 ABS ROADSYNC" },
    { match: /pcx\s*160\s*abs/i, name: "PCX 160 ABS" },
    { match: /pcx\s*160\s*cbs|pcx/i, name: "PCX 160 CBS" },
    { match: /adv\s*160\s*roadsync/i, name: "ADV 160 ABS ROADSYNC" },
    { match: /adv\s*160\s*abs/i, name: "ADV 160 ABS" },
    { match: /adv\s*160\s*cbs|adv/i, name: "ADV 160 CBS" }
  ];

  function cleanText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/rp\.?/gi, " ")
      .replace(/[,_]/g, ".")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectMotor(text) {
    var normalized = cleanText(text);
    for (var i = 0; i < MOTOR_MAP.length; i++) {
      if (MOTOR_MAP[i].match.test(normalized)) {
        return MOTOR_MAP[i].name;
      }
    }
    return null;
  }

  function parseTenor(text) {
    var normalized = cleanText(text);
    var m = normalized.match(/(?:tenor|angsuran|cicilan|waktu|selama)?\s*(11|17|23|29|35)\s*(?:bulan|bln|x|kali)?/i);
    if (m) {
      var val = parseInt(m[1], 10);
      if (AVAILABLE_TENORS.indexOf(val) !== -1) return val;
    }
    if (/satu\s*tahun|1\s*tahun/i.test(normalized)) return 11;
    if (/dua\s*tahun|2\s*tahun/i.test(normalized)) return 23;
    if (/tiga\s*tahun|3\s*tahun/i.test(normalized)) return 35;
    return null;
  }

  function parseNominal(text) {
    var normalized = cleanText(text);

    var jutaMatch = normalized.match(/(?:dp|uang\s*muka)?\s*(\d+(?:\.\d+)?)\s*(?:jt|juta)/i);
    if (jutaMatch) {
      var num = parseFloat(jutaMatch[1]);
      if (!isNaN(num) && num > 0) return Math.round(num * 1000000);
    }

    var rbMatch = normalized.match(/(?:dp|uang\s*muka)?\s*(\d+(?:\.\d+)?)\s*(?:rb|ribu|k)/i);
    if (rbMatch) {
      var rNum = parseFloat(rbMatch[1]);
      if (!isNaN(rNum) && rNum > 0) return Math.round(rNum * 1000);
    }

    var plainMatch = normalized.match(/(?:dp|uang\s*muka)?\s*(\d[\d.]{2,})/i);
    if (plainMatch) {
      var digitsOnly = plainMatch[1].replace(/\./g, "");
      var parsed = parseInt(digitsOnly, 10);
      if (!isNaN(parsed) && parsed > 0) {
        if (parsed < 100) return parsed * 1000000;
        if (parsed < 10000) return parsed * 1000;
        return parsed;
      }
    }

    return null;
  }

  function parseInquiry(text) {
    return {
      motor: detectMotor(text),
      dp: parseNominal(text),
      tenor: parseTenor(text)
    };
  }

  window.VOICE_RULES = {
    AVAILABLE_TENORS: AVAILABLE_TENORS,
    MOTOR_MAP: MOTOR_MAP,
    cleanText: cleanText,
    detectMotor: detectMotor,
    parseTenor: parseTenor,
    parseNominal: parseNominal,
    parseInquiry: parseInquiry
  };
})();
