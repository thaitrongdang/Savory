# python tools/sheet.py out.png  → ghép tất cả out/stills/*.png thành lưới 3 cột có nhãn thời gian
import sys, glob, os
from PIL import Image, ImageDraw
out = sys.argv[1]; times = [float(x) for x in sys.argv[2:]]
fs = sorted(glob.glob('out/stills/t-*.png'))
if times: fs = [f for f in fs if float(os.path.basename(f)[2:-4]) in times]
ims = [Image.open(f).resize((640, 360)) for f in fs]; cols = 3; rows = (len(ims) + cols - 1) // cols
s = Image.new('RGB', (640 * cols, 380 * rows), 'white'); d = ImageDraw.Draw(s)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = (i % cols) * 640, (i // cols) * 380; s.paste(im, (x, y + 20)); d.text((x + 6, y + 4), os.path.basename(f), fill='black')
s.save(out); print(out, len(ims))
