/**
 * forms.ts - close-look drawings: one fungus's form, or one tree's leaf, as large as the page allows.
 * Each shows the parts to check, in roughly their colours. They are diagrams of a form, not likenesses:
 * nothing is to be named by holding a find against them.
 */
import type { Easel } from '../../core/sheet.ts';
import { Plate } from '../../core/tiles.ts';
import { I, shape, limb, noise } from './art.ts';

type Inks = [light: number, mid: number, dark: number];
export interface Look {
	form: 'cap' | 'bracket' | 'fan' | 'ball' | 'ear' | 'frond' | 'mane' | 'brain';
	top: Inks;
	cap?: 'dome' | 'egg' | 'flat' | 'funnel' | 'cone' | 'bell' | 'tall';
	under?: 'gills' | 'pores' | 'spines' | 'ridges';
	gill?: number;
	stem?: number;
	ring?: boolean;
	sack?: boolean;
	bulb?: boolean;
	snake?: boolean;
	net?: number;
	flecks?: number;
	scales?: number;
	drip?: boolean;
	/** how thick the stem is, 1 being usual */
	stout?: number;
	/** how tall it stands, 1 being usual */
	tall?: number;
}

const WHITE: Inks = [I.white, I.cream, I.buff];
const PALE: Inks = [I.cream, I.buff, I.tan];
const OLIVE: Inks = [I.leafLight, I.leaf, I.leafDark];
const TAWNY: Inks = [I.glint, I.orange, I.brown];
const BROWN: Inks = [I.tan, I.brown, I.shadow];
const HONEY: Inks = [I.gold, I.goldDark, I.brown];
const PINKISH: Inks = [I.buff, I.tan, I.brown];
const YOLK: Inks = [I.cream, I.gold, I.goldDark];
const RED: Inks = [I.scarlet, I.deepRed, I.shadow];

