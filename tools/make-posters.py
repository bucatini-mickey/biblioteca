# py tools/make-posters.py <image> <"Title|Year"> [<image> <"Title|Year"> ...]
# Rosemary only: the user's custom Letterboxd posters as 8-bit pictures in the Reel Ledger's own 16 inks,
# 1:1 pixels (72 x 112, nine cells by seven). Writes data/reel-posters.json (never in git); make-reel.mjs
# folds it into the ledger. The images themselves are not kept.
import json, sys
from pathlib import Path
from PIL import Image

PALETTE = ['#0d0c0b', '#23211e', '#7a7468', '#aca595', '#ece4cf', '#fffaf0', '#ff8000', '#00e054', '#40bcf4', '#c0392b', '#e0b84f', '#0e5a32', '#145a7a', '#141a26', '#5b3b6b', '#5d432c']
W, H = 72, 112
pal = Image.new('P', (1, 1))
flat = [int(c[i:i + 2], 16) for c in PALETTE for i in (1, 3, 5)]
pal.putpalette(flat + flat[:3] * (256 - len(PALETTE)))
out_path = Path(__file__).resolve().parent.parent / 'data' / 'reel-posters.json'
out = json.loads(out_path.read_text('utf-8')) if out_path.exists() else {}
args = sys.argv[1:]
for img, key in zip(args[::2], args[1::2]):
	im = Image.open(img).convert('RGB').resize((W, H), Image.LANCZOS)
	# only the inks this poster leans on (1% of it undithered), so dithering cannot scatter stray colours
	plain = list(im.quantize(palette=pal, dither=Image.Dither.NONE).getdata())
	used = [i for i in range(len(PALETTE)) if plain.count(i) >= 0.01 * len(plain)] or [0, 4]
	sub = Image.new('P', (1, 1))
	sflat = [int(PALETTE[i][j:j + 2], 16) for i in used for j in (1, 3, 5)]
	sub.putpalette(sflat + sflat[:3] * (256 - len(used)))
	q = im.quantize(palette=sub, dither=Image.Dither.FLOYDSTEINBERG)
	px = ''.join('0123456789abcdef'[used[min(v, len(used) - 1)]] for v in q.getdata())
	out[key] = {'w': W, 'h': H, 'px': px}
	print(key, 'ok')
out_path.write_text(json.dumps(out), 'utf-8')
