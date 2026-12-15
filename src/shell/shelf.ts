/**
 * shelf.ts - the Library itself: a walnut study case (the name gilt on the cornice, an oil lamp in its niche that is
 * the lock, a framed print of Worm's Head, card-catalogue drawers at the foot). With ?look=<painting> the lacquered
 * tansu in that painting's colours; with ?look=giverny the old watercolour tansu and oak case. Each spine carries its title and a small gilt tool from its subject; a tap takes the book down.
 */
import { Grid, shade, type Rect } from '../core/pterm.ts';
import { Plate } from '../core/tiles.ts';
import { STYLE } from '../books/style.ts';
import { nearestInk, bannerPixels, mixer } from '../books/banner.ts';
import { look, askedLook, lay, scene, inkFor, LOOKS, grain as woodgrain } from './looks.ts';
import { pic, blackletter, button, grain, name, sideways, CW, CH, LAMP, type Dialect } from '../core/widgets.ts';

const s = LAMP;

/** A tool is a shape about the middle of a 24 x 24 square. */
type Tool = (x: number, y: number) => boolean;
const d = Math.hypot;
const TOOLS: Record<string, Tool> = {
	// an ear of wheat
	larder: (x, y) => (Math.abs(x) <= 1 && y > -8) || [-8, -3, 2].some((at) => d((Math.abs(x) - 4) / 1.5, (y - at + (Math.abs(x) - 4) * 0.9) / 3.2) <= 1.5) || d(x, (y + 9) / 2) <= 2.2,
	// a toadstool
	forrester: (x, y) => (y <= 0 && d(x / 1.4, y) <= 8 && !(d(x + 3, y + 4) < 1.8) && !(d(x - 4, y + 2) < 1.5)) || (y > 1 && y <= 10 && Math.abs(x) <= 2 + Math.max(0, y - 6) / 2),
	// a film reel
	reel: (x, y) => d(x, y) <= 11 && d(x, y) > 1.5 && [0, 1, 2, 3, 4].every((i) => d(x - 6 * Math.sin(i * 1.257), y + 6 * Math.cos(i * 1.257)) > 2.8),
	// the rune of the ride, for R
	rosetta: (x, y) => (x >= -6 && x <= -3 && Math.abs(y) <= 11) || (y <= 0 && Math.abs(Math.abs(y + 6) + (x + 3) * 0.66 - 6) <= 1.6 && x >= -3) || (y >= 0 && y <= 11 && Math.abs(x + 3 - y * 0.8) <= 1.6),
	// a cross fleury
	hours: (x, y) => (Math.abs(x) <= 1.6 && Math.abs(y) <= 11) || (Math.abs(y + 2) <= 1.6 && Math.abs(x) <= 9) || [[0, -10], [0, 10], [-9, -2], [9, -2]].some(([a, b]) => d(x - a, y - b) <= 2.8),
	// an enso, left open
	dispatch: (x, y) => { const r = d(x, y), a = Math.atan2(y, x); return r <= 11 && r >= 7.6 - 1.4 * Math.sin(a) && !(a > -1.35 && a < -0.55); },
	// a quill, its nib to the lower left
	notes: (x, y) => { const u = (x - y) / 1.41, v = (x + y) / 1.41; return (u > -6 && u < 11 && Math.abs(v) <= 4.2 * Math.sin((Math.PI * (u + 6)) / 17) && !(Math.abs(v) < 0.8 && u > -4)) || (u <= -6 && u > -12 && Math.abs(v) <= 0.9); },
	// the clock tower's face
	grimoire: (x, y) => { const r = d(x, y); return (r <= 11 && r >= 9) || (Math.abs(x) <= 1 && y <= 1 && y >= -7) || (Math.abs(y) <= 1 && x >= 0 && x <= 5) || (r > 6 && r < 8 && (Math.abs(x) < 1 || Math.abs(y) < 1)); },
	// an anchor
	broadside: (x, y) => (Math.abs(x) <= 1.4 && y > -6 && y <= 10) || (d(x, y + 9) <= 3.4 && d(x, y + 9) >= 1.4) || (Math.abs(y + 3) <= 1 && Math.abs(x) <= 6) || (y >= 2 && Math.abs(d(x, y - 1) - 9) <= 1.6),
	// a waning moon
	torpor: (x, y) => d(x, y) <= 11 && d(x - 5, y - 3) > 9
};

export interface Volume { id: string; lines: string[]; leather: number; ink?: number; label: number; wide: number; short: number }
export const VOLUMES: Volume[] = [
	{ id: 'larder', lines: ['Cellarium'], leather: 11, label: 9, wide: 6, short: 0 },
	{ id: 'forrester', lines: ['Sylva'], leather: 15, label: 11, wide: 6, short: 0 },
	{ id: 'reel', lines: ['Reel', 'Ledger'], leather: 13, label: 0, wide: 6, short: 1 },
	{ id: 'rosetta', lines: ['Rosetta'], leather: 2, label: 0, wide: 6, short: 0 },
	{ id: 'hours', lines: ['Horarium'], leather: 9, label: 0, wide: 6, short: 1 },
	{ id: 'dispatch', lines: ['The', 'Dispatch'], leather: 3, ink: 0, label: 4, wide: 6, short: 2 },
	{ id: 'notes', lines: ['Taccuino'], leather: 9, label: 0, wide: 5, short: 1 },
	{ id: 'grimoire', lines: ['Grimoire'], leather: 14, label: 0, wide: 6, short: 0 },
	{ id: 'broadside', lines: ['Broadside'], leather: 13, label: 9, wide: 5, short: 1 },
	{ id: 'torpor', lines: ['Torpor'], leather: 0, label: 9, wide: 5, short: 2 }
];

/** The inks a spine is bound in. */
interface Binding { leather: number; dark: number; deep: number; low: number; catch: number; gilt: number; label: number; letters: number; under: number | null; grain: number | null }

const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
/** A colour darkened to `k` of itself, or lightened toward white by `-k`. */
const tone = (hex: string, k: number) => toHex(hexRgb(hex).map((v) => (k >= 0 ? v * k : v + (255 - v) * -k)));

/**
 * A book with a final look (src/books/style.ts) is bound in its look's cloth and gilt, whatever the case it
 * stands in: the label a darker panel of the cloth, ruled and lettered in the gilt. Leather takes a grain.
 * The rest keep the colours the tansu's painting gives them.
 */
function binding(book: Volume, palette: readonly string[], painted: boolean): Binding & { lines: string[]; id: string } {
	const st = STYLE[book.id];
	if (st) {
		const ink = (hex: string) => nearestInk(hex, palette);
		// gold tooling is laid in the case's own gold leaf (a pale gold falls between the inks a painting gives);
		// cream and silver gilt keep their own colour
		const [cr, cg, cb] = hexRgb(st.gilt), gold = Math.max(cr, cg, cb) - Math.min(cr, cg, cb) > 60;
		const gilt = gold ? 6 : ink(st.gilt); // 6: the gold every case's spines are tooled in
		return {
			id: book.id, lines: book.lines,
			leather: ink(st.cloth), dark: 0, deep: ink(tone(st.cloth, 0.4)), low: ink(tone(st.cloth, 0.58)), catch: ink(tone(st.cloth, -0.25)),
			gilt, label: ink(tone(st.cloth, 0.72)), letters: gilt, under: ink(tone(st.cloth, 0.3)),
			grain: st.binding === 'leather' ? ink(tone(st.cloth, 0.78)) : null
		};
	}
	const b = painted ? { ...book, ...look()?.spines?.[book.id] } : book; // the tansu's look recolours its spines; the oak case keeps its own
	const dark = b.ink === 0, gilt = dark ? 0 : 6;
	const letters = b.label === 4 ? 0 : b.label === 0 ? (dark ? 4 : 6) : 4;
	return {
		id: b.id, lines: b.lines,
		leather: b.leather, dark: 0, deep: shade(b.leather, 1), low: shade(b.leather, 2), catch: b.leather === 0 ? 1 : dark ? 4 : shade(4, 1),
		gilt, label: b.label, letters, under: b.label !== 0 && letters !== 0 ? shade(b.label, 0) : null, grain: null
	};
}

