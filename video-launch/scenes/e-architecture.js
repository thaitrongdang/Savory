// ACT E · KIẾN TRÚC (122.18 → 150.0): sơ đồ tự dựng theo lời đọc, camera đi theo từng lớp.

// E1 · 122.18–125.45 · tiêu đề
scene('E1', beat(224), beat(230), `<div class="dark fill">${bgDark(960, 540)}
  <div class="fill" style="background-image:linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);background-size:60px 60px"></div>
  <div class="abs eyebrow" data-e style="left:0;right:0;top:400px;text-align:center">Architecture</div>
  <div class="abs h-xl" data-h style="left:0;right:0;top:450px;text-align:center;color:#FAF7F3">${words('Under the *hood.*')}</div></div>`, (t, el) => {
  ringsDrift(el, t); slideUp($(el, '[data-e]'), t, 0.1); revealWords($(el, '[data-h]'), t, 0.25, 0.1);
  hideWords($(el, '[data-h]'), t, 2.9); $(el, '[data-e]').style.opacity = String(1 - prog(t, 2.9, 3.2));
});
sfx(beat(224) + 0.25, 'hit', 0.6);

// E2 · 125.45–150.0 · sơ đồ kiến trúc
const node = (id, x, y, w, h, title, sub, extra = '') => `<div class="card" data-n="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;padding:22px 26px;display:flex;flex-direction:column;justify-content:center;gap:8px;opacity:0">
  <div style="font-weight:800;font-size:30px;letter-spacing:-.01em">${title}</div><div class="mono" style="font-size:19px;line-height:1.5;color:#B9ADA3">${sub}</div>${extra}</div>`;
const fn = (id, label) => `<span class="mono" data-fn="${id}" style="display:inline-flex;align-items:center;gap:8px;padding:8px 14px;margin:6px 10px 0 0;border-radius:10px;font-size:18px;background:rgba(232,76,43,.12);color:#FFB59E;box-shadow:inset 0 0 0 1.5px rgba(232,76,43,.35)">🔒 ${label}</span>`;
const LINKS = [['browser', 'M960 228 L960 300'], ['api', 'M960 412 C 960 450, 520 440, 520 500'], ['api', 'M960 412 L960 500'], ['api', 'M960 412 C 960 450, 1400 440, 1400 500'],
  ['mods', 'M520 660 C 520 700, 760 700, 760 740'], ['mods', 'M960 660 L960 740'], ['mods', 'M1400 660 C 1400 700, 1160 700, 1160 740'],
  ['openai', 'M270 412 C 270 470, 400 470, 430 500'], ['sepay', 'M1650 412 C 1650 470, 1300 330, 1240 356']];
