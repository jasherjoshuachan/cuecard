#!/usr/bin/env python3
"""Store art from real app captures. See README.md. Usage: make.py <captures> play|ios|ios-large <output folder>"""
import pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
# capture, white line, grey line, and whether the phone hangs from the top with the words under it
SHOTS = [
    ('1-ready', 'Your words,', 'right under the lens.', False),
    ('2-recording', 'One scene at a time.', 'Read it. Record it.', False),
    ('3-review', 'Missed a line?', 'Retake that scene.', False),
    ('4-safe-zones', 'See what apps cover', 'before you record.', False),
    ('5-export', 'One full video,', 'or every clip.', True),
]
# canvas, headline (top, size), phone (top, screen width), corner radius of the screen
LAYOUT = {
    'play': dict(w=1080, h=1920, ht=110, fs=84, pt=356, pw=690, r=62),
    'ios': dict(w=1206, h=2622, ht=190, fs=104, pt=560, pw=972, r=116),
    'ios-large': dict(w=1320, h=2868, ht=208, fs=114, pt=613, pw=1064, r=127),
}
PAD, LINE = 14, 1.1
BASE = '''*{box-sizing:border-box;margin:0}body{background:#0a0a0b;font-family:"Inter Display",Inter,sans-serif;overflow:hidden;position:relative;
-webkit-font-smoothing:antialiased}.a{position:absolute}h1{font-weight:600;line-height:%s;letter-spacing:-.025em;color:#fff}h1 span{color:#8e8e93}''' % LINE


def shot_html(k, img, one, two, hangs):
    # The same gap between phone and words on every picture, whichever comes first.
    gap = k['pt'] - k['ht'] - 2 * LINE * k['fs']
    words = f"bottom:{k['ht']}px" if hangs else f"top:{k['ht']}px"
    phone = f"bottom:{k['ht'] + 2 * LINE * k['fs'] + gap}px" if hangs else f"top:{k['pt']}px"
    side = (k['w'] - k['pw']) / 2 - PAD
    return f'''<meta charset="utf-8"><style>{BASE}body{{width:{k['w']}px;height:{k['h']}px}}h1{{left:0;right:0;{words};text-align:center;font-size:{k['fs']}px}}
.phone{{left:{side}px;{phone};padding:{PAD}px;background:#000;border-radius:{k['r'] + PAD}px;box-shadow:0 0 0 5px #3a3a3d}}
img{{display:block;width:{k['pw']}px;border-radius:{k['r']}px}}</style>
<div class="a phone"><img src="{img.resolve().as_uri()}"></div><h1 class="a">{one}<br><span>{two}</span></h1>'''


# The app icon's own shapes: a card with lines and the record button.
BANNER = f'''<meta charset="utf-8"><style>{BASE}body{{width:1024px;height:500px}}h1{{left:72px;top:174px;font-size:69px}}
.card{{left:660px;top:128px;width:290px;height:206px;border-radius:30px;background:#1c1c1e;border:3px solid #3a3a3d}}
.l{{height:20px;border-radius:10px;background:#fff;left:34px}}.rec{{left:868px;top:282px;width:98px;height:98px;border-radius:50%;background:#ff3b30;box-shadow:0 0 0 10px #0a0a0b}}</style>
<h1 class="a">Read one scene.<br><span>Record it. Next.</span></h1>
<div class="a card"><div class="a l" style="top:42px;width:216px"></div><div class="a l" style="top:82px;width:182px"></div><div class="a l" style="top:122px;width:118px;background:#8e8e93"></div></div>
<div class="a rec"></div>'''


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
    missing = [name for name, *_ in SHOTS if not (caps / f'{name}.png').is_file()]
    if missing:
        sys.exit(f'missing in {caps}: ' + ', '.join(f'{name}.png' for name in missing))
    jobs = [(shot_html(k, caps / f'{name}.png', *text), k['w'], k['h'], out / f'{kind}-{i}.png') for i, (name, *text) in enumerate(SHOTS, 1)]
    if kind == 'play':
        jobs.append((BANNER, 1024, 500, out / 'play-banner.png'))
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(render, jobs))


if __name__ == '__main__':
    main()
