/**
 * Film Atlas themes: a scene across the top of the home, drawn pixel by pixel with film grain, after films the
 * user loves. Each scene has places to tap that lead into the ledger. No motion: the grain is fixed per day,
 * like a still from a print.
 *   onibaba   the reed sea at dusk, the hannya mask in its wild hair, the pit (Shindō, 1964); black and white
 *   kuroneko  the bamboo grove under the moon and the black cat (Shindō, 1968); black and white
 *   faust     Švankmajer's marionette theatre: Mephisto and two devils on their strings (1994); in colour
 * The mask, the cat and the three heads are drawn by hand (art/, through tools/sprites); the rest is drawn here.
 * A banner a day in turn (the Onibaba reed field drawn five ways among them): tap the credit under it for the next, or open with ?reel=<id>
 * (?reel=none for the plain intertitle). The choice is kept on the device.
 */
import { Plate, PICTURE, CUBE } from '../../core/tiles.ts';
import { SPRITES, type Sprite } from './sprites.ts';

export interface Spot { x: number; y: number; w: number; h: number; label: string; to: 'Diary' | 'Films' | 'Lists' | 'Pick' | 'Favourites' | 'Watchlist' }
/** A film still kept as plain brightness (from the private data: never in this repo), w x h, each value 0..1. */
export interface Theme { id: string; name: string; after: string; film?: string; ramps: number[][]; scene: (b: Buf, seed: number) => Spot[]; home?: boolean; /** drawn from a look's pixel banner instead of a scene */ banner?: string }

/** A field of brightness, 0 black to 1 white, the size of the scene in screen pixels; each pixel also says which
 * of the theme's ramps (colours) it is in: whatever `ink` is when it is drawn; and how much film grain it takes (`g`,
 * 1 unless drawn otherwise: the hand-drawn sprites take a little less, so their features hold). */