function spine(g: Grid, r: Rect, book: Volume, painted = false) {
	const b = binding(book, shelfDialect(g.cols).palette, painted), gilt = b.gilt;
	g.fill(r, ' ', b.letters, b.leather);
	const x = r.x * CW, y = r.y * CH, w = r.w * CW, h = r.h * CH;
	const p = new Plate(g, CW, CH, r);
	// morocco: the grain of the goatskin, a few darker pricks across the leather
	if (b.grain !== null) for (let j = 0; j < h; j++) for (let i = 3; i < w - 3; i++) if ((((i * 73 + j * 151 + (i * j) % 7) * 2654435761) >>> 0) % 100 < 9) p.set(x + i, y + j, b.grain);
	// a rounded back: shadow down one side, a catch of light down the other
	for (let j = 0; j < h; j++) {
		p.set(x, y + j, b.dark); p.set(x + 1, y + j, b.dark);
		p.set(x + w - 1, y + j, b.dark); p.set(x + w - 2, y + j, b.deep);
		p.set(x + 2, y + j, b.low);
		if (j % 7 > 1) p.set(x + 5, y + j, b.catch);
	}
	// raised bands over the sewing cords
	for (const at of [5, 12, h - 42, h - 9]) for (let i = 2; i < w - 2; i++) { p.set(x + i, y + at - 1, b.dark); p.set(x + i, y + at, gilt); p.set(x + i, y + at + 1, gilt); p.set(x + i, y + at + 2, b.deep); }
	// the label: room for a fleuron at each end, if the spine is long enough to keep its tool as well
	const words = Math.max(...b.lines.map((l) => l.length)) * CW, dressed = h - 58 >= words + 24, long = words + (dressed ? 24 : 10);
	const roomy = h - 58 >= long; // room for the label and the tool below it
	const top = y + 16 + Math.max(0, Math.floor(((roomy ? h - 58 : h - 32) - long) / 2));
	for (let j = 0; j < long; j++) for (let i = 4; i < w - 4; i++) p.set(x + i, top + j, j < 2 || j >= long - 2 || (dressed && (j === 4 || j === long - 5) && i > 5 && i < w - 6) ? gilt : b.label);
	// a small fleuron tooled at each end of the title, inside the double rule
	if (dressed) for (const fy of [top + 8, top + long - 9]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) <= 2) p.set(x + Math.floor(w / 2) + i, fy + j, gilt);
	// the tool, at the foot
	const tool = TOOLS[b.id], cx = x + w / 2, cy = y + h - 25;
	if (roomy) for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) if (tool(i, j)) p.set(cx + i, cy + j, gilt);
	p.paint();
	// the title tooled into the label, each letter with a dark edge under it
	const lw = 15, from = x + Math.floor((w - b.lines.length * lw) / 2);
	const at = (l: string) => top + Math.floor((long - l.length * CW) / 2);
	if (b.under !== null) { const sh = pic(g); b.lines.forEach((l, n) => sideways(sh, from + n * lw + 1, at(l) + 1, l)); sh.ink(b.under); }
	const letters = pic(g);
	b.lines.forEach((l, n) => sideways(letters, from + n * lw, at(l), l));
	letters.ink(b.letters);
	name(g, r.x, r.y, b.lines.join(' '));
}

/** A shelf board seen from the front: a lit lip, the grain, a shadowed under-edge. */
function board(g: Grid, r: Rect) {
	grain(g, r, 15, shade(15, 2), r.y);
	const p = new Plate(g, CW, CH, r);
	const y = r.y * CH, h = r.h * CH;
	for (let i = r.x * CW; i < (r.x + r.w) * CW; i++) {
		for (const [j, ink] of [[0, 6], [1, 6], [2, 7], [3, 0], [h - 6, 0], [h - 5, 7], [h - 3, 0], [h - 2, 0], [h - 1, 0]]) p.set(i, y + j, ink);
	}
	p.paint();
}

/** How the flame stands in each of its four moments: lean at the tip, extra height, reach of the glow. */
const FLAME = [[0, 0, 0], [1, -1, -2], [-1, 1, 1], [0, 2, 2]];
export const FLAMES = FLAME.length;

/** A brass oil lamp, lit, with the glow it throws on the back of the case. */
function lamp(g: Grid, r: Rect, moment: number, light: 'out' | 'lit' | 'low' = 'lit', glow = true, metal: [number, number, number] = [5, 6, 15]) {
	const [lean, rise, reach0] = FLAME[moment % FLAMES], reach = light === 'low' ? reach0 - 22 : reach0;
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, foot = (r.y + r.h) * CH - 1;
	const flameY = foot - 62;
	for (let y = r.y * CH; y <= foot; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const far = d(x - cx, (y - flameY) * 0.8) - reach;
		if (glow && light !== 'out' && ((far < 20 && (x + y) % 3 === 0) || (far < 34 && x % 4 === 0 && y % 4 === 0) || (far < 46 && x % 8 === 0 && y % 8 === 4))) p.set(x, y, 7);
	}
	const turned = (from: number, to: number, half: (t: number) => number, ink: (x: number, w: number) => number) => {
		for (let y = from; y <= to; y++) { const w = half((y - from) / Math.max(1, to - from)); for (let x = -w; x <= w; x++) p.set(cx + x, y, ink(x, w)); }
	};
	const brass = (x: number, w: number) => (x <= -w + 1 || x >= w - 1 ? 0 : x < -w / 3 ? metal[0] : x > w / 3 ? metal[2] : metal[1]);
	turned(foot - 6, foot, (t) => 14 + 4 * t, brass);
	turned(foot - 16, foot - 7, () => 4, brass);
	turned(foot - 34, foot - 17, (t) => 5 + 14 * Math.sin(Math.PI * (0.12 + t * 0.82)), brass);
	turned(foot - 42, foot - 35, () => 8, brass);
	// the glass chimney and the flame in it
	for (let y = foot - 96; y < foot - 42; y++) {
		const t = (y - (foot - 96)) / 54, w = Math.round(5 + 8 * Math.exp(-(((t - 0.72) / 0.24) ** 2)));
		p.set(cx - w, y, 4); p.set(cx + w, y, 3); if (t > 0.35 && t < 0.9) p.set(cx - w + 3, y, 5);
	}
	if (light === 'out') { for (let y = -3; y <= 2; y++) p.set(cx, flameY + y + 8, 0); p.paint(); return; }
	const tip = (light === 'low' ? 7 : 16) + rise;
	for (let y = -tip; y <= 9; y++) {
		const w = y > 0 ? Math.sqrt(Math.max(0, 81 - y * y)) * 0.62 : 5.6 * Math.max(0, 1 + y / (tip + 1)) ** 1.4;
		const bend = y < 0 ? Math.round(lean * 2 * (y / tip) ** 2) : 0;
		for (let x = -Math.round(w); x <= Math.round(w); x++) p.set(cx + x + bend, flameY + y + 8, d(x, (y - 3) * 0.55) < 2.4 ? 5 : d(x, (y - 1) * 0.6) < 4.2 ? 6 : 7);
	}
	p.paint();
}

/** Share out the room on a shelf: every book thickens by turns until the run fills it. */
function thicknesses(books: Volume[], room: number): number[] {
	const w = books.map((b) => b.wide);
	for (let n = 0, spare = room - w.reduce((a, b) => a + b, 0); spare > 0 && n < books.length * 6; n++, spare--) w[n % w.length]++;
	// and on a narrow screen every book slims by turns, the widest first, down to four cells
	for (let over = w.reduce((a, b) => a + b, 0) - room; over > 0; over--) {
		const i = w.indexOf(Math.max(...w));
		if (w[i] <= 4) break;
		w[i]--;
	}
	return w;
}

/** `light`: how the lantern (the lamp on a laptop) stands. Out while not logged in (a tap starts logging in), lit
 * while logged in, burning low when the copy cannot reach GitHub. */
type Foot = { label: string; note: string; tap: () => void; act?: { label: string; tap: () => void }; light?: 'out' | 'lit' | 'low' };

// ---- the phone's cabinet: a lacquered tansu filling the screen top to bottom

/**
 * The tansu's own colours, after the impressionists: indigo and ultramarine shadows with violet in them,
 * vermilion lacquer, cadmium yellow fittings, sap and viridian greens, burnt sienna. The same slots as LAMP, so
 * the spines keep their meaning (11 green, 13 blue, 9 red, 14 violet...), only brighter and cleaner.
 */
export const GIVERNY: Dialect = {
	palette: ['#1b2340', '#2c3a63', '#5a6fa3', '#d9d2bd', '#fbf3e0', '#fffdf6', '#f2c14e', '#e8743b', '#ffa66e', '#c8452f', '#a9d18e', '#4f8a4b', '#8fc1e3', '#3e5fa8', '#8a5aa8', '#a8683a'],
	ground: 0, ink: 4, dim: 3, warn: 8, accent: 6, rule: 2, good: 10, wall: 0, dark: true
};
/** Which colours the shelf is drawn in: the tansu's on a phone, the oak case's on a laptop. */
export const shelfDialect = (cols: number): Dialect => look()?.dialect ?? (askedLook() === 'giverny' ? (cols >= 76 ? LAMP : GIVERNY) : askedLook() === 'walnut' ? STUDY : TANSU);

/** Soft noise, the same each time for the same place: a few slow waves crossed. */
const noise = (x: number, y: number, seed: number) =>
	(Math.sin(x / 23 + seed) + Math.sin(y / 31 + seed * 1.7) + Math.sin((x + y) / 17 + seed * 2.3) + Math.sin((x - y * 0.6) / 41 + seed * 0.7)) / 4;

/**
 * A watercolour wash over a rect: a base colour with blooms of a second and a third, the pigment pooling darker
 * at each bloom's edge as it does when paint dries, and a soft broken edge where they meet.
 */
