/**
 * art.ts - the Book of Hours' two skins and drawings: painted initials, the pointed windows and cloister of the
 * Work leaf, the incense of the Sit leaf, and Benedict's raven.
 */
import type { Easel } from '../../core/sheet.ts';
import { Grid } from '../../core/pterm.ts';
import type { Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { texturaGlyph } from '../../core/textura.ts';
import { pic, CW, CH, type Dialect } from '../../core/widgets.ts';

// the final look (Breviary, oxblood morocco): whiter vellum, black text, red rubrics; the Sit leaf keeps its night
const PALETTE = ['#fbf8f1', '#161412', '#cbbf9f', '#5a544c', '#3e6b34', '#fffdf6', '#e0a82c', '#24488e', '#b4261c', '#14110f', '#ede6d4', '#a29b8d', '#ff7a30', '#3d3831', '#8d877b', '#7a5434'];

export const WEST: Dialect = { palette: PALETTE, ground: 0, ink: 1, dim: 3, warn: 8, accent: 8, rule: 2, good: 1, wall: 0, dark: false };
export const EAST: Dialect = { palette: PALETTE, ground: 9, ink: 10, dim: 11, warn: 12, accent: 12, rule: 13, good: 10, wall: 9, dark: true };

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;

/** A painted initial, 3 cells by 2: a gilt letter on a blue ground, ruled in red. */
export function initial(g: Grid, x: number, y: number, letter: string) {
	g.fill({ x, y, w: 3, h: 2 }, ' ', 6, 7);
	const p = pic(g);
	const rows = texturaGlyph(letter, true)!;
	p.bitmap(x * CW + Math.floor((24 - rows[0].length * 2) / 2), y * CH + 6, rows, 2);
	p.ink(6);
	const edge = new Plate(g, CW, CH);
	const px = x * CW, py = y * CH;
	for (let i = 0; i < 24; i++) for (const j of [1, 30]) edge.set(px + i, py + j, 8);
	for (let j = 1; j <= 30; j++) for (const i of [1, 22]) edge.set(px + i, py + j, 8);
	for (const [i, j] of [[4, 4], [19, 4], [4, 27], [19, 27]]) { edge.set(px + i, py + j, 5); edge.set(px + i + (i < 12 ? 1 : -1), py + j, 5); edge.set(px + i, py + j + (j < 16 ? 1 : -1), 5); }
	edge.paint();
}

/** A pointed window in a stone surround. Glass fills it from the sill as the hour's work is done. */
export function lancet(p: Easel, x0: number, y0: number, W: number, H: number, share: number, hues: number[], sky: number) {
	const spring = W * 0.866;
	const inside = (x: number, y: number, d: number) => x >= d && x <= W - 1 - d && y <= H - 1 - d
		&& (y >= spring || (Math.hypot(W - 1 - x, spring - y) <= W - 1 - d && Math.hypot(x, spring - y) <= W - 1 - d));
	const mx = (W - 1) / 2, my = Math.round(spring * 0.92), R = Math.min(15, Math.floor(W / 4));
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
		if (!inside(x, y, 0)) continue;
		const lit = (H - y) / H <= share + 0.001;
		let ink = -1;
		const d = Math.hypot(x - mx, y - my);
		if (!inside(x, y, 2) || (inside(x, y, 4) && !inside(x, y, 6))) ink = 1;
		else if (!inside(x, y, 4)) ink = 2;
		else if (d < R + 2) {
			const dx = x - mx, dy = y - my;
			// the medallion: the sun rising, at its height, or the moon with a star
			const up = Math.hypot(dx, dy - 4), beam = Math.abs(((Math.atan2(dy - 4, dx) * 6) / Math.PI + 12) % 1 - 0.5) * up;
			const sun = sky === 0 ? (dy <= 3 && (up < 6.5 || (up > 8.5 && up < 13 && beam > 0 && Math.abs(beam - up / 2) > up / 2 - 1.2))) || (dy === 5 || dy === 6) && Math.abs(dx) < 11
				: sky === 1 ? Math.hypot(dx, dy) < 5 || (d < 11 && d > 6.5 && Math.abs((Math.atan2(dy, dx) * 8 / Math.PI + 16) % 2 - 1) < 0.35)
				: (Math.hypot(dx + 2, dy) < 9 && Math.hypot(dx - 2, dy - 2) > 8) || Math.abs(dx - 5) + Math.abs(dy + 4) < 3.5;
			ink = d >= R ? 1 : sun ? (sky === 2 ? 5 : 6) : sky === 2 ? 7 : sky === 0 ? 8 : 7;
			if (sun && sky !== 2 && !lit) ink = 6;
		} else if ((x + y) % 14 === 0 || (x - y + 1400) % 14 === 0 || (y > spring && Math.abs(x - mx) < 1)) ink = lit ? 1 : 2;
		else if (lit) {
			const a = Math.floor((x + y) / 14), b = Math.floor((x - y + 1400) / 14);
			ink = hues[Math.floor(noise(a, b) * hues.length)];
			// a bright flaw in each pane, as old glass has
			if ((x + 2 * y) % 29 < 2 && noise(a + 9, b) > 0.5) ink = 5;
		}
		if (ink >= 0) p.set(x0 + x, y0 + y, ink);
	}
	for (let x = -3; x < W + 3; x++) { p.set(x0 + x, y0 + H, 1); p.set(x0 + x, y0 + H + 1, 1); p.set(x0 + x, y0 + H + 2, 2); }
}

