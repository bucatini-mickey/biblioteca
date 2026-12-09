"""art/*.png (drawn in the sprite studio) -> src/books/reel/sprites.ts: each sprite as a little palette and rows of
characters, '.' for clear.   py tools/sprites/make-sprites.py"""
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[2]
KEYS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
out = ['// Made by tools/sprites/make-sprites.py from art/*.png: the scene sprites, drawn by hand. Do not edit.',
       'export interface Sprite { w: number; h: number; pal: string[]; rows: string[] }',
       'export const SPRITES: Record<string, Sprite> = {']
for f in sorted((root / 'art').glob('*.png')):
    im = Image.open(f).convert('RGBA'); pal = []; rows = []
    for y in range(im.height):
        row = ''
        for x in range(im.width):
            r, g, b, a = im.getpixel((x, y))
            if a < 128: row += '.'; continue
            h = '#%02x%02x%02x' % (r, g, b)
            if h not in pal: pal.append(h)
            row += KEYS[pal.index(h)]
        rows.append(row)
    out.append(f"\t'{f.stem}': {{ w: {im.width}, h: {im.height}, pal: {pal!r}, rows: [\n" + ''.join(f"\t\t'{r}',\n" for r in rows) + '\t] },')
out.append('};\n')
(root / 'src/books/reel/sprites.ts').write_text('\n'.join(out).replace('"', "'"), encoding='utf-8')
print('sprites:', ', '.join(f.stem for f in sorted((root / 'art').glob('*.png'))))
