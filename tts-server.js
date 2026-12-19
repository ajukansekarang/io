/* =========================================================
   tts-server.js — Server TTS Neural Lokal (Gratis, Tanpa API Key)
   Port: http://127.0.0.1:8081 (terpisah dari WebSocket TikTok 8080)
   Voice default: id-ID-GadisNeural (alternatif: id-ID-ArdiNeural)

   Cara jalankan (di Termux / PC):
     1. npm install msedge-tts
     2. node tts-server.js
   Opsional ganti suara / port:
     TTS_VOICE=id-ID-ArdiNeural TTS_PORT=8081 node tts-server.js
   ========================================================= */
'use strict';

const http = require('http');
const { URL } = require('url');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const PORT = Number(process.env.TTS_PORT || 8081);
const HOST = process.env.TTS_HOST || '127.0.0.1';
const DEFAULT_VOICE = process.env.TTS_VOICE || 'id-ID-GadisNeural';
const MAX_TEXT_LEN = 320;
const MAX_CACHE_ITEMS = 60;

const audioCache = new Map();

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  // Izinkan halaman HTTPS (GitHub Pages) mengakses localhost HTTP di Chrome/Brave
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cache-Control', 'no-store');
}

function cacheSet(key, buf) {
  if (audioCache.has(key)) audioCache.delete(key);
  audioCache.set(key, buf);
  if (audioCache.size > MAX_CACHE_ITEMS) {
    const oldest = audioCache.keys().next().value;
    audioCache.delete(oldest);
  }
}

async function synthesizeMp3(text, voice) {
  const key = voice + '::' + text;
  if (audioCache.has(key)) return audioCache.get(key);

  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(text);

  const chunks = [];
  await new Promise((resolve, reject) => {
    audioStream.on('data', (chunk) => chunks.push(chunk));
    audioStream.on('end', resolve);
    audioStream.on('error', reject);
  });
  const buf = Buffer.concat(chunks);
  if (!buf.length) throw new Error('Audio stream kosong');
  cacheSet(key, buf);
  return buf;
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
    res.end(JSON.stringify({ ok: true, voice: DEFAULT_VOICE, cached: audioCache.size }));
    return;
  }

  if (parsed.pathname !== '/tts') {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Gunakan endpoint /tts?text=...' }));
    return;
  }

  const text = String(parsed.searchParams.get('text') || '').trim().slice(0, MAX_TEXT_LEN);
  const voice = String(parsed.searchParams.get('voice') || DEFAULT_VOICE).trim() || DEFAULT_VOICE;
  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Parameter text kosong' }));
    return;
  }

  try {
    const mp3 = await synthesizeMp3(text, voice);
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Content-Length': mp3.length
    });
    res.end(mp3);
    console.log(`[TTS] OK (${mp3.length}B) ${voice}: ${text.slice(0, 64)}`);
  } catch (err) {
    console.error('[TTS] GAGAL:', err && err.message ? err.message : err);
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: String((err && err.message) || err) }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Honda Neural TTS Server aktif di http://${HOST}:${PORT}/tts (voice: ${DEFAULT_VOICE})`);
});