export const LOOKS: Record<string, Look> = {
	'death-cap': { form: 'cap', cap: 'dome', top: OLIVE, gill: I.cream, stem: I.cream, ring: true, sack: true, bulb: true, snake: true },
	'destroying-angel': { form: 'cap', cap: 'bell', top: WHITE, gill: I.white, stem: I.white, ring: true, sack: true, bulb: true },
	'deadly-webcap': { form: 'cap', cap: 'dome', top: TAWNY, gill: I.orange, stem: I.tan, snake: true, scales: I.brown },
	'funeral-bell': { form: 'cap', cap: 'bell', top: HONEY, gill: I.tan, stem: I.tan, ring: true, stout: 0.5 },
	'deadly-dapperling': { form: 'cap', cap: 'dome', top: PINKISH, gill: I.cream, stem: I.buff, scales: I.brown, stout: 0.7, tall: 0.8 },
	'fools-funnel': { form: 'cap', cap: 'funnel', top: WHITE, gill: I.cream, stem: I.cream, tall: 0.7 },
	'brown-rollrim': { form: 'cap', cap: 'funnel', top: HONEY, gill: I.tan, stem: I.buff, tall: 0.8 },
	'panther-cap': { form: 'cap', cap: 'dome', top: BROWN, gill: I.white, stem: I.white, ring: true, bulb: true, flecks: I.white },
	'angels-wings': { form: 'fan', top: WHITE, gill: I.cream },
	'fools-conecap': { form: 'cap', cap: 'cone', top: HONEY, gill: I.brown, stem: I.tan, ring: true, stout: 0.45 },
	'fools-webcap': { form: 'cap', cap: 'dome', top: TAWNY, gill: I.gold, stem: I.buff },
	'deadly-fibrecap': { form: 'cap', cap: 'bell', top: PALE, gill: I.tan, stem: I.white, stout: 1.3 },
	'fatal-dapperling': { form: 'cap', cap: 'dome', top: PINKISH, gill: I.cream, stem: I.cream, ring: true, bulb: true, scales: I.brown, stout: 0.6, tall: 0.75 },
	'false-morel': { form: 'brain', top: [I.orange, I.deepRed, I.shadow], stem: I.cream },
	'yellow-stainer': { form: 'cap', cap: 'dome', top: WHITE, gill: I.tan, stem: I.cream, ring: true, bulb: true },
	'jack-o-lantern': { form: 'cap', cap: 'funnel', top: TAWNY, gill: I.orange, stem: I.orange },
	'devils-bolete': { form: 'cap', cap: 'dome', top: PALE, under: 'pores', gill: I.scarlet, stem: I.buff, net: I.deepRed, stout: 2.2, tall: 0.7 },
	'false-chanterelle': { form: 'cap', cap: 'funnel', top: TAWNY, gill: I.orange, stem: I.orange, stout: 0.7 },
	'common-inkcap': { form: 'cap', cap: 'bell', top: [I.buff, I.tan, I.shadow], gill: I.shadow, stem: I.cream, drip: true },
	'shaggy-parasol': { form: 'cap', cap: 'flat', top: PINKISH, gill: I.cream, stem: I.buff, ring: true, bulb: true, scales: I.brown },
	'common-earthball': { form: 'ball', top: [I.gold, I.goldDark, I.brown], scales: I.brown },
	'bitter-bolete': { form: 'cap', cap: 'dome', top: BROWN, under: 'pores', gill: I.buff, stem: I.tan, net: I.brown, stout: 1.9, tall: 0.8 },
	cep: { form: 'cap', cap: 'dome', top: BROWN, under: 'pores', gill: I.buff, stem: I.cream, net: I.white, stout: 2.2, tall: 0.8 },
	chanterelle: { form: 'cap', cap: 'funnel', top: YOLK, under: 'ridges', gill: I.gold, stem: I.gold, stout: 1.3, tall: 0.75 },
	hedgehog: { form: 'cap', cap: 'flat', top: PALE, under: 'spines', gill: I.cream, stem: I.white, stout: 1.6, tall: 0.75 },
	'chicken-of-the-woods': { form: 'bracket', top: [I.gold, I.orange, I.brown], gill: I.cream },
	'giant-puffball': { form: 'ball', top: WHITE },
	oyster: { form: 'fan', top: [I.buff, I.tan, I.brown], gill: I.cream },
	'shaggy-inkcap': { form: 'cap', cap: 'tall', top: WHITE, gill: I.shadow, stem: I.white, ring: true, scales: I.tan, drip: true, tall: 1.2 },
	'field-mushroom': { form: 'cap', cap: 'dome', top: WHITE, gill: I.glint, stem: I.cream, ring: true, stout: 1.2, tall: 0.65 },
	parasol: { form: 'cap', cap: 'flat', top: PINKISH, gill: I.cream, stem: I.buff, ring: true, bulb: true, snake: true, scales: I.brown, tall: 1.35, stout: 0.8 },
	'jelly-ear': { form: 'ear', top: [I.tan, I.deepRed, I.shadow] },
	beefsteak: { form: 'bracket', top: RED, gill: I.buff },
	'hen-of-the-woods': { form: 'frond', top: [I.buff, I.tan, I.brown], gill: I.cream },
	'lions-mane': { form: 'mane', top: WHITE },
	'fly-agaric': { form: 'cap', cap: 'dome', top: RED, gill: I.white, stem: I.white, ring: true, bulb: true, flecks: I.white, stout: 1.1 },
	blusher: { form: 'cap', cap: 'dome', top: PINKISH, gill: I.white, stem: I.buff, ring: true, bulb: true, flecks: I.buff },
	'liberty-cap': { form: 'cap', cap: 'cone', top: HONEY, gill: I.brown, stem: I.buff, stout: 0.35, tall: 0.9 }
};

/** Where each named part is, in art pixels, so the page can point to it. */
export type Parts = Record<string, [number, number]>;

const shaded = (top: Inks, lx: number, ly: number, x: number, y: number) => {
	const light = -lx * 0.6 - ly * 0.9;
	if (light > 0.75) return (x + y) % 2 === 0 || light > 0.95 ? top[0] : top[1];
	if (light < 0.1) return (x + y) % 2 === 0 || light < -0.2 ? top[2] : top[1];
	return top[1];
};
const dots = (n: number, f: (i: number, a: number, b: number) => void) => { for (let i = 0; i < n; i++) f(i, noise(i, 7), noise(i, 131)); };
const blob = (p: Easel, x: number, y: number, r: number, ink: number, below = ink) => {
	for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j * 1.4 <= r * r) p.set(x + i, y + j, j > 0 ? below : ink);
};

