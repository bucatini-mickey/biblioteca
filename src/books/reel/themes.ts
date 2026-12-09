/**
 * Reel Ledger themes: a scene across the top of the home, drawn pixel by pixel in grainy greys (or sepia), after
 * films the user loves. Letterboxd's three dots stay the only bright colour. Each scene has places to tap that
 * lead into the ledger. No motion: the grain is fixed per day, like a still from a print.
 *   onibaba   the reed sea, the hannya mask and the pit (Shindō, 1964)
 *   kuroneko  the bamboo grove under the moon and the black cat (Shindō, 1968)
 *   tarr      rain, fog, a mud road, a bare tree and a walker (after Damnation, Sátántangó, Werckmeister)
 *   svank     a cabinet of drawers with the white rabbit (after Švankmajer's Alice)
 * Onibaba unless another is chosen: tap the credit under the still for the next, or open with ?reel=<id>
 * (?reel=none for the plain intertitle). The choice is kept on the device.
 */
import { Plate, PICTURE, CUBE } from '../../core/tiles.ts';

export interface Spot { x: number; y: number; w: number; h: number; label: string; to: 'Diary' | 'Films' | 'Lists' | 'Pick' | 'Favourites' | 'Watchlist' }
export interface Theme { id: string; name: string; after: string; film?: string; ramp: number[]; scene: (b: Buf, seed: number) => Spot[] }

