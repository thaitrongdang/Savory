# Tổng hợp hiệu ứng âm thanh (không cần thư viện mẫu) và đặt đúng thời điểm các cảnh đã đăng ký.
#   python tools/sfx.py  → audio/sfx.wav (48 kHz, stereo, 180 s) từ audio/sfx.json (render.mjs ghi ra)
import json, os
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.002, d=0.1):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d); return e
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)
def sweep(f0, f1, d, curve=1.0):
    t = t_(d); k = (t / d) ** curve; f = f0 + (f1 - f0) * k; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def norm(x, peak=0.9): m = np.max(np.abs(x)) or 1; return x / m * peak

def pop():
    x = sweep(950, 520, 0.09, 0.6) * env(int(0.09 * SR), 0.001, 0.035)
    return norm(x + 0.15 * hp(rng.standard_normal(len(x)), 3000) * env(len(x), 0.0005, 0.006), 0.55)
def tick(): x = np.sin(2 * np.pi * 2300 * t_(0.04)) * env(int(0.04 * SR), 0.0005, 0.009); return norm(x, 0.4)
def click():
    n = rng.standard_normal(int(0.03 * SR)); return norm(bp(n, 2500, 7000) * env(len(n), 0.0003, 0.005) + 0.5 * np.pad(tick(), (0, 0))[:len(n)], 0.5)
def type_():
    out = np.zeros(int(0.6 * SR))
    for k in range(7):
        s = int((0.05 + k * 0.075 + rng.uniform(-0.01, 0.01)) * SR); c = click() * rng.uniform(0.5, 0.9); out[s:s + len(c)] += c[:len(out) - s]
    return norm(out, 0.4)
def whoosh(d=0.5):
    n = rng.standard_normal(int(d * SR)); t = t_(d); out = np.zeros_like(n)
    for i in range(0, len(n), 960):  # bộ lọc trượt theo thời gian
        f = 400 + 3500 * np.sin(np.pi * min(1, i / len(n))) ; seg = slice(i, i + 960); out[seg] = n[seg]
    out = bp(out, 300, 4500); e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return norm(out * e, 0.6)
def riser(d=1.5):
    t = t_(d); n = hp(rng.standard_normal(len(t)), 800) * (t / d) ** 2.2
    s = sweep(180, 1400, d, 1.6) * (t / d) ** 2 * 0.5
    x = n * 0.6 + s; x[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR)); return norm(x, 0.55)
def riser_s(): return riser(0.8) * 0.7
def impact():
    d = 1.8; t = t_(d); boom = sweep(95, 42, d, 0.35) * np.exp(-t / 0.55)
    thump = lp(rng.standard_normal(len(t)), 300) * np.exp(-t / 0.08)
    tail = lp(rng.standard_normal(len(t)), 2500) * np.exp(-t / 0.6) * 0.12
    return norm(boom + 0.6 * thump + tail, 0.95)
def hit():
    d = 0.5; t = t_(d); x = sweep(140, 60, d, 0.4) * np.exp(-t / 0.16) + 0.5 * bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.03)
    return norm(x, 0.75)
def sparkle():
    out = np.zeros(int(1.0 * SR))
    for k in range(12):
        f = rng.uniform(3000, 7000); s = int(rng.uniform(0, 0.6) * SR); p = np.sin(2 * np.pi * f * t_(0.25)) * env(int(0.25 * SR), 0.001, 0.06)
        out[s:s + len(p)] += p * rng.uniform(0.3, 0.8)
    return norm(out, 0.35)
def swell():
    d = 1.3; t = t_(d); x = lp(rng.standard_normal(len(t)), 1800) * (t / d) ** 2 + 0.3 * np.sin(2 * np.pi * 110 * t) * (t / d) ** 2
    x[-int(0.08 * SR):] *= np.linspace(1, 0, int(0.08 * SR)); return norm(x, 0.45)
def strike():
    d = 0.16; t = t_(d); x = bp(rng.standard_normal(len(t)), 1800, 5000) * np.exp(-t / 0.05) + 0.3 * sweep(1800, 600, d) * np.exp(-t / 0.05)
    return norm(x, 0.5)
def block():
    d = 0.18; t = t_(d); x = np.sin(2 * np.pi * 150 * t) * np.exp(-t / 0.06) + 0.25 * np.sign(np.sin(2 * np.pi * 75 * t)) * np.exp(-t / 0.04)
    return norm(lp(x, 2000), 0.5)
def data():
    out = np.zeros(int(1.3 * SR))
    for k in range(18):
        f = rng.choice([1320, 1760, 2093, 2637]); s = int(k * 0.065 * SR); p = np.sin(2 * np.pi * f * t_(0.04)) * env(int(0.04 * SR), 0.001, 0.012)
        out[s:s + len(p)] += p * rng.uniform(0.3, 0.7)
    return norm(out, 0.3)
def tone(seq, d=0.14, dec=0.1):
    out = []
    for f in seq:
        t = t_(d); out.append((np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(len(t), 0.003, dec))
    return np.concatenate(out)
def error(): return norm(tone([620, 440]), 0.35)
def success(): return norm(tone([660, 880], 0.16, 0.18), 0.45)
def bell(f0, d=1.0):
    t = t_(d); x = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t / dd) for r, a, dd in [(1, 1, 0.5), (2.76, 0.5, 0.25), (5.4, 0.25, 0.12), (8.9, 0.1, 0.06)])
    return x * np.minimum(1, t / 0.002)
def ting(): return norm(bell(1760), 0.5)
def coin():
    a = bell(1500, 0.8); b = bell(2250, 0.9); out = np.zeros(int(1.0 * SR)); out[:len(a)] += a; s = int(0.07 * SR); out[s:s + len(b)] += b[:len(out) - s]
    return norm(out, 0.55)
def lock():
    c = click(); m = bell(2900, 0.3) * 0.4; out = np.zeros(int(0.4 * SR)); out[:len(c)] += c; s = int(0.06 * SR); out[s:s + len(m)] += m[:len(out) - s]
    return norm(out, 0.5)

GEN = {'pop': pop, 'tick': tick, 'click': click, 'type': type_, 'whoosh': whoosh, 'riser': riser, 'riser_s': riser_s, 'impact': impact, 'hit': hit,
       'sparkle': sparkle, 'swell': swell, 'strike': strike, 'block': block, 'data': data, 'error': error, 'success': success, 'ting': ting, 'coin': coin, 'lock': lock}
# âm thanh "tới đích" ở cuối (riser, swell) được đặt sao cho kết thúc đúng mốc thời gian đã đăng ký + độ dài
LEAD = {'riser': 0.0, 'swell': 0.0}

cues = json.load(open(os.path.join(ROOT, 'audio', 'sfx.json')))
total = 180.0; L = np.zeros((int(total * SR), 2))
for time, kind, gain in cues:
    x = GEN[kind]() * gain * 0.8
    s = int(time * SR); n = min(len(x), len(L) - s)
    if n <= 0: continue
    pan = {'whoosh': 0.25, 'pop': 0.1, 'tick': -0.1}.get(kind, 0) * (1 if int(time * 10) % 2 else -1)
    L[s:s + n, 0] += x[:n] * (1 - pan); L[s:s + n, 1] += x[:n] * (1 + pan)
peak = np.max(np.abs(L)); L = L / max(1, peak / 0.95)
wavfile.write(os.path.join(ROOT, 'audio', 'sfx.wav'), SR, (L * 32767).astype(np.int16))
print('sfx.wav', len(cues), 'cues, peak', round(float(peak), 2))