function wash(g: Grid, r: Rect, base: number, bloom: number, light: number, edge: number, seed: number) {
	g.fill(r, ' ', 4, base);
	const p = new Plate(g, CW, CH, r);
	for (let y = r.y * CH; y < (r.y + r.h) * CH; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const n = noise(x * 1.6, y * 1.6, seed), m = noise(x * 3.1, y * 3.1, seed + 5);
		const grit = (((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 0) % 13; // the pigment's granulation, scattered
		if (n > 0.42) p.set(x, y, Math.abs(n - 0.42) < 0.018 ? edge : m > 0.55 && grit > 2 ? light : grit === 0 ? base : bloom);
		else if (n > 0.3 && grit < 2) p.set(x, y, bloom); // the bloom's soft, broken outer edge
		else if (grit === 0 && m > 0.2) p.set(x, y, bloom);
	}
	p.paint();
}

const IRON = 0;
let LACQUER = 9, GILT = 6, GILT_DARK = 7, REVEAL = 15;
/** The fittings' inks: the watercolour's own slots, or a painting's colours. */
function fittings() {
	const l = look();
	if (!l) { LACQUER = 9; GILT = 6; GILT_DARK = 7; REVEAL = 15; return; }
	const pal = l.dialect.palette;
	GILT = inkFor(l.gilt[0], pal); GILT_DARK = inkFor(l.gilt[1], pal); REVEAL = inkFor(l.wood[2], pal); LACQUER = inkFor(l.wood[3], pal);
}

/** A drawer front: lacquer, a dark reveal, gilt corner plates, and a hanging ring pull (kan) in the middle. */
function drawer(g: Grid, r: Rect, pulls = 1, panel = false) {
	const l = look();
	if (l) {
		// wood, and on some drawers a painted panel let into it, framed by a thin dark moulding
		const q = woodgrain(g, r, l, r.y * 7 + r.x);
		if (panel) {
			const box: [number, number, number, number] = [r.x * CW + 7, r.y * CH + 6, r.w * CW - 14, r.h * CH - 12];
			lay(g, r, l.front, r.y * 7 + r.x, l.dialect.palette, { p: q, box });
			const [bx, by, bw, bh] = box;
			for (let i = -1; i <= bw; i++) { q.set(bx + i, by - 1, LACQUER); q.set(bx + i, by + bh, REVEAL); }
			for (let j = -1; j <= bh; j++) { q.set(bx - 1, by + j, LACQUER); q.set(bx + bw, by + j, REVEAL); }
		}
		q.paint();
	} else wash(g, r, LACQUER, 7, 8, 15, r.y * 7 + r.x);
	const p = new Plate(g, CW, CH, r);
	const x = r.x * CW, y = r.y * CH, w = r.w * CW, h = r.h * CH;
	for (let i = 0; i < w; i++) { p.set(x + i, y, IRON); p.set(x + i, y + 1, IRON); p.set(x + i, y + 2, REVEAL); p.set(x + i, y + h - 1, IRON); p.set(x + i, y + h - 2, REVEAL); }
	for (let j = 0; j < h; j++) { p.set(x, y + j, IRON); p.set(x + 1, y + j, IRON); p.set(x + w - 1, y + j, IRON); p.set(x + w - 2, y + j, IRON); }
	// corner plates, cut on the diagonal
	for (const [cx, cy, sx, sy] of [[x + 2, y + 3, 1, 1], [x + w - 3, y + 3, -1, 1], [x + 2, y + h - 3, 1, -1], [x + w - 3, y + h - 3, -1, -1]]) {
		for (let j = 0; j < 7; j++) for (let i = 0; i < 7 - j; i++) p.set(cx + i * sx, cy + j * sy, i + j > 4 ? GILT_DARK : GILT);
	}
	for (let n = 0; n < pulls; n++) {
		const cx = x + Math.round((w * (n + 1)) / (pulls + 1)), cy = y + Math.floor(h / 2) - 4;
		for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) p.set(cx + i, cy + j, Math.abs(i) === 4 || Math.abs(j) === 2 ? GILT_DARK : GILT);
		p.set(cx, cy, IRON);
		for (let t = 0; t <= 16; t++) { const a = Math.PI * (t / 16); p.set(cx + Math.round(Math.cos(a) * 6), cy + 3 + Math.round(Math.sin(a) * 6), GILT); p.set(cx + Math.round(Math.cos(a) * 5), cy + 3 + Math.round(Math.sin(a) * 5), GILT_DARK); }
	}
	p.paint();
}

/** The open back of a bay or cubby: dark wood, its grain just showing, shadow under the rail above. */
function hollow(g: Grid, r: Rect, picture = false) {
	const l = look();
	if (l && picture) { const q = lay(g, r, l.back, r.y * 3 + r.x + 1, l.dialect.palette); scene(q, r, l, l.dialect.palette); q.paint(); }
	else if (l) woodgrain(g, r, l, r.y * 3 + r.x + 1, true).paint();
	else wash(g, r, 1, 13, 14, 0, r.y * 3 + r.x + 1);
	const p = new Plate(g, CW, CH, r);
	for (let i = r.x * CW; i < (r.x + r.w) * CW; i++) for (let j = 0; j < 5; j++) if (j < 3 || (i + j) % 2 === 0) p.set(i, r.y * CH + j, 0);
	p.paint();
}

/** A post of the frame: black lacquer, or the painting look's wood with its grain running down. */
function post(g: Grid, r: Rect) {
	const l = look();
	if (l) woodgrain(g, r, l, r.x + 5, false, true).paint();
	else g.fill(r, ' ', 4, IRON);
}

/** A rail of the frame: black lacquer, a lit top edge. */
function rail(g: Grid, r: Rect) {
	const l = look();
	const p = l ? woodgrain(g, r, l, r.y + 11) : new Plate(g, CW, CH, r);
	if (!l) g.fill(r, ' ', 4, IRON);
	const [hi, mid, low] = l ? [REVEAL, REVEAL, LACQUER] : [2, 1, 0];
	for (let i = r.x * CW; i < (r.x + r.w) * CW; i++) { p.set(i, r.y * CH, hi); p.set(i, r.y * CH + 1, mid); p.set(i, (r.y + r.h) * CH - 1, low); }
	p.paint();
}

/** A paper lantern (andon) standing in its niche: a lattice of dark wood over lit paper, its glow on the walls. */
function andon(g: Grid, r: Rect, moment: number, light: 'out' | 'lit' | 'low' = 'lit', glow = true) {
	const lit = light !== 'out', low = light === 'low';
	const [, rise, reach] = FLAME[moment % FLAMES];
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, foot = (r.y + r.h) * CH - 1, bw = Math.min(r.w * CW - 16, 34), top = foot - Math.min(r.h * CH - 18, 76);
	const midY = (top + foot) / 2;
	for (let y = r.y * CH + 5; y <= foot; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const far = d((x - cx) * 0.9, (y - midY) * 0.7) - bw / 2 - reach;
		if (glow && lit && ((far < 6 && (x + y) % 2 === 0) || (!low && far < 16 && (x + y) % 3 === 0) || (!low && far < 28 && x % 4 === 0 && y % 4 === 0))) p.set(x, y, far < 6 ? 8 : far < 16 ? 7 : 6);
	}
	const left = Math.round(cx - bw / 2);
	for (let y = top; y <= foot - 6; y++) for (let i = 0; i < bw; i++) {
		const frame = i < 2 || i >= bw - 2 || y < top + 2 || y > foot - 9 || (i === Math.floor(bw / 2)) || (y - top) % 14 === 0;
		const core = d(i - bw / 2, (y - midY + rise) * 0.6) < bw / 3;
		p.set(left + i, y, frame ? IRON : !lit ? ((i + y) % 2 ? 3 : 2) : low ? (core && (i + y) % 2 ? 4 : 3) : core ? 5 : 4);
	}
	// its feet and its little roof
	for (let i = -2; i < bw + 2; i++) { p.set(left + i, top - 1, IRON); p.set(left + i, top - 2, i > 0 && i < bw - 1 ? IRON : 0); }
	for (const fx of [left, left + bw - 3]) for (let y = foot - 6; y <= foot; y++) for (let i = 0; i < 3; i++) p.set(fx + i, y, IRON);
	p.paint();
}

/** A bonsai in a shallow glazed pot: a leaning pine, its foliage in clouds. */
function bonsai(g: Grid, r: Rect) {
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, foot = (r.y + r.h) * CH - 2;
	for (let j = 0; j < 8; j++) { const w = 22 - Math.floor(j / 3); for (let i = -w; i <= w; i++) p.set(cx + i, foot - j, j === 7 ? 12 : Math.abs(i) > w - 2 ? 0 : 13); }
	// the trunk, leaning out and back
	for (let t = 0; t <= 34; t++) { const tx = cx + Math.round(Math.sin(t / 9) * 9 - t * 0.15), ty = foot - 8 - t, w = Math.max(1, 4 - Math.floor(t / 10)); for (let i = -w; i <= w; i++) p.set(tx + i, ty, i === -w ? 0 : i === w ? 2 : 15); }
	for (const [fx, fy, rx, ry] of [[cx + 10, foot - 36, 13, 6], [cx - 12, foot - 28, 11, 5], [cx + 2, foot - 48, 10, 5], [cx + 16, foot - 22, 7, 4]]) {
		for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
			const e = d(i / rx, j / ry);
			if (e <= 1 && !(e > 0.85 && (i + j) % 2 === 0)) p.set(fx + i, fy + j, j < -ry / 3 && (i + j) % 3 !== 0 ? 10 : 11);
		}
	}
	p.paint();
}

