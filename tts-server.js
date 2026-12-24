/* =========================================================
   tts-server.js v4 — Server TTS Lokal (Bank Permanen Gemini Zephyr + Fallback Google ID)
   Port: http://127.0.0.1:8081 (terpisah dari WebSocket TikTok 8080)

   Jalur 1 (paling natural, suara persis sama 32 klip studio):
     Gemini TTS "Zephyr" via GEMINI_API_KEY (tanpa ffmpeg, PCM -> WAV otomatis)
   Jalur 2 (otomatis jika API key kosong / kuota habis / jaringan gagal):
     Google TTS Indonesia (HTTPS, cepat < 0.5 dtk)

   Cara jalankan di Termux:
     GEMINI_API_KEY="AIza..." node ~/tts-server.js
   (atau tanpa API key untuk mode fallback google-id saja):
     node ~/tts-server.js
   ========================================================= */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const http = require('http');
const https = require('https');
const { URL } = require('url');

const PORT = Number(process.env.TTS_PORT || 8081);
const HOST = process.env.TTS_HOST || '127.0.0.1';
const GEMINI_API_KEY = String(process.env.GEMINI_API_KEY || '').trim();
const GEMINI_VOICE = String(process.env.GEMINI_VOICE || 'Zephyr').trim() || 'Zephyr';
const GEMINI_MODEL = String(process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts').trim();
const GEMINI_TTS_STYLE = String(process.env.GEMINI_TTS_STYLE || 'Bacakan santai, enjoy, akrab, ramah, sedikit ceria dan natural seperti host live Honda Bandung yang lagi ngobrol santuy bareng temen, tanpa kaku:').trim();
const MAX_TEXT_LEN = 320;
const MAX_CACHE_ITEMS = 80;

const TTS_MODE = String(process.env.TTS_MODE || '').trim().toLowerCase();
const GEMINI_COOLDOWN_MS = 30000; // 3 menit backoff untuk error jaringan/timeout
const GEMINI_QUOTA_COOLDOWN_MS = 1800000; // 30 menit backoff jika HTTP 429 kuota habis
const STRIP_NAMES_FOR_BANK = String(process.env.TTS_STRIP_NAMES || '1') !== '0';
let geminiCooldownUntil = 0;
const SHARED_DIR = path.join(os.homedir(), 'storage', 'shared');
const CACHE_DIR = process.env.TTS_CACHE_DIR || (fs.existsSync(SHARED_DIR)
  ? path.join(SHARED_DIR, 'HondaTTSCache')
  : path.join(os.homedir(), 'tts-cache'));
try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch (e) {}

// Normalisasi nama penonton ("Siap Kak Budi123, ...") -> "Siap Kak, ..."
// agar 1 klip studio Gemini Zephyr di HondaTTSCache bisa dipakai ulang untuk SEMUA penonton (hemat kuota & 0ms API)!
const COMMON_AFTER_KAK = new Set([
  'ya','yah','dong','nih','aja','saja','bisa','belum','udah','sudah','lagi','kalau','kalo',
  'untuk','buat','yang','yg','di','ke','dan','atau','ini','itu','ada','gak','ga','nggak','tidak',
  'bantu','cek','mau','pengen','info','promo','kredit','cash','dp','cicilan','tenor','unit','motor'
]);
function normalizeForZephyrBank(text) {
  let s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!STRIP_NAMES_FOR_BANK) return s;
  s = s.replace(
    /^((?:siap|oke|ok|halo|hai|tenang|ada dong|wah|betul|mantap|mohon maaf|maaf|boleh|cek|nuhun|hatur nuhun|sama sama|gas|sip|santuy|santai|untuk|makasih|terima kasih|selamat datang)\s+kak)\s+([^,.:;!?\s]+)(\s*[,.:;!?]|\s+)/i,
    (m, prefix, maybeName, tail) => {
      const clean = maybeName.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!clean || COMMON_AFTER_KAK.has(clean)) return m;
      return prefix + (tail.trim() ? tail : ', ');
    }
  );
  // Tangkap juga pola "Kak <nama>, " di awal kalimat tanpa kata pembuka
  s = s.replace(/^(kak)\s+([^,.:;!?\s]+)(\s*,\s*)/i, (m, kak, maybeName, comma) => {
    const clean = maybeName.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!clean || COMMON_AFTER_KAK.has(clean)) return m;
    return kak + comma;
  });
  return s;
}