/** Four round lobes pierced in the stone between two window heads. */
export function quatrefoil(p: Easel, cx: number, cy: number, r: number, ink: number) {
	for (let y = -2 * r - 2; y <= 2 * r + 2; y++) for (let x = -2 * r - 2; x <= 2 * r + 2; x++) {
		const d = Math.min(Math.hypot(x - r, y), Math.hypot(x + r, y), Math.hypot(x, y - r), Math.hypot(x, y + r));
		if (d <= r - 1) p.set(cx + x, cy + y, ink);
		else if (d <= r + 1) p.set(cx + x, cy + y, 1);
	}
}

/* Benedict's raven, which carried the poisoned loaf away at his bidding. */

/** The cloister's slender shafts down both edges of the leaf, and a frieze of small pointed arches under the head. */
export function cloister(g: Grid, x: number, w: number, top: number, columns = true) {
	const p = new Plate(g, CW, CH);
	const y0 = top * CH, y1 = g.rows * CH;
	for (const left of columns ? [x * CW, (x + w - 1) * CW] : []) {
		for (let y = y0 + 18; y < y1 - 12; y++) for (const [dx, ink] of [[0, 1], [1, 1], [3, 2], [4, 2], [6, 1], [7, 1]]) p.set(left + dx, y, ink);
		for (let j = 0; j < 18; j++) {
			// a capital of two curling leaves, and below, a moulded base
			const half = j < 4 ? 4 : j < 14 ? 4 - Math.floor((j - 4) / 4) : 4;
			for (let i = -half; i < half; i++) p.set(left + 4 + i, y0 + j, j < 3 || j > 14 ? 1 : (i + j) % 4 === 0 ? 1 : 6);
		}
		for (let j = 0; j < 12; j++) for (let i = -4; i < 4; i++) p.set(left + 4 + i, y1 - 12 + j, j % 5 < 2 ? 1 : 2);
	}
	const from = (x + 1) * CW + 2, to = (x + w - 1) * CW - 2, span = (to - from) / Math.round((to - from) / 16);
	for (let a = from; a < to - 1; a += span) for (let i = 0; i < span; i++) {
		const u = Math.min(i, span - i), rise = Math.round(Math.sqrt(Math.max(0, span * span - (span - u) ** 2)) * 0.75);
		for (let t = 0; t < 2; t++) p.set(a + i, y0 + 13 - rise + t, 1);
		if (i < 2) for (let t = 8; t < 17; t++) p.set(a + i, y0 + t, 1);
	}
	p.paint();
}

