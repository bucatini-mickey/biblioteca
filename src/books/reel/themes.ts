/**
 * Reel Ledger themes: a scene across the top of the home, drawn pixel by pixel with film grain, after films the
 * user loves. Each scene has places to tap that lead into the ledger. No motion: the grain is fixed per day,
 * like a still from a print.
 *   onibaba   the reed sea at dusk, the hannya mask in its wild hair, the pit (Shindō, 1964); black and white
 *   kuroneko  the bamboo grove under the moon and the black cat (Shindō, 1968); black and white
 *   faust     Švankmajer's marionette theatre: Mephisto and two devils on their strings (1994); in colour
 * Onibaba unless another is chosen: tap the credit under the still for the next, or open with ?reel=<id>
 * (?reel=none for the plain intertitle). The choice is kept on the device.
 */
import { Plate, PICTURE, CUBE } from '../../core/tiles.ts';

export interface Spot { x: number; y: number; w: number; h: number; label: string; to: 'Diary' | 'Films' | 'Lists' | 'Pick' | 'Favourites' | 'Watchlist' }
export interface Theme { id: string; name: string; after: string; film?: string; ramps: number[][]; scene: (b: Buf, seed: number) => Spot[] }

/** A field of brightness, 0 black to 1 white, the size of the scene in screen pixels; each pixel also says which
 * of the theme's ramps (colours) it is in: whatever `ink` is when it is drawn. */
