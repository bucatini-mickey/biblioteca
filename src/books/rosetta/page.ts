/**
 * books.ts - one page for each book that has a direction, all on the same foundation: the grid, the 8 x 16
 * face, the back button top left, the same buttons and taps. What a book changes is its dialect: colours,
 * frame, heading and motif, each motif taken from something real in its subject.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Pic } from '../../core/tiles.ts';
import { pic, big, blackletter, button, CW, CH, type Dialect } from '../../core/widgets.ts';
import { rune, line } from './runes.ts';

export type Open = (page: string) => void;

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;
const seeded = (seed: number) => { let n = 0; return () => noise(seed, ++n); };

function back(g: Grid, s: Dialect, x: number, y: number, open: Open, to = 'shelf', label = '< Library') {
	button(g, s, x, y, label);
	g.hit({ x, y, w: label.length + 2, h: 2 }, () => open(to));
}

const dialect = (palette: string[], dark = true): Dialect => ({ palette, ground: 0, ink: 4, dim: 3, warn: 8, accent: 6, rule: 2, good: 10, wall: 0, dark });

// ---- runestone: Rosetta, the language book ----------------------------------------------------------------

export const STONE = dialect(['#26282b', '#17181a', '#585b60', '#bdb8ab', '#eee9db', '#fffaf0', '#e8694f', '#a83a28', '#ff9478', '#8c2c1e', '#8cc878', '#2e6038', '#6a9ed8', '#243874', '#a064be', '#3a3d41']);

function granite(g: Grid) {
	g.clear(4, 0);
	const p = pic(g);
	for (let y = 0; y < g.rows * CH; y += 2) for (let x = 0; x < g.cols * CW; x += 2) if (noise(x, y) > 0.955) p.rect(x, y, 2, 2);
	p.ink(15);
}

/** The ribbon a runestone's letters run inside, ending in the serpent's head. */
function serpent(g: Grid, s: Dialect, word: string) {
	const W = g.cols * CW, H = g.rows * CH, a = 2, b = 25;
	const cut = pic(g);
	const edge = (inset: number, y0: number) => {
		line(cut, inset, y0, inset, inset + 6);
		line(cut, inset, inset + 6, inset + 6, inset);
		line(cut, inset + 6, inset, W - inset - 8, inset);
		line(cut, W - inset - 8, inset, W - inset - 2, inset + 6);
		line(cut, W - inset - 2, inset + 6, W - inset - 2, y0);
	};
	edge(a, H - 26);
	edge(b, H - 26);
	// head at one end, curled tail at the other
	const hx = a, hy = H - 26;
	line(cut, hx, hy, hx + 2, hy + 16); line(cut, hx + 2, hy + 16, hx + 12, hy + 22); line(cut, hx + 12, hy + 22, hx + 24, hy + 14); line(cut, hx + 24, hy + 14, b, hy);
	cut.rect(hx + 9, hy + 6, 5, 5);
	const tx = W - b;
	line(cut, tx, hy, tx + 4, hy + 18); line(cut, tx + 4, hy + 18, tx + 18, hy + 20); line(cut, tx + 18, hy + 20, W - a - 2, hy);
	cut.ink(s.dim);
	const paint = pic(g);
	let n = 0;
	const next = () => word[n++ % word.length];
	for (let y = H - 50; y > 34; y -= 18) rune(paint, 10, y, next(), 1);
	for (let x = 34; x < W - 40; x += 14) rune(paint, x, 8, next(), 1);
	for (let y = 36; y < H - 36; y += 18) rune(paint, W - 19, y, next(), 1);
	paint.ink(s.accent);
}

// each course's own band: a square 32 x 32, drawn from something of that tongue
type Motif = (p: Pic, x: number, y: number) => void;
const each = (p: Pic, x: number, y: number, on: (i: number, j: number) => boolean) => {
	for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (on(i, j)) p.dot(x + i, y + j);
};
/** Two strands of a plait, each passing over then under. */
const plait: Motif = (p, x, y) => each(p, x, y, (i, j) => {
	const a = 16 + 9 * Math.sin((i / 16) * Math.PI), b = 32 - a;
	const over = Math.floor(i / 16) % 2 === 0;
	const near = (c: number) => Math.abs(j - c);
	return (near(a) < 3 && (over || near(b) > 5)) || (near(b) < 3 && (!over || near(a) > 5));
});
/** A tin-glazed tile: quarter rounds in the corners, a flower at the middle. */
const azulejo: Motif = (p, x, y) => each(p, x, y, (i, j) => {
	const c = Math.min(Math.hypot(i, j), Math.hypot(31 - i, j), Math.hypot(i, 31 - j), Math.hypot(31 - i, 31 - j));
	const dx = i - 15.5, dy = j - 15.5, r = Math.hypot(dx, dy);
	return Math.abs(c - 10) < 1.5 || c < 4 || r < 3 || (r < 5 + 5 * Math.abs(Math.cos(2 * Math.atan2(dy, dx))) && r > 4.5) || i === 0 || j === 0 || i === 31 || j === 31;
});
/** A Roman arch: wedge stones round a half circle on two piers. */
const arch: Motif = (p, x, y) => each(p, x, y, (i, j) => {
	const dx = i - 15.5, dy = j - 17, r = Math.hypot(dx, dy);
	const ring = dy <= 0 && r >= 8 && r <= 15;
	const joint = ring && Math.abs((Math.atan2(-dy, dx) / Math.PI) * 7 % 1 - 0.5) > 0.42;
	const pier = dy > 0 && Math.abs(dx) >= 8 && Math.abs(dx) <= 15 && j % 5 !== 0;
	return (ring && !joint) || pier || j >= 30;
});
/** The green star. */
const star: Motif = (p, x, y) => each(p, x, y, (i, j) => {
	const pts = Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 6.5 : 16, a = -Math.PI / 2 + (k * Math.PI) / 5; return [15.5 + r * Math.cos(a), 17 + r * Math.sin(a)]; });
	let inside = false;
	for (let a = 0, b = 9; a < 10; b = a++) if (pts[a][1] > j !== pts[b][1] > j && i < ((pts[b][0] - pts[a][0]) * (j - pts[a][1])) / (pts[b][1] - pts[a][1]) + pts[a][0]) inside = !inside;
	return inside;
});
/** Seigaiha: overlapping waves, each three rings, the lower row lying over the upper. */
const waves: Motif = (p, x, y) => each(p, x, y, (i, j) => {
	for (let row = 4; row >= 0; row--) for (let col = -1; col <= 2; col++) {
		const r = Math.hypot(i - (col * 32 + (row % 2) * 16), j - row * 8 - 8);
		if (r <= 16) return Math.floor(r / 2.7) % 2 === 1;
	}
	return false;
});
/** Xicalcoliuhqui, the stepped fret: a stair that turns into a hook. */
const FRET = ['#.......', '##......', '###.....', '####....', '#####...', '######..', '###.....', '########'];
const FRET2 = ['########', '.......#', '..####.#', '..#..#.#', '..#.##.#', '..#....#', '..######', '........'];
const fret: Motif = (p, x, y) => each(p, x, y, (i, j) => (i < 16 ? FRET[j >> 2]?.[i >> 1] : FRET2[j >> 2]?.[(i - 16) >> 1]) === '#');
/** The Morse for "cq", the call to anyone listening. */
const morse: Motif = (p, x, y) => ['-.-.', '--.-'].forEach((word, row) => {
	let at = 0;
	for (const c of word) { p.rect(x + at, y + 8 + row * 12, c === '-' ? 7 : 3, 4); at += c === '-' ? 9 : 5; }
});

