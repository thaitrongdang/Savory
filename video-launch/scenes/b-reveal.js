// ACT B · REVEAL (14.67 → 25.09): màn chào thật của app đúng cú drop, rồi tuyên bố "AI is the core."

// B1 · drop → 19.64 · hạt sáng ghép chữ "Savory" (màn chào thật của app)
const vSplash = vid('r01-splash');
const BURST = [1085, 560]; // điểm nhỏ của chữ Savory (đuôi chữ y) — nơi chữ co lại rồi nổ ra
scene('B1', CFG.hits.drop, beat(36), `<div class="dark fill">${bgDark(960, 520)}<div class="fill" data-v></div>
  <div class="abs" data-dot style="left:${BURST[0] - 14}px;top:${BURST[1] - 14}px;width:28px;height:28px;border-radius:50%;background:#FFE3D6;box-shadow:0 0 30px 12px rgba(255,138,101,.9);opacity:0"></div></div>`, (t, el) => {
  if (!el._i) { vSplash.style.cssText = 'position:absolute;left:50%;top:-250px;height:1600px;transform:translateX(-50%)'; $(el, '[data-v]').appendChild(vSplash); el._i = 1; }
  ringsDrift(el, t); seek(vSplash, Math.min(0.25 + t * 0.9, 3.2));
  // cuối cảnh: cả chữ "Savory" co về một điểm sáng (đuôi chữ y) — điểm đó sẽ nổ ra ở cảnh sau
  const end = beat(36) - CFG.hits.drop; const c = eIn(prog(t, end - 0.45, end));
  vSplash.style.transformOrigin = `${BURST[0] - (960 - 370)}px ${BURST[1] + 250}px`;
  vSplash.style.transform = `translateX(-50%) scale(${1 - 0.97 * c})`; vSplash.style.filter = c > 0 ? `blur(${c * 6}px) brightness(${1 + c * 2})` : '';
  vSplash.style.opacity = eOut(prog(t, 0, 0.25));
  const dot = $(el, '[data-dot]'); dot.style.opacity = prog(t, end - 0.25, end - 0.05); dot.style.transform = `scale(${0.4 + c})`;
  vSplash.style.webkitMaskImage = vSplash.style.maskImage = 'radial-gradient(ellipse 46% 24% at 50% 49%, #000 45%, transparent 100%)';
  $(el, '.glow').style.opacity = 0.6 + 0.4 * Math.sin(t * 2);
});
sfx(CFG.hits.drop + 0.3, 'sparkle', 0.7); sfx(beat(36) - 0.5, 'swell', 0.6); sfx(beat(36), 'impact', 0.7); sfx(beat(36) + 0.02, 'sparkle', 0.7);

// B2 · 19.64–25.09 · "AI is the core." — vòng cung (chiếc bát) tự vẽ thành vòng tròn lõi
scene('B2', beat(36), beat(46), `<div class="dark fill">${bgDark(960, 470)}
  <svg class="abs" style="left:0;top:0" width="1920" height="1080">
    <circle data-r cx="960" cy="470" r="250" fill="none" stroke="#E84C2B" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="0 1" transform="rotate(90 960 470)"/>
    <circle data-r2 cx="960" cy="470" r="290" fill="none" stroke="rgba(232,76,43,.35)" stroke-width="2" pathLength="1" stroke-dasharray="0 1" transform="rotate(-90 960 470)"/>
  </svg>
  <div class="fill" data-burst></div>
  <div class="abs" data-ai style="left:0;right:0;top:330px;text-align:center;font-weight:900;font-size:250px;letter-spacing:-.06em;color:#fff;line-height:1">AI</div>
  <div class="abs h-l" data-c style="left:0;right:0;top:780px;text-align:center;color:#FAF7F3">${words('is the *core.*')}</div>
</div>`, (t, el) => {
  ringsDrift(el, t);
  // nổ ra từ điểm nhỏ của chữ Savory: hạt sáng văng mọi hướng, chậm dần rồi tắt
  const bu = $(el, '[data-burst]');
  if (!el._b) { seed(31); bu.innerHTML = Array.from({ length: 140 }, (_, i) => { const a = rand() * Math.PI * 2, v = 380 + rand() * 900, s = 3 + rand() * 7; return `<div class="abs" data-k data-a="${a}" data-v="${v}" style="left:${BURST[0]}px;top:${BURST[1]}px;width:${s}px;height:${s}px;margin:-${s / 2}px 0 0 -${s / 2}px;border-radius:50%;background:${['#FFE3D6', '#FF8A65', '#E84C2B', '#FFFFFF'][i % 4]};box-shadow:0 0 10px rgba(255,138,101,.8)"></div>`; }).join('') + `<svg class="abs" style="left:0;top:0" width="1920" height="1080"><circle data-ring cx="${BURST[0]}" cy="${BURST[1]}" r="10" fill="none" stroke="rgba(255,200,180,.9)" stroke-width="3"/></svg>`; el._b = 1; }
  $$(bu, '[data-k]').forEach((k) => { const a = +k.dataset.a, v = +k.dataset.v, d = v * (1 - Math.exp(-t * 3.2)) / 3.2 * 3.2 * 0.42; k.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`; k.style.opacity = 1 - prog(t, 0.5, 1.4); });
  const rg = $(bu, '[data-ring]'); const rp = eOut(prog(t, 0, 0.7)); rg.setAttribute('r', 10 + rp * 900); rg.setAttribute('opacity', 1 - rp);
  // nửa vòng dưới vẽ trước (đúng hình chiếc bát), rồi khép thành vòng tròn
  const r = $(el, '[data-r]'); r.setAttribute('stroke-dasharray', `${eInOut(prog(t, 0.2, 1.4))} 1`);
  $(el, '[data-r2]').setAttribute('stroke-dasharray', `${eInOut(prog(t, 0.8, 2.2))} 1`);
  const ai = $(el, '[data-ai]'); const p = prog(t, 0.35, 0.8); ai.style.opacity = p > 0 ? 1 : 0; ai.style.transform = `scale(${lerp(1.35, 1, eOut5(p))})`; ai.style.filter = `blur(${(1 - eOut5(p)) * 14}px)`;
  revealWords($(el, '[data-c]'), t, beat(3), 0.09);
  const pulse = 1 + 0.03 * Math.sin(t * 6) * prog(t, 1.4, 2);
  $(el, 'svg').style.transformOrigin = '960px 470px'; $(el, 'svg').style.transform = `scale(${pulse * lerp(1, 0.2, eIn(prog(t, 4.9, 5.45)))})`;
  ai.style.opacity = String((p > 0 ? 1 : 0) * (1 - prog(t, 4.95, 5.3)));
  $(el, '[data-c]').style.opacity = 1 - prog(t, 4.95, 5.3);
  $(el, '.glow').style.opacity = 0.5 + 0.5 * prog(t, 0, 1.5);
});
sfx(beat(36) + 0.2, 'swell', 0.8); sfx(beat(37), 'impact', 0.55); sfx(beat(39), 'pop', 0.5);
