import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FFMPEG = 'C:\\Users\\user\\.gemini\\antigravity\\brain\\5f9cd6ae-05b0-480f-9deb-0224ea8939c8\\scratch\\node_modules\\ffmpeg-static\\ffmpeg.exe';
const HTML_URL = 'file:///D:/wattguard/videos/full-explainer.html';
const AUDIO_WAV = 'D:\\wattguard\\videos\\audio\\narration-neural.mp3';
const OUT_MP4 = 'D:\\wattguard\\videos\\wattguard-full-explainer.mp4';
const FPS = 15;
const DURATION = 81.0;
const TOTAL_FRAMES = Math.ceil(FPS * DURATION);
const PORT = 9235;

async function waitForWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      const tabs = await res.json();
      const page = tabs.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

async function main() {
  const userDataDir = path.join('D:\\wattguard\\videos\\.chrome-exp');
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--allow-file-access-from-files',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1920,1080',
      HTML_URL,
    ],
    { stdio: 'ignore' }
  );

  const ffmpeg = spawn(
    FFMPEG,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', String(FPS),
      '-i', '-',
      '-i', AUDIO_WAV,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-preset', 'fast',
      '-crf', '20',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (d) => { ffmpegErr += d.toString(); });

  try {
    const wsUrl = await waitForWsUrl();
    const ws = new WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const data = JSON.parse(ev.data);
      if (data.id && pending.has(data.id)) {
        pending.get(data.id)(data.result);
        pending.delete(data.id);
      }
    };

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const id = msgId++;
        pending.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send('Runtime.evaluate', { expression: 'window.imagesReady', awaitPromise: true });

    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = (f / FPS).toFixed(4);
      const evalRes = await send('Runtime.evaluate', {
        expression: `(() => { window.renderAtTime(${t}); return document.getElementById('stage').toDataURL('image/jpeg', 0.88).slice(23); })()`,
        returnByValue: true,
      });
      const b64 = evalRes?.result?.value;
      if (!b64) throw new Error(`Missing frame at ${f}`);
      const buf = Buffer.from(b64, 'base64');
      if (!ffmpeg.stdin.write(buf)) {
        await new Promise((r) => ffmpeg.stdin.once('drain', r));
      }
    }

    ws.close();
    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) =>
        code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${ffmpegErr.slice(-300)}`))
      );
    });

    const sizeMb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
    console.log(`Rendered ${OUT_MP4} (${TOTAL_FRAMES} frames, ${DURATION}s, ${sizeMb} MB)`);
  } finally {
    chrome.kill();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
