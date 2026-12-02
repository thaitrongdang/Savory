// Thư viện chuyển động dùng chung: easing, cảnh, camera, điện thoại, chữ, logo SVG, nền vòng tròn, chuyển cảnh vòng cung.
const C = CFG.color, N = CFG.num, P = CFG.paths, B = CFG.BEAT;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, x) => a + (b - a) * x;
const eOut = (x) => 1 - Math.pow(1 - x, 3);
const eOut5 = (x) => 1 - Math.pow(1 - x, 5);
const eIn = (x) => x * x * x;
const eInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const eBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
/** Lò xo tắt dần (vượt nhẹ rồi về), x: 0→1 theo thời gian. */
const spring = (x, k = 7, d = 5) => (x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(k * x));
const vnd = (n) => Math.round(n).toLocaleString('de-DE') + 'đ';
const $ = (root, sel) => root.querySelector(sel);
const $$ = (root, sel) => [...root.querySelectorAll(sel)];
const beat = (n) => n * B;
let _rng = 1; const seed = (s) => { _rng = s; }; const rand = () => ((_rng = (_rng * 16807) % 2147483647) / 2147483647);

const stage = document.getElementById('stage');
const scenes = [];
/** Đăng ký một cảnh [start, end). render(t, el, T) với t = giây trong cảnh, T = giây tuyệt đối. */
function scene(id, start, end, html, render) {
  const el = document.createElement('div'); el.className = 'scene'; el.dataset.id = id; el.innerHTML = html || ''; stage.appendChild(el);
  scenes.push({ id, start, end, el, render }); return el;
}
const sfx = (time, type, gain = 1) => window.SFX.push([+time.toFixed(3), type, gain]);

// ---------- video ----------
const videos = []; const pending = [];
function vid(name) { const v = document.createElement('video'); v.src = P.proxy + name + '.mp4'; v.muted = true; v.preload = 'auto'; v.playsInline = true; videos.push(v); return v; }
function seek(v, time) {
  const target = clamp(time, 0, (v.duration || 1e9) - 0.02);
  if (Math.abs(v.currentTime - target) < 0.0005 && v.readyState >= 2) return;
  pending.push(new Promise((res) => { const done = () => { v.removeEventListener('seeked', done); res(); }; v.addEventListener('seeked', done); v.currentTime = target; }));
}

// ---------- phone (concept visualization) ----------
/** Điện thoại kiểu iPhone; size = chiều cao màn hình (px). content: HTML hoặc node. */
function phone(content, size = 930) {
  const w = Math.round(size * 1170 / 2532), bez = Math.round(size * 0.016);
  const p = document.createElement('div'); p.className = 'phone';
  p.style.cssText = `width:${w + bez * 2}px;height:${size + bez * 2}px;padding:${bez}px;border-radius:${Math.round(size * 0.075)}px`;
  p.innerHTML = `<div class="screen" style="border-radius:${Math.round(size * 0.06)}px"></div><div class="island" style="top:${Math.round(bez + size * 0.016)}px;width:${Math.round(size * 0.13)}px;height:${Math.round(size * 0.037)}px"></div>`;
  const s = p.querySelector('.screen');
  if (typeof content === 'string') s.innerHTML = content; else if (content) s.appendChild(content);
  p.dims = { w: w + bez * 2, h: size + bez * 2, sw: w, sh: size, bez };
  return p;
}
const shot = (name) => `<img src="${P.screens}${name}.png">`;
/** Màn hình đổi được giữa nhiều video/ảnh trong cùng một điện thoại. */
function multiScreen(items) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0'; items.forEach((it) => { it.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none'; d.appendChild(it); }); d.show = (i) => items.forEach((it, k) => (it.style.display = k === i ? 'block' : 'none')); return d; }
function imgEl(src) { const i = document.createElement('img'); i.src = src; return i; }

