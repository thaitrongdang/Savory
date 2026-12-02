// ACT C · AI IS THE CORE (25.09 → 90.0): đi sâu từng lớp AI của Savory, đúng như code đang chạy.
const darkWrap = (inner, cx, cy) => `<div class="dark fill">${bgDark(cx, cy)}${inner}</div>`;

// C1 · 25.09–32.18 · Nhận việc: một gia đình, một tuần
const vSetup = vid('r02-setup');
const TASK = [['dot', '2 adults · lunch + dinner'], ['dot', '600.000đ per week'], ['dot', 'Shrimp · Peanuts — blocked'], ['dot', 'Any 7 days, next 2 weeks']];
scene('C1', beat(46), beat(59), darkWrap(`
  <div class="layer" data-cam>
    <div class="abs" data-ph style="left:330px;top:70px"></div>
    <div class="abs eyebrow" data-e style="left:1000px;top:250px">The task</div>
    <div class="abs h-m" data-h style="left:1000px;top:300px;color:#FAF7F3">${words('One family. *One week.*')}</div>
    ${TASK.map(([, tx], i) => `<div class="chip" data-c="${i}" style="left:1000px;top:${450 + i * 112}px"><span class="dot" style="background:${[C.breakfast, C.orange, '#FF6B6B', C.mint][i]}"></span>${tx}</div>`).join('')}
  </div>`, 600, 540), (t, el) => {
  if (!el._i) { $(el, '[data-ph]').appendChild(phone(vSetup, 920)); el._i = 1; }
  ringsDrift(el, t); seek(vSetup, 4.5 + t * 2.35); tapZoom($(el, '.phone'), t, C1_TAPS);
  $(el, '[data-ph]').style.transform = `perspective(2600px) rotateY(${lerp(14, 6, eOut(prog(t, 0, 7)))}deg) translateY(${Math.sin(t * 1.3) * 6}px)`;
  camera($(el, '[data-cam]'), t, [[0, 960, 540, 1], [7.1, 960, 540, 1.04]]);
  slideUp($(el, '[data-e]'), t, 0.2); revealWords($(el, '[data-h]'), t, 0.35, 0.08);
  TASK.forEach((_, i) => pop($(el, `[data-c="${i}"]`), t, beat(2 + i * 2.2), 0.32));
});
TASK.forEach((_, i) => sfx(beat(46 + 2 + i * 2.2), 'pop', 0.6));
const C1_TAPS = tapsAt(TAPS['r02-setup'], 4.5, 2.35, 0, 7.1); clickSfx(beat(46), C1_TAPS);