export interface Course { id: string; name: string; word: string; means: string; motif: Motif; ink: number; from: string; }
export const COURSES: Course[] = [
	{ id: 'cymraeg', name: 'Cymraeg', word: 'Bore da', means: 'good morning', motif: plait, ink: 10, from: 'two-strand plait' },
	{ id: 'espanol', name: 'Español', word: 'Hola', means: 'hello', motif: azulejo, ink: 12, from: 'glazed tile' },
	{ id: 'latina', name: 'Lingua Latina', word: 'Salve', means: 'hello', motif: arch, ink: 3, from: 'arch of wedge stones' },
	{ id: 'esperanto', name: 'Esperanto', word: 'Saluton', means: 'hello', motif: star, ink: 10, from: 'the green star' },
	{ id: 'nihongo', name: 'Japanese', word: 'Ohayou', means: 'good morning', motif: waves, ink: 12, from: 'blue sea waves' },
	{ id: 'nahuatl', name: 'Nahuatlahtolli', word: 'Niltze', means: 'hello', motif: fret, ink: 6, from: 'stepped fret' },
	{ id: 'morse', name: 'Morse', word: '-.-. --.-', means: 'cq: anyone there?', motif: morse, ink: 6, from: 'the call itself' }
];

export function rosetta(g: Grid, s: Dialect, open: Open) {
	granite(g);
	serpent(g, s, 'rosetta');
	const wide = g.cols >= 76;
	back(g, s, 4, 2, open);
	const title = pic(g);
	[...'rosetta'].forEach((c, i) => rune(title, Math.floor((g.cols * CW - 7 * 18) / 2) + i * 18, 3 * CH + 6, c, 2));
	title.ink(s.ink);
	const name = 'Rosetta';
	g.text(Math.floor((g.cols - name.length) / 2), 6, name, s.dim);
	const step = wide ? 3 : Math.max(3, Math.floor((g.rows - 11) / COURSES.length));
	COURSES.forEach((c, n) => {
		const col = wide ? Math.floor(n / 4) : 0, row = wide ? n % 4 : n;
		const x = wide ? Math.floor(g.cols / 2) - 28 + col * 32 : 5, y = 8 + row * step;
		const p = pic(g);
		c.motif(p, x * CW, y * CH);
		p.ink(c.ink);
		g.text(x + 6, y, c.name, s.ink);
		g.text(x + 6, y + 1, c.word, s.dim);
		g.hit({ x, y, w: 26, h: 3 }, () => open(c.id));
	});
}

export function course(g: Grid, s: Dialect, c: Course, open: Open) {
	granite(g);
	const band = pic(g);
	for (let x = 0; x < g.cols * CW; x += 32) { c.motif(band, x, 2 * CH); c.motif(band, x, g.rows * CH - 3 * CH); }
	band.ink(c.ink);
	back(g, s, 1, 0, open, 'rosetta', '< Courses');
	const mid = (str: string, y: number, fg: number) => g.text(Math.floor((g.cols - str.length) / 2), y, str, fg);
	mid(c.name, 6, s.accent);
	const p = pic(g);
	const k = Math.min(4, Math.floor((g.cols * CW - 16) / (c.word.length * CW)));
	big(p, Math.floor((g.cols * CW - c.word.length * CW * k) / 2), 9 * CH, c.word, k);
	p.ink(s.ink);
	mid(c.means, 14, s.dim);
	const x = Math.floor(g.cols / 2) - 10;
	button(g, s, button(g, s, x, 17, 'Listen') + 2, 17, 'Practise', true);
	mid(`motif: ${c.from}`, g.rows - 5, s.dim);
}

