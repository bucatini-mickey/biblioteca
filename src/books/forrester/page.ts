/**
 * forest.ts - The Forrester: lamplight, with everything drawn at the grid's own pixel size. The mushrooms
 * show the features you would check (warts, gills or pores, ring, bulb, the net on a stem) and the trees
 * their own habit: a birch slim and weeping, an oak short, wide and crooked. Study drawings by code, to be
 * replaced by the owner's own.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { pic, blackletter, button, LAMP, CW, CH, type Dialect } from '../../core/widgets.ts';

/* lamplight, with the inks a wood needs in the places this page does not use otherwise */
export const FOREST: Dialect = { ...LAMP, palette: LAMP.palette.map((c, i) => (i === 12 ? '#b57c1c' : i === 13 ? '#6a9138' : i === 14 ? '#df3f22' : c)) };
const I = { soot: 0, shadow: 1, tan: 2, buff: 3, cream: 4, white: 5, gold: 6, orange: 7, glint: 8, deepRed: 9, leafLight: 10, leafDark: 11, goldDark: 12, leaf: 13, scarlet: 14, brown: 15 };

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;
const seeded = (seed: number) => { let n = 0; return () => noise(seed, ++n); };

/** A shape with a dark edge two pixels wide: the bold line that makes a small picture read. */
function shape(p: Plate, x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, ink: (x: number, y: number) => number, edge = I.shadow) {
	for (let y = Math.floor(y0) - 2; y <= y1 + 2; y++) for (let x = Math.floor(x0) - 2; x <= x1 + 2; x++) {
		if (inside(x, y)) p.set(x, y, ink(x, y));
		else if (edge >= 0 && (inside(x - 2, y) || inside(x + 2, y) || inside(x, y - 2) || inside(x, y + 2) || inside(x - 1, y - 1) || inside(x + 1, y + 1) || inside(x - 1, y + 1) || inside(x + 1, y - 1))) p.set(x, y, edge);
	}
}

/** The fly agaric, its foot at (x, y): about 64 wide and 72 tall. */
function agaric(p: Plate, x: number, y: number) {
	const capY = y - 48, rx = 31, ry = 23;
	// the bulb at the foot, ringed with scales
	shape(p, x - 12, y - 18, x + 12, y, (i, j) => ((i - x) / 12) ** 2 + ((j - (y - 9)) / 9) ** 2 <= 1, (i, j) => (i > x + 4 ? I.buff : I.cream));
	for (const row of [y - 15, y - 11]) for (let i = x - 10; i <= x + 10; i++) if ((i + row) % 5 < 3) p.set(i, row, I.tan);
	shape(p, x - 7, capY, x + 7, y - 14, (i, j) => j >= capY && j <= y - 14 && Math.abs(i - x) <= 5 + ((j - capY) / 34) * 2, (i, j) => (i > x + 2 ? I.buff : (i * 7 + j * 3) % 23 === 0 ? I.buff : I.cream));
	// gills, fanning out from the stem
	shape(p, x - 27, capY, x + 27, capY + 7, (i, j) => j >= capY && j <= capY + 7 - ((i - x) / 27) ** 2 * 7 && Math.abs(i - x) <= 27, (i, j) => (Math.round((i - x) / (1 + (j - capY) * 0.09)) % 3 === 0 ? I.tan : I.cream));
	// the skirt on the stem
	shape(p, x - 12, capY + 12, x + 12, capY + 22, (i, j) => { const t = j - (capY + 12); return t >= 0 && t <= 8 + ((i + 200) % 5 < 3 ? 2 : 0) - Math.abs(i - x) * 0.15 && Math.abs(i - x) <= 6 + Math.min(t, 7) * 0.9; }, (i, j) => (i > x + 3 || (i - x + 90) % 4 === 0 ? I.buff : I.cream));
	// the cap, lit from the upper left
	const dome = (i: number, j: number) => j <= capY + 1 && ((i - x) / rx) ** 2 + ((j - capY) / ry) ** 2 <= 1;
	shape(p, x - rx, capY - ry, x + rx, capY + 1, dome, (i, j) => {
		const light = -((i - x) / rx) * 0.6 - ((j - capY) / ry) * 0.9;
		if (light > 0.98 && (i + j) % 2 === 0) return I.glint;
		return light < 0.12 ? I.deepRed : light < 0.3 && (i + j) % 2 === 0 ? I.deepRed : I.scarlet;
	});
	// warts: the torn remains of the veil, smaller towards the edge
	for (const [dx, dy, r] of [[-17, -11, 3], [-6, -18, 3], [7, -17, 2.4], [18, -10, 2.6], [-9, -7, 2.4], [4, -9, 3.2], [-24, -4, 1.8], [14, -3, 2], [25, -4, 1.4], [-2, -3, 1.6], [-14, -2, 1.4]]) {
		for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
			if (Math.hypot(i, j * 1.3) <= r + noise(i + dx, j + dy) - 0.5 && dome(x + dx + i, capY + dy + j)) p.set(x + dx + i, capY + dy + j, j > 0 ? I.buff : I.white);
		}
	}
}