const PREWARM_PHRASES = [
  'Halo Kak, selamat datang di live Daya Motor Cibiru! Komen tipe motor Honda favorit kamu ya, langsung aku hitungin santai.',
  'Wilujeng sumping Kak di live Honda Bandung! Tulis tipe motor dan tenor yang dicari di kolom komentar ya.',
  'Siap Kak, langsung kita cek simulasinya ya. Info lanjut dan pengajuan bisa klik link di bio.',
  'Boleh Kak, komen aja tipe motor dan tenornya biar langsung aku hitungin di layar.',
  'Buat yang baru gabung, silakan tulis tipe motor dan tenor yang dicari di kolom komentar ya Kak.',
  'Nuhun pisan Kak udah mampir! Kalau cocok sama angkanya langsung simpan nomor WhatsApp di bio ya.',
  'Kalau mau hitungan paling pas buat kantong, langsung chat WhatsApp di link bio ya Kak, konsultasi gratis kok.',
  'Jangan lupa follow dulu biar nggak ketinggalan promo terbaru Daya Motor Cibiru Bandung.',
  'Nanti dibantu sampai beres ya Kak, dari cek syarat sampai motor diantar ke rumah.',
  'Mangga Kak, santai aja nanya-nanya dulu. Kalau belum yakin, bisa simpan dulu nomor WhatsApp di bio.',
  'Selamat datang buat teman-teman Bandung dan sekitarnya! Mau cek DP atau cicilan, langsung ketik aja di komen.',
  'Lagi santai nih Kak? Yuk cek dulu estimasi cicilan motor Honda impian kamu biar makin kebayang.',
  'Komen aja santai Kak, mau tanya matic, sport, atau bebek semua kita cek langsung di layar.',
  'Kalau angkanya kelewat cepat, komen lagi aja ya Kak biar aku ulangin pelan-pelan.',
  'Terima kasih yang sudah tap-tap layar dan bantu ramaikan live hari ini, semoga berkah buat kita semua.',
  'Ada dong Kak, untuk New BeAT semua varian lagi jalan promo resmi DP ringan dan potongan cicilan. Tipe lain belum termasuk diskon ya.',
  'Siap Kak, promo kredit New BeAT aktif di layar. DP promo mulai 500 ribu, tenor 35 bulan dapet potongan 75 ribu per bulan.',
  'Untuk New BeAT tenor 29 dan 23 bulan ada potongan tenor satu bulan ya Kak. Langsung cek angkanya di layar.',
  'New BeAT CBS DP promonya mulai 500 ribu aja Kak, cicilannya ringan buat harian atau kerja.',
  'New BeAT CBS ISS Deluxe dan Smartkey lagi ada promo potongan DP resmi juga Kak, langsung cek angkanya di layar.',
  'New BeAT Street cocok buat yang suka gaya sporty, promo DP ringan dan potongan angsuran udah aktif ya Kak.',
  'Khusus pembelian cash New BeAT juga ada potongan resmi 900 ribu Kak, info lanjut klik WhatsApp di bio.',
  'Tipe selain New BeAT sementara belum termasuk diskon ya Kak, buat cek promo terbaru bisa langsung tanya ke WhatsApp di bio.',
  'Kalau mau nego di luar promo atau tipe yang berlaku, langsung chat WhatsApp di link bio ya Kak, biar dibantu hitungin paling pas.',
  'Promo New BeAT ini berlaku untuk empat varian, yaitu CBS, Deluxe, Deluxe Smartkey, dan BeAT Street.',
  'Kalau ambil New BeAT tenor 35 bulan, lumayan banget Kak ada potongan cicilan 75 ribu setiap bulan.',
  'Tenor 29 bulan untuk New BeAT otomatis kepotong jadi 28 bulan ya Kak, jadi makin cepat lunas.',
  'Tenor 23 bulan untuk New BeAT otomatis kepotong jadi 22 bulan ya Kak, hemat satu kali angsuran.',
  'Untuk New BeAT tenor 17 dan 11 bulan tetap dapet subsidi DP 500 ribu ya Kak, cek angkanya langsung di layar.',
  'Mumpung promo New BeAT lagi jalan, langsung amankan unitnya lewat WhatsApp di link bio ya Kak.',
  'Buat pembelian BeAT cash di bawah harga OTR, potongan resminya 900 ribu udah langsung kelihatan di layar.',
  'Kalau cari promo paling ringan di dealer sekarang, jawabannya New BeAT ya Kak, sudah resmi aktif.',
  'Ingat ya Kak, kalau di luar empat varian New BeAT, harga di layar belum termasuk potongan diskon.',
  'Untuk area kita melayani Bandung Raya saja ya Kak. Kalau KTP luar Bandung tapi masih Jawa Barat dan kerja di Bandung bisa, ada biaya pelwil. Luar Jawa Barat belum bisa.',
  'KTP Bandung Raya aman banget Kak, free ongkir langsung antar ke rumah dari Daya Motor Cibiru.',
  'Kalau KTP luar Bandung tapi masih Jawa Barat dan domisili kerja di Bandung tetap bisa proses Kak, nanti ada penyesuaian biaya pelwil.',
  'Mohon maaf Kak, untuk KTP luar Jawa Barat sementara belum bisa kami proses ya.',
  'Lokasi kita di Daya Motor Cibiru Bandung Timur Kak. Free ongkir area Bandung Raya.',
  'Pengiriman motor ke rumah area Bandung Raya gratis ongkir ya Kak, aman langsung dari dealer resmi.',
  'Buat warga Kota Bandung, Kabupaten Bandung, Bandung Barat, dan Cimahi, semua masuk area layanan kami ya Kak.',
  'KTP Garut, Tasik, Sumedang, Subang, atau daerah Jawa Barat lain tetap bisa kalau kerjanya di Bandung, tinggal info lewat WhatsApp ya.',
  'Kalau mau minta shareloc dealer Daya Motor Cibiru, langsung klik WhatsApp di link bio ya Kak.',
  'Untuk daerah Jatinangor, Rancaekek, Cileunyi, dan Ujungberung dekat banget dari dealer kita Kak.',
  'Kalau rumah Kakak di area Bandung Raya, unitnya diantar pakai mobil dealer langsung ke depan rumah tanpa biaya tambahan.',
  'Untuk biaya pelwil KTP luar Bandung tapi masih Jawa Barat, nominal pastinya nanti kita jelasin transparan di WhatsApp ya Kak.',
  'Tenang Kak, nggak ribet kok! Cukup siapin KTP dan KK, nanti dibantu proses sampai ACC lewat WhatsApp di bio.',
  'Untuk pengajuan kredit cukup KTP suami istri atau KTP dan KK kalau belum menikah ya Kak.',
  'Kalau belum yakin soal riwayat kredit atau SLIK, nanti bisa kita bantu cek dulu secara privat lewat WhatsApp di bio.',
  'Proses persetujuan normalnya cepat Kak, sekitar satu sampai dua hari kerja kalau data lengkap.',
  'Kalau mau pengajuan atau izin kirim persyaratan, langsung klik link WhatsApp di bio aja ya Kak.',
  'Data Kakak aman ya, pengiriman foto KTP dan KK cukup lewat WhatsApp resmi yang ada di link bio.',
  'Kalau masih single atau belum menikah, biasanya pakai KTP pemohon, KK, dan data penjamin orang tua.',
  'Untuk pasangan yang sudah menikah, siapkan KTP suami, KTP istri, dan kartu keluarga ya Kak.',
  'Buat karyawan atau pekerja swasta, nanti tinggal lengkapi slip gaji atau bukti kerja kalau diminta leasing.',
  'Kalau Kakak punya usaha sendiri, tetap bisa proses ya Kak, nanti tim survei bantu sesuaikan datanya.',
  'Yang lagi ngontrak atau kost di Bandung tetap bisa konsultasi dulu lewat WhatsApp di bio biar dicek peluang ACC-nya.',
  'Untuk usia pengajuan kredit minimal 21 tahun atau sudah menikah sesuai ketentuan leasing ya Kak.',
  'Kalau ada kendala tunggakan lama atau riwayat kurang bagus, cerita jujur aja lewat WhatsApp biar dicarikan solusi.',
  'Boleh banget izin ke WhatsApp Kak, klik langsung link di bio atau catat nomor yang tampil di layar.',
  'Nggak perlu datang ke dealer dulu kok Kak, pengajuan awal bisa beres dari rumah lewat WhatsApp.',
  'Pembayaran DP cukup dilakukan saat motor sudah ACC dan siap dikirim ke rumah ya Kak, aman tanpa transfer sembarangan.',
  'Hati-hati penipuan ya Kak, semua komunikasi dan pengajuan resmi hanya lewat nomor WhatsApp di layar dan bio.',
  'Kalau sudah ACC, kita atur jadwal kirim unitnya sesuai waktu luang Kakak di rumah.',
  'Santai Kak, DP 15 persen dari OTR itu normal banget. Khusus New BeAT lagi ada promo DP ringan mulai 500 ribu, cek langsung di layar ya.',
  'Kalau punya budget DP atau cicilan tertentu, komen aja nominalnya atau chat WhatsApp di bio biar disesuaikan.',
  'Mau cash atau kredit sama enaknya Kak. Kalau mau hitungan pas atau pengajuan, klik link WhatsApp di bio ya.',
  'Makin besar DP yang dibayar, cicilan bulanannya otomatis makin ringan ya Kak.',
  'Tenor paling pendek 11 bulan, paling panjang 35 bulan Kak, bisa disesuaikan sama rencana keuangan.',
  'Kalau dihitung per hari, cicilan New BeAT itu ringan banget Kak, mirip uang jajan kopi harian aja.',
  'Buat yang pengen cicilan di bawah satu juta per bulan, coba cek New BeAT atau Genio dulu ya Kak.',
  'Kalau budget DP masih terbatas, kita bisa cari opsi tenor paling panjang dulu biar cicilan bulanannya enteng.',
  'Pembelian cash prosesnya cepat Kak, kalau unitnya ready bisa langsung diatur pengiriman ke rumah.',
  'Kalau mau bandingin dua tipe motor sekaligus, komen aja kedua namanya biar kita cek satu per satu.',
  'Angka di layar masih estimasi awal sesuai sistem ya Kak, untuk hitungan final bisa konfirmasi ke WhatsApp di bio.',
  'Tenor 23 atau 29 bulan enak buat yang nggak mau terlalu lama tapi angsurannya masih cukup santai.',
  'Kalau mau ambil tenor 11 bulan biar cepat lunas, langsung tulis nama motor dan angka 11 di komen ya Kak.',
  'Untuk DP minimal reguler rata-rata 15 persen dari harga OTR ya Kak, kecuali unit yang lagi ada promo resmi.',
  'Kalau punya budget cicilan sekitar satu juta sampai satu setengah juta, pilihan terbaik ada di Scoopy, Vario 125, atau Vario 160.',
  'Kalau mau simulasi DP sesuai nominal di dompet, tulis aja contohnya Vario 160 DP 4 juta tenor 35.',
  'Nego harga atau diskon di luar promo langsung kita bahas santai di WhatsApp bio ya Kak, biar hemat waktu.',
  'Intinya jangan dipaksakan Kak, pilih DP dan tenor yang bikin tidur tetap nyenyak setiap bulan.',
  'Bonus kelengkapan standar dealer ada helm, jaket, dudukan plat, dan toolkit ya Kak.',
  'Untuk unit inden, konsumen cukup PO atau inden dulu lalu tunggu sampai unit datang ya Kak. Update stok bisa cek WhatsApp di bio.',
  'Sabar ya Kak, kalau sudah PO atau inden tinggal tunggu aja sampai unitnya datang dari pabrik, nanti langsung dikabari.',
  'Untuk STNK, plat nomor, dan BPKB semuanya resmi diurus dealer sesuai prosedur ya Kak.',
  'Pembelian unit baru tetap dapet garansi resmi Honda dan servis gratis sesuai buku servis di AHASS ya Kak.',
  'Untuk tukar tambah bisa banget Kak, tinggal kirim foto motor lamanya lewat WhatsApp di link bio buat taksiran cepat.',
  'Untuk motor baru, STNK dan plat nomor diurus dulu sesuai estimasi waktu Samsat Bandung ya Kak.',
  'Kalau pembelian kredit, BPKB aman tersimpan di pihak leasing sampai angsuran lunas sesuai akad.',
  'Kalau pembelian cash, BPKB nanti bisa diambil langsung di dealer setelah dokumennya selesai terbit.',
  'Garansi mesin, kelistrikan, dan rangka resmi Honda berlaku di seluruh bengkel resmi AHASS ya Kak.',
  'Service gratis sesuai jadwal KPB di aplikasi atau buku servis jangan sampai kelewat ya Kak biar garansi tetap aktif.',
  'Buat yang mau tukar tambah, motor lama bisa sekalian dihitung jadi tambahan DP motor baru lho Kak.',
  'Status unit ready atau inden kelihatan di badge atas kartu cicilan ya Kak, jelas dan transparan.',
  'Kalau warna incaran lagi inden, bisa pilih warna ready biar lebih cepat jalan atau tetap PO tunggu warna favorit.',
  'Semua unit yang keluar dari Daya Motor Cibiru pasti dicek kondisi dan kelengkapannya sebelum diantar ke rumah.',
  'Siap Kak, buat Vario 160 dan Stylo 160 langsung cek cicilan dan DP-nya di layar ya. Info promo terbaru lewat WhatsApp di bio.',
  'Vario 125 ini favorit buat harian Kak, irit dan bagasi luas. Komen tenornya biar langsung keluar angkanya.',
  'Stylo 160 tampilannya retro modern pisan Kak, cocok banget buat gaya di Bandung. Cek simulasi di layar ya.',
  'PCX 160 nyaman banget buat touring atau harian Kak, ada varian CBS, ABS, sampai Roadsync.',
  'ADV 160 gagah buat jalanan Bandung naik turun Kak, langsung cek tenor 11 sampai 35 bulan di layar.',
  'Scoopy stylenya klasik dan imut Kak, irit banget buat dalam kota. Tanya warna ready lewat WhatsApp di bio ya.',
  'Genio enteng dan gesit banget buat selap-selip di kota Bandung Kak, cicilannya juga bersahabat.',
  'Vario 160 cocok buat yang butuh tenaga responsif tapi tetap nyaman buat dipakai kerja setiap hari.',
  'Vario 160 ada pilihan CBS dan ABS, kalau sering lewat jalanan ramai atau basah varian ABS lebih mantap.',
  'Stylo 160 CBS dan ABS sama-sama ganteng Kak, tinggal sesuaikan budget dan selera warna aja.',
  'PCX 160 Roadsync fiturnya paling lengkap Kak, sudah bisa konek ke smartphone buat navigasi dan notifikasi.',
  'ADV 160 suspensinya empuk dan ground clearance tinggi, aman buat jalanan berlubang atau perjalanan jauh.',
  'Scoopy sekarang tampil makin modern dengan lampu cantik dan fitur kekinian, cocok buat harian anak muda atau kerja.',
  'New BeAT bobotnya ringan banget Kak, gampang diparkir dan bensinnya terkenal super irit buat keliling Bandung.',
  'BeAT Deluxe Smartkey sudah pakai kunci remot tanpa anak kunci, jadi makin praktis dan aman dari maling.',
  'BeAT Street stangnya lebar dan tampilannya gagah, banyak disukai buat harian maupun ojek online.',
  'Buat tinggi badan yang nggak terlalu tinggi, Genio, BeAT, atau Scoopy paling nyaman dan mudah napak.',
  'Kalau cari matic besar buat boncengan nyaman tiap hari, PCX 160 dan ADV 160 paling pas banget Kak.',
  'Buat yang cari motor sport atau bebek kayak CBR 150R, CB 150R, Sonic, Supra, Verza, atau Revo, langsung cek di layar ya Kak.',
  'Untuk motor listrik atau unit premium, stok dan promo terbarunya bisa langsung tanya ke WhatsApp di link bio ya Kak.',
  'CBR 150R tampilannya racing banget Kak, cocok buat yang hobi motor sport fairing buat harian atau weekend.',
  'CB 150R Streetfire posisinya tegak dan nyaman buat dalam kota maupun turing ringan.',
  'Sonic 150R gesit banget buat anak muda yang suka motor ringan dan kencang.',
  'Supra X 125 terkenal bandel dan irit banget Kak, awet dipakai kerja bertahun-tahun.',
  'Supra GTR 150 tenaganya mantap buat perjalanan jauh atau jalanan menanjak.',
  'CB 150 Verza cocok buat motor kerja atau usaha Kak, perawatannya simpel dan bensinnya super irit.',
  'Revo cocok buat kebutuhan operasional harian yang irit dan tahan banting.',
  'CRF 150L gagah banget buat main tanah atau jalanan ekstrem di daerah pegunungan sekitar Bandung.',
  'Honda ICON e dan CUV e sekarang sudah ada di lini motor listrik Honda Kak, info stok dan promo cek WhatsApp di bio.',
  'Untuk semua unit sport dan bebek, info warna ready dan simulasi lengkap bisa langsung chat WhatsApp di link bio ya Kak.',
  'Waduh beda kamar nih Kak! Di sini khusus motor Honda baru aja ya.',
  'Unit itu lagi nggak ready Kak, kita fokus ke unit Honda reguler yang ada di layar aja ya.',
  'Tipe itu udah stop produksi Kak. Kita jual unit Honda baru aja, atau bisa tukar tambah ke unit baru lewat WhatsApp di bio.',
  'Kalau cari motor bekas atau unit lawas, sementara kita nggak jual Kak, fokus unit baru Honda aja.',
  'Wkwk salah showroom nih Kak, di sini jualan motor Honda baru bukan mobil atau handphone.',
  'Maaf Kak, buat moge atau CBU gede sementara nggak ready di sini, kita fokus matic dan sport reguler di layar.',
  'Kalau mau pindah ke tim Honda, langsung aja cek BeAT, Scoopy, Vario, atau PCX di layar ya Kak!',
  'Unit merek sebelah memang beda kamar Kak, tapi kalau mau bandingin rasa dan efisiensi sama Honda, gas komen aja.',
  'Untuk motor lawas kayak Tiger, Supra Fit, atau Vario lama udah stop produksi Kak, paling enak tukar tambah ke model baru.',
  'Moge di atas 250 cc lagi nggak ready di dealer kita Kak, kita fokus stok harian yang siap diantar ke rumah.',
  'Wah kalau itu bukan unit jualan kita Kak, di sini khusus motor Honda roda dua keluaran terbaru.',
  'Boleh bercanda santai Kak, yang penting kalau udah siap ambil motor Honda baru langsung klik link di bio ya.',
  'Mantap pisan Kak! Kalau mau dibantu proses atau tanya unit ready, langsung gas ke WhatsApp di link bio.',
  'Gelo emang cakep pisan unitnya Kak! Langsung cek cicilannya di layar ya.',
  'Atuh hayu Kak, kalau angkanya udah masuk langsung chat WhatsApp di bio biar kebagian unit.',
  'Tenang Kak, nanya dulu nggak bayar kok. Cocok langsung gas, belum cocok juga nggak apa-apa.',
  'Oke siap Kak, terima kasih sudah ikut live hari ini! Jangan lupa simpan nomor WhatsApp di link bio ya.',
  'Sampai ketemu di live berikutnya Kak, hatur nuhun pisan!',
  'Kumaha Kak, udah cocok belum sama angkanya? Kalau mau disesuaikan lagi langsung komen aja ya.',
  'Enya bener pisan Kak, warna merah atau hitam di showroom memang kelihatan paling elegan.',
  'Santuy aja Kak, rezeki nggak ke mana. Yang penting tau dulu angkanya biar enak nabung dan rencana.',
  'Doa terbaik buat semua penonton live hari ini, semoga dilancarkan rezekinya dan segera bawa pulang motor impian.',
  'Jangan lupa simpan dulu nomor WhatsApp Daya Motor Cibiru, siapa tau minggu depan atau bulan depan butuh.',
  'Sekian dulu info dari live kali ini ya Kak, tetap hati-hati di jalan dan selamat beraktivitas.'
];

