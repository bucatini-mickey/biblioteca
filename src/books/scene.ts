/**
 * scene.ts - what the books share with the Reel Ledger's look: the hairline frame with a small square on each
 * corner, and a thin pixel scene across the top of a page, painted into a field of brightness (`Buf`, from the
 * Reel's themes) and printed with its ordered dither and a little grain (`develop`). Each book paints its own
 * scenes from its subject; this only frames them, colours them and keeps them for the day.
 */
import type { Grid, Rect } from '../core/pterm.ts';
import { Plate, PICTURE, CUBE } from '../core/tiles.ts';
import { pic, CW, CH } from '../core/widgets.ts';
import type { Host } from '../shell/book.ts';
import { Buf, develop } from './reel/themes.ts';

export { Buf, rng } from './reel/themes.ts';

/** A colour ramp, dark to light: each colour as the nearest in the picture cube. */
export function tones(...hexes: string[]): number[] {
	const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	return hexes.map((h) => {
		const [r, g, b] = rgb(h);
		let best = 0, d = Infinity;
		CUBE.forEach((c, n) => { const [cr, cg, cb] = rgb(c), e = (cr - r) ** 2 * 0.3 + (cg - g) ** 2 * 0.59 + (cb - b) ** 2 * 0.11; if (e < d) { d = e; best = n; } });
		return PICTURE + best;
	});
}

/** A repeatable value 0..1 for a pixel. */
export const hash = (x: number, y: number, s: number) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Smooth value noise 0..1, for stone, mist and paper. */
export function smooth(x: number, y: number, s: number) {
	const xi = Math.floor(x), yi = Math.floor(y), tx = x - xi, ty = y - yi, f = (t: number) => t * t * (3 - 2 * t);
	const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
	return (a * (1 - f(tx)) + b * f(tx)) * (1 - f(ty)) + (c * (1 - f(tx)) + d * f(tx)) * f(ty);
}
/** Several octaves of smooth noise, 0..1. */
export const fbm = (x: number, y: number, s: number, n = 4) => { let v = 0, a = 0.5, k = 1, t = 0; for (let i = 0; i < n; i++) { v += smooth(x * k, y * k, s + i) * a; t += a; a /= 2; k *= 2; } return v / t; };

/** One hairline round a page, a small square set on each corner (as the Reel Ledger's intertitles). */
export function frame(g: Grid, r: Rect, ink: number) {
	const p = pic(g);
	const x0 = r.x * CW + 3, y0 = r.y * CH + 3, x1 = (r.x + r.w) * CW - 4, y1 = (r.y + r.h) * CH - 4;
	p.rect(x0, y0, x1 - x0, 1); p.rect(x0, y1, x1 - x0 + 1, 1); p.rect(x0, y0, 1, y1 - y0); p.rect(x1, y0, 1, y1 - y0);
	for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) p.rect(cx - 2, cy - 2, 5, 5);
	p.ink(ink);
}

export interface Scene { ramps: number[][]; paint: (b: Buf, seed: number) => void; grain?: number }

const kept = new Map<string, Buf>();
/**
 * A scene `rows` tall and `wpx` screen pixels wide, its top left at pixel x0 of row y; painted once a day (or
 * whenever `key` changes: a scene drawn from data puts the data in its key). Returns the rows used, with one
 * left clear under it.
 */
export function band(g: Grid, h: Host, key: string, sc: Scene, x0: number, y: number, wpx: number, rows: number) {
	const day = Math.floor(h.today().getTime() / 864e5), at = `${key}:${wpx}:${rows}:${day}`;
	let b = kept.get(at);
	if (!b) {
		if (kept.size > 40) kept.clear();
		b = new Buf(wpx, rows * CH);
		sc.paint(b, day * 31 + key.length * 7 + 3);
		kept.set(at, b);
	}
	const plate = new Plate(g, CW, CH);
	develop(plate, b, x0, y * CH, sc.ramps, day, sc.grain ?? 0.16);
	plate.paint();
	return rows + 1;
}

/** A band across the top of a page rect (bleeding a cell into the frame's margin each side, as the Reel's do);
 * returns the rect left under it. Short pages get none. */
export function under(g: Grid, h: Host, key: string, sc: Scene, r: Rect, rows = r.h >= 24 ? 3 : 2): Rect {
	if (r.h < 14) return r;
	const used = band(g, h, key, sc, r.x * CW - 8, r.y, r.w * CW + 16, rows);
	return { ...r, y: r.y + used, h: r.h - used };
}
