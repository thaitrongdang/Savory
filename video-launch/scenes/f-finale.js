// ACT F · FINALE (150.0 → 180): mọi nơi mọi tuần → con số → logo hiện ra đúng cú hit cuối của nhạc.

// F1 · 150.0–157.09 · trên điện thoại và máy tính, tiếng Việt và tiếng Anh
const vGuide = vid('r10-guide'), vDay = vid('r05-calendar');
const DAY_SRC0 = 4.4; // r05: lịch tháng → bấm ngày 3 ở 6,15 s → bảng ngày (món + Day total)
scene('F1', beat(275), beat(288), `${bgLight()}<div class="layer" data-cam>
  <div class="abs h-m" data-h style="left:0;right:0;top:90px;text-align:center;white-space:nowrap">${words('Every meal. Every week. *Any screen.*')}</div>
  <div class="abs" data-ph style="left:250px;top:250px"></div>
  <div class="abs" data-desk style="left:760px;top:260px;width:1000px;height:640px;border-radius:22px;background:#fff;box-shadow:0 40px 90px rgba(28,26,24,.18);overflow:hidden">
    <div style="height:46px;background:#F1EAE2;display:flex;align-items:center;gap:10px;padding:0 18px"><span style="width:13px;height:13px;border-radius:50%;background:#FF6159"></span><span style="width:13px;height:13px;border-radius:50%;background:#FFBD2E"></span><span style="width:13px;height:13px;border-radius:50%;background:#28C941"></span>
      <div class="mono" style="margin-left:20px;flex:1;height:28px;border-radius:8px;background:#fff;font-size:15px;line-height:28px;padding:0 14px;color:#7A6F66">savory-thaitrongdangs-projects.vercel.app</div></div>
    <div style="position:absolute;left:0;right:0;top:46px;bottom:0;background:radial-gradient(ellipse at 50% 40%, #FFF0EA, #FAF7F3 70%)"></div>
    <div class="abs" data-dph style="left:390px;top:66px"></div>
  </div>
  ${['Phone · Desktop', 'Tiếng Việt · English', 'Guided tour built in'].map((x, i) => `<div class="chip" data-c="${i}" style="left:${820 + i * 330}px;top:930px;font-size:26px;padding:14px 22px"><span class="dot"></span>${x}</div>`).join('')}</div>`, (t, el) => {
  if (!el._i) { $(el, '[data-ph]').appendChild(phone(vGuide, 720)); $(el, '[data-dph]').appendChild(phone(vDay, 540)); el._i = 1; }
  seek(vDay, DAY_SRC0 + t);
  ringsDrift(el, t); seek(vGuide, 0.6 + t * 0.8); camTapZoom($(el, '[data-cam]'), t, F1_DAY, $(el, '[data-dph] .phone'), 0.55);
  revealWords($(el, '[data-h]'), t, 0.15, 0.07);
  const p = eOut5(prog(t, 0.4, 1.1)); $(el, '[data-ph]').style.transform = `translateY(${(1 - p) * 140 + Math.sin(t * 1.2) * 6}px)`; $(el, '[data-ph]').style.opacity = p;
  const q = eOut5(prog(t, 0.7, 1.4)); $(el, '[data-desk]').style.transform = `perspective(2600px) rotateY(${lerp(-18, -6, q)}deg) translateX(${(1 - q) * 200}px)`; $(el, '[data-desk]').style.opacity = q;
  [0, 1, 2].forEach((i) => pop($(el, `[data-c="${i}"]`), t, 2.2 + i * B));
});
[0, 1, 2].forEach((i) => sfx(beat(275) + 2.2 + i * B, 'pop', 0.5));

const F1_TAPS = tapsAt(TAPS['r10-guide'], 0.6, 0.8, 0, 7.1); clickSfx(beat(275), F1_TAPS);
// zoom vào ngày được bấm, rồi giữ trên bảng món của ngày + Day total (điểm thứ hai, không có tiếng click)
const F1_DAY = [[6.15 - DAY_SRC0, 0.5, 0.22], [6.15 - DAY_SRC0 + 1.6, 0.5, 0.5], [6.15 - DAY_SRC0 + 3.2, 0.5, 0.55]]; clickSfx(beat(275), F1_DAY.slice(0, 1)); sfx(beat(275) + F1_DAY[0][0] + 0.5, 'pop', 0.6);

