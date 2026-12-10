/**
 * shelf.ts - the Cellarium's scene: the store-room shelf with what is in the pantry on it, one thing to each
 * kept food, in what it is kept in (an egg box, a tin, a jar, a sack, a bottle, a bowl of onions), each as full
 * as the pantry thinks it is; what should be used soon stands in the lamp's warm light. Printed like the
 * Reel's scenes (a field of brightness, dithered), in the larder's own lamplit inks.
 */
import { shade } from '../../core/pterm.ts';
import { fbm, hash, type Scene } from '../scene.ts';
import * as M from './model.ts';

const WOOD = [0, 1, shade(15, 1), shade(15, 2), 15, 2, 3];
const PALE = [0, 1, 2, shade(3, 2), 3, 4, 5];
const GOLD = [0, shade(7, 1), shade(7, 2), 7, 6, 4];
const RED = [0, shade(9, 2), 9, 7, 8, 4];
const GREEN = [0, shade(11, 2), 11, shade(10, 2), 10, 4];
const BLUE = [0, 13, shade(12, 2), 12, 5];
const R = { wood: 0, pale: 1, gold: 2, red: 3, green: 4, blue: 5 };

export interface Thing { name: string; unit: string; n: number; fill: number; soon: boolean }

/** How full a kept food is: what is probably there against the most it held since it was last seen. */
export function fullness(it: M.Kept, today: Date) {
	const est = M.estimate(it, today), most = Math.max(est, it.qty, it.seen ? it.seen.qty + it.seen.added : 0);
	return most > 0 ? Math.max(0, Math.min(1, est / most)) : 0;
}

export function things(store: Parameters<typeof M.stock>[0], today: Date): Thing[] {
	return M.stock(store).map(([, it]) => {
		const est = M.estimate(it, today), l = M.L.daysLeft(it, today), r = M.lasts(it, today);
		return { name: it.name.toLowerCase(), unit: it.unit, n: est, fill: fullness(it, today), soon: est > 0 && ((l !== null && l <= 3) || (r !== null && r <= 3)) };
	}).filter((t) => t.n > 0).slice(0, 14);
}

/** A colour for a food: tomatoes red, greens green, grains gold, the rest pale. */
const hue = (t: Thing) => /tomato|chilli|pepper|red|bean/.test(t.name) ? R.red : /pea|herb|spinach|green|leaf|basil|lime/.test(t.name) ? R.green : /rice|flour|pasta|oat|lentil|chickpea|sugar|corn|bread|honey|oil/.test(t.name) ? R.gold : /milk|coconut|fish|tuna/.test(t.name) ? R.blue : R.pale;

