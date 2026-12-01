// Render từng khung hình từ index.html bằng Chrome đã cài trên máy (không phụ thuộc thời gian thật).
//   node tools/render.mjs stills 12 85.5 163      → out/stills/t-012.00.png …
//   node tools/render.mjs video [from] [to] [fps]  → out/picture.mp4 (mặc định 0 → 180 s, 60 fps)
// Luôn ghi danh sách hiệu ứng âm thanh mà các cảnh đăng ký ra audio/sfx.json.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FFMPEG = process.env.FFMPEG || 'C:/Users/PC/miniconda3/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe';
const [mode = 'video', ...args] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('pageerror:', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href, { waitUntil: 'load' });
await page.evaluate(() => window.ready);
writeFileSync(path.join(ROOT, 'audio', 'sfx.json'), JSON.stringify(await page.evaluate(() => window.SFX), null, 0));

if (mode === 'stills') {
  const dir = path.join(ROOT, 'out', 'stills'); mkdirSync(dir, { recursive: true });
  for (const t of args.map(Number).sort((a, b) => a - b)) {
    await page.evaluate((x) => window.renderAt(x), t);
    await page.screenshot({ path: path.join(dir, `t-${t.toFixed(2).padStart(6, '0')}.png`) });
  }
  console.log('stills:', args.join(' '));
} else {
  const from = Number(args[0] ?? 0), to = Number(args[1] ?? 180), fps = Number(args[2] ?? 60);
  const out = path.join(ROOT, 'out', 'picture.mp4'); mkdirSync(path.dirname(out), { recursive: true });
  const n = Math.round((to - from) * fps);
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-vf', 'scale=out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-color_range', 'tv', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    await page.evaluate((x) => window.renderAt(x), from + i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 600 === 0) console.log(`${i}/${n} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  console.log('xong', out, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();
