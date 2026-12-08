/**
 * shelf.ts - the Library itself: an oak bookcase with a moulded cornice, a brass name plate and an oil
 * lamp. Each spine carries its title and a small gilt tool from its subject; a tap takes the book down.
 */
import { Grid, shade, type Rect } from '../core/pterm.ts';
import { Plate } from '../core/tiles.ts';
import { pic, blackletter, button, grain, name, sideways, CW, CH, LAMP } from '../core/widgets.ts';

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
	{ id: 'larder', lines: ['Larder', 'and Stove'], leather: 11, label: 9, wide: 7, short: 0 },
	{ id: 'forrester', lines: ['The', 'Forrester'], leather: 15, label: 11, wide: 6, short: 0 },
	{ id: 'reel', lines: ['Reel', 'Ledger'], leather: 13, label: 0, wide: 6, short: 1 },
	{ id: 'rosetta', lines: ['Rosetta'], leather: 2, label: 0, wide: 6, short: 0 },
	{ id: 'hours', lines: ['Book of', 'Hours'], leather: 9, label: 0, wide: 7, short: 1 },
	{ id: 'dispatch', lines: ['The', 'Dispatch'], leather: 3, ink: 0, label: 4, wide: 6, short: 2 },
	{ id: 'notes', lines: ['Commonplace'], leather: 9, label: 0, wide: 5, short: 1 },
	{ id: 'grimoire', lines: ['Grimoire'], leather: 14, label: 0, wide: 6, short: 0 },
	{ id: 'broadside', lines: ['Broadside'], leather: 13, label: 9, wide: 5, short: 1 },
	{ id: 'torpor', lines: ['Torpor'], leather: 0, label: 9, wide: 5, short: 2 }
];

function spine(g: Grid, r: Rect, b: Volume) {
	const dark = b.ink === 0, gilt = dark ? 0 : 6;
	g.fill(r, ' ', b.ink ?? 4, b.leather);
	const x = r.x * CW, y = r.y * CH, w = r.w * CW, h = r.h * CH;
	const p = new Plate(g, CW, CH, r);
	// a rounded back: shadow down one side, a catch of light down the other
	for (let j = 0; j < h; j++) {
		p.set(x, y + j, 0); p.set(x + 1, y + j, 0);
		p.set(x + w - 1, y + j, 0); p.set(x + w - 2, y + j, shade(b.leather, 1));
		p.set(x + 2, y + j, shade(b.leather, 2));
		if (j % 7 > 1) p.set(x + 5, y + j, b.leather === 0 ? 1 : dark ? 4 : shade(4, 1));
	}
	// raised bands over the sewing cords
	for (const at of [5, 12, h - 42, h - 9]) for (let i = 2; i < w - 2; i++) { p.set(x + i, y + at - 1, 0); p.set(x + i, y + at, gilt); p.set(x + i, y + at + 1, gilt); p.set(x + i, y + at + 2, shade(b.leather, 1)); }
	// the title label, ruled in gold
	const long = Math.max(...b.lines.map((l) => l.length)) * CW + 10;
	const top = y + 16 + Math.max(0, Math.floor((h - 58 - long) / 2));
	for (let j = 0; j < long; j++) for (let i = 4; i < w - 4; i++) p.set(x + i, top + j, j < 2 || j >= long - 2 ? gilt : b.label);
	// the tool, at the foot
	const tool = TOOLS[b.id], cx = x + w / 2, cy = y + h - 25;
	for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) if (tool(i, j)) p.set(cx + i, cy + j, gilt);
	p.paint();
	const letters = pic(g);
	const lw = 15, from = x + Math.floor((w - b.lines.length * lw) / 2);
	b.lines.forEach((l, n) => sideways(letters, from + n * lw, top + Math.floor((long - l.length * CW) / 2), l));
	letters.ink(b.label === 4 ? 0 : 4);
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
function lamp(g: Grid, r: Rect, moment: number) {
	const [lean, rise, reach] = FLAME[moment % FLAMES];
	const p = new Plate(g, CW, CH, r);
	const cx = (r.x + r.w / 2) * CW, foot = (r.y + r.h) * CH - 1;
	const flameY = foot - 62;
	for (let y = r.y * CH; y <= foot; y++) for (let x = r.x * CW; x < (r.x + r.w) * CW; x++) {
		const far = d(x - cx, (y - flameY) * 0.8) - reach;
		if ((far < 20 && (x + y) % 3 === 0) || (far < 34 && x % 4 === 0 && y % 4 === 0) || (far < 46 && x % 8 === 0 && y % 8 === 4)) p.set(x, y, 7);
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
	const tip = 16 + rise;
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
	return w;
}

export function shelf(g: Grid, open: (id: string) => void, foot: { label: string; note: string; tap: () => void; act?: { label: string; tap: () => void } }, moment = 0) {
	g.clear(s.ink, 0);
	const wide = g.cols >= 76;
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
		if (last) lamp(g, { x: x0 + post + inner - 7, y: top, w: 7, h: bay - 2 }, moment);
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