/** A cap on a stem, standing on `foot`, its cap `R` pixels from middle to rim. */
function capped(p: Easel, x: number, foot: number, R: number, H: number, k: Look): Parts {
	const stem = k.stem ?? I.cream, gill = k.gill ?? I.cream, under = k.under ?? 'gills', shape_ = k.cap ?? 'dome';
	const sw = Math.max(4, Math.round(R * 0.17 * (k.stout ?? 1)));
	const rim = foot - H;
	const half = shape_ === 'tall' || shape_ === 'cone' ? R * 0.52 : R;
	const high = { dome: 0.62, egg: 0.95, flat: 0.3, funnel: 0.14, cone: 0.8, bell: 0.82, tall: 1.25 }[shape_] * R;
	const deep = shape_ === 'funnel' ? R * 0.55 : half * 0.24;

	// ground
	for (let i = -R; i <= R; i++) { p.set(x + i, foot + 1, I.brown); if (noise(i, 3) > 0.7) p.set(x + i, foot + 3 + noise(i, 4) * 4, I.tan); }

	const top = shape_ === 'funnel' ? rim + deep : rim + 2;
	const wide = (j: number) => {
		const t = (j - top) / Math.max(1, foot - top);
		return sw * (k.under === 'pores' ? 0.75 + 0.55 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.7) : 0.85 + 0.2 * t);
	};
	shape(p, x - sw * 2, top, x + sw * 2, foot, (i, j) => j >= rim && j <= foot && Math.abs(i - x) <= wide(j), (i, j) => {
		const t = (j - rim) / H;
		if (k.net !== undefined && t < 0.65 && ((i - x + j) % 8 === 0 || (((i - x - j) % 8) + 8) % 8 === 0)) return k.net;
		if (k.snake && t > 0.2 && (((j + Math.abs(((i - x + 400) % 10) - 5)) % 11) + 11) % 11 < 2) return I.tan;
		return i - x > wide(j) * 0.4 ? (stem === I.white || stem === I.cream ? I.buff : I.brown) : stem;
	});
	if (k.bulb) shape(p, x - sw * 1.9, foot - sw * 2.2, x + sw * 1.9, foot, (i, j) => ((i - x) / (sw * 1.8)) ** 2 + ((j - (foot - sw)) / (sw * 1.1)) ** 2 <= 1, (i) => (i > x + sw * 0.7 ? I.buff : stem));
	if (k.sack) {
		const mouth = foot - sw * 2.3;
		const edge = (i: number) => mouth + Math.abs(((i - x + 400) % 14) - 7) * 1.4 - Math.abs(i - x) * 0.12;
		shape(p, x - sw * 2.4, mouth - 12, x + sw * 2.4, foot, (i, j) => j >= edge(i) && j <= foot && Math.abs(i - x) <= sw * (1.5 + 0.75 * Math.sin(Math.PI * Math.min(1, (j - mouth) / (foot - mouth)))), (i) => (i > x + sw ? I.buff : I.white));
	}

	// under the cap
	const lower = (i: number, j: number) => {
		const u = (i - x) / (half * 0.94);
		if (Math.abs(u) > 1 || j < rim) return false;
		if (shape_ === 'funnel') return j <= rim + deep * (1 - Math.abs(u) ** 0.6) + (1 - Math.abs(u)) * 8 + 2;
		return j <= rim + deep * Math.sqrt(1 - u * u);
	};
	shape(p, x - half, rim, x + half, rim + deep + 10, lower, (i, j) => {
		const away = j - (rim - half * 0.2), a = Math.atan2(i - x, Math.max(1, away));
		if (under === 'pores') return i % 4 === 0 && j % 4 === 0 ? I.brown : gill;
		const run = under === 'ridges' ? Math.round((i - x) / (7 - Math.min(3, (j - rim) / 12)) + 0.35 * Math.sin(j / 7 + i / 19)) : Math.round(a * 26);
		const line = under === 'ridges' ? ((((i - x) + 3 * Math.sin(j / 9 + (i - x) / 23)) % 7) + 7) % 7 < 1.6 : run % 2 === 0;
		return line ? (gill === I.shadow ? I.brown : gill === I.cream || gill === I.white ? I.tan : I.brown) : gill;
	});
	if (under === 'spines') dots(Math.round(half * 1.4), (n, a, b) => {
		const i = x - half * 0.9 + (n / (half * 1.4)) * half * 1.8, from = rim + deep * Math.sqrt(Math.max(0, 1 - ((i - x) / half) ** 2)) * (0.4 + 0.6 * a);
		for (let s = 0; s < 6 + b * 8; s++) p.set(i, from + s, s > 5 ? I.tan : I.cream);
	});

	if (k.ring) {
		const at = rim + H * 0.32;
		shape(p, x - sw * 2.6, at, x + sw * 2.6, at + sw * 2.2, (i, j) => {
			const t = j - at;
			return t >= 0 && t <= sw * 1.5 + ((i - x + 400) % 6 < 3 ? 3 : 0) - Math.abs(i - x) * 0.2 && Math.abs(i - x) <= wide(at) + 1 + Math.min(t, sw) * 0.9;
		}, (i) => (i > x + sw * 0.6 || (i - x + 400) % 5 === 0 ? I.buff : I.white));
	}

	// the cap itself
	const inside = (i: number, j: number) => {
		const u = (i - x) / half, a = Math.abs(u);
		if (a > 1 || j > rim + 1) return false;
		if (shape_ === 'funnel') return j >= rim - high - 6 * Math.sin(u * 9) * a + (1 - a * a) * high * 1.1;
		if (shape_ === 'cone') return j >= rim - high * (1 - a ** 1.25);
		if (shape_ === 'bell') return j >= rim - high * (1 - a ** 2.2) ** 0.9;
		if (shape_ === 'tall') return j >= rim - high * (1 - a ** 4) ** 0.55;
		return u * u + ((j - rim) / high) ** 2 <= 1;
	};
	shape(p, x - half, rim - high - 8, x + half, rim + 2, inside, (i, j) => shaded(k.top, (i - x) / half, (j - rim) / Math.max(high, half * 0.5), i, j));
	if (k.flecks !== undefined) dots(34, (n, a, b) => {
		const i = x + (a * 2 - 1) * half * 0.88, j = rim - b * high * 0.9 - 3;
		if (inside(i, j) && inside(i + 4, j) && inside(i - 4, j)) blob(p, i, j, 1.5 + (n % 4) * 0.7, k.flecks!, I.buff);
	});
	if (k.scales !== undefined) for (let ring = 0; ring < 4; ring++) dots(7 + ring * 5, (n, a) => {
		const u = (n / (6 + ring * 5)) * 2 - 1 + (a - 0.5) * 0.1;
		const i = x + u * half * (0.25 + ring * 0.2), j = rim - high * (0.82 - ring * 0.21) * (1 - Math.abs(u) * 0.3);
		if (!inside(i, j) || !inside(i, j - 2)) return;
		for (let s = -3; s <= 3; s++) p.set(i + s, j + (Math.abs(s) > 1 ? 1 : 0), k.scales!);
		p.set(i - 1, j + 1, k.scales!); p.set(i, j + 2, k.scales!);
	});
	if (k.drip) dots(16, (n, a, b) => {
		const i = x - half * 0.92 + (n / 15) * half * 1.84, from = rim - 6;
		for (let s = 0; s < 8 + a * 18; s++) p.set(i + Math.sin(s / 5) * b, from + s, I.shadow);
		blob(p, i, from + 9 + a * 18, 2.2, I.shadow);
	});

	const low = rim - high * 0.55;
	return {
		cap: [x + half * 0.45, Math.min(low, rim - 8)],
		gills: [x + half * 0.55, rim + deep * 0.5],
		underside: [x + half * 0.55, rim + deep * 0.5],
		stem: [x + sw, rim + H * 0.62],
		flesh: [x + sw, rim + H * 0.5],
		base: [x + sw * 1.6, foot - sw]
	};
}

