/**
 * Reel Ledger themes: a scene across the top of the home, drawn pixel by pixel with film grain, after films the
 * user loves. Each scene has places to tap that lead into the ledger. No motion: the grain is fixed per day,
 * like a still from a print.
 *   onibaba   the reed sea at dusk, the hannya mask in its wild hair, the pit (Shindō, 1964); black and white
 *   kuroneko  the bamboo grove under the moon and the black cat (Shindō, 1968); black and white
 *   faust     Švankmajer's marionette theatre: Mephisto and two devils on their strings (1994); in colour
 * The mask, the cat and the three heads are drawn by hand (art/, through tools/sprites); the rest is drawn here.
 * Onibaba unless another is chosen: tap the credit under the still for the next, or open with ?reel=<id>
 * (?reel=none for the plain intertitle). The choice is kept on the device.
 */
import { Plate, PICTURE, CUBE } from '../../core/tiles.ts';
import { SPRITES, type Sprite } from './sprites.ts';

export interface Spot { x: number; y: number; w: number; h: number; label: string; to: 'Diary' | 'Films' | 'Lists' | 'Pick' | 'Favourites' | 'Watchlist' }
export interface Theme { id: string; name: string; after: string; film?: string; ramps: number[][]; scene: (b: Buf, seed: number) => Spot[] }

/** A field of brightness, 0 black to 1 white, the size of the scene in screen pixels; each pixel also says which
 * of the theme's ramps (colours) it is in: whatever `ink` is when it is drawn. A pixel can instead be fixed to one
 * ink outright (`fix`, -1 where not), as the hand-drawn sprites are: no pattern, no grain, the drawn colour. */
export class Buf {
	v: Float32Array;
	c: Uint8Array;
	fix: Int16Array;
	w: number;
	h: number;
	ink = 0;
	constructor(w: number, h: number) { this.w = w; this.h = h; this.v = new Float32Array(w * h); this.c = new Uint8Array(w * h); this.fix = new Int16Array(w * h).fill(-1); }
	at(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.v[(y | 0) * this.w + (x | 0)] : 0; }
	put(x: number, y: number, v: number, a = 1) {
		x = Math.round(x); y = Math.round(y);
		if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
		const i = y * this.w + x; this.v[i] = this.v[i] * (1 - a) + v * a;
		if (a >= 0.5) { this.c[i] = this.ink; this.fix[i] = -1; }
	}
	fill(f: (x: number, y: number) => number) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { this.v[y * this.w + x] = f(x, y); this.c[y * this.w + x] = this.ink; } }
	line(x0: number, y0: number, x1: number, y1: number, v: number, wd = 1, a = 1) {
		const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
		for (let i = 0; i <= n; i++) {
			const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
			for (let d = 0; d < wd; d++) this.put(x + d - (wd >> 1), y, v, a);
		}
	}
	oval(cx: number, cy: number, rx: number, ry: number, v: number | ((dx: number, dy: number) => number), a = 1) {
		for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
			const dx = (x - cx) / rx, dy = (y - cy) / ry;
			if (dx * dx + dy * dy <= 1) this.put(x, y, typeof v === 'number' ? v : v(dx, dy), a);
		}
	}
	poly(pts: [number, number][], v: number | ((x: number, y: number) => number), a = 1) {
		const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
		for (let y = y0; y <= y1; y++) {
			const xs: number[] = [];
			for (let i = 0; i < pts.length; i++) {
				const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
				if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
			}
			xs.sort((p, q) => p - q);
			for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) this.put(x, y, typeof v === 'number' ? v : v(x, y), a);
		}
	}
	/** A curve through points (Catmull-Rom), for brows, lips and tails. */
	curve(pts: [number, number][], v: number, wd = 1, a = 1) {
		for (let i = 0; i + 1 < pts.length; i++) {
			const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
			let [lx, ly] = p1;
			for (let t = 0.1; t <= 1.001; t += 0.1) {
				const t2 = t * t, t3 = t2 * t, f = (a0: number, a1: number, a2: number, a3: number) => 0.5 * (2 * a1 + (-a0 + a2) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t2 + (-a0 + 3 * a1 - 3 * a2 + a3) * t3);
				const x = f(p0[0], p1[0], p2[0], p3[0]), y = f(p0[1], p1[1], p2[1], p3[1]);
				this.line(lx, ly, x, y, v, wd, a); lx = x; ly = y;
			}
		}
	}
}

