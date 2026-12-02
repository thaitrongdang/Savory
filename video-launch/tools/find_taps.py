# Dò cú bấm trong clip app: lúc quay, mỗi lần chạm có một vòng tròn mờ viền trắng loang ra (~0,5 s).
# Tìm vết tròn nhỏ mới xuất hiện giữa hai khung liên tiếp → thời điểm + vị trí (tỉ lệ 0..1 trên màn hình).
#   python tools/find_taps.py  → audio/taps.json  { "r04-plan": [[giây, x, y], ...], ... }
import cv2, json, os, glob, numpy as np
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
out = {}
for path in sorted(glob.glob(os.path.join(ROOT, 'proxy', 'r*.mp4'))):
    name = os.path.basename(path)[:-4]
    cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS); prev = None; i = 0; cands = []
    while True:
        ok, fr = cap.read()
        if not ok: break
        g = cv2.cvtColor(cv2.resize(fr, None, fx=0.5, fy=0.5), cv2.COLOR_BGR2GRAY).astype(np.int16)
        h, w = g.shape
        if prev is not None and i % 2 == 0:
            d = (np.abs(g - prev) > 6).astype(np.uint8) * 255
            d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
            n, lab, st, cen = cv2.connectedComponentsWithStats(d)
            big = (st[1:, cv2.CC_STAT_AREA] > 0.02 * w * h).any() if n > 1 else False
            if not big:  # bỏ khung cuộn / chuyển trang (thay đổi lớn)
                for k in range(1, n):
                    x, y, bw, bh, a = st[k]
                    if 14 <= bw <= 42 and 14 <= bh <= 42 and 0.75 < bw / bh < 1.33 and a > 0.45 * bw * bh:
                        cands.append((i / fps, (x + bw / 2) / w, (y + bh / 2) / h))
        prev = g; i += 1
    # gom các phát hiện gần nhau (một vòng loang kéo dài ~0,5 s) → lấy thời điểm đầu
    taps = []
    for t, x, y in cands:
        if taps and t - taps[-1][0] < 0.7 and abs(x - taps[-1][1]) < 0.08 and abs(y - taps[-1][2]) < 0.06: continue
        taps.append([round(t - 1 / fps, 3), round(x, 3), round(y, 3)])
    out[name] = taps
    print(name, taps)
json.dump(out, open(os.path.join(ROOT, 'audio', 'taps.json'), 'w'), indent=1)