/** The bark of the trunk or branch a wood-grower comes out of. */
function trunk(p: Easel, left: number, top: number, w: number, h: number) {
	for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
		const furrow = Math.abs((((i + 2.4 * Math.sin(j / 11 + Math.floor(i / 7))) % 7) + 7) % 7 - 3) < 0.9;
		p.set(left + i, top + j, i >= w - 2 ? I.shadow : furrow ? I.shadow : i < 4 ? I.tan : I.brown);
	}
}

/** One shelf or fan growing rightwards from (x, y). */
function fan(p: Easel, x: number, y: number, r: number, k: Look, gills: boolean) {
	const lip = Math.max(6, r * (gills ? 0.34 : 0.16));
	shape(p, x, y, x + r, y + lip + 4, (i, j) => i >= x && j >= y && ((i - x) / r) ** 2 + ((j - y) / lip) ** 2 <= 1, (i, j) => {
		const a = Math.atan2(j - y + 4, i - x + 8);
		return gills ? (Math.round(a * 34) % 2 === 0 ? I.tan : k.gill ?? I.cream) : i % 4 === 0 && j % 4 === 0 ? I.brown : k.gill ?? I.cream;
	});
	shape(p, x, y - r * 0.46, x + r + 4, y + 1, (i, j) => {
		const u = (i - x) / r;
		return u >= 0 && j <= y && j >= y - r * 0.44 * Math.sqrt(Math.max(0, 1 - u * u)) - 3 * Math.sin(u * 11) * u;
	}, (i, j) => {
		const band = Math.floor(Math.hypot((i - x) / r, (j - y) / (r * 0.44)) * 5);
		if (band >= 4) return k.top[0];
		return band === 1 || band === 3 ? k.top[(i + j) % 2 ? 1 : 2] : k.top[1];
	});
}

