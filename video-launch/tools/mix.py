# Trộn nhạc + giọng đọc + hiệu ứng → audio/mix.wav, chuẩn hoá 2 lượt về -14 LUFS / -1 dBTP.
#   python tools/mix.py            (cần audio/sfx.wav từ tools/sfx.py)
#   python tools/mix.py --mux      (thêm: ghép với out/picture.mp4 → out/savory-launch-3min.mp4)
import json, os, re, subprocess, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FF = os.environ.get('FFMPEG', r'C:\Users\PC\miniconda3\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe')
cfg = open(os.path.join(ROOT, 'config.js'), encoding='utf8').read()
VO = re.findall(r"\['((?:line|core)-\d\d)', ([\d.]+),", cfg)
SEGS = [tuple(map(float, m)) for m in re.findall(r'\[([\d.]+), ([\d.]+)\]', cfg.split('musicSegments:')[1].split('],\n')[0] + ']')]
TOTAL = 180.0
VO_DIR = os.path.join(ROOT, '..', 'video-assets', 'vo'); MUSIC = os.path.join(ROOT, '..', 'video-assets', 'music', 'savory-bg.mp3')

def build(extra_out):
    ins = ['-i', MUSIC, '-i', os.path.join(ROOT, 'audio', 'sfx.wav')] + sum([['-i', os.path.join(VO_DIR, f + '.mp3')] for f, _ in VO], [])
    f = []
    # nhạc: các đoạn cắt đúng ô nhịp, nối bằng crossfade 30 ms
    for i, (v0, tr) in enumerate(SEGS):
        v1 = SEGS[i + 1][0] if i + 1 < len(SEGS) else TOTAL
        f.append(f'[0:a]atrim={tr:.4f}:{tr + (v1 - v0) + 0.03:.4f},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo[m{i}]')
    cur = '[m0]'
    for i in range(1, len(SEGS)): f.append(f'{cur}[m{i}]acrossfade=d=0.03:c1=tri:c2=tri[mx{i}]'); cur = f'[mx{i}]'
    f.append(f'{cur}apad=whole_dur={TOTAL},atrim=0:{TOTAL},afade=t=in:st=0:d=0.4,afade=t=out:st={TOTAL - 1.5}:d=1.5,volume=0.5[music]')
    # giọng đọc
    tags = []
    for k, (fn, st) in enumerate(VO):
        d = int(round(float(st) * 1000)); f.append(f'[{k + 2}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={d}|{d}[v{k}]'); tags.append(f'[v{k}]')
    f.append(f'{"".join(tags)}amix=inputs={len(tags)}:normalize=0,apad=whole_dur={TOTAL},atrim=0:{TOTAL},highpass=f=80,equalizer=f=3500:t=q:w=1:g=2,acompressor=threshold=0.1:ratio=3:attack=5:release=120,volume=1.5[vo]')
    f.append('[vo]asplit=2[vo1][vosc]')
    f.append('[music][vosc]sidechaincompress=threshold=0.02:ratio=7:attack=20:release=450[duck]')
    f.append('[1:a]volume=0.75[fx]')
    f.append('[duck][vo1][fx]amix=inputs=3:normalize=0[pre]')
    return [FF, '-y', '-hide_banner'] + ins + ['-filter_complex', ';'.join(f + [extra_out])]

# lượt 1: đo loudness
cmd = build('[pre]loudnorm=I=-14:TP=-1.6:LRA=11:print_format=json[o]') + ['-map', '[o]', '-f', 'null', '-']
err = subprocess.run(cmd, capture_output=True, text=True).stderr
m = json.loads(err[err.rindex('{'):err.rindex('}') + 1])
# lượt 2: chuẩn hoá tuyến tính theo số đo
ln = f"loudnorm=I=-14:TP=-1.6:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
out = os.path.join(ROOT, 'audio', 'mix.wav')
subprocess.run(build(f'[pre]{ln},aresample=48000[o]') + ['-map', '[o]', '-t', str(TOTAL), out], check=True, capture_output=True)
# kiểm tra lại
chk = subprocess.run([FF, '-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = re.findall(r'I:\s+(-?[\d.]+) LUFS', chk)[-1]; TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', chk)[-1]
print(f'mix.wav  integrated {I} LUFS · true peak {TP} dBTP')
if '--mux' in sys.argv:
    pic = os.path.join(ROOT, 'out', 'picture.mp4'); final = os.path.join(ROOT, 'out', 'savory-launch-3min.mp4')
    subprocess.run([FF, '-y', '-loglevel', 'error', '-i', pic, '-i', out, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', final], check=True)
    print('->', final)