function tansu(g: Grid, open: (id: string) => void, foot: Foot, moment: number) {
	g.clear(s.ink, 0);
	fittings();
	const W = g.cols, inner = W - 2, x0 = 1;
	const crown = 4, band = g.rows >= 44 ? 5 : 4, drawers = g.rows >= 44 ? 6 : 3;
	const bay = Math.floor((g.rows - crown - band - drawers - 4) / 2);
	const y1 = crown + 1, yBand = y1 + bay + 1, y2 = yBand + band + 1, yFoot = y2 + bay + 1;
	// the frame: black posts down each side, rails between the parts
	for (const x of [0, W - 1]) post(g, { x, y: 0, w: 1, h: g.rows });
	// the crown, and the plate on it
	rail(g, { x: 0, y: 0, w: W, h: crown });
	const c = new Plate(g, CW, CH, { x: 0, y: 0, w: W, h: crown });
	const pw = 18 * CW, px = Math.floor((W - 18) / 2) * CW, py = 20;
	for (let j = 0; j < 38; j++) for (let i = 0; i < pw; i++) { const edge = Math.min(i, j, pw - 1 - i, 37 - j); c.set(px + i, py + j, edge < 2 ? 0 : edge < 4 ? 5 : GILT); }
	for (let i = 0; i < W * CW; i++) { c.set(i, crown * CH - 4, LACQUER); c.set(i, crown * CH - 3, REVEAL); }
	c.paint();
	blackletter(g, { x: Math.floor((W - 16) / 2), y: 1, w: 16 }, 'Library', 0);
	// two bays of books; the lower keeps a niche for the lantern
	const niche = Math.max(5, Math.min(9, inner - 1 - VOLUMES.slice(5).reduce((a, b) => a + b.wide, 0)));
	[[VOLUMES.slice(0, 5), y1, 0], [VOLUMES.slice(5), y2, niche]].forEach(([books, top, keep]) => {
		const list = books as Volume[], y = top as number, kept = keep as number;
		hollow(g, { x: x0, y, w: inner, h: bay }, y === y2);
		const room = inner - kept - (kept ? 1 : 0);
		const widths = thicknesses(list, room);
		let x = x0 + Math.floor((room - widths.reduce((a, b) => a + b, 0)) / 2);
		const tall = bay - 2;
		list.forEach((b, n) => {
			// books differ in height, less so on a short screen, never so short the title will not fit
			const fit = Math.ceil((Math.max(...b.lines.map((l) => l.length)) * CW + 42) / CH);
			const h = Math.max(Math.min(tall, fit), tall - b.short * (bay > 14 ? 2 : 1));
			const r = { x, y: y + bay - h, w: widths[n], h };
			spine(g, r, b, true);
			g.hit(r, () => open(b.id));
			x += widths[n];
		});
		if (kept) {
			post(g, { x: x0 + room, y, w: 1, h: bay });
			// the lantern is the lock: out while not logged in, lit while logged in, low when the copy cannot reach
			// GitHub; a tap does what is due (log in, unlock, or sync)
			const nr = { x: x0 + room + 1, y, w: kept, h: bay };
			andon(g, nr, moment, foot.light);
			name(g, nr.x, nr.y, foot.act?.label ?? 'Log in');
			g.hit(nr, foot.act?.tap ?? foot.tap);
		}
		rail(g, { x: 0, y: y + bay, w: W, h: 1 });
	});
	rail(g, { x: 0, y: y1 - 1, w: W, h: 1 });
	rail(g, { x: 0, y: y2 - 1, w: W, h: 1 });
	// the band between: a drawer, the bonsai's cubby, a drawer
	const cub = Math.min(14, Math.floor(inner / 3)), side = Math.floor((inner - cub) / 2);
	drawer(g, { x: x0, y: yBand, w: side, h: band }, 1, true);
	hollow(g, { x: x0 + side, y: yBand, w: cub, h: band });
	bonsai(g, { x: x0 + side, y: yBand, w: cub, h: band });
	drawer(g, { x: x0 + side + cub, y: yBand, w: inner - side - cub, h: band }, 1, true);
	// the two deep drawers at the foot; the lower one carries the lock, which is the unlock
	const room = g.rows - yFoot, upper = room >= 6 ? 3 : 0, lower = room - upper;
	if (upper) drawer(g, { x: x0, y: yFoot, w: inner, h: upper }, 2);
	const low = { x: x0, y: yFoot + upper, w: inner, h: lower };
	drawer(g, low, 0);
	const right = x0 + inner - 1 - (foot.label.length + 2), by = low.y + Math.floor((lower - 1) / 2);
	button(g, s, right, by, foot.label);
	g.hit({ x: right, y: by, w: foot.label.length + 2, h: 1 }, foot.tap);
	const left = x0 + 2;
	if (foot.note.length <= right - left - 1) g.text(left, by, foot.note, 4);
	else if (by + 1 < low.y + lower - 1) g.text(x0 + 2, by + 1, foot.note.slice(0, inner - 4), 4);
}

/** A laptop's tansu: the phone's cabinet laid on its side, one long bay with the painting behind the books and the
 * lantern in its niche at the end, the crown and plate above, a band of drawers and the bonsai's cubby below. */
function wideTansu(g: Grid, open: (id: string) => void, foot: Foot, moment: number) {
	g.clear(s.ink, 0);
	fittings();
	const inner = Math.min(78, g.cols - 4), W = inner + 2, x0 = Math.floor((g.cols - W) / 2) + 1;
	const crown = 4, band = g.rows >= 28 ? 4 : 3, bay = Math.min(19, g.rows - crown - band - 4);
	const top = Math.max(0, Math.floor((g.rows - (crown + bay + band + 3)) / 2)), y1 = top + crown + 1, yBand = y1 + bay + 1, yFoot = yBand + band;
	for (const x of [x0 - 1, x0 + inner]) post(g, { x, y: top, w: 1, h: yFoot + 1 - top });
	// the crown, and the plate on it
	rail(g, { x: x0 - 1, y: top, w: W, h: crown });
	const c = new Plate(g, CW, CH, { x: x0, y: top, w: inner, h: crown });
	const pw = 18 * CW, px = (x0 + Math.floor((inner - 18) / 2)) * CW, py = top * CH + 20;
	for (let j = 0; j < 38; j++) for (let i = 0; i < pw; i++) { const edge = Math.min(i, j, pw - 1 - i, 37 - j); c.set(px + i, py + j, edge < 2 ? 0 : edge < 4 ? 5 : GILT); }
	for (let i = (x0 - 1) * CW; i < (x0 - 1 + W) * CW; i++) { c.set(i, (top + crown) * CH - 4, LACQUER); c.set(i, (top + crown) * CH - 3, REVEAL); }
	c.paint();
	blackletter(g, { x: x0 + Math.floor((inner - 16) / 2), y: top + 1, w: 16 }, 'Library', 0);
	// the bay: the painting behind the books, then the lantern's niche
	const niche = 8, room = inner - niche - 1;
	hollow(g, { x: x0, y: y1, w: room, h: bay }, true);
	// the books at their own thickness, standing a little short of the bay, so the branch shows over and beside them
	const widths = VOLUMES.map((b) => b.wide), tall = bay - (bay >= 16 ? 4 : 2);
	let x = x0 + Math.max(1, Math.floor((room - widths.reduce((a, b) => a + b, 0)) / 3));
	VOLUMES.forEach((b, n) => {
		const fit = Math.ceil((Math.max(...b.lines.map((l) => l.length)) * CW + 72) / CH); // the title and the tool
		const h = Math.min(tall, Math.max(fit, tall - b.short * 2));
		const r = { x, y: y1 + bay - h, w: widths[n], h };
		spine(g, r, b, true);
		g.hit(r, () => open(b.id));
		x += widths[n];
	});
	post(g, { x: x0 + room, y: y1, w: 1, h: bay });
	const nr = { x: x0 + room + 1, y: y1, w: niche, h: bay };
	hollow(g, nr);
	andon(g, nr, moment, foot.light);
	name(g, nr.x, nr.y, foot.act?.label ?? 'Log in');
	g.hit(nr, foot.act?.tap ?? foot.tap);
	rail(g, { x: x0 - 1, y: y1 - 1, w: W, h: 1 });
	rail(g, { x: x0 - 1, y: y1 + bay, w: W, h: 1 });
	// the band below: a drawer, the bonsai's cubby, a drawer carrying the keys
	const cub = 14, side = Math.floor((inner - cub) / 2);
	drawer(g, { x: x0, y: yBand, w: side, h: band }, 1, true);
	hollow(g, { x: x0 + side, y: yBand, w: cub, h: band });
	bonsai(g, { x: x0 + side, y: yBand, w: cub, h: band });
	const dr = { x: x0 + side + cub, y: yBand, w: inner - side - cub, h: band };
	drawer(g, dr, 0, true);
	const right = dr.x + dr.w - 2 - (foot.label.length + 2), by = dr.y + Math.floor((band - 1) / 2);
	button(g, s, right, by, foot.label);
	g.hit({ x: right, y: by, w: foot.label.length + 2, h: 1 }, foot.tap);
	if (foot.note && foot.note.length <= right - dr.x - 3) g.text(dr.x + 2, by, foot.note, 4, 0);
	rail(g, { x: x0 - 1, y: yFoot, w: W, h: 1 });
}