function diskCachePath(text) {
  const norm = normalizeForZephyrBank(text).toLowerCase().replace(/\s+/g, ' ').trim();
  const h = crypto.createHash('sha1').update(GEMINI_VOICE + '::' + GEMINI_TTS_STYLE + '::' + norm).digest('hex').slice(0, 20);
  return path.join(CACHE_DIR, 'zephyr_' + h + '.wav');
}
function countDiskCache() {
  try { return fs.readdirSync(CACHE_DIR).filter((n) => n.endsWith('.wav')).length; } catch (e) { return 0; }
}
const audioCache = new Map();
const keepAliveAgent = new https.Agent({ keepAlive: true, maxSockets: 4 });

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Expose-Headers', 'X-TTS-Engine');
  res.setHeader('Cache-Control', 'no-store');
}

function cacheSet(key, val) {
  if (audioCache.has(key)) audioCache.delete(key);
  audioCache.set(key, val);
  if (audioCache.size > MAX_CACHE_ITEMS) {
    const oldest = audioCache.keys().next().value;
    audioCache.delete(oldest);
  }
}

// Bungkus raw PCM 16-bit mono 24kHz dari Gemini TTS menjadi file WAV valid (tanpa ffmpeg)
function pcmToWav(pcmBuf, sampleRate, channels, bitsPerSample) {
  const sr = sampleRate || 24000;
  const ch = channels || 1;
  const bps = bitsPerSample || 16;
  const byteRate = sr * ch * (bps / 8);
  const blockAlign = ch * (bps / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(ch, 22);
  header.writeUInt32LE(sr, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bps, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

function synthesizeGeminiZephyr(text) {
  if (!GEMINI_API_KEY) return Promise.reject(new Error('GEMINI_API_KEY belum diset'));

  const payload = JSON.stringify({
    contents: [
      {
        parts: [
          {
            text: GEMINI_TTS_STYLE + '\n' + text
          }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: GEMINI_VOICE
          }
        }
      }
    }
  });

  const path = '/v1beta/models/' + encodeURIComponent(GEMINI_MODEL) + ':generateContent?key=' + encodeURIComponent(GEMINI_API_KEY);
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      port: 443,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (r) => {
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        if (r.statusCode !== 200) {
          reject(new Error('Gemini HTTP ' + r.statusCode + ': ' + raw.slice(0, 140)));
          return;
        }
        try {
          const json = JSON.parse(raw);
          const part = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0];
          const inline = part && part.inlineData;
          if (!inline || !inline.data) throw new Error('Audio inlineData kosong');
          const mime = String(inline.mimeType || '').toLowerCase();
          const bin = Buffer.from(inline.data, 'base64');
          if (mime.includes('wav') || mime.includes('mpeg') || mime.includes('mp3')) {
            resolve({ buf: bin, contentType: mime.includes('wav') ? 'audio/wav' : 'audio/mpeg', engine: 'gemini:' + GEMINI_VOICE });
            return;
          }
          const rateMatch = mime.match(/rate=(\d+)/);
          const rate = rateMatch ? Number(rateMatch[1]) : 24000;
          const wav = pcmToWav(bin, rate, 1, 16);
          resolve({ buf: wav, contentType: 'audio/wav', engine: 'gemini:' + GEMINI_VOICE });
        } catch (err) {
          reject(err);
        }
      });
      r.on('error', reject);
    });
    req.setTimeout(6500, () => { req.destroy(new Error('Gemini TTS timeout')); });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function splitChunks(text, maxLen) {
  const out = [];
  let rest = String(text || '').trim();
  while (rest.length > maxLen) {
    let cut = rest.lastIndexOf(',', maxLen);
    if (cut < 40) cut = rest.lastIndexOf(' ', maxLen);
    if (cut < 40) cut = maxLen;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).replace(/^[,.\s]+/, '').trim();
  }
  if (rest) out.push(rest);
  return out;
}

