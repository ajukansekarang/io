/* =========================================================
   promo-rules.js — Otak Data Promo Unit 2026
   Tambahkan tipe motor lain (mis. Vario/Scoopy/Stylo/PCX)
   di dalam window.PROMO_RULES agar otomatis aktif saat
   tombol Promo (ikon api) ON.
   ========================================================= */
window.PROMO_RULES = {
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
  }
};