// F2 · 157.09–166.91 · con số dồn theo phách, rồi "AI at the core. Real prices. Real savings."
const STATS = [['14', 'meals planned in seconds'], ['0', 'allergens can slip through'], ['489.900đ', 'for the week, of 600.000đ'], ['≈ 5,7M đ', 'saved a year']];
const STAT_AT = (i) => i * 1.48;
scene('F2', beat(288), beat(306), `${bgLight()}
  ${STATS.map(([n, l], i) => `<div class="abs" data-s="${i}" style="left:0;right:0;top:330px;text-align:center"><div class="num" style="font-weight:900;font-size:230px;letter-spacing:-.06em;line-height:1;color:${i % 2 ? '#1C1A18' : '#E84C2B'}">${n}</div><div class="h-s" style="margin-top:20px;color:#7A6F66">${l}</div></div>`).join('')}
  ${['AI at the core.', 'Real prices.', 'Real savings.'].map((x, i) => `<div class="abs h-l" data-f="${i}" style="left:0;right:0;top:${300 + i * 140}px;text-align:center;${i === 0 ? 'color:#E84C2B' : ''}">${words(x)}</div>`).join('')}`, (t, el, T) => {
  ringsDrift(el, t);
  STATS.forEach((_, i) => { const e = $(el, `[data-s="${i}"]`); const a = STAT_AT(i), b = STAT_AT(i + 1); const on = t >= a && t < b; const p = prog(t, a, a + 0.25); e.style.opacity = on ? 1 : 0; e.style.transform = `scale(${lerp(1.2, 1, eOut5(p))})`; e.style.filter = `blur(${(1 - eOut5(p)) * 8}px)`; });
  const vo = 163.0 - beat(288); [0.1, 1.55, 2.6].forEach((d, i) => revealWords($(el, `[data-f="${i}"]`), t, vo + d, 0.08));
  [0, 1, 2].forEach((i) => { const e = $(el, `[data-f="${i}"]`); e.style.opacity = 1 - prog(t, 9.4, 9.8); });
});
STATS.forEach((_, i) => sfx(beat(288) + STAT_AT(i), 'hit', 0.65)); [0.1, 1.55, 2.6].forEach((d) => sfx(163.0 + d, 'pop', 0.5));