/** The penny bun: a brown loaf of a cap with a pale rim, pores beneath, and a white net on a stout stem. */
function pennyBun(p: Plate, x: number, y: number) {
	const capY = y - 40, rx = 30, ry = 21;
	const half = (j: number) => { const t = (j - capY) / 40; return 9 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.75) * 9; };
	shape(p, x - 19, capY, x + 19, y, (i, j) => j >= capY && j <= y && Math.abs(i - x) <= half(j) - Math.max(0, j - y + 5) * 1.2, (i, j) => {
		const net = j < capY + 24 && (((i - x) + j) % 7 === 0 || (((i - x) - j) % 7 + 7) % 7 === 0);
		return net ? I.white : i > x + 7 ? I.tan : I.buff;
	});
	shape(p, x - 26, capY, x + 26, capY + 8, (i, j) => j >= capY && j <= capY + 8 - ((i - x) / 26) ** 2 * 7 && Math.abs(i - x) <= 26, (i, j) => (i % 3 === 0 && j % 3 === 0 ? I.tan : (i + j) % 7 === 0 ? I.gold : I.buff));
	const dome = (i: number, j: number) => j <= capY + 1 && ((i - x) / rx) ** 2 + ((j - capY) / ry) ** 2 <= 1;
	shape(p, x - rx, capY - ry, x + rx, capY + 1, dome, (i, j) => {
		if (j >= capY - 1) return I.cream;
		const light = -((i - x) / rx) * 0.6 - ((j - capY) / ry) * 0.9;
		if (light > 0.95 && (i + j) % 3 === 0) return I.orange;
		return light > 0.6 ? I.tan : light > 0.4 && (i + j) % 2 === 0 ? I.tan : I.brown;
	});
}