/** Phát clip ở tốc độ thật theo từng đoạn: segs = [[tCảnh, giâyTrongClip], ...]. */
function segTime(t, segs) { let s = segs[0]; for (const x of segs) if (t >= x[0]) s = x; return s[1] + (t - s[0]); }
/** Hiệu ứng cắt giữa các đoạn: màn hình loé sáng, phóng nhẹ rồi về, nhoè tan dần. */
function screenCut(phoneEl, t, cuts, dur = 0.32) {
  const sc = phoneEl.querySelector('.screen'); let k = 0;
  for (const c of cuts) if (t >= c - 0.08 && t < c + dur) k = Math.max(k, t < c ? prog(t, c - 0.08, c) : 1 - eOut(prog(t, c, c + dur)));
  sc.style.transform = k ? `scale(${1 + 0.06 * k})` : ''; sc.style.filter = k ? `blur(${k * 5}px) brightness(${1 + 0.18 * k})` : '';
}

/**
 * Đường zoom mượt cho các cú bấm: đẩy vào chậm (0,9 s) trước cú bấm, giữ, rồi lùi ra chậm (1 s).
 * Cú bấm cách nhau < 2 s thì giữ nguyên độ zoom và lia êm sang điểm kế tiếp. Trả về { z: 0..1, fx, fy }.
 */
const ZIN = 0.9, ZHOLD = 0.7, ZOUT = 1.0, ZCHAIN = 2.0;
const sine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
function zoomEnv(t, taps) {
  let z = 0, fx = 0.5, fy = 0.5, best = -1;
  for (let i = 0; i < taps.length; i++) {
    const [tt, x, y] = taps[i]; const prev = taps[i - 1], next = taps[i + 1];
    const chainedIn = prev && tt - prev[0] < ZCHAIN, chainedOut = next && next[0] - tt < ZCHAIN;
    const a = chainedIn ? prev[0] + 0.15 : tt - ZIN;            // vùng ảnh hưởng của cú bấm này
    const b = chainedOut ? next[0] : tt + ZHOLD;
    if (t < a || t > b + ZOUT) continue;
    const zin = chainedIn ? 1 : sine(prog(t, tt - ZIN, tt - 0.05));
    const zout = chainedOut ? 0 : sine(prog(t, b, b + ZOUT));
    const zz = zin * (1 - zout);
    if (zz >= z) {
      z = zz; best = i;
      if (chainedIn && t < tt - 0.1) { const p = sine(prog(t, prev[0] + 0.15, tt - 0.1)); fx = lerp(prev[1], x, p); fy = lerp(prev[2], y, p); } else { fx = x; fy = y; }
    }
  }
  return { z, fx, fy };
}
/** Zoom điện thoại về nút được bấm. taps = [[giâyTrongCảnh, x, y], ...] (x, y: tỉ lệ trên màn hình điện thoại). */
function tapZoom(phoneEl, t, taps, amt = 0.42) {
  if (!phoneEl || !phoneEl.dims) return;
  const { z, fx, fy } = zoomEnv(t, taps); const d = phoneEl.dims;
  phoneEl.style.transformOrigin = `${d.bez + fx * d.sw}px ${d.bez + fy * d.sh}px`;
  phoneEl.style.transform = z > 0.0005 ? `scale(${1 + amt * z})` : '';
}
/** Zoom cả khung hình (camera thật) về điểm bấm trên một điện thoại, khi cảnh có chữ sát điện thoại. */
function camTapZoom(layer, t, taps, phoneEl, amt = 0.3) {
  layer.style.transform = 'none';
  const { z, fx, fy } = zoomEnv(t, taps); if (z <= 0.0005 || !phoneEl) return;
  const r = phoneEl.getBoundingClientRect(), d = phoneEl.dims;
  const px = r.left + (d.bez + fx * d.sw) * (r.width / d.w), py = r.top + (d.bez + fy * d.sh) * (r.height / d.h);
  layer.style.transformOrigin = `${px}px ${py}px`; layer.style.transform = `scale(${1 + amt * z})`;
}
/** Đổi mốc cú bấm trong clip (giây) sang giây trong cảnh, theo cách cảnh phát clip: src = off + rate × t. */
const tapsAt = (list, off, rate, from = 0, to = 1e9) => list.map(([s, x, y]) => [(s - off) / rate, x, y]).filter(([t]) => t >= from && t <= to);
/** Đăng ký tiếng click cho mỗi cú bấm. */
const clickSfx = (sceneStart, taps, gain = 0.85) => taps.forEach(([t]) => sfx(sceneStart + t, 'click', gain));