export function shelf(g: Grid, open: (id: string) => void, foot: Foot, moment = 0) {
	g.clear(s.ink, 0);
	const wide = g.cols >= 76;
	// the Library's own case: walnut, brass and a lamp, unless a painting's tansu or the old cases are asked for
	if (!look() && askedLook() !== 'giverny') return study(g, open, foot, moment);
	// a laptop gets the tansu laid long, in the painting's look; the oak case is left for when there is no look
	if (wide && look()) return wideTansu(g, open, foot, moment);
	// a phone gets the tansu, when the screen is tall enough for two bays of books
	if (!wide && g.rows >= 34) return tansu(g, open, foot, moment);
	const rows = wide ? [VOLUMES] : [VOLUMES.slice(0, 5), VOLUMES.slice(5)];
	const post = 2;
	// a phone's screen is filled edge to edge; a laptop shows the whole case on one board
	const inner = wide ? Math.min(74, g.cols - 4) : Math.max(32, g.cols - post * 2);
	const caseW = inner + post * 2;
	const x0 = Math.floor((g.cols - caseW) / 2);
	const bay = Math.min(wide ? 19 : 30, Math.floor((g.rows - 6) / rows.length));
	const tall = bay - 3;
	const total = 4 + bay * rows.length + 2;
	const y0 = Math.max(0, Math.floor((g.rows - total) / 2));

	grain(g, { x: x0 + post, y: y0 + 4, w: inner, h: bay * rows.length }, 1, 0, 5, 7);
	rows.forEach((books, row) => {
		const top = y0 + 4 + row * bay, floor = top + bay - 2;
		const last = row === rows.length - 1;
		const widths = wide ? books.map((b) => b.wide) : thicknesses(books, inner - (last ? 7 : 0));
		const used = widths.reduce((a, b) => a + b, 0);
		let x = x0 + post + (wide ? 1 : last ? 0 : Math.floor((inner - used) / 2));
		books.forEach((b, n) => {
			if (wide && b.id === 'grimoire') x += 1;
			// (on a tall screen the books differ more in height, as real ones do)
			const h = tall - b.short * (tall > 20 ? 2 : 1);
			const r = { x, y: floor - h, w: widths[n], h };
			spine(g, r, b);
			g.hit(r, () => open(b.id));
			x += widths[n];
		});
		if (last) {
			const lr = { x: x0 + post + inner - 7, y: top, w: 7, h: bay - 2 };
			lamp(g, lr, moment, foot.light);
			name(g, lr.x, lr.y, foot.act?.label ?? 'Log in');
			g.hit(lr, foot.act?.tap ?? foot.tap);
		}
		board(g, { x: x0, y: floor, w: caseW, h: 2 });
	});

	// the cornice: crown moulding, dentils, and the plate
	const head = { x: x0, y: y0, w: caseW, h: 4 };
	grain(g, head, 15, shade(15, 2), 9);
	const c = new Plate(g, CW, CH, head);
	for (let i = x0 * CW; i < (x0 + caseW) * CW; i++) {
		for (const [j, ink] of [[0, 6], [1, 6], [2, 7], [3, 15], [6, 0], [7, 6], [8, 0], [61, 7], [62, 0], [63, 0]]) c.set(i, y0 * CH + j, ink);
		if ((i - x0 * CW) % 12 < 7) for (let j = 11; j < 16; j++) c.set(i, y0 * CH + j, j === 11 ? 6 : 0);
	}
	const pw = 18 * CW, px = (x0 + (caseW - 18) / 2) * CW, py = y0 * CH + 20;
	for (let j = 0; j < 38; j++) for (let i = 0; i < pw; i++) {
		const edge = Math.min(i, j, pw - 1 - i, 37 - j);
		c.set(px + i, py + j, edge < 2 ? 0 : edge < 4 ? 5 : 6);
	}
	for (const i of [7, pw - 9]) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) c.set(px + i + a, py + 18 + b, 0);
	c.paint();
	blackletter(g, { x: x0 + Math.floor((caseW - 16) / 2), y: y0 + 1, w: 16 }, 'Library', 0);

	for (const x of [x0, x0 + caseW - post]) {
		const side = { x, y: y0 + 4, w: post, h: bay * rows.length };
		g.fill(side, ' ', s.ink, 15);
		const p = pic(g);
		for (const dx of [1, 5, 10, 14]) p.rect(side.x * CW + dx, side.y * CH, 1, side.h * CH);
		p.ink(shade(15, 2));
	}
	const base = { x: x0, y: y0 + 4 + bay * rows.length, w: caseW, h: Math.min(2, g.rows - (y0 + 4 + bay * rows.length)) };
	grain(g, base, 15, shade(15, 2), 3);
	if (base.h > 0) {
		// the thing done often (sync, or unlock) on the left, the settings on the right, how it stands between
		const right = x0 + caseW - 1 - (foot.label.length + 2);
		button(g, s, right, base.y, foot.label);
		g.hit({ x: right, y: base.y, w: foot.label.length + 2, h: base.h }, foot.tap);
		let left = x0 + 1;
		if (foot.act) {
			const end = button(g, s, left, base.y, foot.act.label, true);
			g.hit({ x: left, y: base.y, w: end - left, h: base.h }, foot.act.tap);
			left = end + 1;
		}
		if (foot.note.length <= right - left - 1) g.text(left, base.y, foot.note, 4);
		else if (base.h > 1) g.text(x0 + 1, base.y + 1, foot.note, 4);
	}
}

// ---- the study: the Library's own case

/**
 * A walnut bookcase in an old library, kept plain: dark panels behind the books, thin boards with a lit edge,
 * brass in hairlines only, the name gilt straight onto the cornice. An oil lamp in its niche warms the wood
 * round it; a framed print hangs between the shelves; card-catalogue drawers at the foot.
 * The same slots as LAMP, so the spines keep their meaning (11 green, 13 blue, 9 red, 14 violet...).
 */