/** A field of brightness, 0 black to 1 white, the size of the scene in screen pixels. */
export class Buf {
	v: Float32Array;
	w: number;
	h: number;
	constructor(w: number, h: number) { this.w = w; this.h = h; this.v = new Float32Array(w * h); }
	at(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.v[(y | 0) * this.w + (x | 0)] : 0; }
	put(x: number, y: number, v: number, a = 1) {
		x = Math.round(x); y = Math.round(y);
		if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
		const i = y * this.w + x; this.v[i] = this.v[i] * (1 - a) + v * a;
	}
	fill(f: (x: number, y: number) => number) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.v[y * this.w + x] = f(x, y); }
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
	poly(pts: [number, number][], v: number, a = 1) {
		const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
		for (let y = y0; y <= y1; y++) {
			const xs: number[] = [];
			for (let i = 0; i < pts.length; i++) {
				const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
				if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
			}
			xs.sort((p, q) => p - q);
			for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) this.put(x, y, v, a);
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
// sepia: card black, brown's shades, brown, then the warm silvers and cream
const SEPIA = [0, 1, shade(15, 2), shade(15, 3), 15, 2, 3, 4, 5];

/** Paint the field onto the page: ordered pattern plus film grain, so flat greys read as a grainy print. */
export function develop(p: Plate, b: Buf, x0: number, y0: number, ramp: number[], seed: number, grain = 0.22) {
	const n = ramp.length - 1;
	for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
		const t = (BAYER[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * 0.9 + (hash(x, y, seed) - 0.5) * grain * n;
		const i = Math.max(0, Math.min(n, Math.round(b.v[y * b.w + x] * n + t)));
		p.set(x0 + x, y0 + y, ramp[i]);
	}
}

/** The nearest grey (or sepia) of a theme for any ink from the picture cube, so posters and backdrops join the print. */
export function toRamp(ink: number, ramp: number[]) {
	if (ink < PICTURE) return ink;
	const hex = CUBE[ink - PICTURE], r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), bl = parseInt(hex.slice(5, 7), 16);
	const l = (r * 0.3 + g * 0.59 + bl * 0.11) / 255;
	return ramp[Math.round(l * (ramp.length - 1))];
}

// ---------------------------------------------------------------- the scenes

/** Susuki: a thin stem curving with the wind, a feathered plume nodding at its tip, a long leaf or two. */
function reed(b: Buf, x: number, base: number, tall: number, bend: number, v: number, plume: number, wd: number, r: () => number) {
	let px = x, py = base;
	const steps = Math.ceil(tall / 2), lean = bend * tall * 0.4;
	for (let i = 1; i <= steps; i++) {
		const t = i / steps, nx = x + lean * t * t, ny = base - t * tall;
		b.line(px, py, nx, ny, v, t > 0.5 ? 1 : wd);
		px = nx; py = ny;
	}
	// the plume: a dense spray of fine strands from the top third, combed downwind
	const pl = 9 + r() * 10;
	for (let k = 0; k < 22; k++) {
		const a0 = -1.2 + r() * 1.9, len = pl * (0.5 + r() * 0.5);
		let sx = px, sy = py;
		for (let i = 1; i <= len; i++) {
			const a = a0 + (i / len) * (0.9 + bend * 0.4), nx = sx + Math.cos(a) * (0.6 + bend * 0.5), ny = sy + Math.sin(a);
			b.put(nx, ny, plume, 0.6 + 0.3 * (1 - i / len)); sx = nx; sy = ny;
		}
	}
	if (r() < 0.6) { const t = 0.15 + r() * 0.3, ly = base - tall * t, lx = x + lean * t * t, d = r() < 0.6 ? 1 : -1, len = 14 + r() * 18;
		for (let i = 0; i < len; i++) b.put(lx + d * i, ly - i * 0.5 + (i * i) / (len * 0.9), v); }
}

/** The hannya: white lacquer face, long horns, knotted brows, gilded staring eyes, a jaw open to the ears. */
function hannya(b: Buf, mx: number, my: number, mw: number) {
	const mh = mw * 1.3;
	for (const s of [-1, 1]) {
		// horns: long, curving up and out, ringed at the base
		for (let t = 0; t <= 1; t += 0.01) {
			const hx = mx + s * (mw * 0.55 + mw * 0.55 * t + mw * 0.25 * t * t), hy = my - mh * 0.55 - mh * 0.75 * t, wd = Math.max(1, Math.round(mw * 0.22 * (1 - t)));
			b.line(hx - wd / 2 - 1, hy, hx + wd / 2 + 1, hy, 0.05); b.line(hx - wd / 2, hy, hx + wd / 2, hy, 0.92 - 0.3 * t * (s > 0 ? 1 : 0.4));
		}
		b.line(mx + s * mw * 0.5, my - mh * 0.55, mx + s * mw * 0.75, my - mh * 0.62, 0.3, 1);
	}
	// the face: broad at the cheekbones, narrowing to the chin, lit from the left
	b.oval(mx, my, mw, mh * 0.85, (dx, dy) => 0.96 - 0.3 * Math.max(0, dx) - 0.1 * dy * dy);
	b.oval(mx, my + mh * 0.25, mw * 0.85, mh * 0.75, (dx) => 0.94 - 0.3 * Math.max(0, dx));
	for (const s of [-1, 1]) {
		// brows knotted up to the centre, deep furrows between
		b.line(mx + s * mw * 0.08, my - mh * 0.5, mx + s * mw * 0.85, my - mh * 0.3, 0.05, 2);
		b.line(mx + s * mw * 0.12, my - mh * 0.42, mx + s * mw * 0.05, my - mh * 0.62, 0.25, 1);
		// eyes: a dark slanting socket, a bright metal eyeball, a black pupil
		b.poly([[mx + s * mw * 0.15, my - mh * 0.28], [mx + s * mw * 0.75, my - mh * 0.2], [mx + s * mw * 0.6, my - mh * 0.02], [mx + s * mw * 0.2, my - mh * 0.1]], 0.04);
		b.oval(mx + s * mw * 0.44, my - mh * 0.15, mw * 0.17, mh * 0.065, 0.9);
		b.oval(mx + s * mw * 0.44, my - mh * 0.15, mw * 0.06, mh * 0.06, 0.0);
		// cheek lines down to the mouth
		b.line(mx + s * mw * 0.25, my + mh * 0.02, mx + s * mw * 0.5, my + mh * 0.35, 0.35, 1);
	}
	// nose: flared nostrils
	b.oval(mx - mw * 0.1, my + mh * 0.12, mw * 0.06, mh * 0.03, 0.1); b.oval(mx + mw * 0.1, my + mh * 0.12, mw * 0.06, mh * 0.03, 0.1);
	// the jaw: a wide grin, dark inside, a row of teeth and four fangs
	const top = my + mh * 0.32, bot = my + mh * 0.68;
	b.poly([[mx - mw * 0.78, top - mh * 0.08], [mx + mw * 0.78, top - mh * 0.08], [mx + mw * 0.45, bot], [mx - mw * 0.45, bot]], 0.02);
	b.line(mx - mw * 0.62, top, mx + mw * 0.62, top, 0.9, 2);
	b.line(mx - mw * 0.36, bot - 2, mx + mw * 0.36, bot - 2, 0.85, 2);
	for (const s of [-1, 1]) for (const [ox, up] of [[0.45, 1], [0.28, -1]]) {
		const fx = mx + s * mw * ox, fy = up > 0 ? top : bot - 2, len = mh * 0.2 * up;
		b.poly([[fx - mw * 0.06, fy], [fx + mw * 0.06, fy], [fx, fy + len]], 0.95);
	}
	// chin
	b.line(mx - mw * 0.25, my + mh * 0.85, mx + mw * 0.25, my + mh * 0.85, 0.5, 1);
}

function onibaba(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, ground = H - 4;
	// a hard white sky, a hot sun burning behind the reeds, the haze greying towards the reed line
	b.fill((x, y) => 0.34 + 0.2 * (y / H) + 0.45 * Math.max(0, 1 - Math.hypot(x - W * 0.24, y - H * 0.62) / (H * 0.7)) ** 2);
	const wind = 0.55;
	// far reeds, pale and close-packed: a wall
	for (let i = 0; i < W / 2; i++) reed(b, r() * (W + 60) - 50, ground - 26 + r() * 8, 34 + r() * 30, wind * (0.6 + r() * 0.4), 0.3, 0.62, 1, r);
	// the mask, standing among the middle reeds, right of centre
	const mx = W * 0.68, my = H * 0.52, mw = Math.min(42, W * 0.11);
	// middle reeds, some behind the mask
	const mid: number[] = [];
	for (let i = 0; i < W / 3; i++) mid.push(r() * (W + 60) - 50);
	mid.slice(0, mid.length / 2).forEach((x) => reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.14, 0.78, 1, r));
	hannya(b, mx, my, mw);
	mid.slice(mid.length / 2).forEach((x) => { if (Math.abs(x - mx) > mw * 0.4 || r() < 0.3) reed(b, x, ground + r() * 4, 60 + r() * 60, wind * (0.7 + r() * 0.5), 0.12, 0.74, 1, r); });
	// the pit, foreground left: a black mouth in the ground, trampled reeds round its lip
	const px = W * 0.2, py = H - 12, pw = Math.min(70, W * 0.18);
	b.oval(px, py, pw + 6, 12, 0.22);
	b.oval(px, py + 1, pw, 9, (dx, dy) => (dy < -0.6 ? 0.25 : 0.0));
	for (let i = 0; i < 26; i++) { const a = r() * Math.PI, x0 = px + Math.cos(a) * pw * (0.9 + r() * 0.2), y0 = py - Math.sin(a) * 8 - 2; b.line(x0, y0, x0 + (r() - 0.5) * 18, y0 + 2 + r() * 5, 0.15, 1); }
	// front reeds: black, tall, crossing everything
	for (let i = 0; i < W / 10; i++) { const x = r() * (W + 60) - 50; if (Math.abs(x - px) < pw) continue; reed(b, x, H + 6, 90 + r() * 100, wind * (0.8 + r() * 0.5), 0.0, 0.88, 2, r); }
	return [
		{ x: mx - mw * 1.6, y: my - mw * 2.3, w: mw * 3.2, h: mw * 3.5, label: 'Four favourites', to: 'Favourites' },
		{ x: px - pw, y: py - 12, w: pw * 2, h: 22, label: 'Pick for me', to: 'Pick' }
	];
}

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
	const mx = W * 0.62, my = H * 0.3, mr = Math.min(H * 0.22, 34);
	b.fill((x, y) => { const d = Math.hypot(x - mx, y - my); return 0.06 + 0.5 * Math.max(0, 1 - d / (mr * 4)) ** 2; });
	b.oval(mx, my, mr, mr, (dx, dy) => 0.98 - 0.08 * (dx + dy));
	// three depths of bamboo, the far ones drowned in mist
	for (const [n, wd, fog, light] of [[W / 16, 5, 0.7, 0.5], [W / 26, 9, 0.35, 0.7], [W / 44, 15, 0, 0.85]] as const)
		for (let i = 0; i < n; i++) culm(b, r() * W, wd + (r() * 4 - 2), light, fog, r);
	// ground mist
	for (let y = H - 30; y < H; y++) for (let x = 0; x < W; x++) b.put(x, y, 0.5, 0.25 * (y - (H - 30)) / 30);
	// the black cat, sitting, looking out
	const cx = W * 0.24, cy = H - 14;
	b.oval(cx, cy - 12, 13, 17, 0.0);
	b.oval(cx + 2, cy - 33, 9, 8, 0.0);
	b.poly([[cx - 5, cy - 38], [cx - 6, cy - 49], [cx + 1, cy - 40]], 0.0);
	b.poly([[cx + 4, cy - 40], [cx + 10, cy - 49], [cx + 10, cy - 37]], 0.0);
	for (let t = 0; t < 1; t += 0.02) b.line(cx + 10 + t * 16, cy + 2 - Math.sin(t * 3) * 6, cx + 11 + t * 16, cy + 2 - Math.sin(t * 3) * 6, 0.0, 3);
	for (const dx of [-2, 6]) { b.line(cx + dx, cy - 34, cx + dx + 2, cy - 34, 1); b.put(cx + dx + 1, cy - 35, 0.85); }
	return [
		{ x: cx - 16, y: cy - 50, w: 46, h: 54, label: 'Pick for me', to: 'Pick' },
		{ x: mx - mr, y: my - mr, w: mr * 2, h: mr * 2, label: 'Diary', to: 'Diary' }
	];
}

