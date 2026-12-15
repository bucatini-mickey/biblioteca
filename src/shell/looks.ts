// The tansu's looks, each after a painting: its colours, how its paint goes on (short oil strokes, or a woodblock's
// flat colour and lines), and a small picture in the back of the bays. Chosen with ?look=name for now.
import { type Grid } from '../core/pterm.ts';
import { SHADES } from '../core/pterm.ts';
import { Plate, PICTURE, CUBE } from '../core/tiles.ts';
import { type Dialect } from '../core/widgets.ts';

const CW = 8, CH = 16;
type Rect = { x: number; y: number; w: number; h: number };

/** How a surface is painted. */
interface Brush {
	/** Colours, the first laid as the ground, the rest stroked over it from dark to light. */
	inks: string[];
	/** strokes: short dabs of oil; print: a woodblock's flat colour with a soft bokashi gradient and a few marks. */
	kind: 'strokes' | 'print';
	/** Stroke direction in degrees, or 'flow' to follow a slow swirl, 'hatch' for Cezanne's parallel patches. */
	angle?: number | 'flow' | 'hatch';
	len?: number;
	gap?: number;
	width?: number;
}

export interface Look {
	name: string;
	after: string;
	dialect: Dialect;
	front: Brush;
	back: Brush;
	/** The frame's rails and posts, and its lit edge. */
	frame: [string, string];
	gilt: [string, string];
	/** The cabinet's own wood, the painting's colours set into it: ground, grain, sheen, shadow. */
	wood: [string, string, string, string];
	/** A small picture in the back of the upper bay. */
	/** Spines recoloured to sit with the painting: leather and label, by book. */
	spines?: Record<string, { leather: number; label: number }>;
	scene?: 'blossom' | 'falls' | 'sun' | 'boughs' | 'bottle';
}

const dialect = (palette: readonly string[]): Dialect => ({ palette, ground: 0, ink: 4, dim: 3, warn: 8, accent: 6, rule: 2, good: 10, wall: 0, dark: true });