function fetchGoogleTtsChunk(chunk) {
  const url = 'https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=' + encodeURIComponent(chunk);
  return new Promise((resolve, reject) => {
    const req = https.get(url, { agent: keepAliveAgent, headers: { 'User-Agent': 'Mozilla/5.0' } }, (r) => {
      if (r.statusCode !== 200) {
        r.resume();
        reject(new Error('Google TTS HTTP ' + r.statusCode));
        return;
      }
      const chunks = [];
      r.on('data', (c) => chunks.push(c));
      r.on('end', () => resolve(Buffer.concat(chunks)));
      r.on('error', reject);
    });
    req.setTimeout(4000, () => { req.destroy(new Error('Google TTS timeout')); });
    req.on('error', reject);
  });
}

async function synthesizeGoogle(text) {
  const parts = splitChunks(text, 180);
  const bufs = [];
  for (const p of parts) bufs.push(await fetchGoogleTtsChunk(p));
  const buf = Buffer.concat(bufs);
  if (!buf.length) throw new Error('Google TTS audio kosong');
  return { buf, contentType: 'audio/mpeg', engine: 'google-id' };
}

async function synthesizeAudio(text, opts) {
  const forceGoogle = !!(opts && opts.forceGoogle);
  const bankText = normalizeForZephyrBank(text);
  const fKey = 'google::' + bankText;
  if (forceGoogle) {
    if (audioCache.has(fKey)) {
      const hit = audioCache.get(fKey);
      return { buf: hit.buf, contentType: hit.contentType, engine: 'cache:google-id' };
    }
    const fb = await synthesizeGoogle(text);
    cacheSet(fKey, fb);
    return fb;
  }
  // 1. Cek bank suara Zephyr permanen di penyimpanan HP (0 kuota API, tetap jalan offline)
  const wavFile = diskCachePath(bankText);
  try {
    if (fs.existsSync(wavFile)) {
      const buf = fs.readFileSync(wavFile);
      if (buf.length > 44) {
        return { buf, contentType: 'audio/wav', engine: 'gemini-bank:' + GEMINI_VOICE };
      }
    }
  } catch (e) {}

  // 2. Cek RAM cache (cek Gemini lalu Google-ID agar fallback juga instan <5ms)
  const gKey = GEMINI_VOICE + '::' + bankText;
  if (audioCache.has(gKey)) {
    const hit = audioCache.get(gKey);
    return { buf: hit.buf, contentType: hit.contentType, engine: 'cache:' + hit.engine };
  }

  const useGemini = GEMINI_API_KEY && TTS_MODE !== 'google' && Date.now() >= geminiCooldownUntil;
  if (useGemini) {
    try {
      const out = await synthesizeGeminiZephyr(bankText);
      geminiCooldownUntil = 0;
      if (out && out.contentType === 'audio/wav' && out.buf && out.buf.length > 44) {
        try { fs.writeFileSync(wavFile, out.buf); } catch (e) {}
      }
      cacheSet(gKey, out);
      return out;
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      const isQuota = /429|quota|resource_exhausted/i.test(msg);
      const waitMs = isQuota ? GEMINI_QUOTA_COOLDOWN_MS : GEMINI_COOLDOWN_MS;
      geminiCooldownUntil = Date.now() + waitMs;
      console.warn('[TTS] Gemini gagal (' + (isQuota ? 'kuota 429' : 'error') + '), jeda ' + Math.round(waitMs / 60000) + ' menit & pakai google-id cepat...');
    }
  }

  if (audioCache.has(fKey)) {
    const hit = audioCache.get(fKey);
    return { buf: hit.buf, contentType: hit.contentType, engine: 'cache:google-id' };
  }

  const fb = await synthesizeGoogle(text);
  cacheSet(fKey, fb);
  return fb;
}

