/**
 * art.ts - what the Forrester's drawings share (their pigments, a bold edge, a tapering limb), and its two large
 * trees, the birch and the oak. Study drawings made by code, to be replaced by the owner's own.
 */
import type { Easel } from '../../core/sheet.ts';
import { LAMP } from '../../core/widgets.ts';

/** Lamplight, with the inks a wood needs in the places the lamp does not use otherwise. */
export const PIGMENT: readonly string[] = LAMP.palette.map((c, i) => (i === 12 ? '#b57c1c' : i === 13 ? '#6a9138' : i === 14 ? '#df3f22' : c));
export const I = { soot: 0, shadow: 1, tan: 2, buff: 3, cream: 4, white: 5, gold: 6, orange: 7, glint: 8, deepRed: 9, leafLight: 10, leafDark: 11, goldDark: 12, leaf: 13, scarlet: 14, brown: 15 };

export const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;
const seeded = (seed: number) => { let n = 0; return () => noise(seed, ++n); };

/** A shape with a dark edge two pixels wide: the bold line that makes a small picture read. */
export function shape(p: Easel, x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, ink: (x: number, y: number) => number, edge = I.shadow) {
	for (let y = Math.floor(y0) - 2; y <= y1 + 2; y++) for (let x = Math.floor(x0) - 2; x <= x1 + 2; x++) {
		if (inside(x, y)) p.set(x, y, ink(x, y));
		else if (edge >= 0 && (inside(x - 2, y) || inside(x + 2, y) || inside(x, y - 2) || inside(x, y + 2) || inside(x - 1, y - 1) || inside(x + 1, y + 1) || inside(x - 1, y + 1) || inside(x + 1, y - 1))) p.set(x, y, edge);
	}
}

/** A limb from one point to another, tapering, lit along its left side. */
export function limb(p: Easel, x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, mid: number, light: number, dark: number) {
	const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1)) + 1;
	for (let s = 0; s <= n; s++) {
		const t = s / n, cx = x1 + (x2 - x1) * t, cy = y1 + (y2 - y1) * t, w = w1 + (w2 - w1) * t;
		const flat = Math.abs(x2 - x1) > Math.abs(y2 - y1);
		for (let d = -w / 2; d <= w / 2; d += 0.6) {
			const ink = d < -w * 0.22 ? light : d > w * 0.18 ? dark : mid;
			if (flat) p.set(cx, cy + d, ink);
			else p.set(cx + d, cy, ink);
		}
	}
}

/** One small leaf: a few pixels, its shape the tree's. */
function leaf(p: Easel, x: number, y: number, ink: number, oak: boolean) {
	const dots = oak ? [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [2, 1], [-2, -1], [1, -2]] : [[0, 0], [0, 1], [1, 1], [0, 2]];
	for (const [i, j] of dots) p.set(x + i, y + j, ink);
}

/** A silver birch: a slim white stem to the top, dark twigs that rise and then hang. */
export function birch(p: Easel, x: number, foot: number, h: number, wide: number) {
	const rnd = seeded(23);
	const stem = (t: number) => x + Math.sin(t * 4.2) * 5 * t;
	const twigs: [number, number][] = [];
	for (let n = 0; n < 17; n++) {
		const t = 0.38 + (n / 17) * 0.58 + (rnd() - 0.5) * 0.05, side = n % 2 ? 1 : -1;
		const sx = stem(t), sy = foot - h * t;
		const reach = wide * (0.5 - Math.abs(t - 0.62) * 0.75) * (0.7 + rnd() * 0.5);
		const ex = sx + side * reach * 0.9, ey = sy - h * (0.09 + rnd() * 0.13);
		const mx = sx + (ex - sx) * (0.35 + rnd() * 0.2), my = sy + (ey - sy) * (0.7 + rnd() * 0.2);
		limb(p, sx, sy, mx, my, 3.5, 2.5, I.brown, I.tan, I.shadow);
		limb(p, mx, my, ex, ey, 2.5, 1.2, I.brown, I.brown, I.brown);
		for (const at of [0.35, 0.65, 1]) twigs.push([mx + (ex - mx) * at, my + (ey - my) * at]);
	}
	for (let k = 0; k <= 8; k++) twigs.push([stem(1) + (k - 4) * 4, foot - h + Math.abs(k - 4) * 4]);
	for (const [tx, ty] of twigs) {
		const drop = h * (0.07 + rnd() * 0.13), drift = (tx - x) * 0.12 + (rnd() - 0.5) * 6;
		for (let s = 0; s <= drop; s++) {
			const t = s / drop;
			const px = tx + drift * Math.sin(t * Math.PI * 0.6), py = ty - 5 * Math.sin(Math.min(1, t * 3) * Math.PI) + s;
			p.set(px, py, I.brown);
			if (s % 3 === 0) leaf(p, px + (s % 2 ? 1 : -2) + (rnd() - 0.5) * 4, py + rnd() * 3, rnd() < 0.45 ? I.goldDark : rnd() < 0.12 ? I.leafLight : I.gold, false);
		}
	}
	// the white stem over the twigs' roots, its bark crossed by pores and broken dark at the foot
	for (let s = 0; s <= h; s++) {
		const t = s / h, cx = stem(t), w = Math.max(2, 13 * (1 - t) ** 0.8 + (s < 8 ? (8 - s) * 0.9 : 0));
		for (let d = -Math.floor(w / 2); d <= w / 2; d++) {
			let ink = d > w * 0.15 ? I.buff : I.cream;
			if (t < 0.9 && noise((d + 40) >> 2, Math.floor(s / 3)) > 0.84 && s % 3 === 0) ink = I.shadow;
			if (t < 0.22 && noise((d + 40) >> 1, (s + Math.abs(d)) >> 2) > 0.5 + t * 2) ink = I.shadow;
			p.set(cx + d, foot - s, ink);
		}
		p.set(cx + Math.floor(w / 2) + 1, foot - s, I.tan);
	}
}