export const LOOKS: Look[] = [
	{
		name: 'blossom', wood: ['#5a3d28', '#4a3020', '#6e4c32', '#2e1e12'], after: 'Van Gogh, Almond Blossom, 1890',
		dialect: dialect(['#13262b', '#1e4249', '#3f7377', '#cfe0d6', '#f6f3e8', '#ffffff', '#e9c24c', '#c9773e', '#e3a49a', '#a8443a', '#b8d98e', '#5c7f4c', '#8fd0cc', '#2b4f7e', '#8a6aa8', '#6b4a30']),
		// ochre, sage, Prussian blue, almond-blossom pink and madder: the painting's own colours, not two teals against its sky
		spines: { larder: { leather: 7, label: 0 }, forrester: { leather: 11, label: 4 }, reel: { leather: 13, label: 0 }, rosetta: { leather: 1, label: 9 }, hours: { leather: 9, label: 0 } },
		front: { kind: 'strokes', inks: ['#2d6f7a', '#286470', '#357c85', '#4a9497', '#62aaa8'], angle: 'flow', len: 10, gap: 4, width: 2 },
		back: { kind: 'strokes', inks: ['#5aa6a8', '#4f9c9f', '#6fb6b4', '#8fcac4', '#b4dfd6'], angle: 'flow', len: 10, gap: 4, width: 2 },
		frame: ['#2a2218', '#5a4630'], gilt: ['#f0d27a', '#b48a3a'], scene: 'blossom'
	},
	{
		name: 'kirifuri', wood: ['#7a4a2a', '#62391f', '#8f5a34', '#3a2214'], after: 'Hokusai, Kirifuri Falls, c. 1832',
		dialect: dialect(['#14202e', '#1f3a5f', '#4b6f8a', '#d8cba6', '#f3ead2', '#fffaf0', '#e3a857', '#c8763c', '#f0c08a', '#a8432e', '#b9c47e', '#5f8a4e', '#9cc0c4', '#2f5a85', '#6c5a86', '#8a5a32']),
		front: { kind: 'print', inks: ['#e3a857', '#c8763c', '#a8502e', '#f0c88a'] },
		back: { kind: 'print', inks: ['#1f3a5f', '#3f6d8c', '#efe2c4', '#2a4f75'] },
		frame: ['#1b2f4a', '#5f8a4e'], gilt: ['#b9c47e', '#5f7a3e'], scene: 'falls'
	},
	{
		name: 'springtime', wood: ['#8a6a45', '#745636', '#9c7c52', '#45321e'], after: 'Monet, Springtime, 1872',
		dialect: dialect(['#1d2618', '#2f3d27', '#5f7550', '#d9d5c0', '#f7f3e3', '#fffdf4', '#e6c65a', '#d98a4a', '#f1b991', '#b9524a', '#c3d98e', '#5d8a45', '#a9c6dd', '#4a6a9a', '#a58ac0', '#8a6a45']),
		front: { kind: 'strokes', inks: ['#8a74a8', '#6f5a90', '#a58ac0', '#c4aed6', '#e6dcef'], angle: 10, len: 6, gap: 3, width: 2 },
		back: { kind: 'strokes', inks: ['#5d7d45', '#4f6f3c', '#6f8f4e', '#87a65c', '#a9c47a', '#cddaa0'], angle: 0, len: 5, gap: 3, width: 2 },
		frame: ['#2f3d27', '#8aa86a'], gilt: ['#f3e3a0', '#c9a84a'], scene: 'boughs'
	},
	{
		name: 'cardplayers', wood: ['#6a4426', '#56361e', '#7c5230', '#342010'], after: 'Cezanne, The Card Players, c. 1893',
		dialect: dialect(['#1c1a18', '#2f2b27', '#5d5a55', '#d8c9a8', '#f3e8cf', '#fbf6ea', '#d9a64a', '#b8662e', '#e8a46a', '#8f3326', '#a7b07a', '#55603a', '#9fb0bd', '#3e4f66', '#6a5670', '#7a4e2a']),
		front: { kind: 'strokes', inks: ['#a8692e', '#7a4a24', '#c48440', '#d9a64a', '#e8c07a'], angle: 'hatch', len: 8, gap: 4, width: 2 },
		back: { kind: 'strokes', inks: ['#4a5566', '#3f4a5a', '#55637a', '#6a7888', '#8a8f88', '#a58a5a'], angle: 'hatch', len: 8, gap: 4, width: 2 },
		frame: ['#2a2420', '#6a5a48'], gilt: ['#e8c07a', '#9a6a2e'], scene: 'bottle'
	},
	{
		name: 'rouen', wood: ['#4e3230', '#3e2626', '#62403a', '#241616'], after: 'Monet, The Seine at Rouen at dusk',
		dialect: dialect(['#16142a', '#272347', '#4c4473', '#d9c8b8', '#f6eadb', '#fff6ea', '#f2b24c', '#e07a3a', '#f5a77a', '#b8413a', '#a8c48a', '#4f7a5a', '#9fb6dd', '#3b4f8f', '#7d5a9a', '#8a5034']),
		front: { kind: 'strokes', inks: ['#c86a3a', '#a04a30', '#e08a48', '#f2b24c', '#f5cf8a'], angle: 0, len: 10, gap: 3, width: 2 },
		back: { kind: 'strokes', inks: ['#3a3462', '#2b2650', '#4c4473', '#6a5a8a', '#8a6a9a', '#c97b4a'], angle: 0, len: 11, gap: 3, width: 2 },
		frame: ['#1d1a38', '#6a5a8a'], gilt: ['#f5cf8a', '#c47a3a'], scene: 'sun'
	}
];

let current: Look | undefined;
/** The look in use, if any (otherwise the tansu keeps its watercolour). */
export const look = () => current;
let asked: string | null = null;
/** The case asked for with ?look=: a painting's name for the tansu, 'giverny' for the old watercolour tansu and
 * oak case, 'walnut' for the walnut study case; nothing for the tansu study case, which is the Library's own. */