/** A small repeatable random source. */
export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const hash = (x: number, y: number, s: number) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// greys: the card black and white, the picture cube's true greys and white's shades, darkest first
const cube = (v: number) => PICTURE + CUBE.indexOf('#' + v.toString(16).padStart(2, '0').repeat(3));
const shade = (i: number, step: number) => 16 + i * 4 + step;
const GREYS = [0, 1, cube(52), shade(5, 1), cube(112), shade(5, 2), cube(176), shade(5, 3), cube(240), 5];
/** A colour ramp, dark to light: each colour as the nearest in the picture cube. */
function tones(...hexes: string[]) {
	const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	return hexes.map((h) => {
		const [r, g, b] = rgb(h);
		let best = 0, d = Infinity;
		CUBE.forEach((c, n) => { const [cr, cg, cb] = rgb(c), e = (cr - r) ** 2 * 0.3 + (cg - g) ** 2 * 0.59 + (cb - b) ** 2 * 0.11; if (e < d) { d = e; best = n; } });
		return PICTURE + best;
	});
}
// Faust's theatre: lacquered devil red, the puppets' painted flesh, gold and old brass, the flats' worn greens
const RED = tones('#000000', '#1a0000', '#340000', '#701a00', '#b03400', '#d07050', '#f0b090');
const FLESH = tones('#000000', '#1a1a00', '#342000', '#704034', '#b08070', '#d0b090', '#f0d0b0');
const GOLD = tones('#000000', '#1a1a00', '#343400', '#705000', '#b08034', '#d0b034', '#f0f0b0');
const MOSS = tones('#000000', '#001a00', '#203420', '#345034', '#507050', '#70b070', '#b0d0b0');

