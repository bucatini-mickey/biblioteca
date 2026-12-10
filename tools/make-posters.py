# py tools/make-posters.py [--banner] <image> <"Title|Year"> [<image> <"Title|Year"> ...]
# Rosemary only: the user's custom Letterboxd posters as small 8-bit pictures. Each is cut to 36 x 56 (drawn with
# each pixel doubled), lifted a little in contrast and colour, cut down to its own 16 colours chosen from the
# 150-colour cube the app knows (src/core/tiles.ts CUBE), and dithered with a light ordered (Bayer) pattern, the
# way old machines did it. Writes data/reel-posters.json (never in git): per poster {w, h, s, pal, z}, z the pixels
# (one base-36 digit each into pal, up to 36 colours) deflated and base64'd; pal cube numbers. make-reel.mjs folds it into the ledger. The images are not kept.
import base64, json, sys, zlib
from pathlib import Path
from PIL import Image, ImageEnhance

W, H, K = 36, 56, 24
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
STRENGTH = 18  # how far the ordered pattern nudges a pixel, out of 255: light

# the app's picture cube (src/core/tiles.ts CUBE): 5 red, 6 green, 5 blue steps, closer together in the dark
STEPS = ([0, 52, 112, 176, 240], [0, 26, 52, 112, 176, 240], [0, 52, 112, 176, 240])  # green's extra step is a dark one; the rest are shared, so greys are exact
near = lambda ch, v: min(range(len(STEPS[ch])), key=lambda i: abs(STEPS[ch][i] - v))

def cube_of(rgb):
	# a near-grey stays grey (snapping each channel alone would tint it)
	if max(rgb) - min(rgb) < 24:
		v = STEPS[0][near(0, sum(rgb) / 3)]
		return (STEPS[0].index(v), STEPS[1].index(v), STEPS[2].index(v))
	return tuple(near(ch, c) for ch, c in enumerate(rgb))

def poster(path, W=W, H=H, strength=STRENGTH, K=K):
	im = Image.open(path).convert('RGB')
	# cut to the picture's shape about its middle (a banner from a 16:9 backdrop keeps its centre band)
	iw, ih = im.size
	if iw * H > ih * W: cw = ih * W // H; im = im.crop(((iw - cw) // 2, 0, (iw - cw) // 2 + cw, ih))
	elif iw * H < ih * W: chh = iw * H // W; top = (ih - chh) * 2 // 5; im = im.crop((0, top, iw, top + chh))
	im = ImageEnhance.Contrast(im).enhance(1.12)
	im = ImageEnhance.Color(im).enhance(1.1)
	im = im.resize((W, H), Image.LANCZOS)
	# its own sixteen colours (median cut), each snapped to the cube, repeats folded together
	q = im.quantize(colors=K, method=Image.Quantize.MEDIANCUT)
	raw = q.getpalette()[:K * 3]
	pal = []
	for i in range(K):
		c = cube_of(raw[i * 3:i * 3 + 3])
		if c not in pal: pal.append(c)
	# small vivid accents (red eyes, a title) that the median cut averaged away: the most saturated pixels'
	# cube colours, if far from every colour already kept
	sat = sorted(im.getdata(), key=lambda p: max(p) - min(p), reverse=True)[:len(im.getdata()) // 60]
	for p in sat:
		c = cube_of(p)
		if len(pal) < 36 and all(sum(abs(a - b) for a, b in zip(c, k)) >= 3 for k in pal): pal.append(c)
	rgbs = [tuple(STEPS[ch][v] for ch, v in enumerate(c)) for c in pal]
	px = []
	for y in range(H):
		for x in range(W):
			r, g, b = im.getpixel((x, y))
			t = (BAYER[y % 4][x % 4] / 15 - 0.5) * strength
			r, g, b = r + t, g + t, b + t
			best = min(range(len(rgbs)), key=lambda i: (rgbs[i][0] - r) ** 2 * 0.3 + (rgbs[i][1] - g) ** 2 * 0.59 + (rgbs[i][2] - b) ** 2 * 0.11)
			px.append('0123456789abcdefghijklmnopqrstuvwxyz'[best])
	return {'w': W, 'h': H, 's': 1 if W > 100 else 2, 'pal': [c[0] * 30 + c[1] * 5 + c[2] for c in pal], 'z': squeeze(''.join(px))}

def still(path, W=400, H=225, levels=31):
	# a film still kept as plain brightness (0..levels, one base-36 digit each), for a theme's scene to print on its own
	# stock (the app dithers it with the scene's grain); cut to 16:9 about its middle
	im = Image.open(path).convert('L')
	iw, ih = im.size
	if iw * H > ih * W: cw = ih * W // H; im = im.crop(((iw - cw) // 2, 0, (iw - cw) // 2 + cw, ih))
	elif iw * H < ih * W: chh = iw * H // W; top = (ih - chh) // 2; im = im.crop((0, top, iw, top + chh))
	im = im.resize((W, H), Image.LANCZOS)
	px = ''.join('0123456789abcdefghijklmnopqrstuvwxyz'[round(v * levels / 255)] for v in im.getdata())
	return {'w': W, 'h': H, 'grey': levels, 'z': squeeze(px)}

def squeeze(px):
	# the pixel digits deflated (raw, no header) and base64'd: dithered pictures shrink to about a third
	c = zlib.compressobj(9, zlib.DEFLATED, -15)
	return base64.b64encode(c.compress(px.encode()) + c.flush()).decode()

if __name__ == '__main__':
	out_path = Path(__file__).resolve().parent.parent / 'data' / 'reel-posters.json'
	out = json.loads(out_path.read_text('utf-8')) if out_path.exists() else {}
	args = sys.argv[1:]
	if args == ['--squeeze']:  # pictures made before squeezing: squeeze them in place
		for a in out.values():
			for q in [a] + ([a['sm']] if 'sm' in a else []):
				if 'px' in q: q['z'] = squeeze(q.pop('px'))
		out_path.write_text(json.dumps(out), 'utf-8'); print('squeezed', len(out)); sys.exit()
	# --still <image> <"still:Title|Year">: a theme's backdrop, plain brightness (see still()).
	# --banner: a wide strip for the ledger's home, from a film's backdrop. Both kinds are made fine: one picture
	# pixel per screen pixel (72 x 112, banner 352 x 112) with a fine ordered pattern over up to 36 colours, plus
	# a coarse 36 x 56 copy ('sm', doubled pixels, light pattern) that reads better when a poster is drawn small.
	banner, plain = args[:1] == ['--banner'], args[:1] == ['--still']
	if banner or plain: args = args[1:]
	for img, key in zip(args[::2], args[1::2]):
		if plain: out[key] = still(img); print(key, 'still'); continue
		if banner: out[key] = poster(img, 352, 112, 40, 30)
		else:
			out[key] = poster(img, 72, 112, 40, 30); out[key]['s'] = 1
			out[key]['sm'] = poster(img)
		print(key, len(out[key]['pal']), 'colours')
	out_path.write_text(json.dumps(out), 'utf-8')