async function runPrewarm() {
  if (!GEMINI_API_KEY) {
    console.error('[WARM] GEMINI_API_KEY belum diset. Jalankan: GEMINI_API_KEY="..." node ~/tts-server.js --warm');
    process.exit(1);
  }
  console.log('[WARM] Memulai isi bank suara Zephyr (' + PREWARM_PHRASES.length + ' kalimat inti) -> ' + CACHE_DIR);
  let created = 0, skipped = 0;
  for (let i = 0; i < PREWARM_PHRASES.length; i++) {
    const phrase = PREWARM_PHRASES[i];
    const wavFile = diskCachePath(phrase);
    if (fs.existsSync(wavFile) && fs.statSync(wavFile).size > 44) {
      skipped++;
      console.log('[WARM] (' + (i + 1) + '/' + PREWARM_PHRASES.length + ') Sudah ada, lewati.');
      continue;
    }
    try {
      const out = await synthesizeGeminiZephyr(phrase);
      if (out && out.contentType === 'audio/wav' && out.buf && out.buf.length > 44) {
        fs.writeFileSync(wavFile, out.buf);
        created++;
        console.log('[WARM] (' + (i + 1) + '/' + PREWARM_PHRASES.length + ') Tersimpan (' + out.buf.length + 'B): ' + phrase.slice(0, 48));
      }
      // Jeda aman 7 detik agar tidak memicu limit per-menit (RPM)
      if (i < PREWARM_PHRASES.length - 1) await new Promise((r) => setTimeout(r, 7000));
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      console.error('[WARM] Berhenti di #' + (i + 1) + ': ' + msg);
      if (/429|quota|resource_exhausted/i.test(msg)) {
        console.error('[WARM] Kuota Gemini habis. Lanjutkan nanti setelah reset harian — file yang sudah tersimpan tetap aman.');
      }
      break;
    }
  }
  console.log('[WARM] Selesai. Baru: ' + created + ', Sudah ada: ' + skipped + ', Total bank: ' + countDiskCache() + ' file.');
  process.exit(0);
}

