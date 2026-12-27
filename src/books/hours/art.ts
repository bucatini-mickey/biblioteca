/**
 * art.ts - the Book of Hours' colours and its two drawings: the incense that burns as the practice is done, and the
 * figure that shows each move.
 */
import type { Easel } from '../../core/sheet.ts';
import type { Dialect } from '../../core/widgets.ts';

// the final look (Breviary, oxblood morocco): whiter vellum, black text, red rubrics; the Sit leaf keeps its night
const PALETTE = ['#fbf8f1', '#161412', '#cbbf9f', '#5a544c', '#3e6b34', '#fffdf6', '#e0a82c', '#24488e', '#b4261c', '#14110f', '#ede6d4', '#a29b8d', '#ff7a30', '#3d3831', '#8d877b', '#7a5434'];

export const WEST: Dialect = { palette: PALETTE, ground: 0, ink: 1, dim: 3, warn: 8, accent: 8, rule: 2, good: 1, wall: 0, dark: false };
export const EAST: Dialect = { palette: PALETTE, ground: 9, ink: 10, dim: 11, warn: 12, accent: 12, rule: 13, good: 10, wall: 9, dark: true };

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;

/** Incense in its bowl. The stick left standing is the practice left to do; its smoke climbs straight and then breaks into curls. */
export function incense(p: Easel, w: number, h: number, left: number) {
	const cx = w / 2, bottom = h - 2;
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
		const run = tip - 3;
		for (let s = 0; s < run; s++) {
			const t = s / run, curl = Math.max(0, t - 0.3) / 0.7;
			const sway = Math.sin(s / 13) * 15 * curl ** 1.3 + Math.sin(s / 5.2) * 5 * curl ** 2;
			const y = tip - 3 - s;
			// thinning as it rises, then parting in two
			if (t < 0.55 || noise(s, 1) > (t - 0.55) * 1.8) { p.set(cx + sway, y, t < 0.3 ? 10 : 11); p.set(cx + sway + 1, y, t < 0.5 ? 14 : 9); if (t < 0.3) p.set(cx + sway - 1, y, 14); }
			if (curl > 0.25 && noise(s, 2) > curl * 0.7) p.set(cx + sway - Math.sin(s / 8) * 13 * curl, y, 14);
		}
	}
}

/**
 * A move drawn as an exercise sheet draws it: the figure at the start and (if it moves) at the end, side by
 * side with an arrow between, on a mat line; the far arm and leg in a dimmer ink.
 */
export function moveSheet(p: Easel, W: number, H: number, d: { a: Pose; b?: Pose }, ink: { near: number; far: number; floor: number; prop: number }) {
	const two = !!d.b;
	const k = Math.min(H / 37, (two ? (W - 24) / 2 : W) / 49);
	const box = 48 * k, gap = two ? Math.max(24, W - 2 * box) : 0;
	const left = Math.floor((W - (two ? 2 * box + gap : box)) / 2), top = Math.floor((H - 36 * k) / 2);
	const draw = (pose: Pose, ox: number) => figure(p, pose, ox, top, k, ink);
	draw(d.a, left);
	if (d.b) {
		draw(d.b, left + box + gap);
		// the arrow between
		const ay = top + Math.round(18 * k), ax0 = left + box + 4, ax1 = left + box + gap - 4;
		for (let i = ax0; i <= ax1; i++) p.set(i, ay, ink.prop);
		for (let j = 1; j <= 3; j++) { p.set(ax1 - j, ay - j, ink.prop); p.set(ax1 - j, ay + j, ink.prop); }
	}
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