/** Paint the field onto the page: ordered pattern plus film grain, so flat tones read as a grainy print. */
export function develop(p: Plate, b: Buf, x0: number, y0: number, ramps: number[][], seed: number, grain = 0.22) {
	for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
		const i = y * b.w + x;
		if (b.fix[i] >= 0) { p.set(x0 + x, y0 + y, b.fix[i]); continue; }
		const ramp = ramps[b.c[i]] ?? ramps[0], n = ramp.length - 1;
		const t = (BAYER[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * 0.9 + (hash(x, y, seed) - 0.5) * grain * n;
		p.set(x0 + x, y0 + y, ramp[Math.max(0, Math.min(n, Math.round(b.v[i] * n + t)))]);
	}
}

// ---------------------------------------------------------------- Onibaba

/** Susuki: a thin stem curving with the wind, a feathered plume nodding at its tip, a long leaf or two. */
function reed(b: Buf, x: number, base: number, tall: number, bend: number, v: number, plume: number, wd: number, r: () => number) {
	let px = x, py = base;
	const steps = Math.ceil(tall / 2), lean = bend * tall * 0.4;
	for (let i = 1; i <= steps; i++) {
		const t = i / steps, nx = x + lean * t * t + Math.sin(t * 5 + x) * 0.6, ny = base - t * tall;
		b.line(px, py, nx, ny, v, t > 0.5 ? 1 : wd);
		px = nx; py = ny;
	}
	// the plume: fine strands fanning from the tip, combed downwind and drooping
	const pl = 9 + r() * 10;
	for (let k = 0; k < 24; k++) {
		const a0 = -1.3 + r() * 2.1, len = pl * (0.45 + r() * 0.55);
		let sx = px, sy = py;
		for (let i = 1; i <= len; i++) {
			const a = a0 + (i / len) * (0.9 + bend * 0.4), nx = sx + Math.cos(a) * (0.6 + bend * 0.5), ny = sy + Math.sin(a);
			b.put(nx, ny, plume, 0.55 + 0.35 * (1 - i / len)); sx = nx; sy = ny;
		}
	}
	if (r() < 0.6) { const t = 0.15 + r() * 0.3, ly = base - tall * t, lx = x + lean * t * t, d = r() < 0.6 ? 1 : -1, len = 14 + r() * 18;
		for (let i = 0; i < len; i++) b.put(lx + d * i, ly - i * 0.5 + (i * i) / (len * 0.9), v); }
}

/** A hand-drawn sprite (art/, drawn in tools/sprites), each of its pixels a k x k block with its top left at
 * (x, y), in its own colours; the last `fade` drawn rows dissolve away, for a figure that carries on below in
 * the scene. Returns its box. */
function stamp(b: Buf, name: string, x: number, y: number, k: number, fade = 0) {
	const sp: Sprite = SPRITES[name], inks = sp.pal.map((h) => PICTURE + Math.max(0, CUBE.indexOf(h)));
	const lum = sp.pal.map((h) => (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255);
	x = Math.round(x); y = Math.round(y);
	const end = lastRow(name);
	sp.rows.forEach((row, sy) => [...row].forEach((ch, sx) => {
		if (ch === '.') return;
		const n = parseInt(ch, 36), keep = fade ? Math.min(1, (end + 1 - sy) / (fade + 1)) : 1;
		if (hash(sx, sy, 5) > keep) return;
		for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) {
			const px = x + sx * k + dx, py = y + sy * k + dy;
			if (px < 0 || py < 0 || px >= b.w || py >= b.h) continue;
			const i = py * b.w + px; b.v[i] = lum[n]; b.fix[i] = inks[n];
		}
	}));
	return { x, y, w: sp.w * k, h: sp.h * k };
}
/** The last row of a sprite with anything drawn on it. */
const lastRow = (name: string) => SPRITES[name].rows.reduce((l, row, y) => (/[^.]/.test(row) ? y : l), 0);

/** The hannya's mane round the drawn mask (art/mask.png): a soft dark mass, ragged at its edge, and hundreds of
 * strands falling from the crown past the shoulders; (mx, my) the face's middle, s about its half-height. */
function mane(b: Buf, mx: number, my: number, s: number, r: () => number) {
	const U = (u: number) => mx + u * s, V = (v: number) => my + v * s;
	// the hair: a dark mane behind and around, strands catching a little light
	// a soft dark mass, ragged at its edge, then hundreds of strands falling from the crown past the shoulders
	for (let y = Math.floor(V(-1.6)); y < b.h; y++) for (let x = Math.floor(U(-2.2)); x <= U(2.2); x++) {
		const dx = (x - mx) / (s * 1.6), dy = (y - V(0.3)) / (s * 2.1), d = Math.hypot(dx, dy) + (hash(x >> 1, y >> 2, 9) - 0.5) * 0.25;
		if (d < 1) b.put(x, y, 0.04, Math.min(1, (1 - d) * 3));
	}
	for (let i = 0; i < 260; i++) {
		const side = r() < 0.5 ? -1 : 1, a = r(), x0 = U(side * (0.2 + a * 0.6)), y0 = V(-1.15 + a * 0.3);
		const pts: [number, number][] = [[x0, y0]];
		for (let k = 1; k < 6; k++) pts.push([x0 + side * s * (0.25 * k ** 0.8 + (r() - 0.3) * 0.25), y0 + k * s * (0.45 + r() * 0.15)]);
		b.curve(pts, r() < 0.15 ? 0.45 : 0.06 + r() * 0.16, 1, 0.75);
	}
}

function onibaba(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, ground = H - 4;
	// dusk: the sky greying down to a hot glow low behind the reeds on the left
	b.fill((x, y) => 0.34 + 0.2 * (y / H) + 0.45 * Math.max(0, 1 - Math.hypot(x - W * 0.24, y - H * 0.62) / (H * 0.7)) ** 2);
	const wind = 0.55;
	// far reeds, close-packed: a wall
	for (let i = 0; i < W / 2; i++) reed(b, r() * (W + 60) - 50, ground - 26 + r() * 8, 34 + r() * 30, wind * (0.6 + r() * 0.4), 0.3, 0.62, 1, r);
	// the mask in its hair, risen out of the middle reeds, right of centre: drawn by hand, each pixel a k x k block
	const k = Math.max(1, Math.round(Math.min((H * 0.9) / 40, (W * 0.3) / 32))), s = k * 13, mx = W * 0.7, top = Math.max(0, Math.round(H * 0.02)), my = top + k * 18, clear = k * 16 + 20;
	const mid: number[] = [];
	for (let i = 0; i < W / 3; i++) mid.push(r() * (W + 60) - 50);
	mid.slice(0, mid.length / 2).forEach((x) => reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.14, 0.78, 1, r));
	mane(b, mx, my, s, r);
	const mask = stamp(b, 'mask', mx - 16 * k, top, k, 7);
	// a few reeds in front of the hair, none across the face
	mid.slice(mid.length / 2).forEach((x) => { if (Math.abs(x - mx) > clear) reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.12, 0.74, 1, r); });
	// the pit, foreground left: a black mouth in the ground, trampled reeds round its lip
	const px = W * 0.2, py = H - 12, pw = Math.min(70, W * 0.18);
	b.oval(px, py, pw + 6, 12, 0.22);
	b.oval(px, py + 1, pw, 9, (dx, dy) => (dy < -0.6 ? 0.25 : 0.0));
	for (let i = 0; i < 26; i++) { const a = r() * Math.PI, x0 = px + Math.cos(a) * pw * (0.9 + r() * 0.2), y0 = py - Math.sin(a) * 8 - 2; b.line(x0, y0, x0 + (r() - 0.5) * 18, y0 + 2 + r() * 5, 0.15, 1); }
	// front reeds: black, tall, framing the mask without crossing it
	for (let i = 0; i < W / 10; i++) { const x = r() * (W + 60) - 50; if (Math.abs(x - px) < pw || Math.abs(x - mx) < clear) continue; reed(b, x, H + 6, 90 + r() * 100, wind * (0.8 + r() * 0.5), 0.0, 0.88, 2, r); }
	return [
		{ x: mask.x, y: mask.y, w: mask.w, h: mask.h, label: 'Four favourites', to: 'Favourites' },
		{ x: px - pw, y: py - 12, w: pw * 2, h: 22, label: 'Pick for me', to: 'Pick' }
	];
}