const PRINCIPLES = ['Balances computed from the ledger', 'Server re-prices every order', 'Webhooks are idempotent', 'Planner falls back if AI is down'];
scene('E2', beat(230), beat(275), `<div class="dark fill">${bgDark(960, 560)}
  <div class="fill" style="background-image:linear-gradient(rgba(255,255,255,.03) 1px, transparent 1px),linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px);background-size:60px 60px"></div>
  <div class="layer" data-cam>
    <div class="abs" data-vercel style="left:600px;top:96px;width:720px;height:338px;border-radius:30px;border:2px dashed rgba(255,255,255,.22);opacity:0"><div class="mono" style="position:absolute;left:24px;top:-34px;font-size:20px;color:#B9ADA3">▲ Vercel</div></div>
    <svg class="abs" style="left:0;top:0" width="1920" height="1080">${LINKS.map(([g, d], i) => `<path data-l="${i}" data-g="${g}" d="${d}" fill="none" stroke="#E84C2B" stroke-width="3" stroke-dasharray="7 9" opacity="0"/>`).join('')}</svg>
    ${node('browser', 690, 116, 540, 112, 'Browser · Next.js 15', 'App Router · phone + desktop · VI / EN')}
    ${node('api', 660, 300, 600, 112, 'API routes', 'zod validation · rate limits · streaming')}
    ${node('ai', 320, 500, 400, 160, 'lib/ai', 'RAG · GPT-4o mini<br>budget lock · taste')}
    ${node('pay', 760, 500, 400, 160, 'lib/payments', 'live prices · cart<br>VietQR orders')}
    ${node('wal', 1200, 500, 400, 160, 'lib/wallet', 'double-entry ledger<br>savings')}
    ${node('sb', 560, 740, 800, 250, 'Supabase', 'Postgres · <span data-pg>pgvector</span> · Auth · <span data-rls>Row-Level Security</span> · 14 tables', `<div style="margin-top:6px">${fn(0, 'activate_plan()')}${fn(1, 'confirm_order_payment()')}${fn(2, 'transfer_to_savings()')}</div>`)}
    ${node('openai', 80, 300, 380, 112, 'OpenAI', 'gpt-4o-mini · embedding-3-small')}
    ${node('sepay', 1460, 300, 380, 112, 'SePay sandbox', 'stands in for MoMo · webhook')}
    <div class="card mono" data-ledger style="left:1420px;top:760px;width:420px;padding:22px 26px;font-size:20px;line-height:1.8;opacity:0">
      <div style="color:#B9ADA3">wallet_ledger · this week</div>
      <div>budget <span style="float:right;color:#3FBF8F">+600.000</span></div><div>spend <span style="float:right;color:#FF8A80">−489.900</span></div><div>to_savings <span style="float:right;color:#FF8A80">−110.100</span></div>
      <div style="border-top:1px solid rgba(255,255,255,.15);margin-top:6px;padding-top:6px">balance = Σ <span style="float:right">0</span></div></div>
    <div class="chip" data-pk style="left:0;top:0;font-size:22px;padding:10px 18px;background:#E84C2B;color:#fff;opacity:0">payment · SVM3QJ9E</div>
    <div class="chip" data-dup style="left:0;top:0;font-size:22px;padding:10px 18px;background:rgba(255,255,255,.1);color:#B9ADA3;opacity:0">duplicate · ignored</div>
  </div>
  <div class="fill" data-dim style="background:rgba(20,17,16,.82);opacity:0"></div>
  ${PRINCIPLES.map((p, i) => `<div class="chip" data-pr="${i}" style="left:600px;top:${300 + i * 125}px;font-size:36px;opacity:0"><span class="dot"></span>${p}</div>`).join('')}
</div>`, (t, el) => {
  ringsDrift(el, t);
  const show = (id, at) => { const e = $(el, `[data-n="${id}"]`); const p = prog(t, at, at + 0.4); e.style.opacity = p; e.style.transform = `translateY(${(1 - eOut5(p)) * 30}px)`; return p; };
  show('browser', 0.3); const vp = prog(t, 1.2, 1.6); $(el, '[data-vercel]').style.opacity = vp;
  show('api', 2.4); show('ai', 3.4); show('pay', 3.6); show('wal', 3.8); show('sb', 4.6); show('openai', 5.2); show('sepay', 5.5);
  const groups = { browser: 2.4, api: 3.4, mods: 4.6, openai: 5.2, sepay: 5.5 };
  $$(el, '[data-l]').forEach((l) => { l.setAttribute('opacity', prog(t, groups[l.dataset.g], groups[l.dataset.g] + 0.4)); l.setAttribute('stroke-dashoffset', -t * 40); });
  const hl = (sel, a, b) => { const e = $(el, sel); const on = t >= a && t < b; e.style.color = on ? '#FF8A65' : ''; e.style.fontWeight = on ? 700 : ''; };
  hl('[data-pg]', 6.6, 9.5); hl('[data-rls]', 7.4, 9.5);
  // lời đọc 2: transaction có khoá + sổ cái kép
  [0, 1, 2].forEach((i) => { const f = $(el, `[data-fn="${i}"]`); const on = t >= 10.0 + i * 0.4 && t < 15.5; f.style.background = on ? 'rgba(232,76,43,.35)' : 'rgba(232,76,43,.12)'; f.style.boxShadow = on ? 'inset 0 0 0 1.5px #E84C2B, 0 0 30px rgba(232,76,43,.4)' : 'inset 0 0 0 1.5px rgba(232,76,43,.35)'; });
  const lg = $(el, '[data-ledger]'); lg.style.opacity = prog(t, 11.2, 11.6) * (1 - prog(t, 21.0, 21.4));
  ['pay', 'wal'].forEach((id) => { $(el, `[data-n="${id}"]`).style.boxShadow = t >= 9.8 && t < 15.5 ? 'inset 0 0 0 2px #E84C2B' : ''; });
  // lời đọc 3: webhook SePay → API → confirm_order_payment, gói trùng bị bỏ qua
  const pk = $(el, '[data-pk]'), dup = $(el, '[data-dup]');
  const route = [[1650, 356], [1260, 356], [960, 412], [960, 760]];
  const along = (p) => { const seg = Math.min(2, Math.floor(p * 3)); const f = p * 3 - seg; const a = route[seg], b = route[seg + 1]; return [lerp(a[0], b[0], eInOut(f)), lerp(a[1], b[1], eInOut(f))]; };
  const pp = prog(t, 16.2, 18.4); const [px, py] = along(pp); pk.style.opacity = prog(t, 16.0, 16.2) * (1 - prog(t, 18.6, 18.9)); pk.style.transform = `translate(${px - 130}px, ${py - 24}px)`;
  const dp = prog(t, 18.3, 19.6); const [dx, dy] = along(Math.min(dp, 0.55)); const back = eOut(prog(t, 19.6, 20.2));
  dup.style.opacity = prog(t, 18.2, 18.4) * (1 - prog(t, 20.2, 20.5)); dup.style.transform = `translate(${dx - 120 + back * 160}px, ${dy - 24 - back * 40}px)`;
  $(el, '[data-n="sepay"]').style.boxShadow = t >= 15.8 && t < 21 ? 'inset 0 0 0 2px #E84C2B' : '';
  // camera theo lời đọc
  camera($(el, '[data-cam]'), t, [[0, 960, 330, 1.2], [3.4, 960, 330, 1.2], [5.0, 960, 560, 0.92], [6.3, 960, 760, 1.12], [9.4, 960, 760, 1.12], [10.4, 1180, 760, 1.12], [15.0, 1180, 740, 1.12], [16.0, 1250, 500, 0.98], [20.6, 1250, 520, 0.98], [21.6, 960, 540, 0.9]]);
  $(el, '[data-dim]').style.opacity = prog(t, 21.2, 21.8) * 0.9;
  PRINCIPLES.forEach((_, i) => pop($(el, `[data-pr="${i}"]`), t, 21.6 + i * B, 0.3));
});
[0.3, 2.4, 3.4, 4.6, 5.2].forEach((x) => sfx(beat(230) + x, 'pop', 0.45));
sfx(beat(230) + 10.0, 'lock', 0.7); sfx(beat(230) + 16.2, 'whoosh', 0.4); sfx(beat(230) + 18.4, 'ting', 0.7); sfx(beat(230) + 19.6, 'block', 0.5);
PRINCIPLES.forEach((_, i) => sfx(beat(230) + 21.6 + i * B, 'pop', 0.55));
arcWipe(beat(275), C.cream);
