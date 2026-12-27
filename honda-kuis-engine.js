/* =========================================================
   honda-kuis-engine.js — Unlimited Procedural Honda Quiz Engine (v457)
   4-in-1: Tebak-Tebakan/Spek, Susun Huruf Acak, Mitos/Fakta (B/S),
           dan Tantangan Mata Cepat (Procedural Grid)
   100% Offline, Ringan, Akurat sesuai Lineup Honda Indonesia Terbaru
   ========================================================= */
(function (global) {
  'use strict';

  var MOTORS = [
    { name: 'BeAT CBS', short: 'BeAT', cc: 110, tank: 4.2, abs: false, smartKey: false, cat: 'matic', type: 'CBS', cool: 'Udara (eSP)', kw: ['beat', 'beat cbs', 'new beat'] },
    { name: 'BeAT Deluxe Smart Key', short: 'BeAT Deluxe', cc: 110, tank: 4.2, abs: false, smartKey: true, cat: 'matic', type: 'ISS Smart Key', cool: 'Udara (eSP)', kw: ['beat deluxe', 'deluxe', 'beat smart key'] },
    { name: 'BeAT Street', short: 'BeAT Street', cc: 110, tank: 4.2, abs: false, smartKey: false, cat: 'matic', type: 'Stang Naked', cool: 'Udara (eSP)', kw: ['beat street', 'street'] },
    { name: 'Genio CBS', short: 'Genio', cc: 110, tank: 4.2, abs: false, smartKey: false, cat: 'matic', type: 'Retro Ringan', cool: 'Udara (eSP)', kw: ['genio'] },
    { name: 'Scoopy Prestige', short: 'Scoopy', cc: 110, tank: 4.2, abs: false, smartKey: true, cat: 'matic', type: 'Retro Ikonik', cool: 'Udara (eSP)', kw: ['scoopy', 'scopi', 'skupi'] },
    { name: 'Vario 125 CBS-ISS', short: 'Vario 125', cc: 125, tank: 5.5, abs: false, smartKey: true, cat: 'matic', type: 'Harian Sporty', cool: 'Cairan (Liquid)', kw: ['vario 125', 'vario125'] },
    { name: 'Vario 160 ABS', short: 'Vario 160', cc: 160, tank: 5.5, abs: true, smartKey: true, cat: 'matic', type: 'eSP+ 4-Katup', cool: 'Cairan (Liquid)', kw: ['vario 160', 'vario160', 'vario evo'] },
    { name: 'Stylo 160 ABS', short: 'Stylo 160', cc: 160, tank: 5.0, abs: true, smartKey: true, cat: 'matic', type: 'Fashion Retro 160', cool: 'Cairan (Liquid)', kw: ['stylo', 'stylo 160', 'stilo'] },
    { name: 'PCX 160 ABS', short: 'PCX 160', cc: 160, tank: 8.1, abs: true, smartKey: true, cat: 'bigmatic', type: 'Skutik Premium', cool: 'Cairan (Liquid)', kw: ['pcx', 'pcx 160', 'pck'] },
    { name: 'ADV 160 ABS', short: 'ADV 160', cc: 160, tank: 8.1, abs: true, smartKey: true, cat: 'bigmatic', type: 'Explorer Touring', cool: 'Cairan (Liquid)', kw: ['adv', 'adv 160'] },
    { name: 'CRF150L', short: 'CRF150L', cc: 150, tank: 7.2, abs: false, smartKey: false, cat: 'sport', type: 'Dual Purpose / Trail', cool: 'Udara', kw: ['crf', 'crf150', 'crf150l'] },
    { name: 'CBR150R', short: 'CBR150R', cc: 150, tank: 12.0, abs: true, smartKey: false, cat: 'sport', type: 'Sport Fairing', cool: 'Cairan (Liquid)', kw: ['cbr', 'cbr150', 'cbr150r'] },
    { name: 'CB150R Streetfire', short: 'CB150R', cc: 150, tank: 12.0, abs: false, smartKey: false, cat: 'sport', type: 'Naked Sport', cool: 'Cairan (Liquid)', kw: ['cb150', 'cb150r', 'streetfire'] },
    { name: 'EM1 e:', short: 'EM1 e:', cc: 0, tank: 0, abs: false, smartKey: false, cat: 'ev', type: 'Motor Listrik (MPP e:)', cool: 'Elektrik', kw: ['em1', 'em1 e'] },
    { name: 'ICON e:', short: 'ICON e:', cc: 0, tank: 0, abs: false, smartKey: false, cat: 'ev', type: 'Motor Listrik Ringkas', cool: 'Elektrik', kw: ['icon', 'icon e'] },
    { name: 'CUV e:', short: 'CUV e:', cc: 0, tank: 0, abs: false, smartKey: false, cat: 'ev', type: 'Motor Listrik Dual Baterai', cool: 'Elektrik', kw: ['cuv', 'cuv e'] }
  ];

  var SCRAMBLE_WORDS = [
    { w: 'BEAT', hint: 'Matic 110cc paling laris & irit' },
    { w: 'GENIO', hint: 'Matic 110cc ringan bergaya retro' },
    { w: 'SCOOPY', hint: 'Matic 110cc ikonik lampu oval' },
    { w: 'VARIO', hint: 'Matic favorit harian 125 & 160cc' },
    { w: 'STYLO', hint: 'Matic 160cc fashion retro elegan' },
    { w: 'PCX', hint: 'Skutik besar nyaman buat touring' },
    { w: 'ADV', hint: 'Skutik 160cc gagah siap jalan rusak' },
    { w: 'CBR', hint: 'Motor sport fairing andalan Honda' },
    { w: 'CRF', hint: 'Motor trail siap trabas tanah' },
    { w: 'CIBIRU', hint: 'Lokasi dealer Daya Motor kita' },
    { w: 'BANDUNG', hint: 'Kota Kembang area kirim utama' },
    { w: 'CIMAHI', hint: 'Kota tetangga sebelah barat Bandung' },
    { w: 'STNK', hint: 'Surat tanda nomor kendaraan wajib bawa' },
    { w: 'BPKB', hint: 'Buku pemilik kendaraan bermotor' },
    { w: 'KREDIT', hint: 'Cara bayar motor dengan cicilan bulanan' },
    { w: 'TENOR', hint: 'Lama jangka waktu cicilan (mis. 35 bln)' },
    { w: 'HELM', hint: 'Pelindung kepala wajib saat berkendara' },
    { w: 'JAKET', hint: 'Bonus apparel saat ambil unit baru' },
    { w: 'SERVIS', hint: 'Perawatan rutin biar mesin awet' },
    { w: 'OLI', hint: 'Pelumas wajib diganti tiap 2.000-4.000 km' },
    { w: 'REM', hint: 'Komponen keselamatan ABS & CBS' },
    { w: 'KEYLESS', hint: 'Fitur kunci pintar tanpa anak kunci' },
    { w: 'INDIKATOR', hint: 'Lampu kecil tanda servis atau bensin di spido' },
    { w: 'TANGKI', hint: 'Tempat menampung bensin motor' },
    { w: 'RADIATOR', hint: 'Pendingin cairan di mesin 125 & 160cc' }
  ];

  var STATIC_FACTS_TF = [
    { q: 'BeAT CBS sudah dilengkapi fitur Smart Key (keyless).', a: false, exp: 'Yang memakai Smart Key adalah BeAT Deluxe Smart Key, bukan varian CBS standar.' },
    { q: 'PCX 160 dan ADV 160 sama-sama memiliki kapasitas tangki 8,1 liter.', a: true, exp: 'Benar! Tangki 8,1 L bikin PCX 160 & ADV 160 enak untuk perjalanan jauh.' },
    { q: 'Stylo 160 menggunakan mesin 125cc.', a: false, exp: 'Salah — Stylo 160 memakai mesin 160cc 4-katup eSP+.' },
    { q: 'Vario 125 sudah menggunakan pendingin cairan (radiator).', a: true, exp: 'Benar! Vario 125 sejak dulu sudah memakai pendingin cairan.' },
    { q: 'Syarat awal pengajuan kredit motor Honda di Indonesia cukup KTP & KK.', a: true, exp: 'Benar! Proses awal cukup KTP & KK (data tambahan menyusul saat verifikasi).' },
    { q: 'Ganti oli mesin sebaiknya ditunggu sampai oli benar-benar kering.', a: false, exp: 'Salah! Oli kering bisa merusak mesin & mempercepat turun mesin.' },
    { q: 'EM1 e:, ICON e:, dan CUV e: adalah jajaran motor listrik Honda.', a: true, exp: 'Benar! Ketiganya adalah line-up motor listrik resmi Honda Indonesia.' },
    { q: 'ABS adalah singkatan dari Anti-lock Braking System.', a: true, exp: 'Benar! ABS membantu mencegah ban terkunci saat pengereman mendadak.' },
    { q: 'CBS adalah singkatan dari Combi Brake System.', a: true, exp: 'Benar! CBS membagi pengereman roda belakang & depan secara bersamaan.' },
    { q: 'CBR150R memiliki tangki bensin lebih kecil dari BeAT.', a: false, exp: 'Salah — tangki CBR150R 12 liter, jauh lebih besar dari BeAT (4,2 liter).' },
    { q: 'CRF150L adalah motor trail dual purpose Honda.', a: true, exp: 'Benar! CRF150L dirancang untuk jalan aspal sekaligus off-road ringan.' },
    { q: 'Makin besar DP yang dibayar, biasanya angsuran bulanan makin ringan.', a: true, exp: 'Benar! DP lebih besar mengurangi pokok hutang sehingga cicilan per bulan turun.' },
    { q: 'Tenor 35 bulan selalu menghasilkan angsuran bulanan lebih besar dari 11 bulan.', a: false, exp: 'Salah — tenor lebih panjang justru memperkecil nominal cicilan per bulan.' },
    { q: 'Semua motor Honda 110cc memakai sistem pendingin radiator cairan.', a: false, exp: 'Salah — mesin 110cc eSP (BeAT, Genio, Scoopy) memakai pendingin udara.' }
  ];

  var STATIC_MCQ = [
    { q: 'Apa kepanjangan fitur CBS di motor Honda?', opts: ['Combi Brake System', 'Cool Body Style', 'City Brake Sport', 'Compact Brake Sensor'], idx: 0, exp: 'CBS = Combi Brake System, membantu menyeimbangkan rem depan & belakang.' },
    { q: 'Apa kepanjangan fitur ABS pada Vario 160 / PCX 160 / ADV 160?', opts: ['Auto Battery System', 'Anti-lock Braking System', 'Active Brake Support', 'Air Balance System'], idx: 1, exp: 'ABS mencegah roda terkunci saat pengereman mendadak.' },
    { q: 'Dokumen awal paling utama untuk cek pengajuan kredit motor?', opts: ['SIM & NPWP saja', 'KTP & KK', 'Ijazah & Akta', 'Paspor saja'], idx: 1, exp: 'Cukup KTP & KK untuk langkah awal pengajuan.' },
    { q: 'Motor listrik Honda dengan sistem dua baterai adalah...', opts: ['BeAT Street', 'Genio', 'CUV e:', 'Stylo 160'], idx: 2, exp: 'CUV e: menggunakan sistem dua baterai swap/charging.' },
    { q: 'Jajaran matic 160cc bergaya fashion retro Honda adalah...', opts: ['Stylo 160', 'CRF150L', 'BeAT CBS', 'Genio'], idx: 0, exp: 'Stylo 160 menggabungkan bodi retro elegan dengan mesin 160cc eSP+.' },
    { q: 'Di mana lokasi dealer Daya Motor pada Live ini?', opts: ['Cibiru, Bandung', 'Lembang', 'Soreang', 'Cimahi Utara'], idx: 0, exp: 'Daya Motor berlokasi di Cibiru, Bandung!' },
    { q: 'Apa fungsi fitur ISS (Idling Stop System)?', opts: ['Mengunci stang otomatis', 'Mematikan mesin sementara saat berhenti & irit BBM', 'Menambah top speed', 'Menghidupkan lampu jauh'], idx: 1, exp: 'ISS menghemat bensin saat berhenti di lampu merah.' },
    { q: 'Motor Honda mana yang cocok buat jalanan tanah & trabas?', opts: ['Scoopy', 'PCX 160', 'CRF150L', 'ICON e:'], idx: 2, exp: 'CRF150L adalah motor trail dual purpose Honda.' }
  ];

  var MEM_COLORS = [
    { name: 'MERAH', hex: '#EF4444', aliases: ['merah', 'red'] },
    { name: 'BIRU', hex: '#3B82F6', aliases: ['biru', 'blue'] },
    { name: 'HIJAU', hex: '#10B981', aliases: ['hijau', 'green'] },
    { name: 'KUNING', hex: '#FACC15', aliases: ['kuning', 'yellow'] },
    { name: 'PINK', hex: '#F472B6', aliases: ['pink', 'merah muda'] }
  ];

  var recentSigs = [];
  var MAX_RECENT = 500;
  var questionCounter = 0;

  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rnd(arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = rnd(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function remember(sig) {
    recentSigs.push(sig);
    if (recentSigs.length > MAX_RECENT) recentSigs.shift();
  }
  function isRecent(sig) { return recentSigs.indexOf(sig) >= 0; }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function genScramble() {
    for (var tries = 0; tries < 20; tries++) {
      var item = pick(SCRAMBLE_WORDS);
      var chars = item.w.split('');
      var mixed = shuffle(chars);
      if (mixed.join('') === item.w && chars.length > 2) {
        mixed = chars.slice(1).concat([chars[0]]);
      }
      var scrambled = mixed.join(' - ');
      var sig = 'scr:' + item.w + ':' + scrambled;
      if (!isRecent(sig) || tries === 19) {
        remember(sig);
        return {
          mode: 'scramble',
          badge: 'SUSUN HURUF',
          question: scrambled,
          subHint: 'Petunjuk: ' + item.hint,
          cta: 'Ketik kata yang benar di komentar!',
          answerLabel: item.w,
          explanation: item.w + ' — ' + item.hint,
          match: function (txt) {
            var n = norm(txt).replace(/\s+/g, '');
            return n === item.w.toLowerCase();
          }
        };
      }
    }
  }

  function genTrueFalse() {
    var pool = MOTORS.filter(function (m) { return m.cc > 0; });
    if (Math.random() < 0.45) {
      var st = pick(STATIC_FACTS_TF);
      var sigS = 'tf:st:' + st.q;
      if (!isRecent(sigS)) {
        remember(sigS);
        return {
          mode: 'tf',
          badge: 'MITOS / FAKTA',
          question: st.q,
          subHint: 'Jawab cepat: ketik B (Benar) atau S (Salah)',
          cta: 'Ketik B atau S!',
          answerLabel: st.a ? 'B (BENAR)' : 'S (SALAH)',
          explanation: st.exp,
          match: function (txt) {
            var n = norm(txt);
            if (st.a) return n === 'b' || n === 'benar' || n === 'fakta' || n === 'true';
            return n === 's' || n === 'salah' || n === 'mitos' || n === 'false';
          }
        };
      }
    }
    // Procedural Honda spec fact/myth (unlimited combinations)
    for (var tries = 0; tries < 25; tries++) {
      var m = pick(pool);
      var kind = rnd(3);
      var q, isTrue, exp, sig;
      if (kind === 0) {
        var makeTrue = Math.random() < 0.5;
        var fakeCc = [110, 125, 150, 160].filter(function (c) { return c !== m.cc; });
        var shownCc = makeTrue ? m.cc : pick(fakeCc);
        q = 'Benar atau Salah: ' + m.short + ' bermesin ' + shownCc + 'cc.';
        isTrue = (shownCc === m.cc);
        exp = m.short + ' menggunakan mesin ' + m.cc + 'cc.';
        sig = 'tf:cc:' + m.short + ':' + shownCc;
      } else if (kind === 1) {
        var askAbs = Math.random() < 0.5;
        var claim = askAbs ? 'punya varian rem ABS' : 'memakai fitur Smart Key';
        var real = askAbs ? m.abs : m.smartKey;
        q = 'Fakta atau Mitos: ' + m.short + ' ' + claim + '.';
        isTrue = real;
        exp = m.short + (real ? ' memang ' : ' tidak ') + claim + '.';
        sig = 'tf:ft:' + m.short + ':' + askAbs;
      } else {
        var m2 = pick(pool);
        if (m2.short === m.short || m.tank === m2.tank) continue;
        q = 'Benar atau Salah: tangki bensin ' + m.short + ' lebih besar dari ' + m2.short + '.';
        isTrue = (m.tank > m2.tank);
        exp = m.short + ' ' + m.tank + 'L vs ' + m2.short + ' ' + m2.tank + 'L.';
        sig = 'tf:tk:' + m.short + ':' + m2.short;
      }
      if (!isRecent(sig) || tries === 24) {
        remember(sig);
        return {
          mode: 'tf',
          badge: 'MITOS / FAKTA',
          question: q,
          subHint: 'Ketik B (Benar/Fakta) atau S (Salah/Mitos)',
          cta: 'Ketik B atau S!',
          answerLabel: isTrue ? 'B (BENAR)' : 'S (SALAH)',
          explanation: exp,
          match: function (txt) {
            var n = norm(txt);
            if (isTrue) return n === 'b' || n === 'benar' || n === 'fakta' || n === 'true';
            return n === 's' || n === 'salah' || n === 'mitos' || n === 'false';
          }
        };
      }
    }
  }

  function genMcq() {
    var gas = MOTORS.filter(function (m) { return m.cc > 0; });
    if (Math.random() < 0.35) {
      var st = pick(STATIC_MCQ);
      var sig = 'mcq:st:' + st.q;
      if (!isRecent(sig)) {
        remember(sig);
        var letters = ['A', 'B', 'C', 'D'];
        var ansLet = letters[st.idx];
        var ansTxt = st.opts[st.idx];
        return {
          mode: 'mcq',
          badge: 'TEBAK CEPAT',
          question: st.q,
          options: st.opts.map(function (o, i) { return { key: letters[i], label: o }; }),
          subHint: 'Ketik huruf A / B / C / D di komentar!',
          cta: 'Ketik A, B, C, atau D!',
          answerLabel: ansLet + '. ' + ansTxt,
          explanation: st.exp,
          match: function (txt) {
            var n = norm(txt);
            return n === ansLet.toLowerCase() || (ansTxt.length >= 4 && n.indexOf(norm(ansTxt).slice(0, 6)) >= 0);
          }
        };
      }
    }
    // Procedural comparison (unlimited combinations)
    for (var tries = 0; tries < 25; tries++) {
      var a = pick(gas), b = pick(gas);
      if (a.short === b.short) continue;
      var type = rnd(2);
      var q, winner, loser, exp, sig2;
      if (type === 0 && a.cc !== b.cc) {
        winner = a.cc > b.cc ? a : b;
        loser = a.cc > b.cc ? b : a;
        q = 'Mana yang mesin cc-nya LEBIH BESAR?';
        exp = winner.short + ' (' + winner.cc + 'cc) lebih besar dari ' + loser.short + ' (' + loser.cc + 'cc).';
        sig2 = 'cmp:cc:' + a.short + ':' + b.short;
      } else if (a.tank !== b.tank) {
        winner = a.tank > b.tank ? a : b;
        loser = a.tank > b.tank ? b : a;
        q = 'Mana yang tangki bensinnya LEBIH BESAR?';
        exp = winner.short + ' (' + winner.tank + ' L) lebih lega dari ' + loser.short + ' (' + loser.tank + ' L).';
        sig2 = 'cmp:tk:' + a.short + ':' + b.short;
      } else {
        continue;
      }
      if (!isRecent(sig2) || tries === 24) {
        remember(sig2);
        var opts = Math.random() < 0.5 ? [a, b] : [b, a];
        var ansIdx = opts[0].short === winner.short ? 0 : 1;
        var ansKey = ansIdx === 0 ? 'A' : 'B';
        return {
          mode: 'mcq',
          badge: 'ADU SPEK',
          question: q,
          options: [
            { key: 'A', label: opts[0].short },
            { key: 'B', label: opts[1].short }
          ],
          subHint: 'Ketik A / B atau nama motornya!',
          cta: 'Ketik A atau B!',
          answerLabel: ansKey + '. ' + winner.short,
          explanation: exp,
          match: function (txt) {
            var n = norm(txt);
            if (n === ansKey.toLowerCase()) return true;
            for (var k = 0; k < winner.kw.length; k++) {
              if (n.indexOf(winner.kw[k]) >= 0) return true;
            }
            return false;
          }
        };
      }
    }
    return genScramble();
  }

  function genMemoryBonus() {
    var total = 8 + rnd(5); // 8..12 icons
    var chosenColors = shuffle(MEM_COLORS).slice(0, 3);
    var grid = [];
    var counts = {};
    chosenColors.forEach(function (c) { counts[c.name] = 0; });
    for (var i = 0; i < total; i++) {
      var c = pick(chosenColors);
      grid.push({ color: c.name, hex: c.hex, icon: (i % 3 === 0 ? '🛵' : '🪖') });
      counts[c.name]++;
    }
    // Guarantee target color appears at least once
    var target = pick(chosenColors);
    if (counts[target.name] === 0) {
      grid[0].color = target.name; grid[0].hex = target.hex; counts[target.name] = 1;
    }
    var ans = counts[target.name];
    return {
      mode: 'memory',
      badge: '⚡ BONUS MATA CEPAT',
      revealMs: 4500,
      grid: grid,
      question: 'Tadi ada berapa ikon berwarna ' + target.name + '?',
      subHint: 'Hafalkan warna ikon dalam 4,5 detik, lalu ketik angkanya!',
      cta: 'Ketik angkanya saja!',
      answerLabel: String(ans),
      explanation: 'Jumlah ikon berwarna ' + target.name + ' tadi adalah ' + ans + '.',
      match: function (txt) {
        var m = String(txt || '').match(/\d+/);
        return !!(m && parseInt(m[0], 10) === ans);
      }
    };
  }

  function nextQuestion() {
    questionCounter++;
    // Every 5th question = Bonus Tantangan Mata Cepat (procedural unlimited!)
    if (questionCounter % 5 === 0) return genMemoryBonus();
    var r = questionCounter % 3;
    if (r === 1) return genMcq();
    if (r === 2) return genTrueFalse();
    return genScramble();
  }

  global.HondaKuisEngine = {
    nextQuestion: nextQuestion,
    motors: MOTORS,
    getStats: function () { return { totalGenerated: questionCounter, recentCount: recentSigs.length }; }
  };
})(window);
