// voice-control.js (BAGIAN 1)
class HondaVoiceControl {
  constructor(dataMotor, options = {}) {
    this.data = dataMotor;
    this.onResultCallback = options.onResult || (() => {});
    this.onStatusChange = options.onStatusChange || (() => {});
    this.speakResponse = options.speakResponse ?? true;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.error("Browser tidak mendukung Web Speech API.");
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.lang = 'id-ID';
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 1;

    this.bindEvents();
  }

  bindEvents() {
    this.recognition.onstart = () => {
      this.onStatusChange({ listening: true, message: "Mendengarkan... Silakan sebutkan tipe motor, DP, dan tenor." });
    };

    this.recognition.onend = () => {
      this.onStatusChange({ listening: false, message: "Klik tombol mic untuk mulai bicara." });
    };

    this.recognition.onerror = (event) => {
      this.onStatusChange({ listening: false, message: `Error mic: ${event.error}` });
    };

    this.recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      this.processCommand(transcript);
    };
  }

  start() {
    if (this.recognition) {
      try {
        this.recognition.start();
      } catch (e) {
        console.warn("Recognition sudah berjalan.");
      }
    }
  }

  stop() {
    if (this.recognition) this.recognition.stop();
  }

  normalizeText(text) {
    return text
      .toLowerCase()
      .replace(/sejuta/g, "1 juta")
      .replace(/setengah/g, "500 ribu")
      .replace(/delux\b/g, "deluxe")
      .replace(/smart key/g, "smartkey")
      .replace(/burgundy|se\b/g, "special edition")
      .replace(/[^a-z0-9\s.,]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  findMotor(normalizedText) {
    let bestMatch = null;
    let highestScore = 0;

    const seriesKeywords = ["beat", "genio", "scoopy", "revo", "supra", "gtr", "vario", "stylo", "pcx", "adv", "cbr", "crf"];
    const detectedSeries = seriesKeywords.filter(k => normalizedText.includes(k));

    for (const item of this.data) {
      const tipeNorm = this.normalizeText(item.tipe);
      const tipeWords = tipeNorm.split(" ").filter(w => w !== "new" && w !== "fi" && w !== "mmc");

      if (detectedSeries.length > 0) {
        const matchesSeries = detectedSeries.some(s => tipeNorm.includes(s));
        if (!matchesSeries) continue;
      }

      let score = 0;
      for (const word of tipeWords) {
        if (normalizedText.includes(word)) {
          score += word.length > 2 ? 2 : 1;
        }
      }

      if (normalizedText.includes("smartkey") && tipeNorm.includes("smartkey")) score += 4;
      if (normalizedText.includes("deluxe") && tipeNorm.includes("deluxe")) score += 3;
      if (normalizedText.includes("prestige") && tipeNorm.includes("prestige")) score += 3;
      if (normalizedText.includes("stylish") && tipeNorm.includes("stylish")) score += 3;
      if (normalizedText.includes("special edition") && (tipeNorm.includes("special edition") || tipeNorm.includes("se") || tipeNorm.includes("burgundy"))) score += 4;
      if (normalizedText.includes("abs") && tipeNorm.includes("abs")) score += 3;
      if (normalizedText.includes("cbs") && tipeNorm.includes("cbs")) score += 2;
      if (normalizedText.includes("iss") && tipeNorm.includes("iss")) score += 2;
      if (normalizedText.includes("cw") && tipeNorm.includes("cw")) score += 3;
      if (normalizedText.includes("sw") && tipeNorm.includes("sw")) score += 3;

      if (score > highestScore) {
        highestScore = score;
        bestMatch = item;
      }
    }

    return highestScore >= 2 ? bestMatch : null;
  }
  // voice-control.js (BAGIAN 2 - Tempel langsung di bawah Bagian 1)
  extractDP(normalizedText) {
    const jutaMatch = normalizedText.match(/(\d+(?:[.,]\d+)?)\s*juta/);
    if (jutaMatch) {
      let val = parseFloat(jutaMatch[1].replace(",", ".")) * 1_000_000;
      if (normalizedText.includes("500 ribu") && !jutaMatch[1].includes(".") && !jutaMatch[1].includes(",")) {
        val += 500_000;
      }
      return Math.round(val);
    }

    const ribuMatch = normalizedText.match(/(\d+(?:[.,]\d+)?)\s*ribu/);
    if (ribuMatch) {
      return Math.round(parseFloat(ribuMatch[1].replace(",", ".")) * 1_000);
    }

    const rawNumberMatch = normalizedText.match(/dp\s*(\d{6,8})/);
    if (rawNumberMatch) {
      return parseInt(rawNumberMatch[1], 10);
    }

    return null;
  }

  extractTenor(normalizedText) {
    const tahunMatch = normalizedText.match(/(\d+)\s*tahun/);
    if (tahunMatch) {
      const thn = parseInt(tahunMatch[1], 10);
      if (thn === 1) return "11";
      if (thn === 2) return "23";
      if (thn === 3) return "35";
    }

    const bulanMatch = normalizedText.match(/\b(11|12|17|18|23|24|27|29|33|35|36)\b/);
    if (bulanMatch) {
      const val = parseInt(bulanMatch[1], 10);
      const mapFIF = { 12: "11", 18: "17", 24: "23", 36: "35" };
      return mapFIF[val] || String(val);
    }

    return null;
  }

  findSimulasi(motor, targetDP, targetTenor) {
    if (!motor.simulasi || motor.simulasi.length === 0) return null;

    let selectedRow = motor.simulasi[0];

    if (targetDP !== null) {
      selectedRow = motor.simulasi.reduce((prev, curr) => {
        return Math.abs(curr.dp - targetDP) < Math.abs(prev.dp - targetDP) ? curr : prev;
      });
    }

    const tenorKeys = Object.keys(selectedRow.tenor);
    const chosenTenor = (targetTenor && selectedRow.tenor[targetTenor])
      ? targetTenor
      : tenorKeys[tenorKeys.length - 1];

    return {
      dp: selectedRow.dp,
      tenorBulan: chosenTenor,
      angsuran: selectedRow.tenor[chosenTenor],
      semuaTenor: selectedRow.tenor
    };
  }

  processCommand(transcript) {
    const normalized = this.normalizeText(transcript);
    const motor = this.findMotor(normalized);

    if (!motor) {
      const msg = `Maaf, tipe motor dari ucapan "${transcript}" belum ditemukan di daftar harga.`;
      this.speak(msg);
      this.onResultCallback({ success: false, transcript, message: msg });
      return;
    }

    const requestedDP = this.extractDP(normalized);
    const requestedTenor = this.extractTenor(normalized);
    const hasilSimulasi = this.findSimulasi(motor, requestedDP, requestedTenor);
    const formatRp = (angka) => new Intl.NumberFormat('id-ID').format(angka);

    let responseText = "";
    if (hasilSimulasi) {
      responseText = `Untuk ${motor.tipe}, harga OTR ${formatRp(motor.harga)} rupiah. ` +
        `Dengan DP ${formatRp(hasilSimulasi.dp)} rupiah, angsuran ${hasilSimulasi.tenorBulan} bulan adalah ` +
        `${formatRp(hasilSimulasi.angsuran)} rupiah per bulan.`;
    } else {
      responseText = `Harga OTR ${motor.tipe} adalah ${formatRp(motor.harga)} rupiah. Data simulasi cicilan belum tersedia.`;
    }

    if (this.speakResponse) {
      this.speak(responseText);
    }

    this.onResultCallback({
      success: true,
      transcript,
      motor,
      requestedDP,
      requestedTenor,
      simulasi: hasilSimulasi,
      message: responseText
    });
  }

  speak(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  }
}