export function chooseLook(name: string | null) { asked = name; current = name ? LOOKS.find((l) => l.name === name) : undefined; }
export const askedLook = () => asked;

// colour to ink: the nearest of the book's sixteen, their shades, and the picture cube
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const memo = new Map<string, number>();
export function inkFor(hex: string, palette: readonly string[]): number {
	const key = hex + palette[0];
	const known = memo.get(key);
	if (known !== undefined) return known;
	const want = rgbOf(hex);
	let best = 0, far = Infinity;
	const consider = (rgb: number[], ink: number) => {
		const e = (rgb[0] - want[0]) ** 2 * 0.3 + (rgb[1] - want[1]) ** 2 * 0.59 + (rgb[2] - want[2]) ** 2 * 0.11;
		if (e < far) { far = e; best = ink; }
	};
	palette.forEach((c, i) => {
		const rgb = rgbOf(c);
		consider(rgb, i);
		SHADES.forEach((k, s) => consider(rgb.map((v) => Math.round(v * k)), 16 + i * SHADES.length + s));
	});
	CUBE.forEach((c, n) => consider(rgbOf(c), PICTURE + n));
	memo.set(key, best);
	return best;
}

const hash = (x: number, y: number, seed: number) => ((((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 0) % 1000) / 1000;
const noise = (x: number, y: number, seed: number) =>
	(Math.sin(x / 23 + seed) + Math.sin(y / 31 + seed * 1.7) + Math.sin((x + y) / 17 + seed * 2.3) + Math.sin((x - y * 0.6) / 41 + seed * 0.7)) / 4;

/** Paint a rect of the grid with a brush; returns the plate so a caller can add to it before it is painted. */
export function lay(g: Grid, r: Rect, b: Brush, seed: number, palette: readonly string[], into?: { p: Plate; box: [number, number, number, number] }): Plate {
	if (!into) g.fill(r, ' ', 4, 0);
	const plate = into?.p ?? new Plate(g, CW, CH, r);
	const [X0, Y0, W, H] = into?.box ?? [r.x * CW, r.y * CH, r.w * CW, r.h * CH];
	// strokes stay inside their panel
	const p = { set: (x: number, y: number, ink: number) => { if (x >= X0 && y >= Y0 && x < X0 + W && y < Y0 + H) plate.set(x, y, ink); } };
	const inks = b.inks.map((h) => inkFor(h, palette));
	if (b.kind === 'print') {
		// a woodblock: the ground, deepening down the block (bokashi) in an ordered dither, and a few cut marks
		const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
		for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
			const t = y / H, d = bayer[(y % 4) * 4 + (x % 4)] / 16;
			let ink = t * 0.9 > d + 0.35 ? inks[1] : inks[0];
			if (t < 0.25 && (0.25 - t) * 3 > d) ink = inks[3] ?? inks[0];
			p.set(X0 + x, Y0 + y, ink);
		}
		// the little hooked marks Hokusai cuts on rock and moss
		for (let y = 6; y < H - 4; y += 7) for (let x = 4 + ((y / 7) % 2) * 5; x < W - 4; x += 11) {
			if (hash(x, y, seed) < 0.45) continue;
			p.set(X0 + x, Y0 + y, inks[2]); p.set(X0 + x + 1, Y0 + y - 1, inks[2]); p.set(X0 + x + 2, Y0 + y, inks[2]);
		}
		return plate;
	}
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) p.set(X0 + x, Y0 + y, inks[0]);
	const gap = b.gap ?? 4, len = b.len ?? 8, wide = b.width ?? 2;
	for (let gy = -gap; gy < H + gap; gy += gap) for (let gx = -gap; gx < W + gap; gx += gap) {
		const h1 = hash(gx, gy, seed), h2 = hash(gy, gx, seed + 1), h3 = hash(gx + 7, gy + 3, seed + 2);
		const cx = gx + (h1 - 0.5) * gap * 1.6, cy = gy + (h2 - 0.5) * gap * 1.6;
		const ax = X0 + cx, ay = Y0 + cy;
		let a: number;
		if (b.angle === 'flow') a = noise(ax * 2, ay * 2, seed) * Math.PI * 1.4 + 0.3;
		else if (b.angle === 'hatch') a = (noise(ax * 3, ay * 3, seed) > 0 ? -55 : -35) * (Math.PI / 180);
		else a = ((b.angle ?? 0) + (h3 - 0.5) * 18) * (Math.PI / 180);
		// which colour: the light falls in patches, broken by the stroke's own chance
		const n = (noise(ax * 1.3, ay * 1.3, seed + 3) + 1) / 2;
		const k = Math.max(1, Math.min(inks.length - 1, 1 + Math.floor(n * (inks.length - 1) + (h3 - 0.5) * 1.6)));
		const L = len * (0.6 + h1 * 0.8), dx = Math.cos(a), dy = Math.sin(a);
		for (let t = -L / 2; t <= L / 2; t += 0.7) for (let w = 0; w < wide; w++) {
			// a stroke tapers at its ends
			if (w && Math.abs(t) > L / 2 - 1.2) continue;
			p.set(ax + dx * t - dy * w, ay + dy * t + dx * w, inks[k]);
		}
	}
	return plate;
}

