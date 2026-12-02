// ACT D · KẾT QUẢ & TÍNH NĂNG (90.0 → 122.18): nền sáng, app thật trong điện thoại, camera đẩy vào cho chữ luôn đọc được.

// D1 · 90.0–96.0 · Một tuần, trong ngân sách
scene('D1', beat(165), beat(176), `${bgLight(1250, 540)}
  <div class="layer" data-cam>
    <div class="abs" data-ph style="left:1020px;top:70px"></div>
    <div class="abs eyebrow" style="left:150px;top:250px">Your week, planned</div>
    <div class="abs" style="left:150px;top:300px;white-space:nowrap"><span class="num" data-v style="font-weight:900;font-size:150px;letter-spacing:-.05em">0đ</span></div>
    <div class="abs h-s" data-of style="left:156px;top:470px;color:#7A6F66">of a 600.000đ budget</div>
    ${['14 meals', '0 allergens', '110.100đ left over'].map((x, i) => `<div class="chip" data-c="${i}" style="left:150px;top:${590 + i * 110}px"><span class="dot" style="background:${[C.orange, C.mint, C.breakfast][i]}"></span>${x}</div>`).join('')}
  </div>`, (t, el) => {
  if (!el._i) { $(el, '[data-ph]').appendChild(phone(shot('05-plan'), 920)); el._i = 1; }
  ringsDrift(el, t);
  camera($(el, '[data-cam]'), t, [[0, 960, 540, 1.0], [6, 990, 520, 1.04]]);
  $(el, '[data-ph]').style.transform = `perspective(2600px) rotateY(${lerp(-12, -4, eOut(prog(t, 0, 6)))}deg) translateY(${Math.sin(t * 1.3) * 6}px)`;
  counter($(el, '[data-v]'), t, 0.4, 1.0, N.spend); slideUp($(el, '[data-of]'), t, 0.9);
  [0, 1, 2].forEach((i) => pop($(el, `[data-c="${i}"]`), t, 1.6 + i * B, 0.3));
});
[0, 1, 2].forEach((i) => sfx(beat(165) + 1.6 + i * B, 'pop', 0.6));

// D2 · 96.0–102.0 · Lịch tháng + dinh dưỡng mỗi ngày · công thức theo khẩu phần
const vCal = vid('r05-calendar'), vRec = vid('r06-recipe');
scene('D2', beat(176), beat(187), `${bgLight()}<div class="layer" data-cam>
  <div class="abs" data-a style="left:270px;top:150px"></div>
  <div class="abs" data-b style="left:1060px;top:150px"></div>
  <div class="abs h-s" data-la style="left:170px;width:690px;top:64px;text-align:center">Month calendar · <span style="color:#E84C2B">daily nutrition</span></div>
  <div class="abs h-s" data-lb style="left:960px;width:690px;top:64px;text-align:center">Recipes that <span style="color:#E84C2B">scale with servings</span></div></div>`, (t, el) => {
  if (!el._i) { $(el, '[data-a]').appendChild(phone(vCal, 860)); $(el, '[data-b]').appendChild(phone(vRec, 860)); el._i = 1; }
  ringsDrift(el, t); seek(vCal, 0.3 + t * 1.25); seek(vRec, 3.2 + t * 1.15);
  const pa = $(el, '[data-a] .phone'), pb = $(el, '[data-b] .phone');
  camTapZoom($(el, '[data-cam]'), t, D2_CAL, pa, 0.28);
  slideUp($(el, '[data-la]'), t, 0.15); slideUp($(el, '[data-lb]'), t, 0.5);
  const ent = (e, d) => { const p = eOut5(prog(t, d, d + 0.6)); e.style.transform = `translateY(${(1 - p) * 120 + Math.sin(t * 1.2 + d) * 6}px)`; e.style.opacity = p; };
  ent($(el, '[data-a]'), 0); ent($(el, '[data-b]'), 0.2);
});

const D2_CAL = tapsAt(TAPS['r05-calendar'], 0.3, 1.25, 0, 6), D2_REC = tapsAt(TAPS['r06-recipe'], 3.2, 1.15, 0.2, 6);
clickSfx(beat(176), D2_CAL); clickSfx(beat(176), D2_REC);

