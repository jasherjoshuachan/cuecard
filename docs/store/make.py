#!/usr/bin/env python3
"""Store art from real app captures. See README.md. Usage: make.py <captures> play|ios|ios-large <output folder>"""
import pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
RED = '#E8352B'
SHOTS = [
    ('1-ready', 'Your script, right<br>under the lens'),
    ('2-recording', 'Rehearse first,<br>record when ready'),
    ('3-review', 'Retake one scene,<br>keep the rest'),
    ('4-safe-zones', 'Keep clear of buttons<br>and captions'),
    ('5-export', 'Save one video,<br>or every clip'),
]
# canvas, card (top, height), headline size, phone (top, width), corner radius
LAYOUT = {
    'play': dict(w=1080, h=1920, ct=56, ch=300, fs=80, pt=330, pw=680, r=64),
    'ios': dict(w=1206, h=2622, ct=84, ch=400, fs=92, pt=440, pw=960, r=104),
    'ios-large': dict(w=1320, h=2868, ct=92, ch=438, fs=100, pt=482, pw=1050, r=114),
}
BASE = '*{box-sizing:border-box;margin:0}body{font-family:Inter,system-ui,sans-serif;background:%s;overflow:hidden;position:relative;-webkit-font-smoothing:antialiased}' % RED


def shot_html(k, img, text):
    side = (k['w'] - k['pw'] - 24) // 2
    return f'''<meta charset="utf-8"><style>{BASE}body{{width:{k['w']}px;height:{k['h']}px}}
.card{{position:absolute;z-index:2;top:{k['ct']}px;left:64px;right:64px;height:{k['ch']}px;background:#fff;color:#111;border-radius:30px;
display:flex;align-items:center;padding:0 64px;font-size:{k['fs']}px;line-height:1.12;font-weight:700;letter-spacing:-.02em}}
.phone{{position:absolute;top:{k['pt']}px;left:{side}px;border:12px solid #111;border-radius:{k['r'] + 12}px;background:#000;overflow:hidden}}
img{{display:block;width:{k['pw']}px}}</style>
<div class="phone"><img src="{img.resolve().as_uri()}"></div><div class="card"><div>{text}</div></div>'''


BANNER = f'''<meta charset="utf-8"><style>{BASE}body{{width:1024px;height:500px}}
.card{{position:absolute;left:92px;top:74px;width:840px;height:352px;background:#fff;color:#111;border-radius:26px;padding:52px 58px;
font-size:87px;line-height:1.1;font-weight:750;letter-spacing:-.026em}}
.rec{{position:absolute;left:786px;top:286px;width:198px;height:198px;border-radius:50%;background:{RED};border:14px solid {RED};box-shadow:inset 0 0 0 16px #fff}}</style>
<div class="card">Read one scene.<br>Record it. Next.</div><div class="rec"></div>'''


def render(job):
    html, w, h, out = job
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        page = pathlib.Path(tmp, 'p.html')
        page.write_text(html)
        subprocess.run([CHROME, '--headless=new', f'--user-data-dir={tmp}/c', '--hide-scrollbars', '--allow-file-access-from-files',
                        f'--window-size={w},{h}', f'--screenshot={out}', page.as_uri()], check=True, capture_output=True, timeout=60)


def main():
    caps, kind, out = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path(sys.argv[3]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    k = LAYOUT[kind]
    jobs = [(shot_html(k, caps / f'{name}.png', text), k['w'], k['h'], out / f'{kind}-{i}.png') for i, (name, text) in enumerate(SHOTS, 1)]
    if kind == 'play':
        jobs.append((BANNER, 1024, 500, out / 'play-banner.png'))
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(render, jobs))


if __name__ == '__main__':
    main()