export class Buf {
	v: Float32Array;
	c: Uint8Array;
	g: Float32Array;
	w: number;
	h: number;
	ink = 0;
	/** Drawn sprites go in as drawn: no shading or noise on them (for a flat print, where shading would merge their colours). */
	plain = false;
	constructor(w: number, h: number) { this.w = w; this.h = h; this.v = new Float32Array(w * h); this.c = new Uint8Array(w * h); this.g = new Float32Array(w * h).fill(1); }
	at(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.v[(y | 0) * this.w + (x | 0)] : 0; }
	put(x: number, y: number, v: number, a = 1) {
		x = Math.round(x); y = Math.round(y);
		if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
		const i = y * this.w + x; this.v[i] = this.v[i] * (1 - a) + v * a;
		if (a >= 0.5) { this.c[i] = this.ink; this.g[i] = 1; }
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
// the puppets' own lacquer, painted skin and bone white, as drawn, for their heads
const LACQ = tones('#000000', '#1a0000', '#340000', '#700000', '#b00000', '#f03434', '#f07070');
const SKIN = tones('#000000', '#341a1a', '#703434', '#b07070', '#d09080', '#f0b0b0', '#f0d0c0');
const BONE = tones('#000000', '#1a1a1a', '#343434', '#707070', '#b0b0a0', '#d0d0c0', '#f0f0e0');
const MOSS = tones('#000000', '#001a00', '#203420', '#345034', '#507050', '#70b070', '#b0d0b0');

/** Paint the field onto the page: ordered pattern plus film grain, so flat tones read as a grainy print. */
export function develop(p: Plate, b: Buf, x0: number, y0: number, ramps: number[][], seed: number, grain = 0.22) {
	for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
		const i = y * b.w + x;
		const ramp = ramps[b.c[i]] ?? ramps[0], n = ramp.length - 1;
		const t = (BAYER[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * 0.9 + (hash(x, y, seed) - 0.5) * grain * n * b.g[i];
		p.set(x0 + x, y0 + y, ramp[Math.max(0, Math.min(n, Math.round(b.v[i] * n + t)))]);
	}
}

// ---------------------------------------------------------------- Onibaba

/** Susuki, as in the film: a tall thin stem bowing with the wind; long narrow leaves from low on the stem, arching
 * out and drooping at the tips; at the top a plume of a dozen fine branches, rising then combed downwind and
 * hanging, silky at their ends. */
function reed(b: Buf, x: number, base: number, tall: number, bend: number, v: number, plume: number, wd: number, r: () => number) {
	let px = x, py = base;
	const steps = Math.ceil(tall / 2), lean = bend * tall * 0.4, at = (t: number) => [x + lean * t * t + Math.sin(t * 5 + x) * 0.6, base - t * tall];
	for (let i = 1; i <= steps; i++) {
		const t = i / steps, [nx, ny] = at(t);
		b.line(px, py, nx, ny, v, t > 0.45 ? 1 : wd);
		px = nx; py = ny;
	}
	// leaves: a blade or two from the lower stem, out to either side, the tips falling away
	const blades = r() < 0.5 ? 1 : 2;
	for (let n = 0; n < blades; n++) {
		const t = 0.05 + r() * 0.35, [lx, ly] = at(t), d = r() < 0.35 ? -1 : 1, len = tall * (0.14 + r() * 0.18), lift = 0.7 + r() * 0.5;
		let ox = lx, oy = ly;
		for (let q = 1; q <= len; q++) {
			const u = q / len, nx = lx + d * q * (0.55 + bend * 0.35), ny = ly - q * lift + u * u * len * (lift + 0.35);
			b.line(ox, oy, nx, ny, v, 1, 0.8); ox = nx; oy = ny;
		}
	}
	// the plume: a long feathered head, its branches springing from the top of the stem close together, all combed
	// the same way downwind and bowing down, so it hangs to one side like a horse's tail
	const pl = 11 + r() * 13, branches = 9 + Math.floor(r() * 6);
	for (let n = 0; n < branches; n++) {
		const t = 1 - (n / branches) * 0.18, [ox, oy] = at(t), len = pl * (0.55 + r() * 0.45), bow = (0.9 + bend * 0.7 + r() * 0.3) / len;
		let sx = ox, sy = oy, a = -Math.PI / 2 + 0.25 + bend * 0.35 + (r() - 0.5) * 0.35;
		for (let q = 1; q <= len; q++) {
			a = Math.min(Math.PI * 0.4, a + bow);
			const nx = sx + Math.cos(a), ny = sy + Math.sin(a), u = q / len;
			b.put(nx, ny, plume * (0.88 + 0.12 * u), 0.45 + 0.3 * (1 - u));
			if (q % 3 === 0 && u > 0.25) b.put(nx - Math.sin(a), ny + Math.cos(a), plume, 0.3);
			sx = nx; sy = ny;
		}
	}
}

interface Stamp {
	fade?: number; // the last rows dissolve away, for a figure that carries on below in the scene
	tone?: (hex: string, lum: number) => [number, number]; // a drawn colour as [ramp, brightness]; else greys
	shade?: (sx: number, sy: number) => number; // light across the figure, a factor on brightness
	rim?: number; // brightness of a thin lit edge where the figure meets the air above and beside it
	seed?: number;
	flip?: boolean; // mirrored left to right
	flat?: number; // printed flat in this many steps of grey, barely grained, so a drawn face reads as drawn
}
/** A hand-drawn sprite (art/, drawn in tools/sprites), each of its pixels a k x k block with its top left at (x, y),
 * (k may be fractional) laid into the field like everything else: its colours become the theme's ramps, with a little noise from block
 * to block and the scene's grain on top, so it is printed on the same stock as the scene. Returns its box. */
function stamp(b: Buf, name: string, x: number, y: number, k: number, o: Stamp = {}) {
	const sp: Sprite = SPRITES[name], end = lastRow(name), seed = o.seed ?? 5;
	const lum = sp.pal.map((h) => (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255);
	const tone = sp.pal.map((h, n) => (o.tone ? o.tone(h, lum[n]) : [b.ink, lum[n]]));
	const clear = (sx: number, sy: number) => (sp.rows[sy]?.[sx] ?? '.') === '.';
	const wide = Math.round(sp.w * k), col = (c: number) => (c * 2 <= sp.w ? Math.round(c * k) : wide - Math.round((sp.w - c) * k));
	x = Math.round(x); y = Math.round(y);
	sp.rows.forEach((row, sy) => [...row].forEach((ch, sx) => {
		if (ch === '.') return;
		if (o.fade && hash(sx, sy, seed) > Math.min(1, (end + 1 - sy) / (o.fade + 1))) return;
		const [ink, v0] = tone[parseInt(ch, 36)];
		let v = b.plain ? v0 : v0 * (o.shade ? o.shade(sx, sy) : 1) + (o.flat ? 0 : (hash(sx, sy, seed + 1) - 0.5) * 0.09);
		if (o.rim !== undefined && (clear(sx - 1, sy) || clear(sx + 1, sy) || clear(sx, sy - 1))) v = Math.max(v, o.rim);
		v = Math.max(0, Math.min(1, v));
		if (o.flat) v = Math.round(v * (o.flat - 1)) / (o.flat - 1);
		// k need not be whole; the columns are then cut mirror-wise from both edges in, so a drawing that is the same
		// on both sides (a face, two eyes) stays the same on both sides
		const cx = o.flip ? sp.w - 1 - sx : sx;
		for (let py = y + Math.round(sy * k); py < y + Math.round((sy + 1) * k); py++) for (let px = x + col(cx); px < x + col(cx + 1); px++) {
			if (px < 0 || py < 0 || px >= b.w || py >= b.h) continue;
			const i = py * b.w + px; b.v[i] = v; b.c[i] = ink; b.g[i] = o.flat ? 0.12 : 0.55;
		}
	}));
	return { x, y, w: Math.round(sp.w * k), h: Math.round(sp.h * k) };
}
/** Matches a drawn colour to the nearest step of the nearest of the scene's ramps: [ramp, brightness]. */
function toRamps(ramps: number[][]) {
	const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
	return (hex: string): [number, number] => {
		const [r, g, bl] = rgb(hex);
		let best: [number, number] = [0, 0], d = Infinity;
		ramps.forEach((ramp, ri) => ramp.forEach((ink, i) => {
			const [cr, cg, cb] = rgb(CUBE[ink - PICTURE] ?? '#000000'), e = (cr - r) ** 2 * 0.3 + (cg - g) ** 2 * 0.59 + (cb - bl) ** 2 * 0.11;
			if (e < d) { d = e; best = [ri, i / (ramp.length - 1)]; }
		}));
		return best;
	};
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
	for (let i = 0; i < W * 0.9; i++) reed(b, r() * (W + 60) - 50, ground - 26 + r() * 8, 34 + r() * 30, wind * (0.6 + r() * 0.4), 0.3, 0.62, 1, r);
	// the pit, back among the reeds on the left: a black mouth in the ground, trampled stems round its lip
	const px = W * 0.22, py = ground - 20, pw = Math.min(46, W * 0.12);
	b.oval(px, py, pw + 5, 7, 0.24);
	b.oval(px, py + 1, pw, 5, (dx, dy) => (dy < -0.6 ? 0.22 : 0.0));
	for (let i = 0; i < 20; i++) { const a = r() * Math.PI, x0 = px + Math.cos(a) * pw * (0.9 + r() * 0.2), y0 = py - Math.sin(a) * 5 - 1; b.line(x0, y0, x0 + (r() - 0.5) * 12, y0 + 1 + r() * 3, 0.18, 1); }
	// the mask in its hair, risen out of the middle reeds, right of centre: drawn by hand, each pixel a k x k block
	const k = Math.max(2, Math.floor(Math.min((H * 0.5) / 26, (W * 0.2) / 32))), mx = W * 0.7, top = Math.round(H * 0.22);
	const mid: number[] = [];
	for (let i = 0; i < W * 0.55; i++) mid.push(r() * (W + 60) - 50);
	mid.slice(0, mid.length / 2).forEach((x) => reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.14, 0.78, 1, r));
	// the drawn mask, in its hair: lit from the front, the hair sinking into the dark of the mane
	const mask = hannya(b, mx, top, k, 0, seed, r);
	// reeds in front of the mask too, thin ones through the hair; none across the face itself
	const offFace = (x: number) => x < mask.x - 24 || x > mask.x + mask.w;
	mid.slice(mid.length / 2).forEach((x) => { if (offFace(x)) reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.12, 0.74, 1, r); });
	// front reeds: black and tall, crossing the hair and the pit
	for (let i = 0; i < W / 8; i++) { const x = r() * (W + 60) - 50; if (!offFace(x)) continue; reed(b, x, H + 6, 90 + r() * 100, wind * (0.8 + r() * 0.5), 0.0, 0.88, 2, r); }
	return [
		{ x: mask.x, y: mask.y, w: mask.w, h: mask.h, label: 'Four favourites', to: 'Favourites' },
		{ x: px - pw, y: py - 10, w: pw * 2, h: 18, label: 'Pick for me', to: 'Pick' }
	];
}

/** The hannya's face from the drawing (art/mask.png), large: its middle at mx, its horns at top, k screen pixels to a
 * drawn pixel, lit from the side `from` (-1 left, 1 right, 0 the front); the hair sinks into the mane below. */
function hannya(b: Buf, mx: number, top: number, k: number, from: number, seed: number, r: () => number, dim = 1) {
	mane(b, mx, top + k * 18, k * 13, r);
	return stamp(b, 'mask', Math.round(mx - 16 * k), Math.round(top), k, {
		fade: 10, seed, flat: GREYS.length,
		shade: (sx, sy) => dim * Math.max(0.15, 1.06 - 0.85 * Math.max(0, (sy - 25) / 15) - 0.9 * Math.max(0, Math.abs(sx - 15.5) / 16 - 0.5) - 0.35 * Math.max(0, -from * (sx - 15.5) / 16))
	});
}
/** Reeds that keep off a face: none crosses the box (x0..x1) above `chin`. */
const clear = (x: number, bend: number, x0: number, x1: number) => x + bend * 20 < x0 - 6 || x > x1 + 4;

/** The moon over the reed sea: plumes and stems black against it, the hannya risen on the right, lit by it. */
function onibabaMoon(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, cx = W * 0.3, cy = H * 0.42, cr = H * 0.28;
	b.fill((x, y) => 0.08 + 0.36 * Math.max(0, (y - H * 0.5) / (H * 0.5)) ** 1.2 + 0.3 * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / (cr * 3.2)) ** 2);
	b.oval(cx, cy, cr, cr, (dx, dy) => 0.97 - 0.05 * (dx + dy));
	// the far reeds: a low dark wall, their plumes catching the moon
	for (let i = 0; i < W * 0.8; i++) reed(b, r() * (W + 60) - 50, H * 0.78 + r() * 6, H * (0.18 + r() * 0.2), 0.4 * (0.6 + r() * 0.4), 0.22, 0.6, 1, r);
	const k = Math.max(2, Math.floor(Math.min((H * 0.55) / 26, (W * 0.22) / 32))), mx = W * 0.74, top = H * 0.1;
	const face = hannya(b, mx, top, k, -1, seed, r);
	// near reeds in silhouette, black plumes across the moon; none across the face
	for (let i = 0; i < W / 6; i++) {
		const x = r() * (W + 60) - 50, bend = 0.45 * (0.7 + r() * 0.5);
		if (!clear(x, bend, face.x, face.x + face.w)) continue;
		reed(b, x, H + 4, H * (0.55 + r() * 0.5), bend, 0.02, 0.06, r() < 0.3 ? 2 : 1, r);
	}
	return [{ x: face.x, y: face.y, w: face.w, h: face.h, label: 'Four favourites', to: 'Favourites' }];
}

/** Noon and a high wind: a white sky, the far bank dark, the reed sea laid over in waves, its plumes shining where a
 * gust turns them; no one there. */
function onibabaWind(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, bank = H * 0.36;
	b.fill((x, y) => 0.95 - 0.2 * (y / H));
	for (let x = 0; x < W; x++) {
		const t = bank - 4 - 3 * Math.sin(x * 0.05 + seed) - 2 * Math.sin(x * 0.17 + 1);
		for (let y = Math.floor(t); y < bank + 4; y++) b.put(x, y, 0.38, 1);
	}
	const gust = (x: number) => 0.5 + 0.5 * Math.sin((x / W) * Math.PI * 3 + (seed % 7));
	// row on row of reeds, back to front: further rows paler and shorter, all leaning the one way
	for (let row = 0; row < 4; row++) {
		const base = H * (0.46 + row * 0.18), n = W * (0.35 + row * 0.15), tall = H * (0.14 + row * 0.14);
		for (let i = 0; i < n; i++) {
			const x = r() * (W + 80) - 60, gx = gust(x);
			reed(b, x, base + r() * 5, tall * (0.8 + r() * 0.4), (0.8 + 0.7 * gx) * (0.8 + r() * 0.3), 0.55 - row * 0.16, row === 3 ? 0.3 : 0.72 + 0.25 * gx, row === 3 ? 2 : 1, r);
		}
	}
	return [{ x: 0, y: Math.round(H * 0.45), w: W, h: Math.round(H * 0.55), label: 'The reed sea', to: 'Films' }];
}

/** The storm: rain driven across the reeds, lightning far off on the left, and the hannya close, lit by it. */
function onibabaStorm(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, lx = W * 0.16;
	b.fill((x, y) => 0.1 + 0.12 * (y / H) + 0.5 * Math.max(0, 1 - Math.hypot(x - lx, y - H * 0.15) / (W * 0.32)) ** 2);
	// the bolt, forking as it falls
	const bolt = (x: number, y: number, end: number, wd: number) => {
		while (y < end) { const nx = x + (r() - 0.5) * 9, ny = y + 3 + r() * 5; b.line(x, y, nx, ny, 1, wd); if (wd > 1 && r() < 0.12) bolt(nx, ny, ny + (end - ny) * 0.4, 1); x = nx; y = ny; }
	};
	bolt(lx, 0, H * 0.62, 2);
	// the reeds lashed flat
	for (let i = 0; i < W * 0.8; i++) reed(b, r() * (W + 60) - 30, H * 0.72 + r() * 6, H * (0.2 + r() * 0.22), 1.3 * (0.7 + r() * 0.4), 0.16, 0.55, 1, r);
	// the hannya further back, in the dark between flashes: dimmed into its mane, sunk to the chin in the reeds, and
	// stems across its face
	const k = Math.max(2, Math.floor(Math.min((H * 0.45) / 26, (W * 0.2) / 32))), mx = W * 0.64, top = H * 0.12;
	const face = hannya(b, mx, top, k, -1, seed, r, 0.9), chin = face.y + 26 * k;
	for (let i = 0; i < W * 0.1; i++) { const x = face.x - 20 + r() * (face.w + 30); reed(b, x, H * 0.8 + r() * 6, (H * 0.8 - chin) * (0.55 + r() * 0.35), 1.1 * (0.7 + r() * 0.4), 0.08, 0.3, 1, r); }
	for (let i = 0; i < 2; i++) { const x = face.x + face.w * (i ? 0.05 : 0.62); reed(b, x, H + 4, H * (0.75 + r() * 0.2), 1.0, 0.02, 0.12, 1, r); }
	// rain over everything, slanting with the wind
	for (let i = 0; i < (W * H) / 120; i++) { const x = r() * (W + 30), y = r() * H; b.line(x, y, x - 3, y + 8, 0.78, 1, 0.3); }
	for (let i = 0; i < W / 9; i++) {
		const x = r() * (W + 60) - 30, bend = 1.1 * (0.8 + r() * 0.4);
		if (!clear(x, bend, face.x, face.x + face.w)) continue;
		reed(b, x, H + 4, H * (0.5 + r() * 0.5), bend, 0.02, 0.1, r() < 0.3 ? 2 : 1, r);
	}
	return [{ x: face.x, y: face.y, w: face.w, h: face.h, label: 'Four favourites', to: 'Favourites' }];
}

/** The reed sea at night, no one in it: a low moon behind the far reeds, its light silvering the plumes, the stems
 * standing dark in rows down to the black foreground grass. */
function onibabaNight(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, cx = W * 0.62, cy = H * 0.3, cr = H * 0.22;
	// a dark sky, the moon, and a bank of mist lying low over the field, so the stems stand black against it
	b.fill((x, y) => 0.06 + 0.32 * Math.exp(-(((y - H * 0.62) / (H * 0.16)) ** 2)) + 0.4 * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / (cr * 4)) ** 2);
	b.oval(cx, cy, cr, cr, (dx, dy) => 0.96 - 0.05 * (dx + dy));
	// row on row back to front, stems black: the far rows short with plumes silvered nearest the moon, the near ones
	// tall, their plumes dark across it
	for (let row = 0; row < 4; row++) {
		const base = H * (0.52 + row * 0.17), n = W * (0.22 + row * 0.08), tall = H * (0.14 + row * 0.17);
		for (let i = 0; i < n; i++) {
			const x = r() * (W + 80) - 60, lit = Math.max(0, 1 - Math.abs(x - cx) / (W * 0.5));
			reed(b, x, base + r() * 5, tall * (0.8 + r() * 0.4), 0.35 * (0.7 + r() * 0.5), 0.03, row >= 2 ? 0.06 : 0.5 + 0.4 * lit, row === 3 ? 2 : 1, r);
		}
	}
	return [{ x: 0, y: Math.round(H * 0.45), w: W, h: Math.round(H * 0.55), label: 'Pick for me', to: 'Pick' }];
}