// ---------------------------------------------------------------- Kuroneko

/** Bamboo: a culm lit from the left, with its nodes; leaves high up. */
function culm(b: Buf, x: number, wd: number, light: number, fog: number, r: () => number) {
	const lean = (r() - 0.5) * 0.08;
	for (let y = 0; y < b.h; y++) {
		const cx = x + lean * (b.h - y);
		for (let k = 0; k < wd; k++) {
			const t = k / Math.max(1, wd - 1), lit = light * (1 - t) ** 1.5 * 0.9 + 0.05;
			b.put(cx + k, y, lit * (1 - fog) + 0.42 * fog);
		}
	}
	const gap = 34 + r() * 24;
	for (let y = r() * gap; y < b.h; y += gap) {
		const cx = x + lean * (b.h - y);
		b.line(cx - 1, y, cx + wd, y, 0.04 * (1 - fog) + 0.42 * fog, 1);
		b.line(cx, y + 1, cx + wd * 0.5, y + 1, (light * 0.9) * (1 - fog) + 0.42 * fog, 1);
	}
	for (let i = 0; i < 6; i++) {
		const ly = r() * b.h * 0.45, cx = x + lean * (b.h - ly) + wd / 2, d = r() < 0.5 ? -1 : 1, len = 12 + r() * 14;
		b.line(cx, ly, cx + d * len, ly + len * 0.35, 0.08 * (1 - fog) + 0.42 * fog, 2);
		b.line(cx + d * len * 0.3, ly + 2, cx + d * len * 0.9, ly + 4 + len * 0.3, 0.08 * (1 - fog) + 0.42 * fog, 1);
	}
}