/** A bare tree, forking, with its twigs. */
function tree(b: Buf, x: number, y: number, len: number, a: number, wd: number, v: number, r: () => number, depth = 0) {
	const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
	b.line(x, y, x1, y1, v, Math.max(1, Math.round(wd)));
	if (depth > 6 || len < 4) return;
	const n = depth < 2 ? 2 : 2 + (r() < 0.4 ? 1 : 0);
	for (let i = 0; i < n; i++) tree(b, x1, y1, len * (0.62 + r() * 0.2), a + (r() - 0.5) * 1.2 + (i - (n - 1) / 2) * 0.35, wd * 0.62, v, r, depth + 1);
}

function tarr(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h, hz = H * 0.46, vx = W * 0.56;
	// fog: pale at the horizon, the plain darkening towards us; the mud road narrowing to a point
	b.fill((x, y) => {
		if (y < hz) return 0.6 + 0.12 * (y / hz);
		const t = (y - hz) / (H - hz), half = 4 + t * W * 0.5, onRoad = Math.abs(x - vx - (W * 0.08) * t * t) < half;
		const field = 0.62 - 0.45 * t ** 0.7, road = 0.5 - 0.3 * t ** 0.8;
		return onRoad ? road + 0.05 * Math.sin(x * 0.3 + y * 0.9) : field;
	});
	// ruts and puddles holding the sky
	for (let i = 0; i < 16; i++) {
		const t = 0.15 + r() * 0.85, y = hz + t * (H - hz), x = vx + (W * 0.08) * t * t + (r() - 0.5) * t * W * 0.7;
		b.oval(x, y, 4 + t * 26, 1 + t * 3, 0.72);
	}
	// a row of poplars far off, half gone in the fog
	for (let x = 4; x < W; x += 9 + r() * 10) if (Math.abs(x - vx) > 30) b.oval(x, hz - 9, 2.5, 10 + r() * 6, 0.45);
	// the bare tree, near and black
	tree(b, W * 0.14, H, H * 0.34, -Math.PI / 2 + 0.1, 7, 0.04, r);
	// the walker, coat to the knees, head down into the rain
	const fx = vx + 18, fy = hz + (H - hz) * 0.42, fh = 26;
	b.poly([[fx - 4, fy - fh * 0.75], [fx + 4, fy - fh * 0.75], [fx + 6, fy - fh * 0.1], [fx - 6, fy - fh * 0.1]], 0.05);
	b.oval(fx, fy - fh * 0.85, 3, 3.5, 0.05);
	b.line(fx - 3, fy - fh * 0.1, fx - 4, fy, 0.05, 2); b.line(fx + 2, fy - fh * 0.1, fx + 4, fy, 0.05, 2);
	// a lamp on a pole, its pool of light in the rain
	const lx = W * 0.86, ly = hz - 26;
	b.line(lx, ly, lx, H * 0.85, 0.06, 2); b.line(lx, ly, lx - 8, ly, 0.06, 2);
	b.oval(lx - 9, ly + 3, 12, 22, (dx, dy) => 0.8 - 0.25 * Math.hypot(dx, dy), 0.5);
	b.oval(lx - 9, ly + 2, 2, 2, 1);
	// rain over everything, slanting
	for (let i = 0; i < W * H / 45; i++) {
		const x = r() * W, y = r() * H, len = 5 + r() * 8;
		b.line(x, y, x - len * 0.3, y + len, b.at(x, y) > 0.5 ? 0.35 : 0.75, 1, 0.55);
	}
	return [
		{ x: fx - 10, y: fy - fh - 4, w: 20, h: fh + 6, label: 'Diary', to: 'Diary' },
		{ x: lx - 22, y: ly - 6, w: 30, h: 40, label: 'Lists', to: 'Lists' }
	];
}

