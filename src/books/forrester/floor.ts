/**
 * floor.ts - Sylva's scenes, printed like the Reel's (a field of brightness, dithered, a little grain), in the
 * book's own lamplit inks. Each is drawn from the guide's data:
 *   floor   the woodland floor: far trunks in the mist, leaf litter and moss, and standing in it the fungi named
 *           (those in season on Quarry, the deadly on Beware, the doubtful on Dubia), each in its form and the
 *           colours its diagram is drawn in (forms.ts)
 *   wood    the trees of the guide in a row against the evening, each in its own habit: the spruce a spire,
 *           the pine a crown high on a bare stem, the birch slender and weeping, the broadleaves domed
 */
import { shade } from '../../core/pterm.ts';
import { Buf, rng, fbm, hash, type Scene } from '../scene.ts';
import { LOOKS, type Look } from './forms.ts';
import { I } from './art.ts';

// ramps in the book's own inks and their shades, dark to light
const MIST = [0, 1, shade(2, 1), shade(2, 2), 2, shade(3, 2), 3];
const EARTH = [0, 1, shade(15, 2), 15, 2, shade(3, 2), 3];
const MOSS = [0, shade(11, 2), 11, shade(13, 2), 13, 10];
const PALE = [0, 1, 2, shade(3, 2), 3, 4, 5];
const NIGHT = [0, shade(13, 0), shade(12, 1), shade(13, 1), shade(12, 2), shade(3, 1), shade(3, 2), 3];
const R = { mist: 0, earth: 1, moss: 2, pale: 3 };

/** The colours a fungus is drawn in, light to dark, as a ramp dark to light. */
const capRamp = (k: Look) => [0, k.top[2], k.top[1], k.top[0], ...(k.top[0] === I.white ? [] : [k.top[0]])];

/** One fungus standing at (x, base), `s` pixels tall at most, lit from the left. */
function fungus(b: Buf, k: Look, x: number, base: number, s: number, cap: number, r: () => number) {
	const tall = s * (k.tall ?? 1), stout = k.stout ?? 1;
	const lit = (dx: number, dy: number) => Math.max(0.12, Math.min(1, 0.62 - 0.38 * dx - 0.3 * dy));
	const log = () => { b.ink = R.earth; b.poly([[x - s * 0.7, base], [x - s * 0.65, base - s * 0.35], [x + s * 0.65, base - s * 0.4], [x + s * 0.7, base]], (px, py) => 0.32 + 0.12 * Math.sin(py * 1.3) - 0.1 * ((px - x) / s)); };
	if (k.form === 'cap' || k.form === 'brain') {
		const sw = Math.max(1, s * 0.07 * stout), top = base - tall * 0.6;
		b.ink = R.pale;
		b.poly([[x - sw, base], [x - sw * 0.8, top], [x + sw * 0.8, top], [x + sw, base]], (px) => 0.75 - 0.5 * ((px - x) / (sw * 2) + 0.5) ** 2);
		if (k.bulb || k.sack) b.oval(x, base - sw * 0.6, sw * 1.7, sw * 1.1, (dx) => 0.7 - 0.3 * dx);
		if (k.ring) b.line(x - sw * 1.4, top + tall * 0.12, x + sw * 1.4, top + tall * 0.14, 0.85, 1);
		b.ink = cap;
		const rw = s * 0.32 * Math.min(1.4, 0.8 + stout * 0.25), shape = k.form === 'brain' ? 'brain' : k.cap ?? 'dome';
		if (shape === 'dome') b.oval(x, top, rw, rw * 0.62, (dx, dy) => (dy > 0.15 ? -1 : lit(dx, dy)));
		else if (shape === 'flat') b.oval(x, top, rw * 1.25, rw * 0.3, (dx, dy) => (dy > 0.3 ? -1 : lit(dx, dy)));
		else if (shape === 'funnel') b.poly([[x - rw, top - rw * 0.35], [x + rw, top - rw * 0.35], [x + sw, top + rw * 0.2], [x - sw, top + rw * 0.2]], (px, py) => lit((px - x) / rw, (py - top) / rw));
		else if (shape === 'cone') b.poly([[x, top - rw * 0.9], [x + rw * 0.55, top + 1], [x - rw * 0.55, top + 1]], (px) => lit((px - x) / rw, 0));
		else if (shape === 'tall') b.oval(x, top - rw * 0.3, rw * 0.5, rw * 1.1, (dx, dy) => lit(dx, dy) * (dy > 0.7 ? 0.5 : 1));
		else if (shape === 'brain') b.oval(x, top - rw * 0.1, rw * 0.7, rw * 0.6, (dx, dy) => lit(dx, dy) * (0.7 + 0.3 * Math.sin((dx * 9 + dy * 7) * 1.7)));
		else b.oval(x, top, rw * 0.75, rw * 0.8, (dx, dy) => (dy > 0.25 ? -1 : lit(dx, dy)));
		// a negative value is left as it was (the oval's lower part, where the gills are hid)
		for (let py = Math.floor(top - rw * 1.4); py < top + rw; py++) for (let px = Math.floor(x - rw * 1.4); px < x + rw * 1.4; px++) if (b.at(px, py) < 0) b.put(px, py, 0.1);
		if (k.flecks !== undefined || k.scales !== undefined) {
			b.ink = k.flecks !== undefined ? R.pale : cap;
			for (let i = 0; i < rw * 1.2; i++) { const a = r() * Math.PI, d = r() * 0.85; b.put(x + Math.cos(a) * rw * d, top - Math.sin(a) * rw * 0.55 * d, k.flecks !== undefined ? 0.95 : 0.15); }
		}
		return;
	}
	if (k.form === 'ball') { b.ink = cap; b.oval(x, base - s * 0.22, s * 0.3, s * 0.24, (dx, dy) => lit(dx, dy)); return; }
	log();
	b.ink = cap;
	if (k.form === 'bracket' || k.form === 'fan') for (let i = 0; i < 3; i++) b.oval(x - s * 0.2 + i * s * 0.12, base - s * 0.4 - i * s * 0.12, s * (0.32 - i * 0.06), s * 0.1, (dx, dy) => (dy > 0.3 ? 0.2 : lit(dx, dy)));
	else if (k.form === 'ear') for (let i = 0; i < 3; i++) b.oval(x - s * 0.3 + i * s * 0.28, base - s * 0.45, s * 0.1, s * 0.13, (dx, dy) => lit(dx, dy) * (Math.hypot(dx, dy) < 0.4 ? 0.5 : 1));
	else if (k.form === 'frond') for (let i = 0; i < 9; i++) b.oval(x - s * 0.3 + (i % 3) * s * 0.25, base - s * 0.45 - Math.floor(i / 3) * s * 0.1, s * 0.13, s * 0.06, (dx, dy) => lit(dx, dy));
	else for (let i = 0; i < 14; i++) b.line(x - s * 0.2 + i * s * 0.03, base - s * 0.5, x - s * 0.2 + i * s * 0.03, base - s * 0.25 - (i % 3) * 2, 0.85, 1);
}

