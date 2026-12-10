/**
 * stone.ts - Rosetta's scenes. The hall: the Rosetta Stone as it stands, a broken slab of dark granodiorite with
 * one decree cut three times, hieroglyphs above (most of them lost with the top of the stone, a cartouche among
 * the rest), demotic in the middle, Greek below. The Greek lines are the decree's own opening, as cut, without
 * spaces: "in the reign of the young one, who received the kingship from his father". A course's band is its
 * motif cut in relief in the same stone, lit from the upper left, its raised face painted in the course's colour.
 */
import type { Pic } from '../../core/tiles.ts';
import { shade } from '../../core/pterm.ts';
import { Buf, rng, fbm, hash, tones, type Scene } from '../scene.ts';

// the granite in the book's own greys (Rosetta's palette and its shades), dark to light
const STONE = [shade(1, 1), 1, 0, 15, shade(2, 3), 2, shade(3, 2), 3];

/** Greek capitals, 3 x 5, enough for the decree's opening. */
const GREEK: Record<string, string> = Object.fromEntries(Object.entries({
	Α: '.#. #.# ### #.# #.#', Β: '##. #.# ##. #.# ##.', Γ: '### #.. #.. #.. #..', Δ: '.#. .#. #.# #.# ###', Ε: '### #.. ##. #.. ###', Η: '#.# #.# ### #.# #.#',
	Ι: '.#. .#. .#. .#. .#.', Κ: '#.# #.# ##. #.# #.#', Λ: '.#. .#. #.# #.# #.#', Μ: '#.# ### #.# #.# #.#', Ν: '#.# ### ### #.# #.#', Ξ: '### ... .#. ... ###',
	Ο: '.#. #.# #.# #.# .#.', Π: '### #.# #.# #.# #.#', Ρ: '##. #.# ##. #.. #..', Σ: '### #.. .#. #.. ###', Τ: '### .#. .#. .#. .#.', Υ: '#.# #.# .#. .#. .#.', Ω: '.#. #.# #.# .#. #.#'
}).map(([k, v]) => [k, v.replace(/ /g, '')]));
const DECREE = 'ΒΑΣΙΛΕΥΟΝΤΟΣΤΟΥΝΕΟΥΚΑΙΠΑΡΑΛΑΒΟΝΤΟΣΤΗΝΒΑΣΙΛΕΙΑΝΠΑΡΑΤΟΥΠΑΤΡΟΣΚΥΡΙΟΥΒΑΣΙΛΕΙΩΝΜΕΓΑΛΟΔΟΞΟΥ';
/** A few hieroglyphs, 5 wide: the vulture, water, the reed, the loaf, the mouth, the horned viper, a seated man. */
const SIGNS = [
	['.##..', '####.', '.###.', '.####', '..##.', '.#.#.'],
	['.....', '.....', '.#.#.', '#.#.#', '.#.#.', '#.#.#'],
	['..#..', '.##..', '..#..', '..#..', '..#..', '.#...'],
	['.....', '.....', '.....', '.###.', '#####', '.....'],
	['.....', '.....', '.###.', '#...#', '.###.', '.....'],
	['....#', '.##.#', '#..##', '#....', '.....', '.....'],
	['.#...', '##...', '.##..', '.###.', '####.', '.....']
];

/** An incision: chalk-pale in its floor, a hair of shadow under its lower right edge. */
function cut(b: Buf, x: number, y: number) {
	if (b.at(x + 1, y + 1) < 0.5) b.put(x + 1, y + 1, 0.1);
	b.put(x, y, 0.68);
}