export const STUDY: Dialect = {
	// 0 shadow, 1 deep walnut, 2 walnut, 3 parchment dim, 4 cream, 5 paper, 6 brass, 7 old brass, 8 lamplight,
	// 9 oxblood, 10-12 the cloths no wood or brass stands in for (Sylva's, the Dispatch's, the Taccuino's, from the
	// books' style), 13 blue, 14 plum, 15 lit walnut
	palette: ['#120c08', '#21160e', '#3a2819', '#b9a682', '#efe3c8', '#fbf4e2', '#c8a052', '#8a6630', '#f0d08a', '#7c2a1e', STYLE.forrester.cloth, STYLE.dispatch.cloth, STYLE.notes.cloth, '#2f4562', '#5e3e60', '#5c3f27'],
	ground: 0, ink: 4, dim: 3, warn: 8, accent: 6, rule: 2, good: 6, wall: 0, dark: true
};

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x: number, y: number) => (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

/** Walnut: straight, close grain with a slow wave in it, no knots; `deep` for the shadowed back of a bay. */
function walnut(g: Grid, r: Rect, seed: number, deep = false): Plate {
	const [ground, line, sheen] = deep ? [1, 0, 2] : [2, 1, 15];
	g.fill(r, ' ', 4, ground);
	const p = new Plate(g, CW, CH, r);
	const x0 = r.x * CW, y0 = r.y * CH, w = r.w * CW, h = r.h * CH;
	for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
		// upright panels: the grain runs down; boards and rails: along
		const along = deep ? x + 3 * Math.sin((y + seed * 31) / 41) + 1.2 * Math.sin((y + x) / 13) : y + 1.5 * Math.sin((x + seed * 37) / 47);
		const v = ((Math.round(along) % 9) + 9) % 9, fleck = (((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 0) % 29;
		if (v === 0 && fleck > 4) p.set(x, y, line);
		else if (v === 4 && fleck === 0) p.set(x, y, sheen);
	}
	return p;
}

/** Lamplight on the wood: the warm side of the walnut, dithered in round the flame and fading. */
function glow(p: Plate, r: Rect, cx: number, cy: number, reach: number, light: 'out' | 'lit' | 'low') {
	if (light === 'out') return;
	const R = light === 'low' ? reach * 0.55 : reach;
	for (let y = r.y * CH; y < (r.y + r.h) * CH; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const t = 1 - d(x - cx, (y - cy) * 1.25) / R;
		if (t <= 0) continue;
		const th = dither(x, y);
		if (t * t > th + 0.35) p.set(x, y, 7);
		else if (t > th) p.set(x, y, 15);
	}
}

/** A shelf board: a lit front edge, the grain along it, a shadow thrown on the bay below. */
function studyBoard(g: Grid, r: Rect, seed: number) {
	const p = walnut(g, r, seed);
	for (let i = r.x * CW; i < (r.x + r.w) * CW; i++) {
		p.set(i, r.y * CH, 0); p.set(i, r.y * CH + 1, 15); p.set(i, r.y * CH + 2, 15);
		p.set(i, (r.y + r.h) * CH - 2, 1); p.set(i, (r.y + r.h) * CH - 1, 0);
	}
	p.paint();
}

/** The cornice: a plain walnut frieze between brass hairlines, the name gilt on it. */
function cornice(g: Grid, r: Rect, seal = false) {
	const p = walnut(g, r, 9);
	const y0 = r.y * CH, y1 = (r.y + r.h) * CH;
	for (let i = r.x * CW; i < (r.x + r.w) * CW; i++) {
		for (const [j, ink] of [[0, 0], [1, 15], [2, 15], [3, 1], [6, 7], [7, 6], [8, 1]] as const) p.set(i, y0 + j, ink);
		for (const [j, ink] of [[-9, 1], [-8, 6], [-7, 7], [-4, 15], [-3, 1], [-2, 0], [-1, 0]] as const) p.set(i, y1 + j, ink);
	}
	p.paint();
	blackletter(g, { x: r.x + Math.floor((r.w - 16) / 2), y: r.y + Math.floor((r.h - 2) / 2), w: 16 }, 'Library', 6);
	if (seal) {
		// a vermilion seal pressed after the name, its square border and a mark cut in it left white
		const q = new Plate(g, CW, CH, r), sx = (r.x + Math.floor((r.w - 16) / 2) + 16) * CW + 2, sy = (r.y + Math.floor((r.h - 2) / 2)) * CH + 10;
		const MARK = ['..........', '.########.', '.#......#.', '.#.####.#.', '.#......#.', '.#.####.#.', '.#......#.', '.#.####.#.', '.#......#.', '.########.', '..........'];
		for (let j = 0; j < 14; j++) for (let i = 0; i < 14; i++) {
			const edge = i === 0 || j === 0 || i === 13 || j === 13, m = MARK[j - 2]?.[i - 2] === '#';
			if ((((i * 7 + j * 13) * 2654435761) >>> 0) % 17 === 0) continue; // where the paste did not take
			q.set(sx + i, sy + j, edge || !m ? 9 : 5);
		}
		q.paint();
	}
}

/** A side of the case: walnut standing, a lit inner edge. */
function stile(g: Grid, r: Rect, left: boolean) {
	const p = walnut(g, r, r.x + 3);
	for (let j = r.y * CH; j < (r.y + r.h) * CH; j++) {
		const inner = left ? (r.x + r.w) * CW - 1 : r.x * CW, outer = left ? r.x * CW : (r.x + r.w) * CW - 1, step = left ? -1 : 1;
		p.set(inner, j, 0); p.set(inner + step, j, 15); p.set(outer, j, 0);
	}
	p.paint();
}

/** Worm's Head as an old print: sepia ink on cream, the sun touched in by hand in red, in a mat and a thin gilt
 * frame, hung on the back of the bay. Or (`colour`, for the tansu) the painting in its own greens and sea blue, in
 * black lacquer with a gold lip on a washi mat. Draws over what is there. */
function print(g: Grid, r: Rect, colour = false) {
	const px = bannerPixels('reel');
	if (!px.length) return;
	const room = r.w * CW - 16, k = Math.max(1, Math.min(3, Math.floor(room / 96), Math.floor((r.h * CH - 16) / 24)));
	const pw = 96 * k, ph = 24 * k, mat = Math.max(4, k * 3), fw = pw + mat * 2 + 4, fh = ph + mat * 2 + 4;
	const fx = r.x * CW + Math.floor((r.w * CW - fw) / 2), fy = r.y * CH + Math.floor((r.h * CH - fh) / 2);
	const p = new Plate(g, CW, CH, r);
	const pal = colour ? TANSU.palette : STUDY.palette, mix = mixer(pal), sunset = colour ? wormsHead() : [];
	const FRAME = colour ? [0, 6, 0, 4] : [7, 6, 7, 5];
	const SEPIA = ['#1c120a', '#3a2616', '#5e4228', '#8a6a46', '#b49a74', '#d8c6a2', '#f3e8cf'].map((h) => nearestInk(h, pal));
	const RED = nearestInk('#a33a28', pal), PINK = nearestInk('#d8a088', pal);
	// the shadow it casts, the frame, the mat
	for (let j = 0; j < fh + 3; j++) for (let i = 0; i < fw + 3; i++) {
		const x = fx + i, y = fy + j;
		if (i >= fw || j >= fh) { if (i > 2 && j > 2) p.set(x, y, 0); continue; }
		const e = Math.min(i, j, fw - 1 - i, fh - 1 - j);
		p.set(x, y, FRAME[Math.min(3, e)]);
	}
	const ix = fx + 2 + mat, iy = fy + 2 + mat;
	for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
		const c = px[Math.floor(y / k)][Math.floor(x / k)] ?? '#000000';
		if (!c && !colour) continue;
		const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
		const lum = (0.3 * cr + 0.59 * cg + 0.11 * cb) / 255, th = dither(x, y);
		let ink: number;
		if (colour) {
			const [a, b, t] = mix(sunset[Math.floor(y / k)][Math.floor(x / k)]);
			ink = t > th ? b : a;
		} else if (cr - cb > 40) ink = lum > 0.5 ? PINK : RED;
		else if (cr - cb > 14) ink = th < 0.5 ? PINK : SEPIA[5];
		// an etching's blacks are never quite black: the tones lifted a little toward the paper
		else { const v = Math.min(SEPIA.length - 1, Math.max(0, (0.15 + lum * 0.85) * (SEPIA.length - 1) + th - 0.5)); ink = SEPIA[Math.round(v)]; }
		p.set(ix + x, iy + y, ink);
	}
	// the nail it hangs from, and the cord up to it
	const nx = fx + Math.floor(fw / 2), ny = fy - 6;
	if (ny > r.y * CH) { for (let t = 0; t <= 6; t++) { p.set(nx - 12 + t * 2, ny + t, colour ? 3 : 7); p.set(nx + 12 - t * 2, ny + t, colour ? 3 : 7); } p.set(nx, ny - 1, 6); p.set(nx, ny, 8); }
	p.paint();
}

/** Worm's Head at sunset, as the Reel's banner draws it (the causeway, the flat inner head, the sun in the gap, the
 * pointed outer head, reeds on the cliff in front) but in colour: a dusk sky going from blue to gold, a red sun and
 * its path on a blue sea, the Head and the cliff in dark greens, the reeds dark with a few caught gold. 96 x 24. */
function wormsHead(): string[][] {
	const mixc = (a: string, b: string, t: number) => toHex(hexRgb(a).map((x, i) => x + (hexRgb(b)[i] - x) * Math.max(0, Math.min(1, t))));
	const px: string[][] = Array.from({ length: 24 }, () => Array(96).fill('#000000'));
	const set = (x: number, y: number, c: string) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < 96 && y >= 0 && y < 24) px[y][x] = c; };
	const rect = (x: number, y: number, w: number, h: number, c: string) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); };
	let n = 53;
	const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
	const hz = 14, sx = 61, sy = 10.2, sun = '#e8452c', glow = '#f6b26a';
	for (let y = 0; y < hz; y++) for (let x = 0; x < 96; x++) {
		const base = mixc(mixc('#4a6fa8', '#9a8fb8', y / 6), '#f2b072', (y - 5) / 9), dd = Math.hypot((x - sx) / 2.4, y - sy);
		set(x, y, dd < 7 ? mixc(glow, base, dd / 7) : base);
	}
	['.###.', '#####', '#####', '#####', '.###.'].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') set(sx - 2 + i, Math.round(sy) - 2 + j, sun); }));
	for (let y = hz; y < 24; y++) for (let x = 0; x < 96; x++) set(x, y, mixc('#3f78a8', '#173a5e', (y - hz) / 10));
	for (let y = hz + 1; y < 24; y++) {
		if (y % 2 === 0 && y > hz + 2) continue;
		const w = Math.floor((y - hz) / 3) + (r() < 0.5 ? 1 : 0);
		rect(sx - w, y, 2 * w + 1, 1, y < hz + 4 ? glow : r() < 0.6 ? '#f0c27a' : '#e07a4a');
	}
	const ridge = (x: number) => x < 20 ? 0 : x < 38 ? 1 : x < 44 ? 1 + (x - 38) * 0.75 : x < 55 ? 5.4 - (x - 44) * 0.04 : x < 59 ? 5 - (x - 55) * 1.1 : x < 63 ? 0.6 : x < 65 ? 0.6 + (x - 63) * 2.8 : x < 66 ? 6.4 : x < 68 ? 6.4 - (x - 66) * 2.4 : x < 74 ? 1.6 - (x - 68) * 0.16 : 0;
	for (let x = 0; x < 96; x++) { const h = Math.round(ridge(x)); for (let j = 0; j < h; j++) set(x, hz - h + j, j === 0 ? '#5f7a3e' : j < 2 ? '#3d5530' : '#2a3424'); }
	rect(20, hz, 54, 1, '#2a3424');
	for (let x = 0; x < 34; x++) { const h = Math.round(5.5 - x * 0.14 + Math.sin(x / 3) * 0.5); for (let j = 0; j < h; j++) set(x, 24 - h + j, j === 0 ? '#5d7f3a' : '#2e4424'); }
	for (let x = 80; x < 96; x++) { const h = Math.round(1 + (x - 80) * 0.2); for (let j = 0; j < h; j++) set(x, 24 - h + j, j === 0 ? '#5d7f3a' : '#2e4424'); }
	const reed = (x0: number, h: number, lean: number, c: string) => {
		for (let t = 0; t < h; t++) set(x0 + lean * (t / h) ** 2, 23 - t, c);
		const tx = x0 + lean, ty = 23 - h;
		for (let k = 0; k < 4; k++) { set(tx + k * 0.5 * Math.sign(lean || 1), ty - k, c); if (k % 2) set(tx + k * 0.5 * Math.sign(lean || 1) + 1, ty - k, c); }
	};
	for (let i = 0; i < 15; i++) reed(1 + r() * 32, 7 + r() * 9, 1 + r() * 2.5, r() < 0.25 ? '#d9b062' : '#1c2418');
	for (let i = 0; i < 12; i++) reed(81 + r() * 14, 6 + r() * 10, 0.5 + r() * 2, r() < 0.3 ? '#d9b062' : '#1c2418');
	return px;
}