// F3 · 166.91–180 · LOGO REVEAL: vòng cung hội tụ → chiếc bát → mũ đầu bếp → ô vuông cam bật sáng đúng cú hit
const HIT = CFG.hits.logo;
scene('F3', beat(306), 180, `
  <div class="fill" data-dk style="background:#141110"></div>
  <div class="fill" data-cr style="background:#FAF7F3;opacity:0"></div>
  <svg class="abs" style="left:0;top:0" width="1920" height="1080" data-arcs>${[0, 1, 2, 3, 4].map((i) => `<circle data-a="${i}" cx="960" cy="540" r="${200 + i * 140}" fill="none" stroke="#E84C2B" stroke-width="${6 - i}" stroke-linecap="round" pathLength="1" stroke-dasharray=".5 1" opacity=".8"/>`).join('')}</svg>
  <div class="abs" data-burst style="left:960px;top:540px;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;box-shadow:0 0 0 0 rgba(232,76,43,.6);opacity:0"></div>
  <div class="abs" data-lockup style="left:0;top:0;width:1920px;height:1080px">
    <div class="abs" data-logo style="left:810px;top:390px;width:300px;height:300px">${LOGO_SVG('fin')}</div>
    <div class="abs" data-wm style="left:1010px;top:440px;font-size:200px;line-height:1;opacity:0">${WORDMARK(false)}</div>
  </div>
  <div class="abs" data-tag style="left:0;right:0;top:760px;text-align:center;font-weight:700;font-size:44px;letter-spacing:.34em;color:#E84C2B;opacity:0">SAVE AND SAVORY</div>
  <div class="abs" data-q style="left:120px;top:870px;display:flex;align-items:center;gap:26px;opacity:0">
    <div style="width:150px;height:150px;padding:14px;border-radius:22px;background:#fff;box-shadow:0 14px 34px rgba(28,26,24,.1)"><img src="../video-assets/roughcut/qr.svg" style="width:100%;height:100%"></div>
    <div><div style="font-weight:700;font-size:32px">Try the live demo</div><div class="mono" style="margin-top:6px;font-size:20px;color:#7A6F66">savory-thaitrongdangs-projects.vercel.app</div></div></div>
  <div class="abs" data-m style="right:120px;top:930px;font-weight:700;font-size:32px;color:#7A6F66;opacity:0">MoMo Contest 2026</div>`, (t, el, T) => {
  const svg = $(el, '[data-logo] svg'); const sq = $(svg, '[data-sq]'), hat = $(svg, '[data-hat]'), bowl = $(svg, '[data-bowl]');
  const hatParts = [...hat.children];
  // 1. vòng cung xoay rồi co lại về tâm (166.9 → 171)
  $$(el, '[data-a]').forEach((a, i) => { const c = eIn(prog(T, 168.6 + i * 0.12, 171.2)); a.setAttribute('r', (200 + i * 140) * (1 - c) + 95 * c); a.setAttribute('stroke-dasharray', `${lerp(0.5, 0.5, c)} 1`); a.style.transformOrigin = '960px 540px'; a.style.transform = `rotate(${(i % 2 ? -1 : 1) * T * 40 + 90}deg)`; a.setAttribute('opacity', (0.8 - i * 0.12) * prog(T, beat(306), beat(306) + 0.4) * (1 - prog(T, 171.0, 171.4))); });
  // 2. chiếc bát: nét cam vẽ ra rồi đầy (171 → 172.6)
  const bd = eInOut(prog(T, 171.0, 172.2));
  bowl.setAttribute('fill', T < 172.2 ? 'none' : '#E84C2B'); bowl.setAttribute('stroke', '#E84C2B'); bowl.setAttribute('stroke-width', 2.2); bowl.setAttribute('pathLength', 1); bowl.setAttribute('stroke-dasharray', `${bd} 1`);
  bowl.style.opacity = T < 171 ? 0 : 1;
  // 3. mũ đầu bếp: ba vòng mây bật lên, dải mũ hạ xuống, ba khe (ba bữa) sáng lên
  hatParts.forEach((p, i) => { const at = 172.5 + i * 0.22; const pp = prog(T, at, at + 0.3); p.style.opacity = pp > 0 ? 1 : 0; p.style.transformBox = 'fill-box'; p.style.transformOrigin = '50% 100%'; p.style.transform = `translateY(${(1 - eBack(pp)) * -8}px) scale(${lerp(0.6, 1, eBack(pp))})`; });
  hat.setAttribute('fill', T < HIT ? '#E84C2B' : '#fff');
  const slots = hatParts[hatParts.length - 1]; [...slots.children].forEach((s, i) => s.setAttribute('fill', T < HIT ? [C.breakfast, C.lunch, C.dinner][i] : C.logo));
  // 4. nhịp thở rồi HIT: ô vuông cam bật sáng, nền chuyển kem
  const hp = prog(T, HIT, HIT + 0.45); sq.style.opacity = T < HIT ? 0 : 1; sq.style.transformBox = 'fill-box'; sq.style.transformOrigin = '50% 50%'; sq.style.transform = `scale(${T < HIT ? 0.4 : lerp(0.55, 1, eBack(hp))})`;
  if (T >= HIT) { bowl.setAttribute('fill', '#fff'); bowl.setAttribute('stroke', '#fff'); }
  $(el, '[data-cr]').style.opacity = T >= HIT ? 1 : 0;
  const bu = $(el, '[data-burst]'); const bp = prog(T, HIT, HIT + 0.9); bu.style.opacity = T >= HIT ? 1 - bp : 0; bu.style.boxShadow = `0 0 0 ${eOut(bp) * 900}px rgba(232,76,43,${0.35 * (1 - bp)})`;
  const breath = prog(T, 174.2, HIT); const lg = $(el, '[data-logo]'); lg.style.transform = `scale(${1 + 0.06 * eInOut(breath) * (T < HIT ? 1 : 0)})`;
  // 5. lockup: logo trượt sang trái, wordmark mọc ra
  const lk = eInOut(prog(T, HIT + 0.6, HIT + 1.4));
  lg.style.left = `${lerp(810, 420, lk)}px`;
  const wm = $(el, '[data-wm]'); wm.style.opacity = lk; wm.style.left = `${lerp(1010, 770, lk)}px`; wm.style.clipPath = `inset(0 ${(1 - lk) * 100}% 0 0)`;
  slideUp($(el, '[data-tag]'), t, HIT + 1.5 - beat(306));
  slideUp($(el, '[data-q]'), t, HIT + 2.2 - beat(306)); slideUp($(el, '[data-m]'), t, HIT + 2.4 - beat(306));
  el.style.opacity = 1 - prog(T, 179.4, 180);
});
sfx(168.6, 'swell', 0.6); sfx(171.0, 'whoosh', 0.5); [0, 1, 2, 3, 4].forEach((i) => sfx(172.5 + i * 0.22, 'tick', 0.45));
sfx(HIT - 1.4, 'riser', 0.9); sfx(HIT, 'impact', 1.0); sfx(HIT + 0.05, 'sparkle', 0.6); sfx(HIT + 0.6, 'whoosh', 0.4);