/** The floor of a wood, `ids` standing in it; at night (the doubtful) or by lamplight. */
export function floor(ids: string[], night = false): Scene {
	const looks = ids.map((id) => LOOKS[id]).filter(Boolean);
	return {
		ramps: [night ? NIGHT : MIST, EARTH, MOSS, PALE, ...looks.map(capRamp)],
		paint(b, seed) {
			const r = rng(seed), W = b.w, H = b.h, ground = Math.round(H * 0.66);
			// the wood behind: mist brightest low and in the middle, darker up into the canopy
			b.ink = R.mist;
			b.fill((x, y) => 0.12 + 0.45 * (y / ground) ** 1.6 * (1 - 0.4 * Math.abs(x / W - 0.5)) + 0.08 * (fbm(x / 30, y / 20, seed) - 0.5));
			// far trunks, fainter the further they stand
			for (const [n, far] of [[W / 22, 0.75], [W / 40, 0.45], [W / 80, 0.15]] as const) for (let i = 0; i < n; i++) {
				const x = r() * W, wd = 2 + (1 - far) * 6 + r() * 3, tone = 0.42 * far + 0.04;
				for (let y = 0; y < ground + 2; y++) for (let k = 0; k < wd; k++) b.put(x + k + Math.sin(y / 23 + x) * 0.6, y, tone + (k < wd * 0.3 ? 0.08 * (1 - far) : 0), 0.9);
			}
			// the floor: litter in browns, moss in patches, lighter where the light reaches
			for (let y = ground; y < H; y++) for (let x = 0; x < W; x++) {
				const m = fbm(x / 18, y / 6, seed + 4), leaf = hash(x >> 1, y, seed) > 0.7 ? 0.1 : 0;
				b.ink = m > 0.55 ? R.moss : R.earth;
				b.put(x, y, 0.25 + 0.25 * m + leaf - 0.15 * ((y - ground) / (H - ground)));
			}
			// the fungi, spread along the floor, nearest the largest
			looks.forEach((k, i) => {
				const x = ((i + 0.5) / looks.length) * W + (r() - 0.5) * (W / looks.length) * 0.4, base = ground + 3 + r() * (H - ground - 6);
				fungus(b, k, x, base, Math.min(H * 0.55, W / looks.length * 0.8) * (0.8 + 0.3 * ((base - ground) / (H - ground))), 4 + i, r);
			});
			// grass and fern tips in front
			b.ink = R.moss;
			for (let i = 0; i < W / 4; i++) { const x = r() * W, h = 3 + r() * H * 0.12; b.line(x, H, x + (r() - 0.5) * 4, H - h, 0.3 + r() * 0.4, 1, 0.8); }
		}
	};
}