/** A card-catalogue drawer: walnut, a brass frame holding a card (a tap on the card does what it says), a cup pull. */
function catalogue(g: Grid, r: Rect, card?: { text: string; tap?: () => void; ink?: number }) {
	const p = walnut(g, r, r.x * 5 + r.y);
	const x = r.x * CW, y = r.y * CH, w = r.w * CW, h = r.h * CH;
	for (let i = 0; i < w; i++) { p.set(x + i, y, 0); p.set(x + i, y + 1, 15); p.set(x + i, y + h - 1, 0); p.set(x + i, y + h - 2, 1); }
	for (let j = 0; j < h; j++) { p.set(x, y + j, 0); p.set(x + 1, y + j, 15); p.set(x + w - 1, y + j, 0); p.set(x + w - 2, y + j, 1); }
	const cy = r.y + Math.max(0, Math.floor((r.h - 2) / 2));
	let pullY = y + Math.floor(h / 2) - 3;
	if (card) {
		const n = Math.min(card.text.length + 2, r.w - 2), cx = r.x + Math.floor((r.w - n) / 2);
		// the brass frame round the card, its two screws
		const bx = cx * CW - 3, by = cy * CH - 3, bw = n * CW + 6, bh = CH + 6;
		for (let i = 0; i < bw; i++) { p.set(bx + i, by, 7); p.set(bx + i, by + 1, 6); p.set(bx + i, by + bh - 1, 7); p.set(bx + i, by + bh - 2, 6); }
		for (let j = 0; j < bh; j++) { p.set(bx, by + j, 7); p.set(bx + 1, by + j, 6); p.set(bx + bw - 1, by + j, 7); p.set(bx + bw - 2, by + j, 6); }
		for (const sx of [bx - 3, bx + bw + 1]) { p.set(sx, by + bh / 2 - 1, 6); p.set(sx + 1, by + bh / 2 - 1, 8); p.set(sx, by + bh / 2, 7); p.set(sx + 1, by + bh / 2, 6); }
		p.paint();
		g.fill({ x: cx, y: cy, w: n, h: 1 }, ' ', card.ink ?? 0, 4);
		g.text(cx + 1, cy, card.text.slice(0, n - 2), card.ink ?? 0, 4);
		name(g, cx, cy, card.text);
		if (card.tap) g.hit({ x: cx - 1, y: cy - 1, w: n + 2, h: 3 }, card.tap);
		pullY = by + bh + 4;
	} else p.paint();
	// the cup pull, under the card
	if (pullY + 5 < y + h - 2) {
		const q = new Plate(g, CW, CH, r), mx = x + Math.floor(w / 2);
		for (let i = -7; i <= 7; i++) for (let j = 0; j < 5; j++) {
			const inside = d(i / 7, (j - 0) / 5) <= 1;
			if (inside) q.set(mx + i, pullY + j, j === 0 ? 8 : Math.abs(i) > 5 || j === 4 ? 7 : j < 2 ? 6 : 0);
		}
		q.paint();
	}
}

/** The books of one shelf standing in a bay, each its own height, the run centred. */
function stand(g: Grid, open: (id: string) => void, list: Volume[], x: number, y: number, room: number, bay: number) {
	const widths = thicknesses(list, room), tall = bay - (bay >= 16 ? 3 : 1);
	let at = x + Math.floor((room - widths.reduce((a, b) => a + b, 0)) / 2);
	list.forEach((b, n) => {
		const fit = Math.ceil((Math.max(...b.lines.map((l) => l.length)) * CW + 42) / CH);
		const h = Math.max(Math.min(tall, fit), tall - b.short * (bay > 14 ? 2 : 1));
		const r = { x: at, y: y + bay - h, w: widths[n], h };
		spine(g, r, b);
		g.hit(r, () => open(b.id));
		at += widths[n];
	});
}

/** The niche the lamp stands in: its light on the back of the bay round it. The lamp is the lock (out, lit, low). */
function lampNiche(g: Grid, r: Rect, foot: Foot, moment: number, dress: Dress) {
	const reach = 70 + FLAME[moment % FLAMES][2] * 3;
	const p = walnut(g, r, r.x + 17, true);
	glow(p, r, (r.x + r.w / 2) * CW, (r.y + r.h) * CH - dress.flame, reach, foot.light ?? 'lit');
	p.paint();
	dress.lamp(g, r, moment, foot.light ?? 'lit');
	name(g, r.x, r.y, foot.act?.label ?? 'Log in');
	g.hit(r, foot.act?.tap ?? foot.tap);
}

/** The back of a bay, the lamp's light reaching into it from the side it stands on (if it does). */
function bayBack(g: Grid, r: Rect, seed: number, light?: { x: number; y: number; reach: number; how: 'out' | 'lit' | 'low' }, painted = false, dress: Dress = dressed()) {
	const p = painted && dress.panel ? dress.panel(g, r, seed) : walnut(g, r, seed, true);
	if (light && !(painted && dress.panel)) glow(p, r, light.x, light.y, light.reach, light.how);
	// the shadow the board above throws
	for (let i = r.x * CW; i < (r.x + r.w) * CW; i++) for (let j = 0; j < 6; j++) if (j < 3 || dither(i, j) < 0.5) p.set(i, r.y * CH + j, 0);
	p.paint();
}

/**
 * What the study case is dressed in: its colours, its lamp (and how high its flame stands, for the glow), the
 * picture hung between the shelves, the drawers at the foot, and whether a seal is pressed by the name.
 */
interface Dress {
	dialect: Dialect;
	flame: number;
	lamp: (g: Grid, r: Rect, moment: number, light: 'out' | 'lit' | 'low') => void;
	picture: (g: Grid, r: Rect) => void;
	drawer: (g: Grid, r: Rect, card?: { text: string; tap?: () => void; ink?: number }) => void;
	seal?: boolean;
	/** the back panels of the bays the books stand in, painted (in place of the wood); returns the plate to finish */
	panel?: (g: Grid, r: Rect, seed: number) => Plate;
}
const WALNUT: Dress = { dialect: STUDY, flame: 62, lamp: (g, r, m, l) => lamp(g, r, m, l, false, [8, 6, 7]), picture: print, drawer: catalogue };

/**
 * The tansu: the same plain case in dark keyaki, a paper lantern (andon) in the niche, almond blossom painted on
 * the panels, Worm's Head in colour in a black lacquer frame, and tansu drawers with iron ring pulls and paper tags.
 * The same slots as the walnut study, so everything drawn for one is drawn for the other.
 */
export const TANSU: Dialect = {
	// 0 sumi, 1 deep keyaki, 2 keyaki, 3 dim, 4 washi, 5 paper, 6 gold leaf, 7 old iron, 8 lamplight, 9 vermilion,
	// 10-12 the cloths (as the study), 13 deep teal, 14 plum, 15 lit keyaki
	palette: ['#0e0a08', '#1e1511', '#33241a', '#b5a88c', '#efe6d0', '#fbf6ea', '#c9a24e', '#5a4a3a', '#f6d79a', '#b8402c', STYLE.forrester.cloth, STYLE.dispatch.cloth, STYLE.notes.cloth, '#2f5d6e', '#5e3e60', '#5a3e2a'],
	ground: 0, ink: 4, dim: 3, warn: 8, accent: 6, rule: 2, good: 6, wall: 0, dark: true
};

/** Almond Blossom painted on the back panels, as Van Gogh painted it: the blue-green sky in short flowing strokes,
 * a dark branch reaching in from a top corner of each bay (and a second across a wide one), white five-petalled
 * flowers with pink hearts, red buds. Kept high, where it shows over the books. */
function blossomPanel(g: Grid, r: Rect, seed: number): Plate {
	const l = LOOKS.find((k) => k.name === 'blossom')!, pal = TANSU.palette, ink = (h: string) => inkFor(h, pal);
	const p = lay(g, r, l.back, seed * 7 + 3, pal);
	const bark = ink('#2e241a'), lit = ink('#6b5238'), petal = ink('#f6f1e4'), shade = ink('#cfe0d6'), heart = ink('#d9908a'), bud = ink('#b8402c');
	const x0 = r.x * CW, y0 = r.y * CH, w = r.w * CW, h = r.h * CH;
	let n = (seed * 2654435761) >>> 0;
	const rnd = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
	const flower = (fx: number, fy: number) => {
		fx = Math.round(fx); fy = Math.round(fy);
		if (rnd() > 0.82) { for (const [i, j] of [[0, 0], [1, 0], [0, -1], [1, -1], [0, 1]]) p.set(fx + i, fy + j, bud); return; }
		for (let k = 0; k < 5; k++) {
			const a = (k / 5) * Math.PI * 2 - 0.4 + rnd() * 0.3, ox = Math.round(Math.cos(a) * 3), oy = Math.round(Math.sin(a) * 3);
			for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i * i + j * j < 2) p.set(fx + ox + i, fy + oy + j, j > 0 ? shade : petal);
		}
		for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.set(fx + i, fy + j, (i + j) % 2 ? bud : heart);
	};
	const branch = (x: number, y: number, a: number, len: number, thick: number, depth: number) => {
		for (let t = 0; t < len; t++) {
			a += (rnd() - 0.5) * 0.16;
			x += Math.cos(a); y += Math.sin(a);
			const bx = Math.round(x), by = Math.round(y);
			if (bx < x0 - 4 || bx >= x0 + w + 4 || by < y0 || by >= y0 + h) return;
			for (let k = 0; k < thick; k++) p.set(bx, by + k, k === 0 ? lit : bark);
			if (depth > 0 && t > 10 && rnd() < 0.04) branch(x, y, a + (rnd() < 0.5 ? -0.9 : 0.7), len * 0.45, Math.max(1, thick - 1), depth - 1);
			if (t > 6 && rnd() < (depth === 0 ? 0.13 : 0.05)) flower(bx + (rnd() - 0.5) * 8, by - 2 + (rnd() - 0.5) * 8);
		}
		flower(x, y);
	};
	const left = seed % 2 === 1;
	branch(left ? x0 - 2 : x0 + w + 1, y0 + 10 + rnd() * 8, left ? 0.2 : Math.PI - 0.2, Math.min(w * 0.75, 240), 3, 2);
	if (w > 360) branch(left ? x0 + w + 1 : x0 - 2, y0 + 24 + rnd() * 10, left ? Math.PI - 0.3 : 0.3, Math.min(w * 0.45, 200), 3, 2);
	return p;
}