// Cú bấm đã kiểm bằng mắt (vòng chạm hiện trong clip): [giây trong clip, x, y]
const TAPS = {
  'r02-setup': [[5.02, 0.27, 0.73], [6.18, 0.245, 0.669], [6.75, 0.503, 0.669], [7.35, 0.755, 0.669]],
  'r04-plan': [[4.35, 0.57, 0.47]],
  'r05-calendar': [[1.15, 0.85, 0.71], [6.15, 0.5, 0.22]],
  'r06-recipe': [[3.22, 0.28, 0.24], [4.55, 0.28, 0.24], [7.58, 0.09, 0.24], [9.02, 0.09, 0.24]],
  'r07-cart': [[1.35, 0.27, 0.6], [3.75, 0.73, 0.6], [8.18, 0.46, 0.37], [10.42, 0.46, 0.37]],
  'r08-pay': [[0.78, 0.5, 0.8], [10.35, 0.5, 0.72]],
  'r11-delivery': [[1.45, 0.5, 0.72]],
  'r09-wallet': [[0.66, 0.49, 0.74], [3.28, 0.5, 0.78], [5.12, 0.72, 0.72]],
  'r10-guide': [[1.15, 0.53, 0.18], [5.02, 0.79, 0.9]],
};

// ---------- camera ----------
/** Camera 2D: keys = [[t, focusX, focusY, scale, rotDeg?], ...] (toạ độ trên khung 1920×1080). */
function camera(layer, t, keys, ease = eInOut) {
  let k0 = keys[0], k1 = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0] && t <= keys[i + 1][0]) { k0 = keys[i]; k1 = keys[i + 1]; break; }
  if (t < keys[0][0]) k1 = k0 = keys[0];
  if (t > keys[keys.length - 1][0]) k0 = k1 = keys[keys.length - 1];
  const p = k1[0] === k0[0] ? 1 : ease(prog(t, k0[0], k1[0]));
  const x = lerp(k0[1], k1[1], p), y = lerp(k0[2], k1[2], p), s = lerp(k0[3], k1[3], p), r = lerp(k0[4] || 0, k1[4] || 0, p);
  layer.style.transformOrigin = '0 0';
  layer.style.transform = `translate(${960 - x * s}px, ${540 - y * s}px) scale(${s}) rotate(${r}deg)`;
}

