/**
 * banner.ts - a book's look in one picture: the 96 x 24 banner from the final looks, drawn under the title at
 * the largest whole size that fits, its edge colours carried out to the sides so it fills the page's width.
 */
import type { Grid } from '../core/pterm.ts';
import { Plate, PICTURE, CUBE } from '../core/tiles.ts';
import { SHADES } from '../core/pterm.ts';
import { CW, CH, type Dialect } from '../core/widgets.ts';
import { inkFor } from '../shell/looks.ts';
import { BANNERS } from './banners.ts';

const KEYS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The banner's pixels as colours, row by row (null where it is clear). */
export function bannerPixels(id: string): (string | null)[][] {
	const b = BANNERS[id];
	if (!b) return [];
	return b.rows.map((r) => Array.from({ length: r.length / 2 }, (_, i) => {
		const k = r.slice(i * 2, i * 2 + 2);
		return k === '..' ? null : b.pal[KEYS.indexOf(k[0]) * 62 + KEYS.indexOf(k[1])];
	}));
}

/** How many rows the banner takes at the width given (in cells), and its scale. */
export function bannerSize(w: number, most = 4): { rows: number; k: number } {
	const k = Math.max(1, Math.min(most, Math.floor((w * CW) / 96)));
	return { rows: Math.ceil((24 * k) / CH), k };
}

/**
 * Draw book `id`'s banner across cells x..x+w from row y. Returns the row under it. `most` caps the scale.
 * A device (`crop` set) draws only the 24 x 24 square the cover uses.
 */
export function banner(g: Grid, s: Dialect, id: string, x: number, y: number, w: number, most = 4, crop = false): number {
	const px = bannerPixels(id);
	if (!px.length) return y;
	const from = crop ? BANNERS[id].device : 0, wide = crop ? 24 : 96;
	const k = Math.max(1, Math.min(most, Math.floor((w * CW) / wide)));
	const rows = Math.ceil((24 * k) / CH), r = { x, y, w, h: rows };
	g.fill(r, ' ', s.ink, s.ground);
	const plate = new Plate(g, CW, CH, r);
	const W = w * CW, left = Math.floor((W - wide * k) / 2), top = Math.floor((rows * CH - 24 * k) / 2);
	const mix = mixer(s.palette);
	for (let py = 0; py < rows * CH; py++) {
		const by = Math.min(23, Math.max(0, Math.floor((py - top) / k)));
		const row = px[by];
		for (let qx = 0; qx < W; qx++) {
			const bx = Math.min(wide - 1, Math.max(0, Math.floor((qx - left) / k)));
			// beyond the picture's own edge, its edge colour carries on, so the banner runs the page's width
			const c = crop && (qx < left || qx >= left + wide * k) ? null : row[from + bx];
			if (!c) continue;
			// two inks and how much of the second: an ordered dither between them, a pixel of the picture to a k x k
			// block of the screen, so a gradient keeps its steps
			const [a, b, t] = mix(c);
			plate.set(x * CW + qx, y * CH + py, t > (BAYER[(py & 3) * 4 + (qx & 3)] + 0.5) / 16 ? b : a);
		}
	}
	plate.paint();
	return y + rows;
}

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The colour an ink shows: the palette's, a darker step of one, or the picture cube's. */
function inkRgb(i: number, palette: readonly string[]): number[] {
	if (i < 16) return rgb(palette[i]);
	if (i < PICTURE) { const k = SHADES[(i - 16) % SHADES.length]; return rgb(palette[Math.floor((i - 16) / SHADES.length)]).map((v) => Math.round(v * k)); }
	return rgb(CUBE[i - PICTURE]);
}
/** For a colour: the nearest ink, the ink on the far side of it, and how far along between them the colour lies. */
export function mixer(palette: readonly string[]) {
	const memo = new Map<string, [number, number, number]>();
	return (hex: string): [number, number, number] => {
		let m = memo.get(hex);
		if (m) return m;
		const want = rgb(hex), a = inkFor(hex, palette), ca = inkRgb(a, palette);
		const far = '#' + want.map((v, j) => Math.max(0, Math.min(255, 2 * v - ca[j])).toString(16).padStart(2, '0')).join('');
		const b = inkFor(far, palette), cb = inkRgb(b, palette);
		const d = cb.map((v, j) => v - ca[j]), len = d.reduce((q, v) => q + v * v, 0);
		const t = len ? Math.max(0, Math.min(1, d.reduce((q, v, j) => q + v * (want[j] - ca[j]), 0) / len)) : 0;
		memo.set(hex, m = [a, b, t]);
		return m;
	};
}

/** The ink nearest a colour by eye (the "redmean" distance, which keeps a brown brown where a plain weighting of
 * brightness turns it plum): for flat colour, such as a spine's cloth, where there is no dither to make up the rest. */
export function nearestInk(hex: string, palette: readonly string[]): number {
	const want = rgb(hex);
	let best = 0, far = Infinity;
	for (let i = 0; i < PICTURE + CUBE.length; i++) {
		const c = inkRgb(i, palette), rm = (c[0] + want[0]) / 2;
		const e = (2 + rm / 256) * (c[0] - want[0]) ** 2 + 4 * (c[1] - want[1]) ** 2 + (2 + (255 - rm) / 256) * (c[2] - want[2]) ** 2;
		if (e < far) { far = e; best = i; }
	}
	return best;
}