/** Incense in its bowl. The stick left standing is the practice left to do; its smoke climbs straight and then breaks into curls. */
export function incense(g: Grid, r: Rect, left: number) {
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, bottom = (r.y + r.h) * CH - 2;
	const rim = bottom - 22;
	for (let j = 0; j <= 20; j++) {
		const half = 28 - (j / 20) ** 2 * 14;
		for (let i = -half; i <= half; i++) p.set(cx + i, rim + j, i < -half + 3 ? 2 : i > half * 0.4 ? 13 : 15);
	}
	for (let i = -30; i <= 30; i++) { p.set(cx + i, rim - 1, 2); p.set(cx + i, rim, 13); }
	for (let i = -24; i <= 24; i++) for (let j = 0; j < 5 * (1 - (i / 24) ** 2); j++) p.set(cx + i, rim - 2 - j, noise(i, j) > 0.5 ? 14 : 11);
	const tall = Math.round(14 + left * 70), tip = rim - 5 - tall;
	for (let y = tip; y < rim - 4; y++) { p.set(cx, y, 2); p.set(cx + 1, y, 15); }
	if (left > 0) {
		for (let j = 0; j < 5; j++) for (let i = -2; i <= 3; i++) if (!((j === 0 || j === 4) && (i === -2 || i === 3))) p.set(cx + i, tip - 3 + j, j > 0 && j < 3 && i >= 0 && i <= 1 ? 6 : 12);
		const top = r.y * CH, run = tip - 3 - top;
		for (let s = 0; s < run; s++) {
			const t = s / run, curl = Math.max(0, t - 0.3) / 0.7;
			const sway = Math.sin(s / 13) * 15 * curl ** 1.3 + Math.sin(s / 5.2) * 5 * curl ** 2;
			const y = tip - 3 - s;
			// thinning as it rises, then parting in two
			if (t < 0.55 || noise(s, 1) > (t - 0.55) * 1.8) { p.set(cx + sway, y, t < 0.3 ? 10 : 11); p.set(cx + sway + 1, y, t < 0.5 ? 14 : 9); if (t < 0.3) p.set(cx + sway - 1, y, 14); }
			if (curl > 0.25 && noise(s, 2) > curl * 0.7) p.set(cx + sway - Math.sin(s / 8) * 13 * curl, y, 14);
		}
	}
	p.paint();
}

/** The raven on the bough, drawn pixel for pixel: k black feathers, w the sheen on the wing (and the eye), g the gilt bough. */
export const RAVEN = [
	'..........kkkkk..............................',
	'........kkkkkkkk.............................',
	'.......kkkwkkkkkk............................',
	'..kkkkkkkkkkkkkkkk...........................',
	'kkkkkkkkkkkkkkkkkk...........................',
	'..kkkkk.kkkkkkkkkkk..........................',
	'.........kkkkkkkkkkk.........................',
	'.........kkkkkkkkkkkkk.......................',
	'........kkkkkkkkkkkkkkkk.....................',
	'........kkkkkkwwkkkkkkkkkk...................',
	'.......kkkkkkkkwwwkkkkkkkkkk.................',
	'.......kkkkkkkkkkwwwwkkkkkkkkkk..............',
	'........kkkkkkkkkkkkwwwwkkkkkkkkkkk..........',
	'.........kkkkkkkkkkkkkkwwwkkkkkkkkkkkk.......',
	'..........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
	'............kkkkkkkkkkkkkkkkkkk...kkkkkkkkkk.',
	'..............kkkkkkkkkkkk..........kkkkkkkkk',
	'................k...k.................kkkkkk.',
	'...............kk..kk........................',
	'gggggggggggggggggggggggggggggggg.............',
	'.......gg.............ggg....................',
	'........g...............gg...................'
];

/**
 * A move drawn as an exercise sheet draws it: the figure at the start and (if it moves) at the end, side by
 * side with an arrow between, on a mat line; the far arm and leg in a dimmer ink. Returns the rows used.
 */
export function moveSheet(g: Grid, x: number, y: number, w: number, rows: number, d: { a: Pose; b?: Pose }, ink: { near: number; far: number; floor: number; prop: number }) {
	const p = new Plate(g, CW, CH, { x, y, w, h: rows });
	const W = w * CW, H = rows * CH, two = !!d.b;
	const k = Math.min(H / 37, (two ? (W - 24) / 2 : W) / 49);
	const box = 48 * k, gap = two ? Math.max(24, W - 2 * box) : 0;
	const left = x * CW + (two ? Math.floor((W - 2 * box - gap) / 2) : Math.floor((W - box) / 2)), top = y * CH + Math.floor((H - 36 * k) / 2);
	const draw = (pose: Pose, ox: number) => figure(p, pose, ox, top, k, ink);
	draw(d.a, left);
	if (d.b) {
		draw(d.b, left + box + gap);
		// the arrow between
		const ay = top + Math.round(18 * k), ax0 = left + box + 4, ax1 = left + box + gap - 4;
		for (let i = ax0; i <= ax1; i++) p.set(i, ay, ink.prop);
		for (let j = 1; j <= 3; j++) { p.set(ax1 - j, ay - j, ink.prop); p.set(ax1 - j, ay + j, ink.prop); }
	}
	p.paint();
	return rows;
}