export function fungus(p: Easel, left: number, top: number, w: number, h: number, id: string): Parts {
	const k = LOOKS[id] ?? { form: 'cap', top: PALE };
	const x = left + Math.floor(w / 2), foot = top + h - 10;
	const size = Math.min(w * 0.4, (h - 24) * 0.46, 120);
	if (k.form === 'cap') {
		const R = Math.round(size * (k.cap === 'funnel' ? 0.9 : 1));
		const H = Math.round(Math.min(h - 24 - R * (k.cap === 'tall' ? 1.25 : k.cap === 'bell' || k.cap === 'cone' ? 0.85 : 0.65), R * 1.35 * (k.tall ?? 1)));
		return capped(p, x, foot, R, H, k);
	}
	const mid = top + Math.floor(h / 2), R = Math.round(Math.min(w * 0.42, h * 0.36, 130));
	if (k.form === 'bracket' || k.form === 'fan') {
		const bole = left + Math.round(w * 0.08);
		trunk(p, bole, top + 2, Math.round(w * 0.16), h - 4);
		const from = bole + Math.round(w * 0.16) - 3, reach = Math.min(w * 0.68, R * 1.7);
		const gills = k.form === 'fan';
		for (const [dy, s, dx] of [[-R * 0.7, 0.68, 0], [0, 1, 0], [R * 0.68, 0.8, 4]]) fan(p, from + dx, mid + dy, reach * s, k, gills);
		return { cap: [from + reach * 0.6, mid - R * 0.22], gills: [from + reach * 0.5, mid + 8], underside: [from + reach * 0.5, mid + 8], stem: [from + 6, mid], body: [from + reach * 0.6, mid - R * 0.22] };
	}
	if (k.form === 'ball') {
		const r = Math.min(R, (h - 30) / 2), cy = foot - r * 0.86;
		for (let i = -r * 1.2; i <= r * 1.2; i++) { p.set(x + i, foot + 1, I.brown); for (let b = 0; b < noise(i, 5) * 8; b++) if (Math.abs(i) > r * 0.7) p.set(x + i, foot - b, I.leaf); }
		shape(p, x - r, cy - r, x + r, foot, (i, j) => j <= foot && ((i - x) / r) ** 2 + ((j - cy) / (r * 0.9)) ** 2 <= 1, (i, j) => shaded(k.top, (i - x) / r, (j - cy) / r, i, j));
		if (k.scales !== undefined) for (let j = -r; j < r; j += 9) for (let i = -r; i < r; i += 9) {
			const a = i + noise(i, j) * 6, b = j + noise(j, i) * 6;
			if ((a / r) ** 2 + (b / (r * 0.9)) ** 2 < 0.78) { for (let s = 0; s < 4; s++) { p.set(x + a + s, cy + b, k.scales); p.set(x + a, cy + b + s, k.scales); } }
		}
		return { body: [x + r * 0.5, cy - r * 0.3], inside: [x, cy], cap: [x + r * 0.5, cy - r * 0.3] };
	}
	if (k.form === 'ear') {
		limb(p, left + 6, mid + R * 0.5, left + w - 6, mid - R * 0.2, 18, 12, I.brown, I.tan, I.shadow);
		for (const [dx, dy, s] of [[-R * 0.55, R * 0.42, 0.55], [R * 0.05, R * 0.16, 0.75], [R * 0.7, -R * 0.02, 0.45]]) {
			const cx = x + dx, cy = mid + dy, r = R * s * 0.7;
			const out = (i: number, j: number) => ((i - cx) / r) ** 2 + ((j - cy) / (r * 0.8)) ** 2 <= 1 && !((i - cx) ** 2 + (j - (cy - r)) ** 2 < r * r * 0.18);
			shape(p, cx - r, cy - r, cx + r, cy + r, out, (i, j) => {
				const u = (i - cx) / r, v = (j - cy) / (r * 0.8), ridge = Math.abs((u * u + v * v) - 0.35 - 0.12 * Math.sin(Math.atan2(v, u) * 3)) < 0.05;
				return ridge ? k.top[0] : shaded(k.top, u, v, i, j);
			});
		}
		return { body: [x + R * 0.4, mid + R * 0.1], cap: [x + R * 0.4, mid + R * 0.1] };
	}
	if (k.form === 'frond') {
		limb(p, x, foot, x, foot - R * 0.7, R * 0.45, R * 0.3, I.buff, I.cream, I.tan);
		const rows = 5;
		for (let row = 0; row < rows; row++) for (let n = 0; n <= row + 1; n++) {
			const u = (n / (row + 1)) * 2 - 1;
			const cx = x + u * R * (0.35 + row * 0.17) + (noise(row, n) - 0.5) * 12, cy = foot - R * 1.45 + row * R * 0.27 + u * u * 10;
			const r = R * 0.3 + noise(n, row) * 8;
			shape(p, cx - r, cy - r, cx + r, cy + r, (i, j) => j <= cy + r * 0.35 + 3 * Math.sin((i - cx) / 5) && ((i - cx) / r) ** 2 + ((j - (cy + r * 0.2)) / (r * 0.75)) ** 2 <= 1, (i, j) => shaded(k.top, (i - cx) / r, (j - cy) / (r * 0.7), i, j));
		}
		return { body: [x + R * 0.6, foot - R * 1.1], underside: [x + R * 0.7, foot - R * 0.45], cap: [x + R * 0.6, foot - R * 1.1] };
	}
	if (k.form === 'mane') {
		const bole = left + Math.round(w * 0.1);
		trunk(p, bole, top + 2, Math.round(w * 0.18), h - 4);
		const cx = x + R * 0.1, cy = mid - R * 0.35;
		for (let n = 0; n < R * 3; n++) {
			const i = cx - R * 0.75 + noise(n, 1) * R * 1.5, from = cy + noise(n, 2) * R * 0.35 - Math.sqrt(Math.max(0, 1 - ((i - cx) / (R * 0.76)) ** 2)) * R * 0.25;
			const len = R * (0.4 + noise(n, 3) * 0.55) * Math.sqrt(Math.max(0.15, 1 - ((i - cx) / (R * 0.8)) ** 2));
			const ink = n % 3 === 0 ? I.buff : n % 7 === 0 ? I.white : I.cream;
			for (let s = 0; s < len; s++) p.set(i + Math.sin(s / 14 + n) * 1.5, from + s, s > len - 3 ? I.tan : ink);
		}
		shape(p, cx - R * 0.75, cy - R * 0.5, cx + R * 0.75, cy + R * 0.1, (i, j) => ((i - cx) / (R * 0.74)) ** 2 + ((j - cy) / (R * 0.42)) ** 2 <= 1 && j <= cy + R * 0.1 + 4 * Math.sin(i / 6), (i, j) => shaded(k.top, (i - cx) / R, (j - cy) / (R * 0.4), i, j), I.tan);
		return { body: [cx + R * 0.45, mid], cap: [cx + R * 0.45, mid] };
	}
	// a folded head on a short stem
	const r = Math.round(R * 0.8), cy = foot - r * 1.35;
	limb(p, x, foot, x, cy + r * 0.4, r * 0.7, r * 0.55, k.stem ?? I.cream, I.white, I.buff);
	shape(p, x - r, cy - r, x + r, cy + r, (i, j) => ((i - x) / r) ** 2 + ((j - cy) / (r * 0.85)) ** 2 <= 1 + 0.1 * Math.sin(Math.atan2(j - cy, i - x) * 9), (i, j) => {
		const a = (i - x) + 7 * Math.sin((j - cy) / 8) + 4 * Math.sin((i + j) / 11), b = (j - cy) + 7 * Math.sin((i - x) / 9);
		const fold = Math.min(Math.abs((((a % 17) + 17) % 17) - 8), Math.abs((((b % 21) + 21) % 21) - 10));
		return fold < 1.6 ? k.top[2] : fold < 3.4 ? k.top[0] : k.top[1];
	});
	for (let i = -r; i <= r; i++) p.set(x + i, foot + 1, I.brown);
	return { cap: [x + r * 0.6, cy - r * 0.3], stem: [x + r * 0.3, foot - r * 0.35] };
}

