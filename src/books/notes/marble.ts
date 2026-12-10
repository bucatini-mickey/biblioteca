/**
 * marble.ts - the Commonplace's endpaper, marbled as a binder marbles one. Colours are floated on the size in
 * bands, then a stylus is drawn through them up and down, turn and turn about (the "gel-git"), and then a comb
 * is drawn across, its tines pulling every band into feathers. Each pull moves the paint along the stroke by
 * an amount that falls off with the distance from the tine (a/(d/l + 1)), so the pattern is worked backwards
 * here: for each pixel of the paper, undo the comb, then the stylus, and see which band of paint is there.
 */
import { shade } from '../../core/pterm.ts';
import { hash, type Scene } from '../scene.ts';

// the book's own inks, each as a small ramp: indigo, margin red, ochre, teal, and the paper's white
const ramp = (c: number) => [shade(c, 0), shade(c, 1), shade(c, 2), shade(c, 3), c];
const INKS = [ramp(10), ramp(6), ramp(11), ramp(13), [shade(4, 3), 4, 5, 5]];

export function marble(seed: number): Scene {
	// the bands of floated colour, of uneven widths, in a repeat
	const widths: number[] = [], inks: number[] = [];
	for (let i = 0; i < 12; i++) { widths.push(3 + Math.floor(hash(i, 1, seed) * 9)); inks.push(i % 3 === 2 ? 4 : Math.floor(hash(i, 2, seed) * 4)); }
	const period = widths.reduce((a, b) => a + b, 0);
	const bandAt = (v: number) => {
		let at = ((v % period) + period) % period;
		for (let i = 0; i < widths.length; i++) { if (at < widths[i]) return { ink: inks[i], edge: Math.min(at, widths[i] - at) }; at -= widths[i]; }
		return { ink: 0, edge: 9 };
	};
	return {
		ramps: INKS,
		grain: 0.08,
		paint(b) {
			const W = b.w, H = b.h, stylus = 34, tine = 8, pull = 16, fall = 6, comb = 6;
			for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
				// undo the comb: tines every `tine` pixels down the paper, all pulled across to the right
				const dy = Math.abs((((y - 2) % tine) + tine) % tine - tine / 2);
				const u = x - comb * fall / (tine / 2 - dy + fall);
				// undo the stylus: strokes every `stylus` pixels across, pulled down then up in turn
				const k = Math.round(u / stylus), dx = Math.abs(u - k * stylus), way = k % 2 ? 1 : -1;
				const v = y - way * (pull * fall) / (dx + fall);
				const { ink, edge } = bandAt(v + u * 0.08);
				b.ink = ink;
				// a hair of darker colour where one paint meets the next, as the size holds them apart
				b.put(x, y, edge < 0.7 ? 0.45 : ink === 4 ? 0.85 : 0.8 + 0.08 * Math.sin(u * 0.5));
			}
		}
	};
}