function kuroneko(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h;
	// night: a full moon low in the grove, its light spilling into the mist
	const mx = W * 0.34, my = H * 0.5, mr = Math.min(H * 0.3, 60);
	b.fill((x, y) => { const d = Math.hypot(x - mx, y - my); return 0.06 + 0.5 * Math.max(0, 1 - d / (mr * 4)) ** 2; });
	b.oval(mx, my, mr, mr, (dx, dy) => 0.98 - 0.08 * (dx + dy));
	// three depths of bamboo, the far ones drowned in mist
	for (const [n, wd, fog, light] of [[W / 16, 5, 0.7, 0.5], [W / 26, 9, 0.35, 0.7], [W / 44, 15, 0, 0.85]] as const)
		for (let i = 0; i < n; i++) { const x = r() * W; if ((fog < 0.5 && Math.abs(x - mx) < mr * 0.9) || Math.abs(x - mx) < H * 0.2) continue; culm(b, x, wd + (r() * 4 - 2), light, fog, r); }
	// ground mist, and a pale clearing where the cat sits
	for (let y = H - 34; y < H; y++) for (let x = 0; x < W; x++) b.put(x, y, 0.55, 0.32 * (y - (H - 34)) / 34);
	// the cat, drawn by hand, sitting in the clearing before the moon
	const k = Math.max(1, Math.floor(Math.min((H * 0.7) / 40, (W * 0.3) / 32))), cx = mx - H * 0.02, cy = H - 4;
	b.oval(cx, cy, k * 18, k * 3, 0.5, 0.6);
	const cat = stamp(b, 'cat', cx - 16 * k, cy - (lastRow('cat') + 1) * k, k);
	return [
		{ x: cat.x, y: cat.y, w: cat.w, h: cat.h, label: 'Pick for me', to: 'Pick' },
		{ x: mx - mr, y: my - mr, w: mr * 2, h: mr * 2, label: 'Diary', to: 'Diary' }
	];
}

// ---------------------------------------------------------------- Faust

/** A ruff collar: a row of gathered pleats, each lit on top, in the current ink. */
function ruff(b: Buf, cx: number, y: number, half: number, deep: number) {
	const n = Math.max(4, Math.round(half / (deep * 0.45)));
	for (let i = -n; i <= n; i++) b.oval(cx + (i / n) * half, y + (i & 1 ? deep * 0.25 : 0), deep * 0.6, deep * 1.1, (dx, dy) => 0.88 - 0.3 * dy - 0.5 * dx * dx);
	for (let i = -n; i < n; i++) { const x = cx + ((i + 0.5) / n) * half; b.line(x, y - deep * 0.6, x, y + deep, 0.18, 1); }
}