// ---------- text ----------
/** Tách chữ thành từ có mặt nạ để trượt lên từng từ. */
/** Từ bọc trong *…* được tô màu nhấn (mặc định cam). */
function words(text, accent = '#E84C2B') {
  let on = false;
  return text.split(' ').map((w) => {
    let s = w; let a = on;
    if (s.startsWith('*')) { s = s.slice(1); a = true; on = true; }
    if (s.endsWith('*')) { s = s.slice(0, -1); on = false; }
    return `<span class="wm"><span class="w"${a ? ` style="color:${accent}"` : ''}>${s}</span></span>`;
  }).join(' ');
}
/** Từ để zoom (không có mặt nạ, để phóng to không bị cắt). *…* = màu nhấn. */
function zwords(text, accent = '#E84C2B') {
  let on = false;
  return text.split(' ').map((w) => { let s = w; let a = on; if (s.startsWith('*')) { s = s.slice(1); a = true; on = true; } if (s.endsWith('*')) { s = s.slice(0, -1); on = false; }
    return `<span class="zw" style="display:inline-block;${a ? `color:${accent}` : ''}">${s}</span>`; }).join(' ');
}
/** Zoom-in: từng từ đập vào từ rất to (from×) kèm nhoè, rồi thu về đúng chỗ. ats: mốc từng từ (mảng) hoặc [at, step]. */
function zoomWords(el, t, ats, { from = 2.8, dur = 0.42, blur = 16 } = {}) {
  $$(el, '.zw').forEach((w, i) => {
    const at = Array.isArray(ats) ? ats[Math.min(i, ats.length - 1)] + (i >= ats.length ? (i - ats.length + 1) * 0.08 : 0) : ats;
    const p = eOut5(prog(t, at, at + dur));
    w.style.opacity = t < at ? 0 : Math.min(1, prog(t, at, at + dur) * 4);
    w.style.transform = `scale(${lerp(from, 1, p)})`; w.style.filter = p < 1 ? `blur(${(1 - p) * blur}px)` : 'none';
  });
}
/** Zoom-through: cả lớp phóng xuyên qua một điểm (ox, oy) rồi biến mất — dùng làm chuyển cảnh. */
function zoomThrough(layer, t, a, b, ox = 960, oy = 540, k = 9) {
  const p = eIn(prog(t, a, b)); layer.style.transformOrigin = `${ox}px ${oy}px`;
  return p;
}
function revealWords(el, t, at, step = 0.06, dur = 0.5) {
  $$(el, '.w').forEach((w, i) => { const p = eOut5(prog(t, at + i * step, at + i * step + dur)); w.style.transform = `translateY(${(1 - p) * 110}%)`; w.style.opacity = p > 0 ? 1 : 0; });
}
function hideWords(el, t, at, dur = 0.35) { if (t < at) return; const p = eIn(prog(t, at, at + dur)); $$(el, '.w').forEach((w) => { w.style.transform = `translateY(${-p * 110}%)`; }); }
function pop(el, t, at, dur = 0.3) { const p = prog(t, at, at + dur); el.style.opacity = p > 0 ? 1 : 0; el.style.transform = `scale(${lerp(0.82, 1, eBack(p))})`; return p; }
function slideUp(el, t, at, dur = 0.4, dist = 30) { const p = eOut5(prog(t, at, at + dur)); el.style.opacity = p; el.style.transform = `translateY(${(1 - p) * dist}px)`; return p; }
function fadeOut(el, t, at, dur = 0.3) { if (t >= at) el.style.opacity = String(Math.min(+el.style.opacity || 1, 1 - prog(t, at, at + dur))); }
function counter(el, t, at, dur, to, fmt = vnd) { const p = eExpo(prog(t, at, at + dur)); el.textContent = fmt(to * p); }
function typeOn(el, t, at, text, cps = 28) { const n = clamp(Math.floor((t - at) * cps), 0, text.length); el.innerHTML = text.slice(0, n) + (t > at && (n < text.length || Math.floor(t * 2.2) % 2 === 0) ? '<span class="caret"></span>' : ''); }

// ---------- backgrounds ----------
/** Nền sáng: kem + các vòng tròn đồng tâm (vòng cung của chiếc bát) chuyển động rất chậm. */
function bgLight(cx = 960, cy = 540) {
  return `<div class="fill" style="background:${C.cream}"></div>
  <svg class="fill rings" viewBox="0 0 1920 1080"><g fill="none" stroke="${C.line}" stroke-width="1.5">${[180, 320, 470, 630, 800, 980, 1170].map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g></svg>
  <div class="fill" style="background:radial-gradient(ellipse at ${cx}px ${cy}px, rgba(255,240,234,.85) 0%, rgba(250,247,243,0) 55%)"></div>`;
}
/** Nền tối cho phần "AI is the core": đen ấm + quầng cam + vòng tròn mảnh. */
function bgDark(cx = 960, cy = 540) {
  return `<div class="fill" style="background:${C.dark}"></div>
  <div class="fill glow" style="background:radial-gradient(circle at ${cx}px ${cy}px, rgba(232,76,43,.30) 0%, rgba(232,76,43,.08) 30%, rgba(20,17,16,0) 60%)"></div>
  <svg class="fill rings" viewBox="0 0 1920 1080"><g fill="none" stroke="rgba(255,200,180,.08)" stroke-width="1.5">${[180, 320, 470, 630, 800, 980, 1170].map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join('')}</g></svg>
  <div class="fill grain"></div>`;
}
function ringsDrift(el, t) { const r = $(el, '.rings'); if (r) r.style.transform = `scale(${1 + 0.02 * Math.sin(t * 0.6)}) rotate(${t * 0.6}deg)`; }