// ---- leaves

type Blade = { long: number; half: (t: number) => number; veins: number };
const oval = (t: number) => Math.sin(Math.PI * Math.min(1, t)) ** 0.8;
const teeth = (t: number, n: number, depth: number) => 1 - depth * ((t * n) % 1);

const BLADES: Record<string, Blade> = {
	'english-oak': { long: 1, veins: 5, half: (t) => 0.34 * Math.sin(Math.PI * Math.min(1, t ** 1.35)) ** 0.55 * (1 - 0.38 * Math.max(0, Math.sin(t * Math.PI * 9.4 - 1)) ** 0.7) },
	'silver-birch': { long: 0.8, veins: 6, half: (t) => 0.4 * (t < 0.22 ? (t / 0.22) ** 0.5 : ((1 - t) / 0.78) ** 1.1) * teeth(t, 17, 0.12) },
	'common-beech': { long: 0.9, veins: 7, half: (t) => 0.31 * oval(t) * (1 + 0.04 * Math.sin(t * 44)) },
	hornbeam: { long: 0.8, veins: 12, half: (t) => 0.27 * oval(t) * teeth(t, 30, 0.1) },
	'sweet-chestnut': { long: 1.08, veins: 15, half: (t) => 0.17 * oval(t) * teeth(t, 14, 0.24) },
	hazel: { long: 0.85, veins: 7, half: (t) => 0.45 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)) ** 0.6 * (t > 0.9 ? (1 - t) * 9 : 1) * teeth(t, 11, 0.1) * teeth(t, 33, 0.07) },
	'goat-willow': { long: 0.85, veins: 7, half: (t) => 0.32 * oval(t) },
	alder: { long: 0.8, veins: 6, half: (t) => 0.4 * Math.sin(Math.PI * Math.min(1, t ** 1.5 * 0.86)) ** 0.8 * teeth(t, 20, 0.07) },
	'small-leaved-lime': { long: 0.8, veins: 5, half: (t) => 0.46 * (t < 0.3 ? 0.55 + (t / 0.3) * 0.45 : Math.cos(((t - 0.3) / 0.7) * Math.PI / 2) ** 0.8) * teeth(t, 22, 0.07) }
};

