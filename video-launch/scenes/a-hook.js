// ACT A · INTRO (0 → 14.67)
//   M · 0 → 4.91     "meal prep" match cut: chữ đứng yên đúng một chỗ, mỗi phách đổi chất liệu
//   N · 4.91 → 11.45 tin thời sự (tiêu đề thật) tua nhanh; "meal prep" thu vào ô tìm kiếm làm điểm neo
//   P · 11.45 → 14.67 điện thoại Savory bật lên phá vỡ chữ "meal prep", rồi phóng vào màn hình đúng cú drop

// ---------- M · match cut "meal prep" ----------
const vFridge = vid('S01');
const LOOKS = [
  // [nền, kiểu chữ]
  ['<div class="fill" data-v></div><div class="fill" style="background:radial-gradient(ellipse at 50% 50%, rgba(5,10,20,.2), rgba(5,10,20,.75))"></div>',
    'font-weight:900;color:#fff;text-shadow:0 10px 60px rgba(0,0,0,.6)'],
  ['<div class="fill" style="background:#E9E2D6"></div><div class="abs" style="left:470px;top:210px;width:980px;height:640px;background:#FFE680;transform:rotate(-3deg);box-shadow:0 30px 60px rgba(0,0,0,.18)"></div>',
    "font-family:'Caveat',cursive;font-weight:700;color:#1C1A18;transform:rotate(-3deg)"],
  ['<div class="fill" style="background:#F2F2F7"></div><div class="abs" style="left:420px;top:180px;width:1080px;height:720px;border-radius:40px;background:#fff;box-shadow:0 20px 60px rgba(0,0,0,.08)"><div style="padding:40px 56px;font-weight:600;font-size:34px;color:#E8A33D">‹ Notes</div></div>',
    'font-weight:700;color:#1C1A18'],
  ['<div class="fill" style="background:#2A2624"></div><div class="abs" style="left:380px;top:120px;width:1160px;height:840px;background:#FBFAF6;clip-path:polygon(0 2%,5% 0,10% 2%,15% 0,20% 2%,25% 0,30% 2%,35% 0,40% 2%,45% 0,50% 2%,55% 0,60% 2%,65% 0,70% 2%,75% 0,80% 2%,85% 0,90% 2%,95% 0,100% 2%,100% 98%,95% 100%,90% 98%,85% 100%,80% 98%,75% 100%,70% 98%,65% 100%,60% 98%,55% 100%,50% 98%,45% 100%,40% 98%,35% 100%,30% 98%,25% 100%,20% 98%,15% 100%,10% 98%,5% 100%,0 98%)"><div class="mono" style="padding:60px 60px;font-size:26px;line-height:1.9;color:#8a837c">GO! SUPERMARKET<br>01/12 18:42<br>--------------------------</div></div>',
    "font-family:'JetBrains Mono',monospace;font-weight:600;color:#1C1A18;letter-spacing:-.04em"],
  ['<div class="fill" style="background:radial-gradient(ellipse at 50% 45%, #33463c, #1d2a23 80%)"></div>',
    "font-family:'Permanent Marker',cursive;color:rgba(255,255,255,.9)"],
  ['<div class="fill" style="background:#fff;background-image:linear-gradient(#EADFD6 2px, transparent 2px),linear-gradient(90deg,#EADFD6 2px, transparent 2px);background-size:274px 210px;background-position:0 30px"></div><div class="abs" style="left:548px;top:450px;width:822px;height:210px;background:#FFF0EA;box-shadow:inset 0 0 0 4px #E84C2B"></div>',
    'font-weight:800;color:#E84C2B'],
  ['<div class="fill" style="background:#EDE6D8"></div><div class="fill" style="background-image:repeating-linear-gradient(180deg, rgba(60,50,40,.18) 0 3px, transparent 3px 22px);opacity:.6;clip-path:inset(60px 80px 60px 80px)"></div><div class="abs" style="left:80px;right:80px;top:60px;height:110px;border-bottom:4px double #3c3228;text-align:center;font-family:\'Playfair Display\',serif;font-weight:900;font-size:80px;color:#3c3228">The Daily Kitchen</div>',
    "font-family:'Playfair Display',serif;font-weight:900;color:#1C1A18;background:#EDE6D8;padding:0 30px"],
  ['<div class="fill" style="background:#1b1513;background-image:linear-gradient(90deg, rgba(255,255,255,.03) 2px, transparent 2px),linear-gradient(rgba(255,255,255,.03) 2px, transparent 2px);background-size:120px 60px"></div>',
    'font-weight:700;color:#FFD2C2;text-shadow:0 0 12px #FF6A3D,0 0 40px #E84C2B,0 0 90px #E84C2B'],
  ['<div class="fill" style="background:#FFD6E0"></div>', "font-family:'Caveat',cursive;font-weight:700;color:#B3264C"],
  ['<div class="fill" style="background:#1C1A18"></div>', "font-family:'JetBrains Mono',monospace;font-weight:600;color:#3FBF8F;letter-spacing:-.04em"],
  ['<div class="fill" style="background:#E84C2B"></div>', 'font-weight:900;color:#FAF7F3'],
  ['<div class="fill" style="background:#DCEBFF"></div>', "font-family:'Playfair Display',serif;font-weight:900;color:#1B3A6B;font-style:italic"],
  ['<div class="fill" style="background:#F2B84B"></div>', "font-family:'Permanent Marker',cursive;color:#1C1A18"],
  ['<div class="fill" style="background:#3F7D6E"></div>', 'font-weight:800;color:#FFF0EA;letter-spacing:.02em'],
  ['<div class="fill" style="background:#FAF7F3"></div>', 'font-weight:300;color:#1C1A18;letter-spacing:.08em'],
  ['<div class="fill" style="background:#B98B5E;background-image:repeating-linear-gradient(100deg, rgba(0,0,0,.04) 0 2px, transparent 2px 9px)"></div>',
    'font-weight:900;color:rgba(50,30,15,.85);transform:rotate(-2deg);letter-spacing:.02em'],
];