/** Each tree of the guide in its habit, along a ridge against the evening. */
export function wood(ids: string[]): Scene {
	return {
		ramps: [MIST, EARTH, MOSS, PALE],
		paint(b, seed) {
			const r = rng(seed), W = b.w, H = b.h, ground = H - 4;
			b.ink = R.mist;
			b.fill((x, y) => 0.75 - 0.55 * (y / H) ** 0.8 + 0.06 * (fbm(x / 40, y / 10, seed) - 0.5));
			const list = ids.length ? ids : ['english-oak'];
			list.forEach((id, i) => {
				const x = ((i + 0.5) / list.length) * W, room = W / list.length, tall = H * (0.62 + r() * 0.3);
				const crown = (cx: number, cy: number, rx: number, ry: number) => { b.ink = R.moss; b.oval(cx, cy, rx, ry, (dx, dy) => 0.2 + 0.35 * Math.max(0, -dx * 0.6 - dy * 0.5) + 0.12 * (fbm((cx + dx * rx) / 4, (cy + dy * ry) / 4, seed) - 0.5)); };
				const trunk = (top: number, wd: number, pale = false) => { b.ink = pale ? R.pale : R.earth; b.poly([[x - wd, ground], [x - wd * 0.5, top], [x + wd * 0.5, top], [x + wd, ground]], (px, py) => (pale ? (hash(px, py >> 1, seed) > 0.8 ? 0.15 : 0.85) : 0.22)); };
				if (/spruce|larch/.test(id)) {
					trunk(ground - tall, 1.5);
					b.ink = R.moss;
					const tiers = 6;
					for (let t = 0; t < tiers; t++) { const ty = ground - tall + (t / tiers) * tall * 0.95, wd = room * 0.08 + (t / tiers) * room * 0.32; b.poly([[x, ty - 2], [x + wd, ty + tall / tiers + 2], [x - wd, ty + tall / tiers + 2]], (px) => (id.includes('larch') ? 0.55 : 0.32) - 0.15 * ((px - x) / wd)); }
				} else if (/pine/.test(id)) {
					trunk(ground - tall * 0.8, 2);
					crown(x + room * 0.05, ground - tall * 0.85, room * 0.35, tall * 0.14);
				} else if (/birch/.test(id)) {
					trunk(ground - tall, 1.5, true);
					crown(x, ground - tall * 0.7, room * 0.2, tall * 0.3);
					b.ink = R.moss;
					for (let k = 0; k < 8; k++) { const sx = x + (r() - 0.5) * room * 0.4, sy = ground - tall * (0.5 + r() * 0.4); b.line(sx, sy, sx + (r() - 0.5) * 3, sy + tall * 0.25, 0.3, 1, 0.7); }
				} else if (/elder|hazel|willow/.test(id)) {
					for (let k = -1; k <= 1; k++) { b.ink = R.earth; b.line(x + k * 2, ground, x + k * room * 0.12, ground - tall * 0.5, 0.2, 1); }
					crown(x, ground - tall * 0.5, room * 0.34, tall * 0.26);
				} else {
					const wide = /oak|chestnut|lime|sycamore/.test(id) ? 0.42 : 0.36;
					trunk(ground - tall * 0.45, /oak|chestnut/.test(id) ? 3 : 2);
					crown(x, ground - tall * 0.66, room * wide, tall * 0.34);
				}
			});
			b.ink = R.earth;
			for (let y = ground; y < H; y++) for (let x = 0; x < W; x++) b.put(x, y, 0.18 + 0.1 * hash(x, y, seed));
		}
	};
}