function svank(b: Buf, seed: number): Spot[] {
	const r = rng(seed), W = b.w, H = b.h;
	// a cabinet of little drawers filling the wall, each with a card holder and a knob; one pulled out
	b.fill((x, y) => 0.22 + 0.06 * Math.sin(x * 0.05 + y * 0.013) + 0.04 * (hash(x >> 2, y >> 2, seed) - 0.5));
	const cols = Math.max(4, Math.floor(W / 58)), rows = 3, top = 46, cw = (W - 16) / cols, ch = (H - top - 6) / rows;
	const open = [Math.floor(cols * 0.6), 1];
	const spots: Spot[] = [];
	const names: Spot['to'][] = ['Diary', 'Films', 'Lists', 'Watchlist', 'Pick'];
	for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
		const x = 8 + i * cw, y = top + j * ch;
		b.poly([[x + 2, y + 2], [x + cw - 2, y + 2], [x + cw - 2, y + ch - 2], [x + 2, y + ch - 2]], 0.42 + 0.08 * r());
		b.line(x + 2, y + 2, x + cw - 2, y + 2, 0.7); b.line(x + 2, y + 2, x + 2, y + ch - 2, 0.62);
		b.line(x + 2, y + ch - 2, x + cw - 2, y + ch - 2, 0.1); b.line(x + cw - 2, y + 2, x + cw - 2, y + ch - 2, 0.12);
		// card holder and knob
		b.poly([[x + cw / 2 - 10, y + 8], [x + cw / 2 + 10, y + 8], [x + cw / 2 + 10, y + 15], [x + cw / 2 - 10, y + 15]], 0.88);
		b.oval(x + cw / 2, y + ch * 0.62, 3, 3, (dx, dy) => (dx + dy < -0.4 ? 0.95 : 0.55));
		if (i === open[0] && j === open[1]) {
			// pulled out: dark inside, and in it an eye looking back
			b.poly([[x + 4, y + ch - 2], [x + cw - 4, y + ch - 2], [x + cw + 4, y + ch + 8], [x - 4, y + ch + 8]], 0.55);
			b.poly([[x + 4, y + 4], [x + cw - 4, y + 4], [x + cw - 4, y + ch - 3], [x + 4, y + ch - 3]], 0.03);
			b.oval(x + cw / 2, y + ch / 2, 10, 5, 0.95); b.oval(x + cw / 2 + 2, y + ch / 2, 4, 4, 0.15); b.put(x + cw / 2 + 3, y + ch / 2 - 1, 1);
		} else if (j === rows - 1 || (j === 0 && i < names.length - 2)) {
			const to = names[spots.length]; if (to) spots.push({ x, y, w: cw, h: ch, label: to, to });
		}
	}
	// the white rabbit on the cabinet top, stuffed, with sawdust and a watch
	const rx = W * 0.2, ry = top - 2;
	b.oval(rx, ry - 12, 10, 12, (dx, dy) => 0.95 - 0.2 * dx);
	b.oval(rx + 6, ry - 28, 7, 6, 0.95);
	b.oval(rx + 3, ry - 42, 2.5, 10, 0.9); b.oval(rx + 9, ry - 41, 2.5, 9, 0.85);
	b.put(rx + 9, ry - 29, 0.0); b.put(rx + 10, ry - 29, 0.0);
	b.oval(rx - 4, ry - 10, 4, 4, (dx, dy) => (Math.hypot(dx, dy) > 0.7 ? 0.3 : 0.85));
	for (let i = 0; i < 18; i++) b.put(rx - 10 + r() * 22, ry + r() * 3, 0.7);
	return spots;
}

export const THEMES: Theme[] = [
	{ id: 'onibaba', name: 'Onibaba', after: 'Kaneto Shindō, 1964', film: 'Onibaba|1964', ramp: GREYS, scene: onibaba },
	{ id: 'kuroneko', name: 'Kuroneko', after: 'Kaneto Shindō, 1968', film: 'Kuroneko|1968', ramp: GREYS, scene: kuroneko },
	{ id: 'tarr', name: 'Rain and fog', after: 'after Béla Tarr', film: 'Damnation|1988', ramp: GREYS, scene: tarr },
	{ id: 'svank', name: 'Cabinet', after: 'after Jan Švankmajer', film: 'Alice|1988', ramp: SEPIA, scene: svank }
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
	chosen = THEMES.find((t) => t.id === id) ?? null;
	return chosen;
}
/** The next theme along (tapping the credit under the still), remembered. */
export function nextTheme() {
	const now = reelTheme(), i = now ? THEMES.indexOf(now) : -1;
	chosen = THEMES[(i + 1) % THEMES.length];
	try { localStorage.setItem('reel-theme', chosen.id); } catch { /* not kept */ }
}