// thứ tự chất liệu: tủ lạnh → (tăng tốc) … → trang báo (giữ lại để nối sang ô tìm kiếm tin tức)
const LOOK_ORDER = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 1, 3, 9, 11, 2, 10, 6];
const CUTS = (() => { const c = [0]; let x = beat(2); [[2, 1], [4, 0.5], [6, 0.25], [8, 0.125]].forEach(([n, len]) => { for (let i = 0; i < n; i++) { c.push(x); x += beat(len); } }); c.push(x); return c; })();
const LOOK_AT = (t) => LOOK_ORDER[Math.min(LOOK_ORDER.length - 1, Math.max(0, CUTS.findLastIndex((c) => c <= t)))];
scene('M', 0, beat(9), LOOKS.map(([bg, st], i) => `<div class="fill" data-look="${i}" style="display:none">${bg}
    <div class="abs" data-w style="left:0;right:0;top:420px;text-align:center;font-size:190px;line-height:1;letter-spacing:-.03em;white-space:nowrap"><span style="display:inline-block;${st}">meal prep</span></div></div>`).join(''),
(t, el) => {
  if (!el._i) { vFridge.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; $(el, '[data-look="0"] [data-v]').appendChild(vFridge); el._i = 1; }
  // phách đầu dài hơn (2 phách) cho câu mở, sau đó cứ mỗi phách đổi chất liệu
  const k = LOOK_AT(t); $$(el, '[data-look]').forEach((lk, i) => { lk.style.display = i === k ? 'block' : 'none'; }); const at = CUTS[CUTS.findLastIndex((c) => c <= t)] ?? 0; const p = prog(t, at, at + Math.min(0.16, B / 4));
  const cur = $(el, `[data-look="${k}"] [data-w]`); cur.style.transform = `scale(${lerp(k % 2 ? 1.07 : 0.94, 1, eOut5(p))})`;
  if (k === 0) { seek(vFridge, t); cur.style.opacity = prog(t, 0.15, 0.5); cur.style.transform = `scale(${lerp(1.25, 1, eOut5(prog(t, 0.15, 0.9)))})`; cur.style.filter = `blur(${(1 - eOut5(prog(t, 0.15, 0.9))) * 14}px)`; }
});
sfx(0.15, 'swell', 0.5); CUTS.slice(1).forEach((c, i) => sfx(c, 'tick', i < 6 ? 0.55 : 0.3)); sfx(CUTS[CUTS.length - 1] - 0.9, 'riser_s', 0.45);