// D3 · 102.0–114.0 · So giá thật Co.op vs GO!, rồi trả bằng MoMo (bản demo: sandbox SePay mô phỏng MoMo)
const vCart = vid('r07-cart'), vPay = vid('r11-delivery');
// clip r11 (quay lại 02/12, mô hình MoMo): bấm Simulate 1,45 s → Confirmed 2,5 s → soạn hàng 6,0 s → đang giao 10,0 s → đã giao 33,7 s
const PAY_OK = 8.6, FF_A = 8.9, FF_B = 11.3, FF_SRC = [2.9, 34.9];
const paySrc = (t) => (t < FF_A ? -0.1 + (t - 6) : t < FF_B ? FF_SRC[0] + (FF_SRC[1] - FF_SRC[0]) * eInOut(prog(t, FF_A, FF_B)) : FF_SRC[1] + (t - FF_B));
const srcToT = (s) => { for (let t = FF_A; t < FF_B; t += 0.005) if (paySrc(t) >= s) return t; return FF_B; };
scene('D3', beat(187), beat(209), `${bgLight(1300, 540)}
  <div class="abs" data-ph style="left:1180px;top:70px"></div>
  <div class="abs" data-bars style="left:150px;top:260px;width:860px">
    <div class="eyebrow">Real supermarket prices</div>
    <div style="font-weight:700;font-size:38px;margin-top:40px">Co.op Online</div>
    <div style="position:relative;height:90px;margin-top:14px"><div data-b1 style="height:90px;border-radius:22px;background:#D9CFC6;width:0"></div><div data-v1 class="num" style="position:absolute;left:26px;top:16px;font-weight:800;font-size:50px">627.700đ</div></div>
    <div style="font-weight:700;font-size:38px;margin-top:40px">GO!</div>
    <div style="position:relative;height:90px;margin-top:14px"><div data-b2 style="height:90px;border-radius:22px;background:#E84C2B;width:0"></div><div data-v2 class="num" style="position:absolute;left:26px;top:16px;font-weight:800;font-size:50px;color:#fff">489.900đ</div></div>
    <div class="chip" data-best style="position:relative;margin-top:40px;background:#1C1A18;color:#fff">Cheapest store, picked automatically</div>
  </div>
  <div class="abs" data-pay style="left:150px;top:330px;width:900px">
    <div class="eyebrow">Pay in seconds</div>
    <div class="h-l" style="margin-top:24px">VietQR <span style="color:#E84C2B">→</span><br>confirmed</div>
    <div class="h-s" style="margin-top:20px;color:#7A6F66">scan with MoMo · no receipts<br><span style="font-size:30px">demo runs on a SePay sandbox</span></div>
    <div class="chip" data-ff style="position:relative;margin-top:34px;background:#1C1A18;color:#fff;font-size:28px;padding:14px 24px"><span class="mono" style="color:#FF8A65">▶▶ 10×</span>&nbsp; live delivery status</div>
    <div class="chip" data-del style="position:relative;margin-top:18px;font-size:30px"><span class="dot" style="background:#3FBF8F"></span>Delivered to your door</div>
    <div data-chk style="position:absolute;left:640px;top:70px;width:150px;height:150px;border-radius:50%;background:#E84C2B;display:flex;align-items:center;justify-content:center;box-shadow:0 20px 50px rgba(232,76,43,.4)"><svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>
  </div>`, (t, el) => {
  if (!el._i) { el._s = multiScreen([vCart, vPay]); $(el, '[data-ph]').appendChild(phone(el._s, 920)); el._i = 1; }
  ringsDrift(el, t); const first = t < 6; el._s.show(first ? 0 : 1);
  if (first) seek(vCart, 0.4 + t * 1.95); else seek(vPay, paySrc(t));
  tapZoom($(el, '[data-ph] .phone'), t, D3_TAPS, 0.4);
  $(el, '[data-ph]').style.transform = `perspective(2600px) rotateY(-8deg) translateY(${Math.sin(t * 1.2) * 6}px)`;
  const bars = $(el, '[data-bars]'); bars.style.opacity = 1 - prog(t, 5.6, 5.9);
  $(el, '[data-b1]').style.width = `${eOut5(prog(t, 0.5, 1.4)) * 860}px`; $(el, '[data-b2]').style.width = `${eOut5(prog(t, 0.8, 1.7)) * 860 * N.go / N.coop}px`;
  $(el, '[data-v1]').style.opacity = prog(t, 1.2, 1.4); $(el, '[data-v2]').style.opacity = prog(t, 1.5, 1.7); pop($(el, '[data-best]'), t, 2.4);
  const pay = $(el, '[data-pay]'); pay.style.opacity = prog(t, 6.2, 6.5); revealWords(pay, t, 6.2);
  const ff = $(el, '[data-ff]'); pop(ff, t, FF_A, 0.3); fadeOut(ff, t, FF_B + 0.1, 0.3); pop($(el, '[data-del]'), t, srcToT(33.9), 0.32);
  const ck = $(el, '[data-chk]'); const cp = prog(t, PAY_OK, PAY_OK + 0.4); ck.style.transform = `scale(${t < PAY_OK ? 0.0001 : eBack(cp)})`;
});
sfx(beat(187) + 0.5, 'whoosh', 0.4); sfx(beat(187) + 2.4, 'pop', 0.6); sfx(beat(187) + 6.0, 'whoosh', 0.5); sfx(beat(187) + PAY_OK, 'ting', 0.9);
sfx(beat(187) + FF_A, 'riser_s', 0.5); [6.0, 10.0].forEach((s) => sfx(beat(187) + srcToT(s), 'tick', 0.7)); sfx(beat(187) + srcToT(33.9), 'success', 0.8);