/** One leaf blade from (x, y) going `len` pixels at `angle` (0 is straight up). */
function blade(p: Easel, x: number, y: number, angle: number, len: number, b: Blade, bend = 0) {
	const ux = Math.sin(angle), uy = -Math.cos(angle);
	const at = (i: number, j: number): [number, number] => {
		const t = ((i - x) * ux + (j - y) * uy) / len;
		return [t, ((i - x) * -uy + (j - y) * ux) / len - bend * Math.max(0, t - 0.6) ** 2];
	};
	const R = len * 1.1;
	shape(p, x - R, y - R, x + R, y + R, (i, j) => { const [t, u] = at(i, j); return t > 0 && t < 1 && Math.abs(u) <= b.half(t); }, (i, j) => {
		const [t, u] = at(i, j), px = Math.abs(u) * len;
		if (px < 1) return I.leafDark;
		const vein = b.veins > 0 && (((t * len - px * 0.9) % (len / (b.veins + 1))) + len) % (len / (b.veins + 1)) < 1.2 && t * len - px * 0.9 > 4;
		if (vein) return I.leafDark;
		return u < 0 ? ((i + j) % 2 && u < -b.half(t) * 0.5 ? I.leafLight : I.leaf) : I.leaf;
	}, I.leafDark);
}