// C2 · 32.18–39.27 · Bộ biên dịch dị ứng: AI hiểu cách bạn viết, bộ lọc cứng chặn tuyệt đối
const TYPED = ['shrimp', 'peanuts', 'no peanut sauce'];
const RULES = ['tôm · shrimp · tôm khô · mắm tôm', 'đậu phộng · peanut · lạc · sốt đậu phộng', '+ broths, dipping sauces & seasonings'];
const DISHES = [['Canh chua tôm', 0], ['Phở gà', 1], ['Gỏi cuốn tôm', 0], ['Đậu hũ sốt cà', 1], ['Bún mắm', 0], ['Cơm gà', 1], ['Gỏi gà sốt đậu phộng', 0], ['Canh rau ngót', 1]];
scene('C2', beat(59), beat(72), darkWrap(`
  <div class="layer" data-cam>
  <div class="abs eyebrow" style="left:150px;top:150px">Allergy guard · two layers</div>
  <div class="abs" style="left:150px;top:250px;width:520px">
    <div class="body" style="color:#B9ADA3;margin-bottom:22px">What you type</div>
    ${TYPED.map((x, i) => `<div class="chip mono" data-ty="${i}" style="position:relative;margin-bottom:22px;font-size:32px"><span data-tx></span></div>`).join('')}
  </div>
  <svg class="abs" style="left:0;top:0" width="1920" height="1080"><path data-a1 d="M650 420 C 760 420, 760 470, 830 470" fill="none" stroke="#E84C2B" stroke-width="3" stroke-dasharray="6 10"/>
    <path data-a2 d="M1110 470 C 1180 470, 1180 420, 1270 420" fill="none" stroke="#E84C2B" stroke-width="3" stroke-dasharray="6 10"/></svg>
  <div class="card" data-node style="left:830px;top:360px;width:280px;height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
    <svg width="74" height="74" viewBox="0 0 74 74"><circle cx="37" cy="37" r="30" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/><circle data-spin cx="37" cy="37" r="30" fill="none" stroke="#E84C2B" stroke-width="6" stroke-linecap="round" pathLength="1" stroke-dasharray=".3 1" transform-origin="37 37"/></svg>
    <div style="font-weight:700;font-size:30px">AI compiler</div><div class="mono" style="font-size:20px;color:#B9ADA3">gpt-4o-mini · structured</div></div>
  <div class="abs" style="left:1270px;top:250px;width:560px">
    <div class="body" style="color:#B9ADA3;margin-bottom:22px">Compiled rules</div>
    ${RULES.map((r, i) => `<div class="mono" data-r="${i}" style="font-size:26px;color:#FAF7F3;padding:16px 22px;margin-bottom:16px;border-radius:14px;background:rgba(232,76,43,.12);box-shadow:inset 0 0 0 1.5px rgba(232,76,43,.4)">${r}</div>`).join('')}
  </div>
  <div class="abs" data-bar style="left:150px;top:730px;width:1620px;height:150px;border-radius:24px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.1);overflow:hidden">
    <div class="abs" style="left:700px;top:0;width:220px;height:150px;background:linear-gradient(90deg,rgba(232,76,43,0),rgba(232,76,43,.35),rgba(232,76,43,0))"></div>
    <div class="abs" style="left:740px;top:14px;width:140px;text-align:center;font-weight:800;font-size:22px;color:#FF8A65;letter-spacing:.1em">HARD FILTER</div>
    <div class="abs mono" style="left:740px;top:106px;width:140px;text-align:center;font-size:20px;color:#FAF7F3">&lt; 1 ms</div>
    <div class="abs" data-stream style="left:0;top:52px;height:50px"></div>
  </div>
  <div class="abs" data-zero style="left:150px;top:910px;font-weight:700;font-size:36px;color:#FAF7F3"><span style="color:#E84C2B;font-weight:900">0</span> allergens can reach your plan</div></div>`, 960, 470), (t, el) => {
  ringsDrift(el, t); camera($(el, '[data-cam]'), t, [[0, 960, 500, 1.08], [7.1, 960, 500, 1.11]]);
  TYPED.forEach((x, i) => { const at = 0.3 + i * 0.75; const c = $(el, `[data-ty="${i}"]`); c.style.opacity = prog(t, at - 0.1, at); typeOn($(c, '[data-tx]'), t, at, x, 26); });
  const sp = $(el, '[data-spin]'); sp.style.transform = `rotate(${t * 400}deg)`; sp.style.opacity = t > 2.6 && t < 3.9 ? 1 : 0.35;
  $(el, '[data-a1]').setAttribute('stroke-dashoffset', -t * 60); $(el, '[data-a2]').setAttribute('stroke-dashoffset', -t * 60);
  pop($(el, '[data-node]'), t, 2.2, 0.35);
  RULES.forEach((_, i) => slideUp($(el, `[data-r="${i}"]`), t, 3.9 + i * 0.35));
  // dòng món ăn chạy qua bộ lọc: món có tôm/đậu phộng bị chặn lại
  const st = $(el, '[data-stream]');
  if (!el._s) { st.innerHTML = DISHES.map(([n, ok], i) => `<div class="abs" data-d="${i}" style="top:0;padding:10px 20px;border-radius:999px;font-weight:600;font-size:24px;white-space:nowrap;background:rgba(255,255,255,.08);color:#FAF7F3">${n}</div>`).join(''); el._s = 1; }
  DISHES.forEach(([, ok], i) => {
    const d = $(st, `[data-d="${i}"]`); const x = (t - 4.6 - i * 0.32) * 520 - 260;
    const stop = !ok && x > 560; const xx = stop ? 560 : x;
    d.style.transform = `translateX(${xx}px)`; d.style.opacity = x < -250 ? 0 : 1;
    d.style.background = stop ? 'rgba(255,59,48,.25)' : x > 880 ? 'rgba(63,125,110,.35)' : 'rgba(255,255,255,.08)';
    d.style.textDecoration = stop ? 'line-through' : 'none'; if (stop) d.style.opacity = 1 - prog(t, 4.6 + i * 0.32 + 1.6, 4.6 + i * 0.32 + 2.1);
  });
  slideUp($(el, '[data-zero]'), t, 6.0);
});
TYPED.forEach((_, i) => sfx(beat(59) + 0.3 + i * 0.75, 'type', 0.45));
sfx(beat(59) + 2.2, 'pop', 0.6); RULES.forEach((_, i) => sfx(beat(59) + 3.9 + i * 0.35, 'tick', 0.5));
DISHES.forEach(([, ok], i) => { if (!ok) sfx(beat(59) + 4.6 + i * 0.32 + (820 / 520), 'block', 0.5); });