const D3_TAPS = [...tapsAt(TAPS['r07-cart'], 0.4, 1.95, 0, 5.8), ...tapsAt(TAPS['r11-delivery'], -6.1, 1, 6.2, 12)]; clickSfx(beat(187), D3_TAPS);

// D4 · 114.0–122.18 · Phần dư bay theo vòng cung vào sổ tiết kiệm
const vWal = vid('r09-wallet');
scene('D4', beat(209), beat(224), `${bgLight(1300, 540)}
  <div class="abs" data-ph style="left:1180px;top:70px"></div>
  <div class="abs eyebrow" style="left:150px;top:300px">Real savings</div>
  <div class="abs body" data-yr style="left:150px;top:360px;font-size:34px">≈ saved per year</div>
  <div class="abs num" data-y style="left:150px;top:410px;font-weight:900;font-size:150px;letter-spacing:-.05em;color:#E84C2B">0đ</div>
  <div class="abs h-s" data-led style="left:156px;top:600px;color:#7A6F66">Back to your MoMo savings.<br>Savory never holds your money.</div>
  <svg class="abs" style="left:0;top:0" width="1920" height="1080"><path data-path d="M420 820 Q 900 120 1390 330" fill="none" stroke="rgba(232,76,43,.35)" stroke-width="3" stroke-dasharray="4 10"/></svg>
  <div class="chip" data-coin style="left:0;top:0;background:#E84C2B;color:#fff;font-weight:800;font-size:46px">+110.100đ</div>`, (t, el) => {
  if (!el._i) { el._s = multiScreen([vWal, imgEl(P.screens + '13-wallet.png')]); $(el, '[data-ph]').appendChild(phone(el._s, 920)); el._i = 1; }
  ringsDrift(el, t); el._s.show(t < 2.9 ? 0 : 1); seek(vWal, 2.42 + t * 0.95); tapZoom($(el, '[data-ph] .phone'), t, D4_TAPS);
  $(el, '[data-ph]').style.transform = `perspective(2600px) rotateY(-8deg) translateY(${Math.sin(t * 1.2) * 6}px)`;
  // đồng tiền dư bay theo đường cong (vòng cung chiếc bát) vào thẻ tiết kiệm
  const path = $(el, '[data-path]'); const L = path.getTotalLength(); const fp = eInOut(prog(t, 0.6, 1.9)); const pt = path.getPointAtLength(L * fp);
  const coin = $(el, '[data-coin]'); coin.style.opacity = prog(t, 0.4, 0.6) * (1 - prog(t, 1.85, 2.05)); coin.style.transform = `translate(${pt.x - 120}px, ${pt.y - 45}px) scale(${1 - 0.35 * fp})`;
  path.style.opacity = 1 - prog(t, 2.0, 2.4);
  slideUp($(el, '[data-yr]'), t, 2.2); counter($(el, '[data-y]'), t, 2.4, 1.0, N.yearly); $(el, '[data-y]').style.opacity = prog(t, 2.3, 2.5);
  slideUp($(el, '[data-led]'), t, 3.6);
});
sfx(beat(209) + 0.5, 'whoosh', 0.5); sfx(beat(209) + 1.9, 'coin', 0.9); sfx(beat(209) + 2.4, 'riser_s', 0.4);
const D4_TAPS = tapsAt(TAPS['r09-wallet'], 2.42, 0.95, 0, 2.88); clickSfx(beat(209), D4_TAPS);
arcWipe(beat(224), C.dark);