const server = http.createServer(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  let parsed;
  try {
    parsed = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'URL tidak valid' }));
    return;
  }

  if (parsed.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      ok: true,
      mode: (GEMINI_API_KEY && TTS_MODE !== 'google' && Date.now() >= geminiCooldownUntil) ? ('gemini:' + GEMINI_VOICE) : 'google-id',
      fallback: 'google-id',
      geminiReady: !!(GEMINI_API_KEY && TTS_MODE !== 'google' && Date.now() >= geminiCooldownUntil),
      cooldownSecLeft: Math.max(0, Math.ceil((geminiCooldownUntil - Date.now()) / 1000)),
      cached: audioCache.size,
      diskCached: countDiskCache(),
      cacheDir: CACHE_DIR
    }));
    return;
  }

  if (parsed.pathname !== '/tts') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Gunakan endpoint /tts?text=...' }));
    return;
  }

  const text = String(parsed.searchParams.get('text') || '').trim().slice(0, MAX_TEXT_LEN);
  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Parameter text kosong' }));
    return;
  }

  const reqEngine = String(parsed.searchParams.get('engine') || '').toLowerCase();
  const reqSrc = String(parsed.searchParams.get('src') || '').toLowerCase();
  const forceGoogle = reqEngine === 'google' || (reqSrc === 'kanggas' && reqEngine !== 'gemini');
  try {
    const out = await synthesizeAudio(text, { forceGoogle });
    res.writeHead(200, {
      'Content-Type': String(out.contentType || 'audio/mpeg').split(',')[0].trim(),
      'Content-Length': out.buf.length,
      'X-TTS-Engine': out.engine
    });
    res.end(out.buf);
    console.log(`[TTS] OK (${out.buf.length}B, ${out.engine}): ${text.slice(0, 64)}`);
  } catch (err) {
    console.error('[TTS] GAGAL:', err && err.message ? err.message : err);
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: String((err && err.message) || err) }));
  }
});

if (process.argv.includes('--warm')) {
  runPrewarm();
} else server.listen(PORT, HOST, () => {
  const mode = GEMINI_API_KEY ? ('Gemini ' + GEMINI_VOICE + ' + fallback Google ID') : 'Google ID (set GEMINI_API_KEY untuk suara Zephyr)';
  console.log(`Honda TTS Server v5.2 (v4 Bank-Reuse | KangGas=Google-ID | Gemini 6.5s / Google 4s) aktif di http://${HOST}:${PORT}/tts [${mode}] | Cache: ${CACHE_DIR} (${countDiskCache()} file)`);
});