/** The stone across the band, a close look at its face: broken edges left, right and along the top. */
function paintStone(b: Buf, seed: number) {
	const W = b.w, H = b.h, r = rng(seed);
	// the case behind: near black, a spot of light from above left
	b.fill((x, y) => 0.06 + 0.1 * Math.max(0, 1 - Math.hypot(x - W * 0.3, y + H * 0.4) / (W * 0.6)));
	const left = (y: number) => W * 0.04 + 10 * fbm(0.5, y / 18, 7) + (y < H * 0.25 ? (H * 0.25 - y) * 0.6 : 0);
	const right = (y: number) => W * 0.96 - 12 * fbm(3.5, y / 15, 8) - (y > H * 0.7 ? (y - H * 0.7) * 0.5 : 0);
	// the top is lost: a ragged break running high on the right, low on the left
	const top = (x: number) => H * 0.02 + H * 0.24 * Math.max(0, 1 - (x - left(0)) / (W * 0.55)) + 5 * fbm(x / 14, 0.5, 9);
	const inside = (x: number, y: number) => x > left(y) && x < right(y) && y > top(x);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
		if (!inside(x, y)) continue;
		// granodiorite: dark, fine-grained, flecked; lit from the upper left; the broken edges catch the light
		const edge = !inside(x - 2, y) || !inside(x, y - 2), lip = !inside(x + 2, y) || !inside(x, y + 2);
		const fleck = hash(x, y, seed) > 0.93 ? 0.08 : 0;
		b.put(x, y, edge ? 0.5 : lip ? 0.1 : 0.27 + 0.1 * fbm(x / 9, y / 9, seed) - 0.08 * (x / W) + fleck);
	}
	const ok = (x: number, y: number, m = 3) => inside(x - m, y - m) && inside(x + m + 5, y + m + 6);
	// the three registers
	const h1 = H * 0.36, h2 = H * 0.66;
	for (const ry of [h1, h2]) for (let x = 0; x < W; x++) if (ok(x, ry, 1) && hash(x, 0, seed + 3) > 0.15) b.put(x, ry, 0.14);
	// hieroglyphs, read from the right; a cartouche round a king's name among them
	let cart = 0;
	for (let y = H * 0.07; y + 6 < h1 - 2; y += 8) for (let x = W - 12; x > 0; x -= 7) {
		if (!ok(x, y)) continue;
		if (!cart && x < W * 0.6 && y > H * 0.14 && r() < 0.15 && ok(x - 28, y - 2)) {
			cart = 1;
			const cx = x - 30;
			for (let i = 0; i < 34; i++) { cut(b, cx + i, y - 1); cut(b, cx + i, y + 7); }
			for (let j = 0; j < 9; j++) { cut(b, cx - 1, y - 1 + j); cut(b, cx + 34, y - 1 + j); cut(b, cx + 36, y - 1 + j); }
			for (let k = 0; k < 4; k++) SIGNS[(k * 3 + 1) % SIGNS.length].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') cut(b, cx + 2 + k * 8 + i, y + j); }));
			x -= 36;
			continue;
		}
		SIGNS[Math.floor(r() * SIGNS.length)].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') cut(b, x + i, y + j); }));
	}
	// demotic: a running hand, right to left, words of joined strokes with their hooks and ticks
	for (let y = h1 + 4; y + 4 < h2 - 1; y += 6) {
		let x = W - 8;
		while (x > 0) {
			const len = 5 + Math.floor(r() * 12);
			for (let i = 0; i < len; i++, x--) {
				if (!ok(x, y, 1)) continue;
				const wob = Math.round(Math.sin((x + y * 3) * 0.9) * 0.8);
				cut(b, x, y + 2 + wob);
				if (hash(x, y, seed + 5) > 0.7) { cut(b, x, y + 1 + wob); if (hash(x, y, seed + 6) > 0.5) cut(b, x, y + wob); }
			}
			x -= 3;
		}
	}
	// the Greek: the decree's own words, in capitals, line after line without a space
	let n = 0;
	for (let y = h2 + 3; y + 5 < H; y += 7) for (let x = left(y) + 5; x + 3 < right(y) - 3; x += 4) {
		if (!ok(x, y, 1)) continue;
		const g = GREEK[DECREE[n++ % DECREE.length]];
		for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '#') cut(b, x + i, y + j);
	}
}
export const ROSETTA: Scene = { ramps: [STONE], paint: paintStone };

/** A colour ramp from black through `hex` to near white, for a course's painted relief. */
function through(hex: string) {
	const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), at = (k: number) => '#' + c.map((v) => Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)).toString(16).padStart(2, '0')).join('');
	return tones(at(0), at(0.2), at(0.4), at(0.6), at(0.8), at(1), at(1.35), at(1.7));
}

/** The 32 x 32 marks of a course's motif, as a set. */
function shapeOf(motif: (p: Pic, x: number, y: number) => void) {
	const on = new Set<number>();
	const catcher = { dot: (x: number, y: number) => { on.add(y * 64 + x); }, rect: (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) on.add(j * 64 + i); } };
	motif(catcher as unknown as Pic, 0, 0);
	return (x: number, y: number) => x >= 0 && y >= 0 && x < 64 && y < 64 && on.has(y * 64 + x);
}

/** A course's band: its motif carved in relief along the stone, every so often. */
export function relief(motif: (p: Pic, x: number, y: number) => void, hex: string): Scene {
	const on = shapeOf(motif);
	return {
		ramps: [STONE, through(hex)],
		paint(b, seed) {
			const W = b.w, H = b.h, step = 44, oy = Math.round((H - 32) / 2), ox = Math.round(((W - 32) % step) / 2);
			b.ink = 0;
			b.fill((x, y) => 0.3 + 0.12 * fbm(x / 10, y / 10, seed) - 0.1 * (y / H) + (hash(x, y, seed) > 0.95 ? 0.06 : 0));
			for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
				const tx = (((x - ox) % step) + step) % step, ty = y - oy, inM = on(tx, ty);
				if (!inM) {
					// the shadow the raised face casts down and to the right
					if (on(tx - 1, ty - 1) || on(tx - 2, ty - 2)) { b.ink = 0; b.put(x, y, 0.08); }
					continue;
				}
				b.ink = 1;
				const lit = !on(tx - 1, ty) || !on(tx, ty - 1), dark = !on(tx + 1, ty) || !on(tx, ty + 1);
				b.put(x, y, lit ? 0.92 : dark ? 0.42 : 0.66 + 0.06 * (fbm(x / 6, y / 6, seed + 2) - 0.5));
			}
			// the rim of the band: a cut line top and bottom
			b.ink = 0;
			for (let x = 0; x < W; x++) { b.put(x, 1, 0.1); b.put(x, 2, 0.5); b.put(x, H - 3, 0.1); b.put(x, H - 2, 0.45); }
		}
	};
}