export function shelf(list: Thing[]): Scene {
	return {
		ramps: [WOOD, PALE, GOLD, RED, GREEN, BLUE],
		paint(b, seed) {
			const W = b.w, H = b.h, board = H - 7;
			// the store-room wall: boards, darker away from the lamp (high on the right)
			b.ink = R.wood;
			b.fill((x, y) => 0.1 + 0.2 * Math.max(0, 1 - Math.hypot(x - W * 0.82, y + H * 0.2) / (W * 0.7)) + (x % 23 === 0 ? -0.06 : 0) + 0.05 * (fbm(x / 40, y / 3, seed) - 0.5));
			// the shelf: a plank, lit along its front edge, its shadow on the wall beneath
			for (let x = 0; x < W; x++) {
				b.put(x, board, 0.7); b.put(x, board + 1, 0.5);
				for (let y = board + 2; y < H; y++) b.put(x, y, 0.32 - 0.04 * (y - board) + 0.05 * hash(x >> 3, 0, seed));
			}
			const n = Math.max(1, list.length), slot = Math.min(44, W / (n + 0.5)), x0 = (W - slot * n) / 2, tallest = Math.min(H - 12, board - 4);
			list.forEach((t, i) => {
				const cx = x0 + slot * (i + 0.5), wd = slot * 0.7, warm = t.soon ? 0.15 : 0;
				const lit = (dx: number) => Math.max(0.1, Math.min(1, 0.55 + warm - 0.45 * dx));
				if (/egg/.test(t.name)) {
					// an egg box, an egg for each left, up to six
					b.ink = R.pale;
					b.poly([[cx - wd / 2, board], [cx - wd / 2, board - 7], [cx + wd / 2, board - 7], [cx + wd / 2, board]], (x) => 0.45 + warm - 0.2 * ((x - cx) / wd));
					const eggs = Math.min(6, Math.round(t.n));
					for (let e = 0; e < eggs; e++) b.oval(cx - wd / 2 + (e + 0.5) * (wd / 6), board - 9, wd / 14 + 0.6, 3, (dx, dy) => 0.75 + warm - 0.3 * dx - 0.2 * dy);
				} else if (t.unit === 'tins') {
					// tins, stacked: as many as there are, up to three
					for (let k = 0; k < Math.min(3, Math.ceil(t.n)); k++) {
						const top = board - (k + 1) * 13;
						b.ink = R.pale; b.poly([[cx - wd / 2.4, top + 13], [cx - wd / 2.4, top], [cx + wd / 2.4, top], [cx + wd / 2.4, top + 13]], (x) => lit((x - cx) / wd) * 0.9);
						b.ink = hue(t) === R.pale ? R.red : hue(t); b.poly([[cx - wd / 2.4, top + 10], [cx - wd / 2.4, top + 3], [cx + wd / 2.4, top + 3], [cx + wd / 2.4, top + 10]], (x) => lit((x - cx) / wd) * 0.8);
					}
				} else if (/onion|potato|garlic|apple|lemon|orange|shallot/.test(t.name)) {
					// a bowl, and what is in it, one for each
					b.ink = R.wood;
					b.ink = /onion|shallot/.test(t.name) ? R.gold : /lemon/.test(t.name) ? R.gold : R.pale;
					for (let e = 0; e < Math.min(5, Math.round(t.n)); e++) b.oval(cx - wd * 0.3 + (e % 3) * wd * 0.3, board - 6 - Math.floor(e / 3) * 5, 3.5, 3.5, (dx, dy) => lit(dx) - 0.25 * dy);
					b.ink = R.wood; b.poly([[cx - wd / 2, board - 5], [cx + wd / 2, board - 5], [cx + wd / 3, board], [cx - wd / 3, board]], (x) => 0.5 - 0.25 * ((x - cx) / wd));
				} else if (t.unit === 'bottles' || /oil|sauce|vinegar|wine/.test(t.name)) {
					const hgt = tallest * 0.9, sw = wd / 3.4;
					b.ink = R.green; b.poly([[cx - sw, board], [cx - sw, board - hgt * 0.65], [cx - sw / 2.5, board - hgt * 0.8], [cx - sw / 2.5, board - hgt], [cx + sw / 2.5, board - hgt], [cx + sw / 2.5, board - hgt * 0.8], [cx + sw, board - hgt * 0.65], [cx + sw, board]], (x, y) => (board - y < hgt * 0.6 * t.fill ? lit((x - cx) / sw) * 0.75 : 0.18));
				} else if (/^(g|kg|bags|packs)$/.test(t.unit) || /flour|rice|oat|sugar|potato/.test(t.name)) {
					// a sack or paper bag, folded over, slumped as it empties
					const hgt = tallest * (0.45 + 0.5 * t.fill), sw = wd / 2.2;
					b.ink = hue(t) === R.gold ? R.wood : R.pale;
					b.poly([[cx - sw, board], [cx - sw * 0.85, board - hgt], [cx + sw * 0.85, board - hgt], [cx + sw, board]], (x, y) => lit((x - cx) / sw) * (0.88 + 0.06 * Math.sin(y * 0.35 + x * 0.5)) + (hue(t) === R.gold ? 0.15 : 0));
					b.line(cx - sw * 0.85, board - hgt + 3, cx + sw * 0.85, board - hgt + 3, 0.2, 1);
				} else {
					// a jar: the glass, and what is in it up to how full it is
					const hgt = tallest * 0.75, sw = wd / 2.6;
					b.ink = R.pale; b.poly([[cx - sw, board], [cx - sw, board - hgt], [cx + sw, board - hgt], [cx + sw, board]], (x) => 0.3 + 0.15 * (x < cx - sw * 0.5 ? 1 : 0));
					b.ink = hue(t); b.poly([[cx - sw + 1, board - 1], [cx - sw + 1, board - 1 - (hgt - 4) * t.fill], [cx + sw - 1, board - 1 - (hgt - 4) * t.fill], [cx + sw - 1, board - 1]], (x) => lit((x - cx) / sw) * 0.9);
					b.ink = R.wood; b.poly([[cx - sw - 1, board - hgt], [cx - sw - 1, board - hgt - 3], [cx + sw + 1, board - hgt - 3], [cx + sw + 1, board - hgt]], () => 0.5);
				}
				// a label tag in the warm light for what to use soon
				if (t.soon) { b.ink = R.red; for (let k = 0; k < 4; k++) b.line(cx + wd / 2 - 4, board + 2 + k, cx + wd / 2, board + 2 + k, 0.85, 1); }
			});
		}
	};
}