export function leafStudy(p: Easel, left: number, top: number, w: number, h: number, id: string) {
	const x = left + Math.floor(w / 2), foot = top + h - 6;
	const L = Math.min((h - 30) / 1.1, w * 1.05, 250);
	const stalk = (to: number) => limb(p, x, foot, x, to, 4, 3, I.brown, I.tan, I.brown);
	const one = BLADES[id];
	if (one) {
		const long = L * one.long * (one.long > 1 ? 0.95 : 1);
		const short = id === 'english-oak' ? 8 : 24;
		stalk(foot - short);
		blade(p, x, foot - short, 0, Math.min(long, h - short - 14), one, id === 'goat-willow' ? 0.9 : 0);
		return;
	}
	if (id === 'sycamore') {
		const cx = x, cy = foot - L * 0.4, R = Math.min(L * 0.52, w * 0.46);
		stalk(cy);
		const LOBES = [[0, 1], [-1.05, 0.9], [1.05, 0.9], [-2.1, 0.58], [2.1, 0.58]];
		const rim = (a: number) => Math.max(0.34, ...LOBES.map(([at, s]) => s * (1 - Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))) * 1.15))) * (1 - 0.07 * ((Math.abs(a) * 11) % 1));
		shape(p, cx - R, cy - R, cx + R, cy + R, (i, j) => Math.hypot(i - cx, j - cy) <= R * rim(Math.atan2(i - cx, cy - j)), (i, j) => {
			const a = Math.atan2(i - cx, cy - j), r = Math.hypot(i - cx, j - cy);
			return LOBES.some(([at]) => Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))) * r < 1.4) ? I.leafDark : a < -0.2 && (i + j) % 2 ? I.leafLight : I.leaf;
		}, I.leafDark);
		return;
	}
	if (id === 'ash' || id === 'elder') {
		const pairs = id === 'ash' ? 4 : 3, len = Math.min(L * 0.34, w * 0.4);
		const head = foot - Math.min(L * 0.82, h - len - 20);
		stalk(head);
		const b: Blade = { long: 1, veins: 5, half: (t) => (id === 'ash' ? 0.2 : 0.24) * oval(t) * teeth(t, 14, id === 'ash' ? 0.05 : 0.12) };
		for (let n = 0; n < pairs; n++) {
			const y = foot - 18 - ((foot - 18 - head) * (n + 0.3)) / pairs;
			blade(p, x - 2, y, -1.1, len, b);
			blade(p, x + 2, y, 1.1, len, b);
		}
		blade(p, x, head, 0, len, b);
		return;
	}
	// needles on a twig
	const head = top + 14;
	limb(p, x, foot, x, head, 6, 3, I.brown, I.tan, I.shadow);
	const needle = (fx: number, fy: number, a: number, len: number, ink: number, wide: number) => {
		for (let s = 0; s < len; s++) {
			const nx = fx + Math.sin(a) * s + Math.sin(s / 17) * 1.5, ny = fy - Math.cos(a) * s;
			for (let t = 0; t < wide; t++) p.set(nx + t, ny, s > len - 3 ? I.leafDark : t === 0 ? I.leafLight : ink);
		}
	};
	if (id === 'scots-pine') for (let n = 0; n < 9; n++) {
		const y = foot - 12 - n * ((foot - head - 14) / 9), side = n % 2 ? 1 : -1;
		needle(x, y, side * 0.75, Math.min(w * 0.38, L * 0.45), I.leaf, 3);
		needle(x, y, side * 1.02, Math.min(w * 0.38, L * 0.45), I.leaf, 3);
		blob(p, x + side * 4, y, 4, I.brown);
	} else if (id === 'european-larch') for (let n = 0; n < 6; n++) {
		const y = foot - 22 - n * ((foot - head - 26) / 5.4), side = n % 2 ? 1 : -1;
		for (let k = 0; k < 18; k++) needle(x + side * 7, y, side * (0.1 + (k / 17) * 2.5), Math.min(w * 0.22, L * 0.2) * (0.75 + noise(n, k) * 0.35), I.leaf, 2);
		blob(p, x + side * 7, y, 5, I.brown);
	} else for (let y = foot - 10; y > head - 4; y -= 5) {
		const side = ((y / 5) | 0) % 2 ? 1 : -1;
		needle(x + side * 3, y, side * (1.0 + noise(y, 1) * 0.35), Math.min(w * 0.24, L * 0.22), I.leaf, 3);
		needle(x - side * 3, y + 2, -side * (0.55 + noise(y, 2) * 0.3), Math.min(w * 0.14, L * 0.12), I.leafDark, 2);
	}
}