export class Buf {
	v: Float32Array;
	c: Uint8Array;
	w: number;
	h: number;
	ink = 0;
	constructor(w: number, h: number) { this.w = w; this.h = h; this.v = new Float32Array(w * h); this.c = new Uint8Array(w * h); }
	at(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.v[(y | 0) * this.w + (x | 0)] : 0; }
	put(x: number, y: number, v: number, a = 1) {
		x = Math.round(x); y = Math.round(y);
		if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
		const i = y * this.w + x; this.v[i] = this.v[i] * (1 - a) + v * a;
		if (a >= 0.5) this.c[i] = this.ink;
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
		const i = y * b.w + x, ramp = ramps[b.c[i]] ?? ramps[0], n = ramp.length - 1;
		const t = (BAYER[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * 0.9 + (hash(x, y, seed) - 0.5) * grain * n;
		p.set(x0 + x, y0 + y, ramp[Math.max(0, Math.min(n, Math.round(b.v[i] * n + t)))]);
	}
}

/** Draw a silhouette into a mask, then lay it on the scene: black, with a thin rim of light on the side the light
 * comes from (dx, dy), so a dark shape still reads against a dark ground. */
function silhouette(b: Buf, draw: (m: Buf) => void, dx: number, dy: number, body = 0.02, rim = 0.6) {
	const m = new Buf(b.w, b.h);
	draw(m);
	for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
		if (m.at(x, y) < 0.5) continue;
		const lit = m.at(x + dx, y + dy) < 0.5 || m.at(x + 2 * dx, y + 2 * dy) < 0.5;
		b.put(x, y, lit ? rim : body);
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

/** The hannya, after the film's mask: a pale face in a mane of black hair, two horns, the brow knotted up in the
 * middle, round staring eyes in metal-rimmed sockets, a broad nose, and a grin open to the cheeks with fangs. */
function hannya(b: Buf, mx: number, my: number, s: number, r: () => number) {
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
	// horns: pale lacquer, rising from the temples, curving up and a little out, ringed at the root
	for (const d of [-1, 1]) {
		for (let t = 0; t <= 1; t += 0.008) {
			const hx = U(d * (0.62 + 0.18 * t + 0.12 * t * t)), hy = V(-0.95 - 0.85 * t), wd = s * 0.2 * (1 - t * 0.85);
			for (let k = -wd; k <= wd; k++) b.put(hx + k, hy, 0.95 - 0.5 * Math.abs(k / wd) - (d > 0 ? 0.15 : 0) * t);
		}
		b.curve([[U(d * 0.5), V(-0.98)], [U(d * 0.65), V(-1.04)], [U(d * 0.82), V(-0.98)]], 0.3, 2);
	}
	// the face: broad brow and cheeks, narrowing to the chin; lit from the front, shading to the edges
	const face: [number, number][] = [];
	for (let a = 0; a < Math.PI * 2; a += 0.05) {
		const c = Math.cos(a), sn = Math.sin(a), w = sn > 0 ? 0.92 - 0.25 * sn ** 2 : 0.95;
		face.push([U(c * w), V(sn > 0 ? sn * 1.25 + 0.05 : sn * 1.05)]);
	}
	b.poly(face, (x, y) => { const u = (x - mx) / s, v = (y - my) / s; return 0.96 - 0.32 * u * u - 0.08 * Math.max(0, v); });
	// forehead: the brow knotted up into a peak over the nose, sweeping down to the temples, furrowed
	for (const d of [-1, 1]) {
		b.curve([[U(d * 0.05), V(-0.62)], [U(d * 0.22), V(-0.72)], [U(d * 0.5), V(-0.6)], [U(d * 0.78), V(-0.42)]], 0.55, 3);
		b.curve([[U(d * 0.05), V(-0.56)], [U(d * 0.25), V(-0.62)], [U(d * 0.52), V(-0.5)], [U(d * 0.8), V(-0.34)]], 0.25, 2);
		b.curve([[U(d * 0.02), V(-0.66)], [U(d * 0.08), V(-0.84)]], 0.45, 1);
		// the socket: a rounded oblong in metal, the round eye staring out of it, the pupil black
		const ex = d * 0.4, ey = -0.28;
		b.poly([[U(ex - 0.25), V(ey - 0.14)], [U(ex + 0.25), V(ey - 0.12)], [U(ex + 0.27), V(ey + 0.14)], [U(ex - 0.25), V(ey + 0.15)]], 0.12);
		b.poly([[U(ex - 0.2), V(ey - 0.09)], [U(ex + 0.2), V(ey - 0.08)], [U(ex + 0.22), V(ey + 0.1)], [U(ex - 0.2), V(ey + 0.11)]], 0.62);
		b.oval(U(ex), V(ey), s * 0.15, s * 0.15, (dx, dy) => 1 - 0.15 * (dx + dy));
		b.oval(U(ex + d * 0.01), V(ey + 0.01), s * 0.075, s * 0.075, 0.0);
		b.put(U(ex - 0.03), V(ey - 0.04), 1);
		// below the eye: the lid line and the deep fold down beside the nose
		b.curve([[U(d * 0.18), V(-0.08)], [U(d * 0.35), V(-0.04)], [U(d * 0.6), V(-0.1)]], 0.4, 1);
		b.curve([[U(d * 0.2), V(0.0)], [U(d * 0.3), V(0.2)], [U(d * 0.5), V(0.38)], [U(d * 0.6), V(0.5)]], 0.3, 2);
	}
	// the nose: broad, flared, with deep nostrils
	b.poly([[U(-0.06), V(-0.2)], [U(0.06), V(-0.2)], [U(0.2), V(0.2)], [U(-0.2), V(0.2)]], (x) => 0.9 - 0.25 * Math.abs((x - mx) / s));
	for (const d of [-1, 1]) { b.oval(U(d * 0.14), V(0.2), s * 0.1, s * 0.055, 0.08); b.curve([[U(d * 0.2), V(0.08)], [U(d * 0.27), V(0.18)], [U(d * 0.22), V(0.26)]], 0.45, 1); }
	// the mouth: open wide, corners drawn up into the cheeks; teeth top and bottom, four fangs
	const lip = (u: number) => 0.36 - 0.12 * u * u * u * u, low = (u: number) => 0.7 - 0.18 * u * u;
	const mouth: [number, number][] = [];
	for (let u = -0.68; u <= 0.68; u += 0.04) mouth.push([U(u), V(lip(u))]);
	for (let u = 0.68; u >= -0.68; u -= 0.04) mouth.push([U(u), V(low(u))]);
	b.poly(mouth, 0.02);
	b.curve(mouth.slice(0, mouth.length / 2), 0.35, 2);
	for (let u = -0.5; u <= 0.5; u += 0.12) b.poly([[U(u), V(lip(u))], [U(u + 0.1), V(lip(u + 0.1))], [U(u + 0.09), V(lip(u) + 0.09)], [U(u + 0.01), V(lip(u) + 0.09)]], 0.92);
	for (let u = -0.36; u <= 0.36; u += 0.12) b.poly([[U(u), V(low(u))], [U(u + 0.1), V(low(u + 0.1))], [U(u + 0.09), V(low(u) - 0.07)], [U(u + 0.01), V(low(u) - 0.07)]], 0.85);
	for (const d of [-1, 1]) {
		b.poly([[U(d * 0.4), V(lip(0.4))], [U(d * 0.52), V(lip(0.52))], [U(d * 0.47), V(0.62)]], 0.98);
		b.poly([[U(d * 0.2), V(low(0.2))], [U(d * 0.3), V(low(0.3))], [U(d * 0.26), V(0.46)]], 0.95);
	}
	// the chin: two wavy folds below the lip
	for (const [v, t] of [[0.86, 0.45], [0.98, 0.55]] as const) {
		const pts: [number, number][] = [];
		for (let u = -0.4; u <= 0.41; u += 0.1) pts.push([U(u), V(v + 0.03 * Math.sin(u * 16))]);
		b.curve(pts, t, 1);
	}
}

function onibaba(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, ground = H - 4;
	// dusk: the sky greying down to a hot glow low behind the reeds on the left
	b.fill((x, y) => 0.34 + 0.2 * (y / H) + 0.45 * Math.max(0, 1 - Math.hypot(x - W * 0.24, y - H * 0.62) / (H * 0.7)) ** 2);
	const wind = 0.55;
	// far reeds, close-packed: a wall
	for (let i = 0; i < W / 2; i++) reed(b, r() * (W + 60) - 50, ground - 26 + r() * 8, 34 + r() * 30, wind * (0.6 + r() * 0.4), 0.3, 0.62, 1, r);
	// the mask in its hair, risen out of the middle reeds, right of centre
	const s = Math.min(H * 0.3, W * 0.095), mx = W * 0.7, my = H * 0.44;
	const mid: number[] = [];
	for (let i = 0; i < W / 3; i++) mid.push(r() * (W + 60) - 50);
	mid.slice(0, mid.length / 2).forEach((x) => reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.14, 0.78, 1, r));
	hannya(b, mx, my, s, r);
	// a few reeds in front of the hair, none across the face
	mid.slice(mid.length / 2).forEach((x) => { if (Math.abs(x - mx) > s * 1.1) reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.12, 0.74, 1, r); });
	// the pit, foreground left: a black mouth in the ground, trampled reeds round its lip
	const px = W * 0.2, py = H - 12, pw = Math.min(70, W * 0.18);
	b.oval(px, py, pw + 6, 12, 0.22);
	b.oval(px, py + 1, pw, 9, (dx, dy) => (dy < -0.6 ? 0.25 : 0.0));
	for (let i = 0; i < 26; i++) { const a = r() * Math.PI, x0 = px + Math.cos(a) * pw * (0.9 + r() * 0.2), y0 = py - Math.sin(a) * 8 - 2; b.line(x0, y0, x0 + (r() - 0.5) * 18, y0 + 2 + r() * 5, 0.15, 1); }
	// front reeds: black, tall, framing the mask without crossing it
	for (let i = 0; i < W / 10; i++) { const x = r() * (W + 60) - 50; if (Math.abs(x - px) < pw || Math.abs(x - mx) < s * 1.3) continue; reed(b, x, H + 6, 90 + r() * 100, wind * (0.8 + r() * 0.5), 0.0, 0.88, 2, r); }
	return [
		{ x: mx - s, y: my - s * 1.8, w: s * 2, h: s * 3, label: 'Four favourites', to: 'Favourites' },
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

/** The black cat sitting upright, three-quarters to us, tail wrapped round its front paws; k is its height. */
function cat(m: Buf, x: number, y: number, k: number) {
	const P = (u: number, v: number): [number, number] => [x + u * k, y - v * k];
	// seated upright, side on, facing right: a round haunch, the back rising nearly straight to the shoulders
	m.oval(...P(-0.14, 0.17), k * 0.19, k * 0.17, 1);
	m.poly([P(-0.3, 0.02), P(-0.32, 0.16), P(-0.27, 0.36), P(-0.17, 0.54), P(-0.06, 0.66), P(0.08, 0.68), P(0.13, 0.52), P(0.14, 0.3), P(0.12, 0.02)], 1);
	// chest and the near front leg, straight down, the paw a little forward
	m.poly([P(0.04, 0.62), P(0.14, 0.56), P(0.16, 0.3), P(0.15, 0.03), P(0.2, 0.0), P(0.07, 0.0), P(0.06, 0.3)], 1);
	// the head: round, with a short, flat face and a small chin
	m.oval(...P(0.05, 0.78), k * 0.13, k * 0.12, 1);
	m.oval(...P(0.15, 0.75), k * 0.05, k * 0.045, 1);
	// ears: broad-based triangles, set wide
	m.poly([P(-0.07, 0.84), P(-0.05, 0.98), P(0.03, 0.88)], 1);
	m.poly([P(0.04, 0.89), P(0.11, 0.99), P(0.15, 0.84)], 1);
	// the tail: along the ground behind, then curled forward round the paws
	m.curve([P(-0.3, 0.03), P(-0.15, -0.0), P(0.02, -0.01), P(0.17, 0.0), P(0.27, 0.06)], 1, Math.max(3, Math.round(k * 0.06)));
	// whiskers out into the moonlight
	for (const dv of [-0.01, 0.015]) m.line(...P(0.18, 0.74 + dv), ...P(0.32, 0.75 + dv * 3), 1);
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
	const cx = mx - H * 0.02, cy = H - 6, k = H * 0.56;
	b.oval(cx, cy, k * 0.6, k * 0.08, 0.5, 0.6);
	// the cat: black, rimmed with moonlight on its moon side
	silhouette(b, (m) => cat(m, cx, cy, k), 1, -1, 0.02, 0.55);
	// its eyes: two gold slits, the only bright things near it
	for (const [u, v] of [[0.1, 0.8]]) {
		const ex = cx + u * k, ey = cy - v * k, ew = k * 0.024;
		b.oval(ex, ey, ew, ew * 0.75, 0.95);
		b.line(ex, ey - ew * 0.6, ex, ey + ew * 0.6, 0.05);
	}
	return [
		{ x: cx - k * 0.4, y: cy - k * 1.05, w: k * 0.85, h: k * 1.1, label: 'Pick for me', to: 'Pick' },
		{ x: mx - mr, y: my - mr, w: mr * 2, h: mr * 2, label: 'Diary', to: 'Diary' }
	];
}

// ---------------------------------------------------------------- Faust

/** A marionette's head: carved and lacquered, horned, with the painted features of Švankmajer's devils.
 * kind 0: Mephisto (bald, moustache, spade beard, staring); 1: grinning devil with fangs; 2: leering devil. */
function puppet(b: Buf, cx: number, cy: number, s: number, kind: number, r: () => number) {
	const U = (u: number) => cx + u * s, V = (v: number) => cy + v * s, skin = kind === 0 ? 1 : 0;
	b.ink = skin;
	// horns first, behind the head
	for (const d of [-1, 1]) {
		b.ink = 2;
		for (let t = 0; t <= 1; t += 0.01) {
			const hx = U(d * (0.5 + 0.15 * t)), hy = V(-0.85 - 0.45 * t + 0.15 * t * t * (kind === 2 ? -1 : 1)), wd = s * 0.12 * (1 - t * 0.9);
			for (let q = -wd; q <= wd; q++) b.put(hx + q, hy, 0.75 - 0.4 * Math.abs(q / wd));
		}
	}
	b.ink = skin;
	// the head: a long egg, lit from above left, carved planes at the cheeks
	b.oval(cx, cy, s * 0.62, s * 0.95, (dx, dy) => 0.78 - 0.3 * (dx * 0.6 + dy * 0.4) - 0.25 * dx * dx);
	// pointed ears
	for (const d of [-1, 1]) b.poly([[U(d * 0.56), V(-0.2)], [U(d * 0.82), V(-0.42)], [U(d * 0.6), V(0.12)]], 0.55);
	// furrowed brow, painted wrinkles
	for (let i = 0; i < 3; i++) b.curve([[U(-0.35), V(-0.6 + i * 0.09)], [U(0), V(-0.66 + i * 0.09)], [U(0.35), V(-0.6 + i * 0.09)]], 0.45, 1, 0.8);
	// brows: heavy, black, slanting down to the nose
	for (const d of [-1, 1]) b.curve([[U(d * 0.06), V(-0.32)], [U(d * 0.25), V(-0.42)], [U(d * 0.48), V(-0.38)]], 0.05, Math.max(2, Math.round(s * 0.08)));
	// glass eyes, wide and pale with dark irises: the stare
	for (const d of [-1, 1]) {
		b.oval(U(d * 0.26), V(-0.2), s * 0.13, s * 0.1, 0.92);
		b.oval(U(d * 0.25), V(-0.2), s * 0.06, s * 0.06, 0.08);
		b.put(U(d * 0.23), V(-0.23), 1);
		b.curve([[U(d * 0.12), V(-0.12)], [U(d * 0.26), V(-0.08)], [U(d * 0.4), V(-0.13)]], 0.35, 1);
	}
	// the nose: long, carved, a ridge of light
	b.poly([[U(-0.05), V(-0.2)], [U(0.05), V(-0.2)], [U(0.12), V(0.22)], [U(-0.12), V(0.22)]], (x) => 0.85 - 0.6 * Math.abs((x - cx) / s));
	b.ink = skin;
	if (kind === 0) {
		// moustache curling down past the mouth, a black spade of a beard
		b.ink = 3;
		for (const d of [-1, 1]) b.curve([[U(d * 0.05), V(0.3)], [U(d * 0.25), V(0.32)], [U(d * 0.42), V(0.45)], [U(d * 0.4), V(0.58)]], 0.04, Math.max(3, Math.round(s * 0.11)));
		b.oval(cx, V(0.42), s * 0.1, s * 0.05, 0.06);
		b.poly([[U(-0.2), V(0.62)], [U(0.2), V(0.62)], [U(0.14), V(1.02)], [U(0), V(1.12)], [U(-0.14), V(1.02)]], (x, y) => 0.08 + 0.06 * Math.sin((y - cy) * 1.4));
	} else {
		// a wide grin, teeth, and (for the first) two fangs
		const top = 0.35, bot = kind === 1 ? 0.62 : 0.55;
		b.poly([[U(-0.42), V(top - 0.05)], [U(0.42), V(top - 0.05)], [U(0.3), V(bot)], [U(-0.3), V(bot)]], 0.04);
		for (let u = -0.34; u <= 0.3; u += 0.09) if (kind === 1 || r() < 0.6) b.poly([[U(u), V(top)], [U(u + 0.07), V(top)], [U(u + 0.07), V(top + 0.09)], [U(u), V(top + 0.09)]], 0.9);
		if (kind === 1) for (const d of [-1, 1]) b.poly([[U(d * 0.3), V(top)], [U(d * 0.4), V(top)], [U(d * 0.34), V(top + 0.28)]], 0.95);
		for (const d of [-1, 1]) b.curve([[U(d * 0.12), V(0.2)], [U(d * 0.35), V(0.3)], [U(d * 0.46), V(top - 0.08)]], 0.3, 1);
	}
	// the ruff collar under the chin, red and gold
	b.ink = kind === 0 ? 0 : 2;
	for (let i = -6; i <= 6; i++) b.oval(U(i * 0.1), V(kind === 0 ? 1.18 : 0.98), s * 0.09, s * 0.12, (dx, dy) => 0.6 - 0.3 * dy - 0.2 * Math.abs(dx));
	b.ink = 0;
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
	// the strings, from the dark above to the heads and hands
	const heads = [[W * 0.33, H * 0.42, H * 0.17, 1], [W * 0.5, H * 0.38, H * 0.22, 0], [W * 0.67, H * 0.42, H * 0.17, 2]] as const;
	b.ink = 2;
	for (const [hx, hy, hs] of heads) for (const dx of [-0.5, -0.2, 0.2, 0.5, -0.9, 0.9]) {
		const sx = hx + dx * hs * 1.2;
		b.line(sx + (r() - 0.5) * 6, 0, sx, hy - hs * 0.7 + Math.abs(dx) * hs, 0.55, 1, 0.7);
	}
	// bodies: the devils' red coats; Mephisto's striped robe in black and gold, ruffled cuffs and hands out
	for (const [hx, hy, hs, kind] of heads) {
		b.ink = kind === 0 ? 2 : 0;
		const top = hy + hs * (kind === 0 ? 1.1 : 0.95);
		b.poly([[hx - hs * 0.6, top], [hx + hs * 0.6, top], [hx + hs * 1.1, H + 2], [hx - hs * 1.1, H + 2]], (x) => (kind === 0 ? (Math.floor((x - hx) / (hs * 0.18)) % 2 ? 0.55 : 0.12) : 0.35 + 0.1 * Math.sin(x * 0.4)));
	}
	b.ink = 2;
	for (const d of [-1, 1]) { const x = W / 2 + d * H * 0.36, y = H * 0.86; b.oval(x, y, H * 0.07, H * 0.06, (dx, dy) => 0.85 - 0.3 * Math.hypot(dx, dy)); b.ink = 1; b.oval(x + d * H * 0.02, y - H * 0.06, H * 0.03, H * 0.04, 0.7); b.ink = 2; }
	// the heads, the side devils a little behind
	puppet(b, heads[0][0], heads[0][1], heads[0][2], 1, r);
	puppet(b, heads[2][0], heads[2][1], heads[2][2], 2, r);
	puppet(b, heads[1][0], heads[1][1], heads[1][2], 0, r);
	b.ink = 0;
	return [
		{ x: heads[1][0] - heads[1][2] * 0.7, y: heads[1][1] - heads[1][2], w: heads[1][2] * 1.4, h: heads[1][2] * 2.2, label: 'Four favourites', to: 'Favourites' },
		{ x: heads[0][0] - heads[0][2] * 0.7, y: heads[0][1] - heads[0][2], w: heads[0][2] * 1.4, h: heads[0][2] * 2, label: 'Pick for me', to: 'Pick' },
		{ x: heads[2][0] - heads[2][2] * 0.7, y: heads[2][1] - heads[2][2], w: heads[2][2] * 1.4, h: heads[2][2] * 2, label: 'Diary', to: 'Diary' }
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