/** A pedunculate oak: a short furrowed bole, great crooked limbs, a broad dome of leaf in clumps. */
export function oak(p: Easel, x: number, foot: number, h: number, wide: number) {
	const rnd = seeded(8);
	const tips: [number, number][] = [];
	const grow = (x1: number, y1: number, angle: number, len: number, w: number, depth: number) => {
		// each limb goes in two crooked lengths
		const a1 = angle + (rnd() - 0.5) * 0.7, a2 = angle + (rnd() - 0.5) * 0.7;
		const mx = x1 + Math.sin(a1) * len * 0.55, my = y1 - Math.cos(a1) * len * 0.55;
		const x2 = mx + Math.sin(a2) * len * 0.5, y2 = my - Math.cos(a2) * len * 0.5;
		limb(p, x1, y1, mx, my, w, w * 0.82, I.brown, I.tan, I.shadow);
		limb(p, mx, my, x2, y2, w * 0.82, w * 0.62, I.brown, I.tan, I.shadow);
		tips.push([x2, y2]);
		if (depth === 0) return;
		grow(x2, y2, angle - 0.45 - rnd() * 0.35, len * 0.72, w * 0.55, depth - 1);
		grow(x2, y2, angle + 0.45 + rnd() * 0.35, len * 0.72, w * 0.55, depth - 1);
	};
	const fork = foot - h * 0.3;
	for (const [angle, len] of [[-1.2, 0.27], [-0.55, 0.3], [0.05, 0.27], [0.6, 0.3], [1.2, 0.28]]) grow(x, fork, angle, h * len, 11, 2);
	// the crown: leaf at the limb ends and through the dome, thickest towards its skin, lit from the upper left
	const cy = foot - h * 0.66, rx = wide / 2, ry = h * 0.33;
	for (let k = 0; k < 46; k++) {
		const a = rnd() * Math.PI * 2, d = 0.35 + 0.57 * Math.sqrt(rnd());
		tips.push([x + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]);
	}
	const clumps = tips.map(([cx, ty]) => [x + Math.max(-rx + 8, Math.min(rx - 8, cx - x)), Math.max(cy - ry, Math.min(foot - h * 0.38, ty))]).sort((a, b) => b[1] - a[1]);
	for (const [cx, ty] of clumps) {
		const r = 7 + rnd() * 9;
		for (let n = 0; n < r * 2.6; n++) {
			const a = rnd() * Math.PI * 2, d = rnd() ** 0.65 * r * 1.15;
			const lx = cx + Math.cos(a) * d, ly = ty + Math.sin(a) * d * 0.7;
			const light = (-(lx - cx) * 0.4 - (ly - ty)) / r + (-(cx - x) / rx * 0.3 - (ty - cy) / ry * 0.55);
			leaf(p, lx, ly, light > 0.5 ? I.leafLight : light > -0.3 ? I.leaf : I.leafDark, true);
		}
	}
	// the bole over the limbs' roots: furrows up it, roots flaring at the foot
	for (let s = 0; s <= foot - fork + 6; s++) {
		const y = foot - s, w = 30 - s * 0.14 + (s < 14 ? (14 - s) ** 1.5 * 0.5 : 0);
		for (let d = -Math.floor(w / 2); d <= w / 2; d++) {
			const furrow = Math.abs(((d + 2.2 * Math.sin(s / 9 + (d > 0 ? 2 : 0) + Math.floor((d + 40) / 6)) + 60) % 6) - 3) < 0.8;
			p.set(x + d, y, furrow ? I.shadow : d < -w * 0.28 ? I.tan : I.brown);
		}
		p.set(x - Math.floor(w / 2) - 1, y, I.shadow);
		p.set(x + Math.floor(w / 2) + 1, y, I.shadow);
	}
}