function faust(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h;
	// the theatre's dark: a black box, a warm glow from the footlights
	b.ink = 2;
	b.fill((x, y) => 0.04 + 0.12 * Math.max(0, 1 - Math.hypot(x - W / 2, y - H * 1.1) / (H * 1.1)));
	// painted flats, left and right: rough cut boards, brushed in greens and ochres, light on their edges
	for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
		const x0 = side < 0 ? i * W * 0.07 : W - (i + 1) * W * 0.07, w = W * 0.11 + r() * W * 0.03;
		const pts: [number, number][] = [];
		for (let y = -4; y <= H + 4; y += H / 6) pts.push([x0 + (r() - 0.5) * 10, y]);
		for (let y = H + 4; y >= -4; y -= H / 6) pts.push([x0 + w + (r() - 0.5) * 12, y]);
		b.ink = i === 1 ? 3 : 2;
		b.poly(pts, (x, y) => (0.25 + 0.15 * i) * (0.75 + 0.25 * Math.sin(x * 0.2 + y * 0.05 + i)) + 0.08 * (hash(x >> 1, y >> 3, seed + i) - 0.5));
		b.curve(pts.slice(0, pts.length / 2), 0.7 - 0.1 * i, 2);
	}
	// the heads, drawn by hand: Mephisto in the middle and larger, the devils either side and a little back
	const km = Math.max(1, Math.round((H * 0.5) / 32)), kd = Math.max(1, Math.min(km > 2 ? km - 1 : km, Math.round((H * 0.4) / 32)));
	const heads = [
		{ name: 'devil-fangs', x: W * 0.33, top: H * 0.14, k: kd, mephisto: false },
		{ name: 'mephisto', x: W * 0.5, top: H * 0.05, k: km, mephisto: true },
		{ name: 'devil-leer', x: W * 0.67, top: H * 0.14, k: kd, mephisto: false }
	].map((h) => ({ ...h, left: Math.round(h.x - (SPRITES[h.name].w * h.k) / 2), chin: Math.round(h.top + (lastRow(h.name) + 1) * h.k), half: SPRITES[h.name].w * h.k * 0.36 }));
	// the strings, from the dark above to the crown, the shoulders and the hands
	b.ink = 2;
	for (const h of heads) for (const dx of [-0.5, -0.2, 0.2, 0.5, -1.3, 1.3]) {
		const sx = h.x + dx * h.half * 1.4;
		b.line(sx + (r() - 0.5) * 6, 0, sx, Math.abs(dx) > 1 ? h.chin + h.half * 0.6 : h.top + h.k * 3, 0.55, 1, 0.7);
	}
	// bodies: the devils' red coats, Mephisto's striped robe in black and gold; a ruff at each neck; the head on top
	for (const h of [heads[0], heads[2], heads[1]]) {
		const deep = Math.max(3, h.k * 3), top = h.chin + deep * 0.6;
		b.ink = h.mephisto ? 2 : 0;
		b.poly([[h.x - h.half * 0.9, top], [h.x + h.half * 0.9, top], [h.x + h.half * 1.7, H + 2], [h.x - h.half * 1.7, H + 2]], (x) => (h.mephisto ? (Math.floor((x - h.x) / (h.half * 0.24)) % 2 ? 0.55 : 0.12) : 0.35 + 0.1 * Math.sin(x * 0.4)));
		b.ink = h.mephisto ? 1 : 2;
		ruff(b, h.x, h.chin, h.half * 1.05, deep);
		stamp(b, h.name, h.left, h.top, h.k);
	}
	// Mephisto's hands, out either side
	b.ink = 2;
	for (const d of [-1, 1]) { const x = W / 2 + d * H * 0.36, y = H * 0.86; b.oval(x, y, H * 0.07, H * 0.06, (dx, dy) => 0.85 - 0.3 * Math.hypot(dx, dy)); b.ink = 1; b.oval(x + d * H * 0.02, y - H * 0.06, H * 0.03, H * 0.04, 0.7); b.ink = 2; }
	b.ink = 0;
	const box = (h: (typeof heads)[number]) => ({ x: h.left, y: Math.round(h.top), w: SPRITES[h.name].w * h.k, h: h.chin - Math.round(h.top) + h.k * 4 });
	return [
		{ ...box(heads[1]), label: 'Four favourites', to: 'Favourites' },
		{ ...box(heads[0]), label: 'Pick for me', to: 'Pick' },
		{ ...box(heads[2]), label: 'Diary', to: 'Diary' }
	];
}

export const THEMES: Theme[] = [
	{ id: 'onibaba', name: 'Onibaba', after: 'Kaneto Shindō, 1964', film: 'Onibaba|1964', ramps: [GREYS], scene: onibaba },
	{ id: 'kuroneko', name: 'Kuroneko', after: 'Kaneto Shindō, 1968', film: 'Kuroneko|1968', ramps: [GREYS], scene: kuroneko },
	{ id: 'faust', name: 'Faust', after: 'Jan Švankmajer, 1994', film: 'Faust|1994', ramps: [RED, FLESH, GOLD, MOSS], scene: faust }
];

let chosen: Theme | null | undefined;
/** The theme: ?reel=<id> (or none) if given, else the one last chosen, else Onibaba. Remembered on the device. */
export function reelTheme(): Theme | null {
	if (chosen !== undefined) return chosen;
	let id = 'onibaba';
	try {
		const q = new URLSearchParams(location.search).get('reel');
		if (q !== null) localStorage.setItem('reel-theme', q);
		id = localStorage.getItem('reel-theme') ?? id;
	} catch { /* no storage: the default */ }
	chosen = id === 'none' ? null : THEMES.find((t) => t.id === id) ?? THEMES[0];
	return chosen;
}
/** The next theme along (tapping the credit under the still), remembered. */
export function nextTheme() {
	const now = reelTheme(), i = now ? THEMES.indexOf(now) : -1;
	chosen = THEMES[(i + 1) % THEMES.length];
	try { localStorage.setItem('reel-theme', chosen.id); } catch { /* not kept */ }
}