export interface Pose { j: number[]; bow?: number; top?: boolean; prop?: ('chair' | 'wall')[]; at?: number }

function figure(p: Easel, pose: Pose, ox: number, oy: number, k: number, ink: { near: number; far: number; floor: number; prop: number }) {
	const at = (u: number, v: number): [number, number] => [ox + u * k, oy + v * k];
	const disc = (cx: number, cy: number, r: number, c: number) => { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r) p.set(Math.round(cx + i), Math.round(cy + j), c); };
	const seg = (a: [number, number], b: [number, number], r: number, c: number) => {
		const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
		for (let t = 0; t <= n; t++) disc(a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n, r, c);
	};
	const J = pose.j, pt = (i: number) => at(J[i * 2], J[i * 2 + 1]);
	const [head, neck, pelvis, e1, w1, e2, w2, k1, f1, k2, f2] = Array.from({ length: 11 }, (_, i) => pt(i));
	const r = Math.max(1, k * 0.75);
	// the mat, and what the figure leans on
	if (!pose.top) for (let u = 0; u < 48 * k; u++) for (let t = 0; t < Math.max(1, k * 0.5); t++) p.set(ox + u, oy + 35 * k + t, ink.floor);
	for (const prop of pose.prop ?? []) {
		const px = pose.at ?? 16;
		if (prop === 'wall') for (let v = 0; v < 35 * k; v++) { p.set(ox + px * k, oy + v, ink.prop); if (v % 4 === 0) p.set(ox + px * k + 1, oy + v + 1, ink.prop); p.set(ox + px * k + 1, oy + v, ink.prop); }
		else {
			seg(at(px - 5, 24.5), at(px + 3, 24.5), r, ink.prop);
			seg(at(px - 5, 12), at(px - 5, 34.5), r * 0.8, ink.prop);
			seg(at(px + 3, 24.5), at(px + 3, 34.5), r * 0.8, ink.prop);
		}
	}
	const upright = J[3] < J[5] - 5 && !pose.top;
	const toe = (f: [number, number], c: number) => { if (upright && f[1] > oy + 31 * k) seg(f, [f[0] + 2.5 * k, oy + 34.5 * k], r * 0.8, c); };
	// far limbs first, behind
	seg(neck, e2, r, ink.far); seg(e2, w2, r, ink.far);
	seg(pelvis, k2, r * 1.15, ink.far); seg(k2, f2, r, ink.far); toe(f2, ink.far);
	// the spine, bent as the pose asks, and the head
	const bow = (pose.bow ?? 0) * k, dx = neck[0] - pelvis[0], dy = neck[1] - pelvis[1], len = Math.hypot(dx, dy) || 1;
	const ctl: [number, number] = [(neck[0] + pelvis[0]) / 2 - (dy / len) * bow * (dx < 0 ? -1 : 1), (neck[1] + pelvis[1]) / 2 + (dx / len) * bow * (dx < 0 ? -1 : 1)];
	let prev = pelvis;
	for (let t = 1; t <= 12; t++) {
		const u = t / 12, q: [number, number] = [(1 - u) ** 2 * pelvis[0] + 2 * (1 - u) * u * ctl[0] + u * u * neck[0], (1 - u) ** 2 * pelvis[1] + 2 * (1 - u) * u * ctl[1] + u * u * neck[1]];
		seg(prev, q, r * 1.4, ink.near);
		prev = q;
	}
	seg(neck, head, r, ink.near);
	disc(head[0], head[1], 2.4 * k, ink.near);
	seg(pelvis, k1, r * 1.15, ink.near); seg(k1, f1, r, ink.near); toe(f1, ink.near);
	seg(neck, e1, r, ink.near); seg(e1, w1, r, ink.near);
}
