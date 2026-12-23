/* =========================================================
   tts-server.js v3 — Server TTS Lokal (Gemini Zephyr + Fallback Google ID)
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
const GEMINI_COOLDOWN_MS = 180000; // 3 menit backoff jika Gemini gagal/timeout
let geminiCooldownUntil = 0;
const SHARED_DIR = path.join(os.homedir(), 'storage', 'shared');
const CACHE_DIR = process.env.TTS_CACHE_DIR || (fs.existsSync(SHARED_DIR)
  ? path.join(SHARED_DIR, 'HondaTTSCache')
  : path.join(os.homedir(), 'tts-cache'));
try { fs.mkdirSync(CACHE_DIR, { recursive: true }); } catch (e) {}

function diskCachePath(text) {
  const norm = String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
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
    req.setTimeout(3800, () => { req.destroy(new Error('Gemini TTS timeout')); });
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

async function synthesizeAudio(text) {
  // 1. Cek bank suara Zephyr permanen di penyimpanan HP (0 kuota API, tetap jalan offline)
  const wavFile = diskCachePath(text);
  try {
    if (fs.existsSync(wavFile)) {
      const buf = fs.readFileSync(wavFile);
      if (buf.length > 44) {
        return { buf, contentType: 'audio/wav', engine: 'gemini:' + GEMINI_VOICE };
      }
    }
  } catch (e) {}

  // 2. Cek RAM cache
  const key = (GEMINI_API_KEY ? GEMINI_VOICE : 'google') + '::' + text;
  if (audioCache.has(key)) {
    const hit = audioCache.get(key);
    return { buf: hit.buf, contentType: hit.contentType, engine: 'cache:' + hit.engine };
  }

  const useGemini = GEMINI_API_KEY && TTS_MODE !== 'google' && Date.now() >= geminiCooldownUntil;
  if (useGemini) {
    try {
      const out = await synthesizeGeminiZephyr(text);
      geminiCooldownUntil = 0;
      if (out && out.contentType === 'audio/wav' && out.buf && out.buf.length > 44) {
        try { fs.writeFileSync(wavFile, out.buf); } catch (e) {}
      }
      cacheSet(key, out);
      return out;
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      geminiCooldownUntil = Date.now() + GEMINI_COOLDOWN_MS;
      console.warn('[TTS] Gemini gagal (' + msg + '), jeda 3 menit & pakai google-id cepat...');
    }
  }

  const fb = await synthesizeGoogle(text);
  cacheSet('google::' + text, fb);
  return fb;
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

  try {
    const out = await synthesizeAudio(text);
    res.writeHead(200, {
      'Content-Type': out.contentType,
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

server.listen(PORT, HOST, () => {
  const mode = GEMINI_API_KEY ? ('Gemini ' + GEMINI_VOICE + ' + fallback Google ID') : 'Google ID (set GEMINI_API_KEY untuk suara Zephyr)';
  console.log(`Honda TTS Server v5.1 (v263 | Gemini 5.2s / Google 5.5s) aktif di http://${HOST}:${PORT}/tts [${mode}] | Cache: ${CACHE_DIR} (${countDiskCache()} file)`);
});