/** The small picture at the back of a bay: drawn over the bay's ground, before the books go in front. */
export function scene(p: Plate, r: Rect, l: Look, palette: readonly string[]) {
	const X0 = r.x * CW, Y0 = r.y * CH, W = r.w * CW, H = r.h * CH;
	const ink = (h: string) => inkFor(h, palette);
	if (l.scene === 'blossom') {
		// a branch reaching in from the left, its twigs, and white five-petalled flowers with pink hearts
		const bark = ink('#3b2e22'), lit = ink('#6b5238'), petal = ink('#f6f1e4'), shade = ink('#d8d4c4'), heart = ink('#d9908a'), bud = ink('#c9706a');
		const branch = (x: number, y: number, a: number, len: number, w: number, depth: number) => {
			let px = x, py = y;
			for (let t = 0; t < len; t++) {
				a += Math.sin(t / 5 + depth) * 0.04;
				px += Math.cos(a); py += Math.sin(a);
				for (let i = 0; i < w; i++) p.set(px, py + i, i === 0 ? lit : bark);
				if (depth < 2 && t > 10 && t % 29 === 0) branch(px, py, a + (t % 58 ? -0.8 : 0.7), len * 0.4, Math.max(1, w - 1), depth + 1);
				if (t > 8 && t % 17 === 5) flower(px + Math.sin(t) * 3, py - 4);
			}
			flower(px, py);
			if (depth > 0) flower(px - Math.cos(a) * len * 0.5, py - Math.sin(a) * len * 0.5 - 3);
		};
		const flower = (fx: number, fy: number) => {
			for (let k = 0; k < 5; k++) {
				const a = (k / 5) * Math.PI * 2 - 0.4, ox = Math.cos(a) * 4, oy = Math.sin(a) * 4;
				for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 5) p.set(fx + ox + i, fy + oy + j, j > 0 ? shade : petal);
			}
			for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.set(fx + i, fy + j, (i + j) % 2 ? bud : heart);
		};
		branch(X0 - 4, Y0 + H * 0.28, -0.2, W * 0.75, 4, 0);
		branch(X0 + W + 4, Y0 + H * 0.12, Math.PI + 0.3, W * 0.4, 3, 1);
	}
	if (l.scene === 'falls') {
		// the waterfall: bands of blue and cream running down in long curves, and ochre rock between
		const dark = ink('#1f3a5f'), mid = ink('#3f6d8c'), foam = ink('#efe2c4'), rock = ink('#e3a857'), moss = ink('#5f8a4e');
		for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
			const u = x - W / 2, spread = 0.35 + (y / H) * 0.9; // the fall widens as it drops
			if (Math.abs(u) > W * 0.5 * spread) {
				if ((x * 7 + y * 3) % 23 === 0) p.set(X0 + x, Y0 + y, moss);
				else p.set(X0 + x, Y0 + y, rock);
				continue;
			}
			const v = u / spread + Math.sin(y / 9 + u / 30) * 3;
			const band = ((v % 12) + 12) % 12;
			p.set(X0 + x, Y0 + y, band < 3 ? foam : band < 4 ? mid : band < 10 ? dark : mid);
		}
	}
	if (l.scene === 'sun') {
		// a low sun through the dusk, its broken reflection laid across the water in short strokes
		const sun = ink('#f5cf8a'), glow = ink('#e07a3a'), ripple = ink('#f2b24c');
		const cx = X0 + W * 0.72, cy = Y0 + H * 0.22;
		for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) {
			const e = Math.hypot(i, j);
			if (e < 5) p.set(cx + i, cy + j, sun);
			else if (e < 8 && (i + j) % 2 === 0) p.set(cx + i, cy + j, glow);
		}
		for (let y = cy + 14; y < Y0 + H; y += 3) {
			const w = 6 + (y - cy) * 0.12;
			for (let s = 0; s < 3; s++) {
				const off = (hash(y, s, 9) - 0.5) * w * 2, l = 3 + hash(s, y, 4) * 6;
				for (let t = 0; t < l; t++) p.set(cx + off + t, y, s === 0 ? sun : s === 1 ? ripple : glow);
			}
		}
	}
	if (l.scene === 'boughs') {
		// dappled light: pale spots through new leaves, and a figure's parasol-white in the grass
		const light = ink('#eef0d0'), leaf = ink('#9cb86a'), lilac = ink('#c4aed6');
		for (let k = 0; k < 40; k++) {
			const x = X0 + hash(k, 1, 3) * W, y = Y0 + hash(k, 2, 3) * H * 0.6, rr = 1 + hash(k, 3, 3) * 2.5;
			for (let j = -rr; j <= rr; j++) for (let i = -rr * 1.6; i <= rr * 1.6; i++) if (i * i / 2.5 + j * j <= rr * rr) p.set(x + i, y + j, k % 5 === 0 ? lilac : k % 2 ? light : leaf);
		}
	}
	if (l.scene === 'bottle') {
		// the wine bottle on the card players' table, standing in the middle of the bay's back, its highlight
		const glass = ink('#2f3a2a'), hi = ink('#a7b07a'), table = ink('#8a5a2e');
		const cx = X0 + W / 2, foot = Y0 + H * 0.55;
		for (let y = foot - 34; y < foot; y++) {
			const w = y < foot - 24 ? 2 : y < foot - 20 ? 4 : 6;
			for (let i = -w; i <= w; i++) p.set(cx + i, y, i === -w + 2 && y > foot - 20 ? hi : glass);
		}
		for (let x = X0; x < X0 + W; x++) for (let j = 0; j < 3; j++) p.set(x, foot + j, table);
	}
}

/**
 * The cabinet's wood over a rect: its ground, long grain lines wandering a little, a sheen along some of them.
 * `deep` is the shadowed wood at the back of a cubby; `upright` runs the grain down a post.
 */
export function grain(g: Grid, r: Rect, l: Look, seed: number, deep = false, upright = false): Plate {
	g.fill(r, ' ', 4, 0);
	const p = new Plate(g, CW, CH, r);
	const [ground, line, sheen, shadow] = l.wood.map((h) => inkFor(h, l.dialect.palette));
	const base = deep ? shadow : ground, dark = deep ? inkFor('#000000', l.dialect.palette) : line, lit = deep ? line : sheen;
	for (let y = r.y * CH; y < (r.y + r.h) * CH; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const [u, v] = upright ? [y, x] : [x, y];
		const w = v + noise(u * 0.7, v * 3, seed) * 5 + Math.sin(u / 37 + seed) * 2;
		const f = ((w / 7) % 1 + 1) % 1, h = hash(x, y, seed);
		p.set(x, y, f < 0.14 && h > 0.15 ? dark : f > 0.55 && f < 0.62 && h > 0.5 ? lit : base);
	}
	return p;
}