// ---------- N · tin thời sự tua nhanh ----------
const NEWS = [
  ['VnExpress International', 'Nov 2026', 'Inflation rises 4.57% in 10 months', 'Food & catering +4.61%'],
  ['VOV', 'Oct 2026', "Vietnam's CPI rises 4.52% in first nine months", 'Pork +4.46%'],
  ['vnbusiness.vn', 'translated', 'Price storm weighs on spending of over 36% of households', 'Household budgets'],
  ['Tiền Phong', 'translated', 'Struggling under a storm of prices and fees', 'Cost of living'],
  ['UNEP · Food Waste Index', 'Mar 2024', 'World squanders over 1 billion meals a day', 'Food waste'],
];
const N_START = beat(9), N_SLOT = 2 * B; // mỗi tin 2 phách
scene('N', N_START, beat(21), `
  <div class="fill" style="background:#141110"></div>
  <div class="fill" style="background:radial-gradient(circle at 50% 30%, rgba(232,76,43,.18), rgba(20,17,16,0) 55%)"></div>
  <div class="fill" style="background-image:linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);background-size:60px 60px"></div>
  <div class="abs" data-live style="left:60px;top:50px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:26px;letter-spacing:.18em;color:#fff"><span style="width:14px;height:14px;border-radius:50%;background:#FF3B30"></span>NEWS<span class="mono" data-clk style="margin-left:14px;letter-spacing:0;font-weight:600;color:#B9ADA3"></span></div>
  <div class="abs mono" data-ff style="right:60px;top:46px;font-weight:600;font-size:30px;color:#FF8A65">▶▶ 8×</div>
  <div class="abs" data-search style="left:560px;top:150px;width:800px;height:96px;border-radius:999px;background:#fff;display:flex;align-items:center;gap:20px;padding:0 40px;box-shadow:0 20px 50px rgba(0,0,0,.35)">
    <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#7A6F66" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <span style="font-weight:800;font-size:50px;letter-spacing:-.02em;color:#1C1A18">meal prep</span><span class="caret" style="height:46px"></span></div>
  ${NEWS.map(([src, date, head, tag], i) => `<div class="card" data-n="${i}" style="left:310px;top:320px;width:1300px;height:520px;padding:56px 64px;background:#FBFAF6;color:#1C1A18;opacity:0">
     <div style="display:flex;align-items:center;gap:16px;font-weight:700;font-size:28px;color:#7A6F66"><span style="padding:6px 14px;border-radius:8px;background:#1C1A18;color:#fff;font-size:22px;letter-spacing:.12em">${src.toUpperCase()}</span>${date}</div>
     <div style="margin-top:40px;font-family:'Playfair Display',serif;font-weight:900;font-size:${head.length > 45 ? 74 : 86}px;line-height:1.08;letter-spacing:-.01em">${head}</div>
     <div class="chip" style="position:absolute;left:64px;bottom:52px;background:#E84C2B;color:#fff;font-size:30px;padding:14px 26px;box-shadow:none">${tag}</div></div>`).join('')}
  <div class="abs" style="left:0;right:0;bottom:0;height:64px;background:#E84C2B;overflow:hidden"><div class="abs" data-tick style="left:0;top:13px;white-space:nowrap;font-weight:800;font-size:30px;color:#fff;letter-spacing:.02em">${Array(3).fill(NEWS.map((n) => `${n[2].toUpperCase()}  ·  `).join('')).join('')}</div></div>
`,
(t, el, T) => {
  // đồng hồ chạy nhanh + dải tin chạy nhanh: cảm giác tua nhanh
  const sec = 19 * 3600 + 42 * 60 + Math.floor(t * 8 * 60); $(el, '[data-clk]').textContent = new Date(sec * 1000).toISOString().slice(11, 19);
  $(el, '[data-tick]').style.transform = `translateX(${-t * 900}px)`; $(el, '[data-ff]').style.opacity = Math.floor(t * 4) % 2 ? 1 : 0.45;
  // ô tìm kiếm: chữ "meal prep" từ giữa khung thu vào ô tìm kiếm (match cut từ trang báo)
  const s = $(el, '[data-search]'); const sp = eOut5(prog(t, 0, 0.35));
  s.style.transform = `translateY(${(1 - sp) * 290}px) scale(${lerp(1.9, 1, sp)})`;
  NEWS.forEach((_, i) => {
    const c = $(el, `[data-n="${i}"]`); const a = 0.3 + i * N_SLOT, b = a + N_SLOT;
    const pin = prog(t, a, a + 0.2), pout = prog(t, b - 0.16, b);
    const on = t >= a && t < b; c.style.opacity = on ? 1 : 0;
    const x = (1 - eOut5(pin)) * 1400 - eIn(pout) * 1600; const drift = -30 * prog(t, a + 0.2, b - 0.16);
    c.style.transform = `translateX(${x + drift}px) rotate(${(1 - eOut5(pin)) * 3}deg) scale(${1 + 0.03 * prog(t, a, b)})`;
    c.style.filter = pin < 1 || pout > 0 ? `blur(${(1 - eOut5(pin)) * 26 + eIn(pout) * 26}px)` : 'none';
  });
  // trở lại: ô tìm kiếm phóng ra giữa thành chữ lớn cho cảnh điện thoại phá chữ
  const back = eIn(prog(t, 6.2, 6.54)); s.style.opacity = 1 - back;
});
NEWS.forEach((_, i) => { sfx(N_START + 0.3 + i * N_SLOT - 0.08, 'whoosh', 0.55); sfx(N_START + 0.3 + i * N_SLOT + 0.12, 'hit', 0.45); });
sfx(N_START, 'type', 0.4);