/** A limb from one point to another, tapering, lit along its left side. */
function limb(p: Plate, x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, mid: number, light: number, dark: number) {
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
function leaf(p: Plate, x: number, y: number, ink: number, oak: boolean) {
	const dots = oak ? [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [2, 1], [-2, -1], [1, -2]] : [[0, 0], [0, 1], [1, 1], [0, 2]];
	for (const [i, j] of dots) p.set(x + i, y + j, ink);
}

/** A silver birch: a slim white stem to the top, dark twigs that rise and then hang. */
function birch(p: Plate, x: number, foot: number, h: number, wide: number) {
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
function oak(p: Plate, x: number, foot: number, h: number, wide: number) {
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

const FINDS = [
	{ name: 'Fly agaric', latin: 'Amanita muscaria', with: 'birch, pine, spruce', season: 'Aug to Nov', note: 'Poisonous', check: 'warts, ring, bulb', tree: 'birch' as const },
	{ name: 'Penny bun', latin: 'Boletus edulis', with: 'oak, beech, pine', season: 'Jul to Nov', note: 'Has lookalikes', check: 'pores, net on stem', tree: 'oak' as const }
];
let find = 0;

/** The tree, its fungus, and the soil in section with the threads that join them. */
function scene(g: Grid, r: Rect, kind: 'birch' | 'oak') {
	const left = r.x * CW, right = (r.x + r.w) * CW, bottom = (r.y + r.h) * CH, top = r.y * CH;
	const width = right - left;
	const soil = bottom - Math.round(r.h * CH * 0.2);
	const p = new Plate(g, CW, CH, r);
	const tx = left + Math.round(width * (kind === 'oak' ? 0.42 : 0.36)), mx = right - 40;
	const rnd = seeded(3);
	// crumbs of earth and stones
	for (let y = soil + 3; y < bottom; y += 2) for (let x = left; x < right; x += 2) if (noise(x, y) > 0.9) p.set(x, y, noise(y, x) > 0.8 ? I.tan : I.shadow);
	for (let x = left; x < right; x++) { p.set(x, soil, I.brown); p.set(x, soil + 1, I.brown); }
	if (kind === 'oak') oak(p, tx, soil, soil - top - 4, width * 0.8);
	else birch(p, tx, soil, (soil - top) * 0.88, width * 0.7);
	for (let n = 0; n < 7; n++) {
		let x = tx, y = soil + 1;
		const lean = (n - 3) * (kind === 'oak' ? 17 : 12);
		for (let step = 0; step < 4; step++) {
			const nx = x + lean * (0.5 + rnd() * 0.6), ny = Math.min(bottom - 3, y + (bottom - soil) * (0.12 + rnd() * 0.12));
			limb(p, x, y, nx, ny, Math.max(1, (kind === 'oak' ? 7 : 4) - step * 2), Math.max(1, (kind === 'oak' ? 5 : 3) - step * 2), I.brown, I.tan, I.brown);
			x = nx; y = ny;
		}
	}
	for (let n = 0; n < 10; n++) {
		let x = mx, y = soil + 3;
		const ax = tx - 30 + n * 11, ay = soil + 8 + ((bottom - soil - 12) * n) / 10;
		for (let step = 1; step <= 40; step++) {
			const t = step / 40;
			const nx = mx + (ax - mx) * t + (rnd() - 0.5) * 2.5, ny = soil + 3 + (ay - soil - 3) * Math.sin(t * Math.PI * 0.5) + (rnd() - 0.5) * 1.5;
			const m = Math.ceil(Math.hypot(nx - x, ny - y));
			for (let s = 0; s < m; s++) p.set(x + ((nx - x) * s) / m, y + ((ny - y) * s) / m, I.buff);
			x = nx; y = ny;
		}
	}
	for (let x = left + 4; x < right; x += 5) for (let k = 0; k < noise(x, 1) * 7; k++) p.set(x + (k > 3 ? 1 : 0), soil - k, k > 3 ? I.leafLight : I.leaf);
	if (kind === 'oak') pennyBun(p, mx, soil + 2);
	else agaric(p, mx, soil + 2);
	p.paint();
}

/** The page's edge is the bark of the tree on it. */
function bark(g: Grid, x: number, kind: 'birch' | 'oak') {
	g.fill({ x, y: 0, w: 1, h: g.rows }, ' ', 0, kind === 'birch' ? 4 : 15);
	const p = pic(g);
	for (let y = 0; y < g.rows * CH; y++) {
		if (kind === 'birch') {
			if (noise(y >> 1, x) > 0.8) p.rect(x * CW + Math.floor(noise(x, y >> 1) * 4), y, 4, 1);
		} else {
			for (const f of [1, 5]) p.rect(x * CW + f + Math.round(1.6 * Math.sin(y / 11 + f * 2 + x)), y, 2, 1);
		}
	}
	p.ink(0);
}

export function forrester(g: Grid, s: Dialect, open: (page: string) => void, redraw: () => void) {
	g.clear(s.ink, s.ground);
	const wide = g.cols >= 76;
	const f = FINDS[find];
	bark(g, 0, f.tree);
	bark(g, g.cols - 1, f.tree);
	const x = 2, w = wide ? 34 : g.cols - 4;
	button(g, s, x, 0, '< Library');
	g.hit({ x, y: 0, w: 11, h: 2 }, () => open('shelf'));
	blackletter(g, { x, y: 1, w }, 'The Forrester', s.accent);
	let tx = x;
	for (const t of ['Fungi', 'Trees', 'Finds', 'Sketch']) {
		g.text(tx, 4, t, t === 'Fungi' ? 0 : s.dim, t === 'Fungi' ? s.accent : s.ground);
		tx += t.length + 3;
	}
	g.text(x, 6, f.name, s.ink);
	g.text(x, 7, f.latin, s.dim);
	[['with', f.with], ['season', f.season], ['check', f.check]].forEach(([k, v], i) => {
		g.text(x, 8 + i, k, s.dim);
		g.text(x + 7, 8 + i, v, i === 0 ? s.good : s.ink);
	});
	g.text(x, 11, f.note, s.warn);
	button(g, s, x + w - 8, 6, 'next');
	g.hit({ x: x + w - 8, y: 6, w: 8, h: 2 }, () => { find = (find + 1) % FINDS.length; redraw(); });
	scene(g, wide ? { x: 38, y: 0, w: g.cols - 40, h: g.rows } : { x: 1, y: 12, w: g.cols - 2, h: g.rows - 14 }, f.tree);
	const warn = wide ? g.rows - 3 : g.rows - 2;
	g.text(x, warn, 'Study only. Eat nothing', s.dim);
	g.text(x, warn + 1, 'on the word of this book.', s.dim);
}