// C3 · 39.27–50.18 · Engine chạy trực tiếp (màn AI thật, quay trên Vercel) + pipeline đúng mốc thời gian server trả về
const vAI = vid('r03-ai');
const STAGES = [['Profile & allergy guard', 0.5, 3.8, '3.3 s'], ['pgvector retrieval · 364 dishes', 3.8, 6.0, '2.2 s'], ['GPT-4o mini plans 14 meals', 6.0, 20.75, '14.8 s'], ['Budget lock · live prices', 20.75, 20.85, '0.0 s'], ['Saved to Supabase', 20.85, 21.0, '0.2 s']];
const AI_RATE = 1.86, AI_START = 1.5;
scene('C3', beat(72), beat(92), darkWrap(`
  <div class="layer" data-cam>
    <div class="abs" data-ph style="left:330px;top:70px"></div>
    <div class="abs eyebrow" style="left:1000px;top:110px">Live engine</div>
    <div class="abs chip mono" data-live style="left:1000px;top:155px;font-size:24px;padding:12px 22px"><span class="dot" data-ld></span>streamed live · NDJSON</div>
    <div class="abs" style="left:1000px;top:260px;width:820px">
      <div class="abs" style="left:41px;top:44px;width:6px;height:560px;border-radius:3px;background:rgba(255,255,255,.1)"></div>
      <div class="abs" data-bar style="left:41px;top:44px;width:6px;height:0;border-radius:3px;background:#E84C2B"></div>
      ${STAGES.map(([n, , , d], i) => `<div class="abs" data-s="${i}" style="left:0;top:${i * 140}px;display:flex;align-items:center;gap:30px;white-space:nowrap">
        <div data-dot style="width:88px;height:88px;border-radius:50%;border:5px solid rgba(255,255,255,.14);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:34px;color:#7A6F66;background:#141110">${i + 1}</div>
        <div><div data-tx style="font-weight:700;font-size:40px;letter-spacing:-.02em;color:#5c534d">${n}</div><div class="mono" data-ms style="font-size:22px;color:#FF8A65;opacity:0">${d}</div></div></div>`).join('')}
    </div>
  </div>`, 600, 540), (t, el) => {
  if (!el._i) { $(el, '[data-ph]').appendChild(phone(vAI, 920)); el._i = 1; }
  ringsDrift(el, t); const src = AI_START + t * AI_RATE; seek(vAI, src);
  $(el, '[data-ph]').style.transform = `translateY(${Math.sin(t * 1.2) * 6}px)`;
  camera($(el, '[data-cam]'), t, [[0, 960, 540, 1], [6, 960, 540, 1], [10.9, 820, 560, 1.07]]);
  pop($(el, '[data-live]'), t, 0.5); $(el, '[data-ld]').style.opacity = 0.4 + 0.6 * (Math.sin(t * 7) > 0 ? 1 : 0.3);
  let last = -1;
  STAGES.forEach(([, a, b], i) => {
    const s = $(el, `[data-s="${i}"]`), d = $(s, '[data-dot]');
    const st = src >= b ? 2 : src >= a ? 1 : 0; if (st) last = i;
    d.style.background = st === 2 ? '#E84C2B' : '#141110'; d.style.borderColor = st ? '#E84C2B' : 'rgba(255,255,255,.14)';
    d.style.color = st === 2 ? '#fff' : st ? '#FF8A65' : '#7A6F66'; d.textContent = st === 2 ? '✓' : String(i + 1);
    d.style.boxShadow = st === 1 ? `0 0 0 ${10 + 6 * Math.sin(t * 8)}px rgba(232,76,43,.18), 0 0 40px rgba(232,76,43,.5)` : 'none';
    $(s, '[data-tx]').style.color = st ? '#FAF7F3' : '#5c534d'; $(s, '[data-ms]').style.opacity = st === 2 ? 1 : 0;
  });
  $(el, '[data-bar]').style.height = `${Math.max(0, last) * 140}px`;
});
STAGES.forEach(([, , b]) => sfx(beat(72) + (b - AI_START) / AI_RATE, 'tick', 0.7));

