/** runes.ts - the twenty-four runes of the Elder Futhark as strokes on a 6 x 12 grid, spelled letter for letter. */
import type { Pic } from '../../core/tiles.ts';

/** Each stroke is x1 y1 x2 y2. */
const R: Record<string, string> = {
	f: '1 0 1 12, 1 5 6 1, 1 8 6 4', u: '1 0 1 12, 1 0 5 4, 5 4 5 12', þ: '1 0 1 12, 1 3 5 6, 5 6 1 9', a: '1 0 1 12, 1 0 5 3, 1 4 5 7',
	r: '1 0 1 12, 1 0 5 3, 5 3 1 6, 1 6 5 12', k: '5 2 1 6, 1 6 5 10', g: '0 2 6 10, 6 2 0 10', w: '1 0 1 12, 1 0 5 3, 5 3 1 6',
	h: '1 0 1 12, 5 0 5 12, 1 4 5 8', n: '3 0 3 12, 1 4 5 8', i: '3 0 3 12', j: '4 1 1 4, 1 4 4 7, 2 5 5 8, 5 8 2 11',
	p: '1 0 1 12, 1 0 3 3, 3 3 5 1, 1 12 3 9, 3 9 5 11', z: '3 0 3 12, 3 6 0 1, 3 6 6 1', s: '5 0 1 4, 1 4 5 8, 5 8 1 12',
	t: '3 0 3 12, 3 0 0 4, 3 0 6 4', b: '1 0 1 12, 1 0 5 3, 5 3 1 6, 1 6 5 9, 5 9 1 12', e: '0 0 0 12, 6 0 6 12, 0 0 3 4, 3 4 6 0',
	m: '0 0 0 12, 6 0 6 12, 0 0 6 5, 6 0 0 5', l: '1 0 1 12, 1 0 5 4', d: '0 0 0 12, 6 0 6 12, 0 2 6 10, 6 2 0 10',
	o: '3 0 6 4, 6 4 0 12, 3 0 0 4, 0 4 6 12'
};
const SAME: Record<string, string> = { c: 'k', q: 'k', v: 'w', y: 'j', x: 's' };

/** A straight cut `t` pixels wide. */
export function line(p: Pic, x1: number, y1: number, x2: number, y2: number, t = 2) {
	const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
	for (let i = 0; i <= n; i++) p.rect(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), t, t);
}

/** One rune, its top left at (px, py), `k` pixels to a grid step. */
export function rune(p: Pic, px: number, py: number, letter: string, k: number, t = 2) {
	const strokes = R[SAME[letter] ?? letter];
	if (!strokes) return;
	for (const s of strokes.split(',')) {
		const [x1, y1, x2, y2] = s.trim().split(' ').map(Number);
		line(p, px + x1 * k, py + y1 * k, px + x2 * k, py + y2 * k, t);
	}
}
