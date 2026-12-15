/**
 * shelf.ts - the Library itself. On a laptop an oak bookcase with a moulded cornice, a brass name plate and an oil
 * lamp; on a phone a lacquered tansu filling the screen (drawers, a bonsai, a paper lantern in its niche, the lock
 * on the lowest drawer). Each spine carries its title and a small gilt tool from its subject; a tap takes the book down.
 */
import { Grid, shade, type Rect } from '../core/pterm.ts';
import { Plate } from '../core/tiles.ts';
import { STYLE } from '../books/style.ts';
import { nearestInk } from '../books/banner.ts';
import { look, lay, scene, inkFor, grain as woodgrain } from './looks.ts';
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
function lamp(g: Grid, r: Rect, moment: number, light: 'out' | 'lit' | 'low' = 'lit') {
	const [lean, rise, reach0] = FLAME[moment % FLAMES], reach = light === 'low' ? reach0 - 22 : reach0;
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, foot = (r.y + r.h) * CH - 1;
	const flameY = foot - 62;
	for (let y = r.y * CH; y <= foot; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const far = d(x - cx, (y - flameY) * 0.8) - reach;
		if (light !== 'out' && ((far < 20 && (x + y) % 3 === 0) || (far < 34 && x % 4 === 0 && y % 4 === 0) || (far < 46 && x % 8 === 0 && y % 8 === 4))) p.set(x, y, 7);
	}
	const turned = (from: number, to: number, half: (t: number) => number, ink: (x: number, w: number) => number) => {
		for (let y = from; y <= to; y++) { const w = half((y - from) / Math.max(1, to - from)); for (let x = -w; x <= w; x++) p.set(cx + x, y, ink(x, w)); }
	};
	const brass = (x: number, w: number) => (x <= -w + 1 || x >= w - 1 ? 0 : x < -w / 3 ? 5 : x > w / 3 ? 15 : 6);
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
export const shelfDialect = (cols: number): Dialect => look()?.dialect ?? (cols >= 76 ? LAMP : GIVERNY);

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
function andon(g: Grid, r: Rect, moment: number, light: 'out' | 'lit' | 'low' = 'lit') {
	const lit = light !== 'out', low = light === 'low';
	const [, rise, reach] = FLAME[moment % FLAMES];
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, foot = (r.y + r.h) * CH - 1, bw = Math.min(r.w * CW - 16, 34), top = foot - Math.min(r.h * CH - 18, 76);
	const midY = (top + foot) / 2;
	for (let y = r.y * CH + 5; y <= foot; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const far = d((x - cx) * 0.9, (y - midY) * 0.7) - bw / 2 - reach;
		if (lit && ((far < 6 && (x + y) % 2 === 0) || (!low && far < 16 && (x + y) % 3 === 0) || (!low && far < 28 && x % 4 === 0 && y % 4 === 0))) p.set(x, y, far < 6 ? 8 : far < 16 ? 7 : 6);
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