// C4 · 50.18–59.45 · Tìm món bằng vector: hồ sơ + khẩu vị → embedding → so cosine trên pgvector
seed(42);
const CLOUD = Array.from({ length: 364 }, () => { const a = rand() * Math.PI * 2, r = Math.sqrt(rand()); return [1340 + Math.cos(a) * r * 400, 560 + Math.sin(a) * r * 300]; });
const QUERY = [1300, 540];
const NEAR = CLOUD.map((p, i) => [Math.hypot(p[0] - QUERY[0], p[1] - QUERY[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 90).map((x) => x[1]);
const NEARSET = new Set(NEAR);
seed(7); const BARS = Array.from({ length: 56 }, () => 0.15 + rand() * 0.85);
scene('C4', beat(92), beat(109), darkWrap(`
  <div class="layer" data-cam>
    <div class="abs eyebrow" style="left:150px;top:150px">Retrieval first</div>
    <div class="card" data-prof style="left:150px;top:230px;width:560px;padding:30px 34px">
      <div style="font-weight:700;font-size:32px;margin-bottom:14px">Your family</div>
      <div class="mono" style="font-size:22px;line-height:1.7;color:#D8CEC6">2 adults · lunch + dinner<br>Southern style · ≤ 30 min<br>taste: loves bitter melon,<br>&nbsp;&nbsp;less salty please</div></div>
    <svg class="abs" style="left:150px;top:610px" width="560" height="170" data-bars>${BARS.map((h, i) => `<rect x="${i * 10}" y="${170 - h * 150}" width="6" height="${h * 150}" rx="3" fill="#E84C2B"/>`).join('')}</svg>
    <div class="abs mono" data-blbl style="left:150px;top:800px;font-size:22px;color:#B9ADA3">text-embedding-3-small · 1536-d vector</div>
    <svg class="abs" style="left:0;top:0" width="1920" height="1080" data-cloud>
      <g data-lines stroke="rgba(232,76,43,.35)" stroke-width="1.2"></g>
      ${CLOUD.map(([x, y], i) => `<circle data-k="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="rgba(255,255,255,.28)"/>`).join('')}
      <circle data-q cx="${QUERY[0]}" cy="${QUERY[1]}" r="13" fill="#fff" stroke="#E84C2B" stroke-width="6" opacity="0"/>
    </svg>
    <div class="abs mono" data-c1 style="left:960px;top:850px;font-size:24px;color:#FAF7F3">364 Vietnamese dishes · <span style="color:#FF8A65">match_recipes()</span> · cosine &lt;=&gt;</div>
    <div class="abs" data-top style="left:1500px;top:180px;font-weight:800;font-size:56px;color:#E84C2B">top 90</div>
    <div class="abs body" data-top2 style="left:1500px;top:250px;color:#B9ADA3">per meal slot</div>
    <div class="abs body" data-web style="left:1500px;top:310px;width:360px;font-size:22px;color:#7A6F66">Fewer than 8 matches? A web search adds fresh recipes.</div>
  </div>`, 1300, 560), (t, el) => {
  ringsDrift(el, t);
  camera($(el, '[data-cam]'), t, [[0, 960, 540, 1], [4.0, 960, 540, 1], [8.5, 1040, 540, 1.05]]);
  slideUp($(el, '[data-prof]'), t, 0.2);
  $$(el, '[data-bars] rect').forEach((r, i) => { const p = eOut(prog(t, 1.0 + i * 0.015, 1.4 + i * 0.015)); r.style.transformOrigin = `${i * 10}px 170px`; r.style.transform = `scaleY(${p * (0.85 + 0.15 * Math.sin(t * 5 + i))})`; });
  $(el, '[data-blbl]').style.opacity = prog(t, 1.6, 2);
  const cloud = $(el, '[data-cloud]'); $$(cloud, '[data-k]').forEach((c, i) => { const p = prog(t, 0.4 + (i % 40) * 0.02, 0.8 + (i % 40) * 0.02); const hit = NEARSET.has(+c.dataset.k) && t > 4.0 + NEAR.indexOf(+c.dataset.k) * 0.022; c.setAttribute('fill', hit ? '#E84C2B' : 'rgba(255,255,255,.28)'); c.setAttribute('r', hit ? 5.5 : 4.2); c.style.opacity = p; });
  const q = $(el, '[data-q]'); const qp = prog(t, 3.2, 3.5); q.setAttribute('opacity', qp); q.setAttribute('r', 13 + 4 * Math.sin(t * 6) * qp);
  const lines = $(el, '[data-lines]'); const n = Math.floor(clamp((t - 4.0) / 0.022, 0, 90));
  if (lines.childElementCount !== n) lines.innerHTML = NEAR.slice(0, n).map((i) => `<line x1="${QUERY[0]}" y1="${QUERY[1]}" x2="${CLOUD[i][0].toFixed(1)}" y2="${CLOUD[i][1].toFixed(1)}"/>`).join('');
  slideUp($(el, '[data-c1]'), t, 2.4); pop($(el, '[data-top]'), t, 6.1); slideUp($(el, '[data-top2]'), t, 6.3); slideUp($(el, '[data-web]'), t, 7.2);
});
sfx(beat(92) + 1.0, 'data', 0.5); sfx(beat(92) + 3.2, 'pop', 0.7); sfx(beat(92) + 4.0, 'data', 0.6); sfx(beat(92) + 6.1, 'pop', 0.6);

// C5 · 59.45–67.09 · GPT-4o mini chọn 14 bữa (Structured Outputs) và giải thích từng lựa chọn
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
scene('C5', beat(109), beat(123), darkWrap(`
  <div class="abs eyebrow" style="left:120px;top:110px">Reasoning</div>
  <div class="abs h-s" style="left:120px;top:150px;color:#FAF7F3">GPT-4o mini · <span style="color:#FF8A65">Structured Outputs</span></div>
  ${DAYS.map((d, i) => `<div class="abs" style="left:${120 + i * 178}px;top:250px;width:166px;text-align:center;font-weight:700;font-size:24px;color:#B9ADA3">${d}</div>`).join('')}
  ${['Lunch', 'Dinner'].map((m, r) => `<div class="abs" style="left:40px;top:${310 + r * 250 + 90}px;font-weight:700;font-size:20px;color:#7A6F66;transform:rotate(-90deg);transform-origin:0 0">${m.toUpperCase()}</div>`).join('')}
  ${PLAN_MEALS.map(([day, meal, name, cost], i) => `<div class="card" data-m="${i}" style="left:${120 + (day - 1) * 178}px;top:${300 + (meal === 'dinner' ? 1 : 0) * 250}px;width:166px;height:230px;padding:18px 16px;display:flex;flex-direction:column;justify-content:space-between">
     <div style="width:12px;height:12px;border-radius:50%;background:${meal === 'dinner' ? C.dinner : C.lunch}"></div>
     <div style="font-weight:700;font-size:21px;line-height:1.25">${name}</div>
     <div class="mono" style="font-size:18px;color:#FF8A65">${vnd(cost)}</div></div>`).join('')}
  <div class="card mono" data-json style="left:1400px;top:250px;width:440px;height:530px;padding:26px 26px;font-size:19px;line-height:1.55;color:#D8CEC6;white-space:pre-wrap"></div>
  <div class="abs" data-tot style="left:120px;top:830px;font-weight:700;font-size:38px;color:#FAF7F3">14 meals · every choice explained</div>`, 960, 520), (t, el) => {
  ringsDrift(el, t);
  PLAN_MEALS.forEach((_, i) => { const at = 0.6 + i * 0.27; const c = $(el, `[data-m="${i}"]`); const p = prog(t, at, at + 0.35); c.style.opacity = p > 0 ? 1 : 0; c.style.transform = `translateY(${(1 - eOut5(p)) * 40}px) scale(${lerp(0.9, 1, eBack(p))})`; c.style.boxShadow = t > at && t < at + 0.5 ? 'inset 0 0 0 2px #E84C2B' : ''; });
  const cur = clamp(Math.floor((t - 0.6) / 0.27), 0, 13); const [day, meal, name, , , reason] = PLAN_MEALS[cur];
  const js = `{\n  "day": ${day},\n  "meal": "${meal}",\n  "recipe": "${name}",\n  "reason": "${reason}"\n}`;
  const j = $(el, '[data-json]'); j.style.opacity = prog(t, 0.5, 0.8); j.innerHTML = js.replace(/"(\w+)":/g, '<span style="color:#FF8A65">"$1"</span>:');
  slideUp($(el, '[data-tot]'), t, 5.0);
});
PLAN_MEALS.forEach((_, i) => sfx(beat(109) + 0.6 + i * 0.27, 'tick', 0.35));

// C6 · 67.09–74.73 · Khoá ngân sách: đối chiếu giá thật, tự sửa đến khi vừa
const PRICES = [['Minced pork', 61300], ['Chicken breast', 18000], ['King oyster mushrooms', 58000], ['Bell peppers', 6000], ['Water spinach', 11900], ['Bitter melon', 24000], ['Eggplant', 29600], ['Napa cabbage', 30000], ['Cucumber', 8500], ['Firm tofu', 24000], ['Silken tofu', 23000], ['Bean sprouts', 10000]];
scene('C6', beat(123), beat(137), darkWrap(`
  <div class="abs eyebrow" style="left:260px;top:170px">Budget lock</div>
  <div class="abs h-m" style="left:260px;top:215px;color:#FAF7F3">${words('Checked against *live prices.*')}</div>
  <div class="abs" style="left:260px;top:480px;width:1400px;height:56px;border-radius:28px;background:rgba(255,255,255,.08);overflow:visible">
    <div data-fill style="height:56px;border-radius:28px;background:#E84C2B;width:0"></div>
    <div class="abs" style="left:${1400 * 0.92}px;top:-34px;width:4px;height:124px;background:#FAF7F3;border-radius:2px"></div>
    <div class="abs" style="left:${1400 * 0.92 - 80}px;top:-80px;width:160px;text-align:center;font-weight:700;font-size:26px;color:#FAF7F3">600.000đ</div>
  </div>
  <div class="abs chip" data-over style="left:1160px;top:580px;background:rgba(255,59,48,.18);color:#FF8A80;font-size:28px">Over budget — repairing…</div>
  <div class="abs" data-ok style="left:260px;top:590px;display:flex;align-items:baseline;gap:26px;white-space:nowrap"><span class="num" data-v style="font-weight:900;font-size:120px;letter-spacing:-.04em;color:#FAF7F3">0đ</span><span style="font-weight:700;font-size:40px;color:#3FBF8F">✓ fits 600.000đ</span></div>
  <div class="abs" style="left:0;right:0;top:860px;height:80px;overflow:hidden"><div data-tick class="abs mono" style="left:0;top:20px;white-space:nowrap;font-size:26px;color:#B9ADA3">${[...PRICES, ...PRICES].map(([n, p]) => `${n} <span style="color:#FF8A65">${vnd(p)}</span>`).join('&nbsp;&nbsp;&nbsp;·&nbsp;&nbsp;&nbsp;')}</div></div>
  <div class="abs" style="left:0;right:0;top:960px;text-align:center;font-weight:600;font-size:24px;color:#7A6F66">3,621 live prices · Co.op Online &amp; GO!</div>`, 960, 520), (t, el) => {
  ringsDrift(el, t); revealWords($(el, '.h-m'), t, 0.2, 0.08);
  const target = N.spend / N.budget * 0.92;
  const f = t < 2.6 ? eOut(prog(t, 0.8, 2.4)) * 1.0 : t < 4.2 ? lerp(1.0, target, eInOut(prog(t, 3.0, 4.2))) : target;
  const fill = $(el, '[data-fill]'); fill.style.width = `${f * 1400}px`; fill.style.background = f > 0.92 ? '#FF3B30' : '#E84C2B';
  const ov = $(el, '[data-over]'); pop(ov, t, 2.2); fadeOut(ov, t, 3.9);
  const ok = $(el, '[data-ok]'); ok.style.opacity = prog(t, 4.0, 4.3); counter($(el, '[data-v]'), t, 4.0, 0.9, N.spend);
  $(el, '[data-tick]').style.transform = `translateX(${-t * 160}px)`;
});
sfx(beat(123) + 2.2, 'error', 0.5); sfx(beat(123) + 3.0, 'whoosh', 0.4); sfx(beat(123) + 4.2, 'success', 0.8);

// C7 · 74.73–84.0 · Học khẩu vị từ lượt chấm sao, rồi đổi món một chạm vẫn trong ngân sách
const vSwap = vid('r04-plan');
scene('C7', beat(137), beat(154), darkWrap(`
  <div class="layer" data-p1>
    <div class="abs eyebrow" style="left:150px;top:200px">Learns your taste</div>
    <div class="card" style="left:150px;top:270px;width:640px;padding:34px">
      <div style="font-weight:700;font-size:36px">Stir-fried bitter melon with eggs</div>
      <div data-stars style="margin-top:18px;font-size:56px;letter-spacing:6px"></div>
      <div class="chip" data-why style="position:relative;margin-top:18px;font-size:26px;padding:14px 22px">“Too salty for us”</div></div>
    <svg class="abs" style="left:0;top:0" width="1920" height="1080"><path data-arc d="M800 420 C 920 300, 1000 300, 1100 380" fill="none" stroke="#E84C2B" stroke-width="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>
    <div class="card" data-pal style="left:1100px;top:300px;width:660px;padding:34px">
      <div class="eyebrow" style="font-size:20px">AI palate · next week</div>
      <div data-ptx style="margin-top:16px;font-weight:500;font-size:30px;line-height:1.45;color:#FAF7F3"></div></div>
  </div>
  <div class="layer" data-p2>
    <div class="abs" data-ph style="left:700px;top:70px"></div>
    <div class="abs chip" data-sw style="left:1240px;top:430px;font-size:30px"><span class="dot" style="background:#3FBF8F"></span>Meal swapped — still on budget</div>
  </div>`, 960, 520), (t, el) => {
  if (!el._i) { $(el, '[data-ph]').appendChild(phone(vSwap, 920)); el._i = 1; }
  ringsDrift(el, t);
  const p1 = $(el, '[data-p1]'), p2 = $(el, '[data-p2]'); const sw = 4.6;
  p1.style.opacity = 1 - prog(t, sw - 0.3, sw); p2.style.opacity = prog(t, sw - 0.2, sw + 0.2);
  p2.style.transform = `translateX(${(1 - eOut5(prog(t, sw - 0.2, sw + 0.4))) * 200}px)`;
  const stars = t > 1.0 ? 2 : 0; $(el, '[data-stars]').innerHTML = [0, 1, 2, 3, 4].map((i) => `<span style="color:${i < stars ? '#F2B84B' : 'rgba(255,255,255,.18)'}">★</span>`).join('');
  pop($(el, '[data-why]'), t, 1.4); $(el, '[data-arc]').setAttribute('stroke-dashoffset', 1 - eInOut(prog(t, 1.8, 2.4)));
  slideUp($(el, '[data-pal]'), t, 2.2);
  typeOn($(el, '[data-ptx]'), t, 2.4, 'You enjoy dishes like stir-fried bitter melon with eggs. Adjusting seasoning to avoid overly salty flavors.', 60);
  const ts = Math.max(0, t - sw); seek(vSwap, segTime(ts, [[0, 3.4], [2.4, 10.0]])); screenCut($(el, '[data-ph] .phone'), ts, [2.4], 0.4);
  tapZoom($(el, '[data-ph] .phone'), t, C7_TAPS, 0.45);
  $(el, '[data-ph]').style.transform = `translateY(${Math.sin(t * 1.2) * 6}px)`;
  pop($(el, '[data-sw]'), t, sw + 2.95);
});
const C7_TAPS = [[4.6 + (4.35 - 3.4), 0.57, 0.47], [4.6 + 2.6, 0.3, 0.47]]; clickSfx(beat(137), C7_TAPS.slice(0, 1));
sfx(beat(137) + 4.6 + 2.35, 'whoosh', 0.35); sfx(beat(137) + 4.6 + 2.95, 'success', 0.6);
sfx(beat(137) + 1.0, 'click', 0.7); sfx(beat(137) + 1.4, 'pop', 0.5); sfx(beat(137) + 4.6, 'whoosh', 0.6); sfx(beat(137) + 8.0, 'success', 0.6);

// C8 · 84.0–90.0 · Đoạn nhạc: Retrieve. Reason. Verify. Learn.
const VERBS = [['Retrieve.', 'pgvector'], ['Reason.', 'GPT-4o mini'], ['Verify.', 'live prices'], ['Learn.', 'your ratings']];
scene('C8', beat(154), beat(165), darkWrap(`
  <svg class="abs" style="left:0;top:0" width="1920" height="1080"><circle data-r cx="960" cy="500" r="330" fill="none" stroke="#E84C2B" stroke-width="8" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" transform="rotate(90 960 500)"/></svg>
  ${VERBS.map(([v, s], i) => `<div class="abs" data-v="${i}" style="left:0;right:0;top:390px;text-align:center"><div style="font-weight:900;font-size:190px;letter-spacing:-.05em;color:${i % 2 ? '#E84C2B' : '#FAF7F3'};line-height:1">${v}</div><div class="mono" style="margin-top:26px;font-size:30px;color:#B9ADA3">${s}</div></div>`).join('')}
  <div class="abs" data-all style="left:0;right:0;top:470px;text-align:center;font-weight:800;font-size:64px;letter-spacing:-.02em;color:#FAF7F3">Retrieve · Reason · Verify · <span style="color:#E84C2B">Learn</span></div>`, 960, 500), (t, el) => {
  ringsDrift(el, t);
  VERBS.forEach((_, i) => { const at = i * 2 * B; const e = $(el, `[data-v="${i}"]`); const on = t >= at && t < at + 2 * B; const p = prog(t, at, at + 0.22); e.style.opacity = on ? 1 : 0; e.style.transform = `scale(${lerp(1.25, 1, eOut5(p))})`; e.style.filter = `blur(${(1 - eOut5(p)) * 10}px)`; });
  const all = $(el, '[data-all]'); pop(all, t, 8 * B, 0.3);
  const r = $(el, '[data-r]'); const pulse = Math.floor(t / B) % 2 === 0 ? 1 - prog(t % B, 0, 0.3) * 0.04 : 1;
  r.style.transformOrigin = '960px 500px'; r.style.transform = `scale(${pulse * lerp(1, 0.05, eIn(prog(t, 5.4, 6.0)))})`;
  r.setAttribute('stroke-dasharray', `${lerp(1, 0.5, eInOut(prog(t, 4.3, 5.4)))} 1`);
  all.style.opacity = String((+all.style.opacity || 0) * (1 - prog(t, 5.2, 5.5)));
});
VERBS.forEach((_, i) => sfx(beat(154) + i * 2 * B, 'hit', 0.8)); sfx(beat(154) + 8 * B, 'pop', 0.6);
arcWipe(beat(165), C.orange);

// HUD · bảng nhỏ "AI CORE" ở góc, cho biết đang ở bước nào (C1 → C7)
const HUD = [[beat(46), '01 · Input'], [beat(59), '02 · Allergy guard'], [beat(72), '03 · Live engine'], [beat(92), '04 · Retrieval'], [beat(109), '05 · Reasoning'], [beat(123), '06 · Budget lock'], [beat(137), '07 · Learning']];
scene('HUD', beat(46), beat(154), `<div class="abs" style="left:56px;top:46px;display:flex;align-items:center;gap:16px">
  <svg width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="4"/><circle data-hr cx="20" cy="20" r="15" fill="none" stroke="#E84C2B" stroke-width="4" stroke-linecap="round" pathLength="1" stroke-dasharray=".35 1" transform-origin="20 20"/></svg>
  <div style="font-weight:800;font-size:22px;letter-spacing:.22em;color:#FAF7F3">AI CORE</div>
  <div data-st class="mono" style="font-size:22px;color:#FF8A65"></div></div>`, (t, el, T) => {
  $(el, '[data-hr]').style.transform = `rotate(${T * 300}deg)`;
  const cur = [...HUD].reverse().find(([a]) => T >= a); $(el, '[data-st]').textContent = cur ? cur[1] : '';
  el.style.opacity = prog(t, 0, 0.4);
});
