/* =========================================================
   promo-rules.js — Otak Data Promo Unit 2026 (v470)
   Tambahkan tipe motor lain di dalam window.PROMO_RULES agar
   otomatis aktif saat tombol Promo (ikon api) ON.
   ========================================================= */
window.PROMO_RULES = {
  // === BeAT Series (existing) ===
  "New BeAT CBS": {
    triggerDpMin: 3000000,
    cashDiscount: 900000,
    promos: {
      "35": { subsidiDp: 2500000, diskonCicilan: 75000 },
      "29": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "New BeAT CBS ISS DELUXE": {
    triggerDpMin: 3200000,
    cashDiscount: 900000,
    promos: {
      "35": { subsidiDp: 2500000, diskonCicilan: 75000 },
      "29": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "New BeAT CBS ISS DELUXE SMARTKEY": {
    triggerDpMin: 3200000,
    cashDiscount: 900000,
    promos: {
      "35": { subsidiDp: 2500000, diskonCicilan: 75000 },
      "29": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "New BeAT Street": {
    triggerDpMin: 3200000,
    cashDiscount: 900000,
    promos: {
      "35": { subsidiDp: 2500000, diskonCicilan: 75000 },
      "29": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 2000000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },

  // === Genio Series (DP min 15%, Cash diskon 1.000.000) ===
  "GENIO CBS": {
    triggerDpMin: 3187500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1700000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1500000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1500000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "GENIO CBS White & White Red Blue": {
    triggerDpMin: 3217500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1700000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1500000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1500000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "GENIO CBS ISS": {
    triggerDpMin: 3251250,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1700000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1500000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1500000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },

  // === Scoopy Series (DP min 15%, Cash diskon 1.000.000) ===
  "SCOOPY Energetic & Fashion": {
    triggerDpMin: 3596250,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2100000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1900000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1900000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "SCOOPY Prestige & Stylish": {
    triggerDpMin: 3716250,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2100000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1900000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1900000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },

  // === Vario 125 Series (DP min 15%, Cash diskon 1.000.000) ===
  "All New Vario 125 CBS": {
    triggerDpMin: 3772500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1600000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1300000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1300000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "All New Vario 125 CBS ISS": {
    triggerDpMin: 4053750,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1600000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1300000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1300000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "New Vario 125 Street": {
    triggerDpMin: 4117500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1600000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1300000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1300000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },

  // === Vario EVO Series (DP min 15%, Cash diskon 1.000.000) ===
  "VARIO EVO 160 CBS": {
    triggerDpMin: 4320000,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1500000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1200000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1200000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "VARIO EVO 160 CBS NITRO": {
    triggerDpMin: 4357500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1500000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1200000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1200000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "VARIO EVO 160 ABS": {
    triggerDpMin: 4773750,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 1500000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1200000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1200000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },

  // === PCX & ADV Series (DP min 15%, Cash diskon 1.000.000) ===
  "PCX 160 CBS": {
    triggerDpMin: 5160000,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2000000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "PCX 160 ABS": {
    triggerDpMin: 5688750,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2000000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "PCX 160 ABS ROADSYNC": {
    triggerDpMin: 6187500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2000000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "ADV 160 CBS": {
    triggerDpMin: 5617500,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2000000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "ADV 160 ABS": {
    triggerDpMin: 6075000,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2000000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  },
  "ADV 160 ABS ROADSYNC": {
    triggerDpMin: 6315000,
    cashDiscount: 1000000,
    promos: {
      "35": { subsidiDp: 2000000, diskonCicilan: 70000 },
      "29": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "23": { subsidiDp: 1700000, diskonCicilan: 0, potonganTenor: 1 },
      "17": { subsidiDp: 500000, diskonCicilan: 0 },
      "11": { subsidiDp: 500000, diskonCicilan: 0 }
    }
  }
};