// ---------- logo (vẽ lại thành SVG, tách lớp) ----------
const LOGO_SVG = (id = 'lg') => `
<svg viewBox="0 0 100 100" class="logo" data-logo="${id}" overflow="visible">
  <rect data-sq x="0" y="0" width="100" height="100" rx="23" fill="${C.logo}"/>
  <g data-hat fill="#fff">
    <circle cx="30.5" cy="35" r="9.8"/><circle cx="50" cy="26.5" r="11.2"/><circle cx="69.5" cy="35" r="9.8"/>
    <rect x="27" y="30" width="46" height="16" rx="2"/>
    <rect x="31.8" y="44" width="36.4" height="14.2" rx="1.6"/>
    <g fill="${C.logo}"><rect x="39.4" y="47.6" width="2" height="7" rx="1"/><rect x="49" y="47.6" width="2" height="7" rx="1"/><rect x="58.6" y="47.6" width="2" height="7" rx="1"/></g>
  </g>
  <path data-bowl d="M21.5 62.6 H78.5 A28.5 22.6 0 0 1 21.5 62.6 Z" fill="#fff"/>
</svg>`;
const WORDMARK = (dark = false) => `<span class="wordmark"><span style="color:${C.logo}">Sav</span><span style="color:${dark ? C.cream : C.ink}">ory</span></span>`;

// ---------- chuyển cảnh vòng cung ----------
/** Vòng cung cam quét kín khung hình rồi mở ra cảnh mới (động tác "chiếc bát"). center: thời điểm khung kín. */
const arcWipes = [];
function arcWipe(center, color = C.orange, dur = 0.55) { arcWipes.push({ center, color, dur }); sfx(center - dur * 0.6, 'whoosh', 0.9); }
const wipeEl = document.createElement('div'); wipeEl.className = 'wipe';
wipeEl.innerHTML = '<svg viewBox="0 0 1920 1080" width="1920" height="1080"><circle cx="960" cy="540" r="700" fill="none" stroke-width="1400" pathLength="1" stroke-dasharray="1 1" transform="rotate(-90 960 540)"/></svg>';
function renderWipes(T) {
  const c = $(wipeEl, 'circle'); let on = false;
  for (const w of arcWipes) {
    const a = w.center - w.dur, b = w.center + w.dur;
    if (T >= a && T < b) {
      on = true; c.setAttribute('stroke', w.color);
      if (T < w.center) { const p = eInOut(prog(T, a, w.center)); c.setAttribute('stroke-dasharray', `${p} 1`); c.setAttribute('stroke-dashoffset', 0); }
      else { const p = eInOut(prog(T, w.center, b)); c.setAttribute('stroke-dasharray', `${1 - p} 1`); c.setAttribute('stroke-dashoffset', -p); }
    }
  }
  wipeEl.style.display = on ? 'block' : 'none';
}

// ---------- phụ đề ----------
const capEl = document.createElement('div'); capEl.id = 'cap';
const CAPS = [];
function buildCaps(durations) { CFG.vo.forEach(([f, start, text]) => CAPS.push([start, start + (durations[f] || 3) + 0.2, text])); }
function renderCaps(T) { const c = CAPS.find(([a, b]) => T >= a && T < b); capEl.style.display = c ? 'block' : 'none'; if (c && capEl.textContent !== c[2]) capEl.textContent = c[2]; }