/** A tansu drawer: keyaki, iron corner plates, an iron ring pull (kan) on its plate; a paper tag tied above it
 * when there is something to say (a tap on the tag does it). */
function tansuDrawer(g: Grid, r: Rect, card?: { text: string; tap?: () => void; ink?: number }) {
	const p = walnut(g, r, r.x * 5 + r.y + 3);
	const x = r.x * CW, y = r.y * CH, w = r.w * CW, h = r.h * CH;
	for (let i = 0; i < w; i++) { p.set(x + i, y, 0); p.set(x + i, y + 1, 15); p.set(x + i, y + h - 1, 0); p.set(x + i, y + h - 2, 1); }
	for (let j = 0; j < h; j++) { p.set(x, y + j, 0); p.set(x + 1, y + j, 15); p.set(x + w - 1, y + j, 0); p.set(x + w - 2, y + j, 1); }
	// iron corner plates, cut on the diagonal, a rivet in each
	for (const [cx, cy, sx, sy] of [[x + 2, y + 2, 1, 1], [x + w - 3, y + 2, -1, 1], [x + 2, y + h - 3, 1, -1], [x + w - 3, y + h - 3, -1, -1]]) {
		for (let j = 0; j < 8; j++) for (let i = 0; i < 8 - j; i++) p.set(cx + i * sx, cy + j * sy, i + j === 7 ? 0 : 7);
		p.set(cx + 2 * sx, cy + 2 * sy, 3);
	}
	const mx = x + Math.floor(w / 2);
	let ky = y + Math.floor(h / 2) - 4;
	if (card) {
		const n = Math.min(card.text.length + 2, r.w - 4), cx = r.x + Math.floor((r.w - n) / 2), cy = r.y + Math.max(0, Math.floor((r.h - 3) / 2));
		p.paint();
		// the tag: washi, its corners clipped, on a string through a hole at its left
		g.fill({ x: cx, y: cy, w: n, h: 1 }, ' ', card.ink ?? 0, 4);
		const t = new Plate(g, CW, CH, r);
		for (const [i, j] of [[0, 0], [0, CH - 1], [n * CW - 1, 0], [n * CW - 1, CH - 1]]) t.set(cx * CW + i, cy * CH + j, 2);
		for (let j = 0; j < 3; j++) t.set(cx * CW + 3, cy * CH + 7 + j, 2);
		for (let k = 0; k < 10; k++) t.set(cx * CW - k, cy * CH + 8 - Math.round(k / 3), 4);
		t.paint();
		g.text(cx + 1, cy, card.text.slice(0, n - 2), card.ink ?? 0, 4);
		name(g, cx, cy, card.text);
		if (card.tap) g.hit({ x: cx - 1, y: cy - 1, w: n + 2, h: 3 }, card.tap);
		ky = (cy + 1) * CH + 4;
	}
	const q = card ? new Plate(g, CW, CH, r) : p;
	if (ky + 12 < y + h - 3) {
		// the ring pull: a small iron plate, a ring hanging from it
		for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) q.set(mx + i, ky + j, Math.abs(i) === 5 || Math.abs(j) === 2 ? 0 : 7);
		for (let t = 0; t <= 20; t++) { const a = Math.PI * (t / 20); q.set(mx + Math.round(Math.cos(a) * 7), ky + 3 + Math.round(Math.sin(a) * 7), 7); q.set(mx + Math.round(Math.cos(a) * 6), ky + 3 + Math.round(Math.sin(a) * 6), 0); }
	}
	q.paint();
}

const TANSU_DRESS: Dress = { dialect: TANSU, flame: 40, lamp: (g, r, m, l) => andon(g, r, m, l, false), picture: (g, r) => print(g, r, true), drawer: tansuDrawer, seal: true, panel: blossomPanel };
/** How the study is dressed: the tansu when asked for (?look=tansu), else walnut. */
const dressed = (): Dress => (askedLook() === 'walnut' ? WALNUT : TANSU_DRESS);
/** The colours of the case the Library is in now, for its own pages to match. */
export const caseDialect = (): Dialect => dressed().dialect;

function study(g: Grid, open: (id: string) => void, foot: Foot, moment: number, dress: Dress = dressed()) {
	g.clear(4, 0);
	const wide = g.cols >= 76;
	const W = wide ? Math.min(84, g.cols - 4) : g.cols, x0 = Math.floor((g.cols - W) / 2), inner = W - 2, xi = x0 + 1;
	const crown = 4, band = wide ? (g.rows >= 30 ? 5 : 4) : g.rows >= 44 ? 6 : 5, plinth = wide ? 0 : g.rows >= 44 ? 6 : 4;
	// below the crown: the bays, a board under each (and under the print between them on a phone), the foot, a plinth board
	const bays = wide ? 1 : 2, boards = wide ? 1 : 3, rest = crown + band + plinth + boards + 1;
	const bay = Math.min(wide ? 20 : 99, Math.floor((g.rows - rest) / bays));
	const height = rest + bays * bay;
	const top = Math.max(0, Math.floor((g.rows - height) / 2));
	cornice(g, { x: x0, y: top, w: W, h: crown }, dress.seal);
	let y = top + crown;
	const reach = 90 + FLAME[moment % FLAMES][2] * 3, how = foot.light ?? 'lit';
	const niche = wide ? 9 : Math.max(6, Math.min(9, inner - 1 - VOLUMES.slice(5).reduce((a, b) => a + b.wide, 0)));
	const shelves: Volume[][] = wide ? [VOLUMES] : [VOLUMES.slice(0, 5), VOLUMES.slice(5)];
	const sides = (from: number, h: number) => { stile(g, { x: x0, y: from, w: 1, h }, true); stile(g, { x: x0 + W - 1, y: from, w: 1, h }, false); };
	shelves.forEach((list, n) => {
		const withLamp = n === shelves.length - 1, room = withLamp ? inner - niche - 1 : inner;
		const lampAt = { x: (xi + room + 1 + niche / 2) * CW, y: (y + bay) * CH - dress.flame, reach: reach * 1.6, how };
		bayBack(g, { x: xi, y, w: room, h: bay }, 3 + n, withLamp ? lampAt : undefined, true);
		stand(g, open, list, xi, y, room, bay);
		if (withLamp) {
			stile(g, { x: xi + room, y, w: 1, h: bay }, false);
			lampNiche(g, { x: xi + room + 1, y, w: niche, h: bay }, foot, moment, dress);
		}
		sides(y, bay);
		y += bay;
		studyBoard(g, { x: x0, y, w: W, h: 1 }, 11 + n);
		y += 1;
		if (n === 0 && !wide) {
			// between the shelves, the print
			bayBack(g, { x: xi, y, w: inner, h: band }, 7);
			dress.picture(g, { x: xi, y, w: inner, h: band });
			sides(y, band);
			y += band;
			studyBoard(g, { x: x0, y, w: W, h: 1 }, 13);
			y += 1;
		}
	});
	// the foot: card-catalogue drawers; on a laptop the print hangs between two of them
	const fh = wide ? band : plinth, third = Math.floor(W / 3);
	const sync = foot.act ? { text: foot.act.label, tap: foot.act.tap } : foot.note ? { text: foot.note, ink: 9 } : undefined;
	if (wide) {
		dress.drawer(g, { x: x0, y, w: third, h: fh }, sync);
		bayBack(g, { x: x0 + third, y, w: W - third * 2, h: fh }, 5);
		dress.picture(g, { x: x0 + third, y, w: W - third * 2, h: fh });
		dress.drawer(g, { x: x0 + W - third, y, w: third, h: fh }, { text: foot.label, tap: foot.tap });
	} else {
		const half = Math.floor(W / 2);
		dress.drawer(g, { x: x0, y, w: half, h: fh }, sync);
		dress.drawer(g, { x: x0 + half, y, w: W - half, h: fh }, { text: foot.label, tap: foot.tap });
	}
	y += fh;
	if (y < g.rows) studyBoard(g, { x: x0, y, w: W, h: 1 }, 17);
}

/** Whether the Library is in its own study case (no painting asked for, nor the old cases). */
export const studying = () => !look() && askedLook() !== 'giverny';

/** The Library's own pages (keys and data, a book not written yet): cream paper in the walnut case's colours. */
export const LEDGER: Dialect = { palette: STUDY.palette, ground: 5, ink: 0, dim: 15, warn: 9, accent: 9, rule: 3, good: 10, wall: 2, dark: false };

/** A page of the Library's own: walnut down each side, a brass hairline, cream paper between. Returns the paper. */
/** The Library's own pages, in the colours of the case it is in. */
export const ledger = (): Dialect => ({ ...LEDGER, palette: caseDialect().palette });

export function studyPage(g: Grid): Rect {
	const side = g.cols >= 76 ? Math.floor((g.cols - 64) / 2) : 2;
	g.clear(LEDGER.ink, LEDGER.ground);
	stile(g, { x: 0, y: 0, w: side, h: g.rows }, true);
	stile(g, { x: g.cols - side, y: 0, w: side, h: g.rows }, false);
	const p = new Plate(g, CW, CH);
	for (let j = 0; j < g.rows * CH; j++) for (const x of [side * CW + 2, (g.cols - side) * CW - 3]) p.set(x, j, 6);
	p.paint();
	return { x: side, y: 0, w: g.cols - side * 2, h: g.rows };
}