// ---------------------------------------------------------------- Kuroneko

/** Bamboo: a culm lit from the left, with its nodes; leaves high up. */
function culm(b: Buf, x: number, wd: number, light: number, fog: number, r: () => number, leaves = 6) {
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
	for (let i = 0; i < leaves; i++) {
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
	// the grove's floor: a low bank of dark earth across the moon's foot, its crest catching the moonlight, litter on it
	const floor = (x: number) => H * 0.8 - 5 * Math.sin(x * 0.012 + 1) - 2 * Math.sin(x * 0.05);
	for (let x = 0; x < W; x++) {
		const t = floor(x);
		for (let y = Math.floor(t); y < H; y++) b.put(x, y, y - t < 1.5 ? 0.42 : 0.14 + 0.06 * hash(x >> 1, y >> 1, seed) - 0.05 * ((y - t) / (H - t)));
	}
	for (let i = 0; i < W / 3; i++) { const x = r() * W, y = floor(x) + 3 + r() * (H - floor(x)); b.line(x, y, x + 2 + r() * 4, y + (r() - 0.5) * 2, 0.26, 1, 0.8); }
	// the cat, drawn by hand, sitting on the bank before the moon, its shadow on the ground beside it
	const k = Math.max(1, Math.round(Math.min((H * 0.42) / 40, (W * 0.2) / 32))), cx = mx + mr * 0.35, cy = floor(mx + mr * 0.35) + 2;
	b.oval(cx + k * 6, cy + 1, k * 16, k * 2.2, 0.03, 0.9);
	const cat = stamp(b, 'cat', Math.round(cx - 16 * k), Math.round(cy - (lastRow('cat') + 1) * k), k, { rim: 0.3, seed, shade: (sx, sy) => 1 - 0.55 * Math.max(0, (sy - 22) / 17) });
	// near bamboo in front: one across its haunch, one across the moon's edge
	culm(b, cat.x + cat.w * 0.02, 11, 0.85, 0, r);
	culm(b, mx - mr * 1.2, 10, 0.75, 0.1, r);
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
	const own = toRamps([LACQ, SKIN, BONE]), inTheatre = (hex: string): [number, number] => { const [ramp, v] = own(hex); return [ramp + 4, v]; };
	// the strings to the shoulders and the hands, from the dark above
	b.ink = 2;
	for (const h of heads) for (const dx of [-1.3, 1.3]) {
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
		stamp(b, h.name, h.left, h.top, h.k, { tone: inTheatre, seed: seed + h.k, shade: (sx, sy) => 1.05 - 0.3 * (sy / 32) - 0.35 * Math.max(0, Math.abs(sx - 11.5) / 12 - 0.55) });
	}
	// the head strings, over the heads, tied to the crown each side of the horns
	b.ink = 2;
	for (const h of heads) for (const dx of [-0.45, 0.45]) {
		const sx = Math.round(h.x + dx * h.half * 2), col = Math.floor((sx - h.left) / h.k), rows = SPRITES[h.name].rows;
		let row = rows.findIndex((line) => (line[col] ?? '.') !== '.');
		if (row < 0) row = 4;
		const ey = Math.round(h.top) + row * h.k;
		b.line(sx + (r() - 0.5) * 4, 0, sx, ey, 0.6, 1, 0.85);
		b.put(sx, ey, 0.85);
	}
	// Mephisto's hands, held out either side in welcome: drawn by hand (art/hand.png), mirrored for the right, on
	// sleeves from his robe; none until drawn
	if (SPRITES.hand) {
		const m = heads[1], hk = m.k * 0.9, hw = SPRITES.hand.w * hk, hh = (lastRow('hand') + 1) * hk;
		for (const d of [-1, 1]) {
			const hx = W / 2 + d * H * 0.36, hy = H * 0.97 - hh, sx = m.x + d * m.half * 0.85, sy = m.chin + m.k * 6;
			b.ink = 2;
			for (let t = 0; t <= 1; t += 0.02) { const x = sx + (hx - sx) * t, y = sy + (hy + hh * 0.85 - sy) * t; b.oval(x, y, hk * 3, hk * 3, (dx, dy) => (Math.floor(t * 7) % 2 ? 0.5 : 0.14) - 0.15 * dy); }
			stamp(b, 'hand', Math.round(hx - hw / 2), Math.round(hy), hk, { tone: inTheatre, seed: seed + 3, flip: d > 0, shade: (_, sy) => 1.05 - 0.25 * (sy / 24) });
		}
	}
	b.ink = 0;
	const box = (h: (typeof heads)[number]) => ({ x: h.left, y: Math.round(h.top), w: SPRITES[h.name].w * h.k, h: h.chin - Math.round(h.top) + h.k * 4 });
	return [
		{ ...box(heads[1]), label: 'Four favourites', to: 'Favourites' },
		{ ...box(heads[0]), label: 'Pick for me', to: 'Pick' },
		{ ...box(heads[2]), label: 'Diary', to: 'Diary' }
	];
}

// ---------------------------------------------------------------- Worm's Head

/** Worm's Head at sunset, the Silence look's banner (made in tools/design): drawn as it is, pixel for pixel, with
 * no grain, so the one colour it allows (the low red sun and its glint) stays clean. */
const WORMS_HEAD: Theme = { id: 'wormshead', name: "Worm's Head", after: 'Rhossili, Gower', ramps: [], scene: () => [], home: true, banner: 'reel' };

const ONIBABA = { name: 'Onibaba', after: 'Kaneto Shindō, 1964', film: 'Onibaba|1964', ramps: [GREYS] };
/** The banners, in the order they come round, a day each. */
// the home turns through the banners carrying the user's own drawings (the mask, the cat, the faces and hands);
// the two drawn wholly in code are the pages' bands instead
export const THEMES: Theme[] = [
	WORMS_HEAD,
	{ id: 'onibaba', ...ONIBABA, scene: onibaba, home: true },
	{ id: 'kuroneko', name: 'Kuroneko', after: 'Kaneto Shindō, 1968', film: 'Kuroneko|1968', ramps: [GREYS], scene: kuroneko, home: true },
	{ id: 'onibaba-moon', ...ONIBABA, scene: onibabaMoon, home: true },
	{ id: 'faust', name: 'Faust', after: 'Jan Švankmajer, 1994', film: 'Faust|1994', ramps: [RED, FLESH, GOLD, MOSS, LACQ, SKIN, BONE], scene: faust, home: true },
	{ id: 'onibaba-storm', ...ONIBABA, scene: onibabaStorm, home: true },
	{ id: 'onibaba-wind', ...ONIBABA, scene: onibabaWind },
	{ id: 'onibaba-night', ...ONIBABA, scene: onibabaNight }
];
const TURN = THEMES.filter((t) => t.home);

let chosen: Theme | null | undefined;
const today = () => Math.floor(Date.now() / 864e5);
/** The banner: one fixed by ?reel=<id> (or none; ?reel=rotate to go back to turning), else the day's in the turn,
 * moved along by however far the credit has been tapped. Remembered on the device. */
export function reelTheme(): Theme | null {
	if (chosen !== undefined) return chosen;
	let fixed: string | null = null, turn = 0;
	try {
		const q = new URLSearchParams(location.search).get('reel');
		if (q !== null) { if (q === 'rotate') localStorage.removeItem('reel-fixed'); else localStorage.setItem('reel-fixed', q); }
		fixed = localStorage.getItem('reel-fixed');
		turn = Number(localStorage.getItem('reel-turn') ?? 0) || 0;
	} catch { /* no storage: the day's */ }
	if (fixed === 'none') return (chosen = null);
	const n = TURN.length;
	// the Silence look's own banner until the credit is tapped; then the turn, a banner a day
	let turned = false;
	try { turned = localStorage.getItem('reel-turn') !== null; } catch { /* not kept */ }
	chosen = THEMES.find((t) => t.id === fixed) ?? (turned ? TURN[(((today() + turn) % n) + n) % n] : WORMS_HEAD);
	return chosen;
}
/** The next banner along (tapping the credit under it): the turn moves on from here, and keeps turning daily. */
export function nextTheme() {
	const now = reelTheme(), n = TURN.length, i = (now ? TURN.indexOf(now) : -1) + 1;
	chosen = TURN[i % n];
	try { localStorage.removeItem('reel-fixed'); localStorage.setItem('reel-turn', String((((i - today()) % n) + n) % n)); } catch { /* not kept */ }
}

// ---------------------------------------------------------------- Page bands

// a little colour for the bands: dusk warming the reeds, moonlight cooling the bamboo
const DUSK = tones('#000000', '#1a1a1a', '#34201a', '#503434', '#705050', '#b07050', '#d0b090', '#f0d0b0');
const MOON = tones('#000000', '#00001a', '#1a1a34', '#343450', '#505070', '#7070b0', '#b0b0d0', '#f0f0f0');
export type Band = 'reeds' | 'bamboo' | 'curtain' | 'pit' | 'wind' | 'night';
/** A thin strip of one of the scenes, across the top of a page: the reeds (Films), the bamboo (Diary), Faust's
 * curtain (Lists), and the two Onibaba scenes drawn wholly in code: the wind in the reeds (Films), the reeds by moonlight (Diary). */
export const BANDS: Record<Band, { ramps: number[][]; paint: (b: Buf, seed: number) => void }> = {
	wind: { ramps: [GREYS], paint(b, seed) { onibabaWind(b, seed); } },
	night: { ramps: [GREYS], paint(b, seed) { onibabaNight(b, seed); } },
	reeds: { ramps: [DUSK], paint(b, seed) {
		const r = rng(seed), W = b.w, H = b.h;
		b.fill((x, y) => 0.22 + 0.4 * (y / H) ** 1.3 + 0.3 * Math.max(0, 1 - Math.hypot(x - W * 0.7, y - H) / (W * 0.25)) ** 2);
		for (let i = 0; i < W / 3; i++) reed(b, r() * (W + 40) - 30, H + 2, H * (0.5 + r() * 0.75), 0.5 * (0.6 + r() * 0.5), 0.06 + r() * 0.08, 0.5 + r() * 0.2, 1, r);
	} },
	bamboo: { ramps: [MOON], paint(b, seed) {
		// a full moon low in the grove, the far culms drowned in mist, a few near ones dark against it
		const r = rng(seed), W = b.w, H = b.h, mx = W * 0.78, my = H * 0.5, mr = H * 0.34;
		b.fill((x, y) => 0.08 + 0.55 * Math.max(0, 1 - Math.hypot(x - mx, (y - my) * 1.6) / (mr * 6)) ** 2);
		b.oval(mx, my, mr, mr, (dx, dy) => 0.97 - 0.07 * (dx + dy));
		for (const [n, wd, fog, light] of [[W / 30, 2, 0.75, 0.5], [W / 48, 3, 0.4, 0.65], [W / 70, 5, 0, 0.8]] as const)
			for (let i = 0; i < n; i++) { const x = r() * W; if (Math.abs(x - mx) < mr + 14) continue; culm(b, x, wd + Math.round(r()), light, fog, r, 2); }
		for (let y = Math.round(H * 0.7); y < H; y++) for (let x = 0; x < W; x++) b.put(x, y, 0.45, 0.35 * (y - H * 0.7) / (H * 0.3));
	} },
	curtain: { ramps: [RED, GOLD], paint(b) {
		const W = b.w, H = b.h, n = Math.max(3, Math.round(W / 90)), sw = W / n;
		b.ink = 0;
		b.fill(() => 0.03);
		for (let x = 0; x < W; x++) {
			const f = (x % sw) / sw, hem = Math.round(H * 0.4 + H * 0.32 * Math.sin(Math.PI * f));
			// velvet in deep folds, lit from above; the swags gathered towards their hooks
			const fold = 0.5 + 0.5 * Math.cos((2 * Math.PI * x) / 9 + Math.sin(f * Math.PI) * 2);
			for (let y = 0; y < hem; y++) { b.ink = 0; b.put(x, y, 0.16 + 0.42 * fold ** 1.6 * (1 - 0.45 * (y / H))); }
			// the gold fringe along the hem, a tassel every few pixels
			b.ink = 1;
			for (let y = hem; y < hem + 3; y++) b.put(x, y, y === hem ? 0.85 : 0.6);
			if (x % 4 === 0) for (let y = hem + 3; y < hem + 6; y++) b.put(x, y, 0.5);
		}
		// the hooks the swags hang from: a gold rosette at each
		b.ink = 1;
		for (let i = 0; i <= n; i++) b.oval(i * sw, H * 0.36, 3, 3, (dx, dy) => 0.9 - 0.3 * (dx + dy));
	} },
	pit: { ramps: [GREYS], paint(b, seed) {
		// the pit in the trampled clearing: pale sky over far reeds, the ground falling away into a black mouth whose
		// far lip catches the light; front stems cross it
		const r = rng(seed), W = b.w, H = b.h, horizon = H * 0.45, px = W * 0.5, py = H * 0.72, pw = Math.min(60, W * 0.18);
		b.fill((x, y) => (y < horizon ? 0.5 + 0.2 * (y / horizon) : 0.34 - 0.12 * ((y - horizon) / (H - horizon)) + 0.05 * (hash(x >> 2, y, seed) - 0.5)));
		for (let i = 0; i < W / 3; i++) reed(b, r() * (W + 40) - 30, horizon + 3 + r() * 3, H * (0.25 + r() * 0.3), 0.4 * (0.6 + r() * 0.4), 0.26, 0.6, 1, r);
		b.oval(px, py, pw + 6, H * 0.2, (dx, dy) => (dy < 0 ? 0.42 - 0.1 * dy : 0.2));
		b.oval(px, py + 1, pw, H * 0.15, (dx, dy) => (dy < -0.55 ? 0.12 : 0.0));
		for (let i = 0; i < W / 10; i++) { const x = r() * (W + 40) - 30; if (Math.abs(x - px) < pw * 0.7 && r() < 0.7) continue; reed(b, x, H + 4, H * (0.6 + r() * 0.6), 0.5 * (0.8 + r() * 0.4), 0.02, 0.8, 1, r); }
	} }
};