// ---------- P · điện thoại Savory bật lên phá vỡ chữ "meal prep" ----------
const BREAK_AT = beat(22) - beat(21); // giây trong cảnh lúc điện thoại chạm chữ
seed(99);
const SHARDS = [...'meal prep'].map((ch, i) => ({ ch, vx: (i - 4) * 260 + (rand() - 0.5) * 300, vy: -500 - rand() * 700, rot: (rand() - 0.5) * 140 }));
scene('P', beat(21), CFG.hits.drop, `${bgLight(960, 560)}
  <div class="abs" data-word style="left:0;right:0;top:420px;text-align:center;font-weight:900;font-size:220px;line-height:1;letter-spacing:-.04em;white-space:nowrap">${SHARDS.map((s, i) => `<span data-sh="${i}" style="display:inline-block;${s.ch === ' ' ? 'width:.28em' : ''}">${s.ch === ' ' ? '&nbsp;' : s.ch}</span>`).join('')}</div>
  <div class="abs" data-ph style="left:737px;top:1100px"></div>
  <div class="fill" data-dk style="background:#141110;opacity:0"></div>`,
(t, el, T) => {
  if (!el._i) { $(el, '[data-ph]').appendChild(phone(shot('01-welcome'), 920)); el._i = 1; }
  ringsDrift(el, t);
  const w = $(el, '[data-word]'); const wp = eOut5(prog(t, 0, 0.3));
  w.style.transform = `scale(${lerp(0.4, 1, wp)})`; w.style.opacity = prog(t, 0, 0.12);
  // chữ rung nhẹ trước cú va
  const pre = prog(t, BREAK_AT - 0.35, BREAK_AT); w.style.marginLeft = `${Math.sin(t * 60) * 6 * pre}px`;
  // cú va: từng chữ cái văng ra, xoay, nhoè
  SHARDS.forEach((s, i) => {
    const e = $(el, `[data-sh="${i}"]`); const u = Math.max(0, t - BREAK_AT);
    if (u <= 0) { e.style.transform = ''; e.style.opacity = 1; e.style.filter = ''; return; }
    e.style.transform = `translate(${s.vx * u}px, ${s.vy * u + 1400 * u * u}px) rotate(${s.rot * u * 3}deg) scale(${1 + u * 0.6})`;
    e.style.opacity = 1 - prog(u, 0.4, 0.9); e.style.filter = `blur(${Math.min(12, u * 18)}px)`;
  });
  // điện thoại bật lên từ dưới (lò xo), rồi lơ lửng
  const ph = $(el, '[data-ph]'); const up = spring(prog(t, BREAK_AT - 0.28, BREAK_AT + 0.9), 9, 5.5);
  ph.style.top = `${lerp(1100, 74, up)}px`; ph.style.transform = `rotate(${(1 - Math.min(1, up)) * -8}deg) translateY(${Math.sin(t * 2) * 5}px)`;
  // phóng vào màn hình điện thoại (màn chào tối) đúng cú drop
  const z = eIn(prog(T, CFG.hits.drop - 0.5, CFG.hits.drop)); ph.style.transformOrigin = '223px 466px';
  if (z > 0) ph.style.transform = `scale(${1 + z * 4})`;
  $(el, '[data-dk]').style.opacity = prog(T, CFG.hits.drop - 0.18, CFG.hits.drop);
});
sfx(beat(21), 'pop', 0.6); sfx(beat(21) + BREAK_AT - 0.3, 'whoosh', 0.7); sfx(beat(21) + BREAK_AT, 'impact', 0.75); sfx(beat(21) + BREAK_AT + 0.02, 'strike', 0.9); sfx(beat(21) + BREAK_AT + 0.05, 'sparkle', 0.6);
sfx(CFG.hits.drop - 1.7, 'riser', 0.8);
sfx(CFG.hits.drop, 'impact', 1.0);
