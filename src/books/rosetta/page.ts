/**
 * books.ts - one page for each book that has a direction, all on the same foundation: the grid, the 8 x 16
 * face, the back button top left, the same buttons and taps. What a book changes is its dialect: colours,
 * frame, heading and motif, each motif taken from something real in its subject.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Pic } from '../../core/tiles.ts';
import { pic, big, blackletter, button, CW, CH, type Dialect } from '../../core/widgets.ts';
import { rune, line } from './runes.ts';
import { wrap, name as label, mark, marks as glyphs } from '../../core/widgets.ts';
import * as H from './hangul.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, kit } from '../../shell/kit.ts';
import * as M from './morse.ts';
import * as C from './cards.ts';

export type Open = (page: string) => void;

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;
const seeded = (seed: number) => { let n = 0; return () => noise(seed, ++n); };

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
/** Heaven, earth and man: the dot, the flat line and the standing line every Hangeul vowel is built from. */
const trio: Motif = (p, x, y) => each(p, x, y, (i, j) => Math.hypot(i - 9, j - 10) <= 4 || (j >= 25 && j <= 27 && i >= 2 && i <= 20) || (i >= 25 && i <= 27 && j >= 2 && j <= 29));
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
	{ id: 'hangul', name: 'Hangeul', word: 'Annyeong', means: 'hi', motif: trio, ink: 12, from: 'heaven, earth and man' },
	{ id: 'morse', name: 'Morse', word: '-.-. --.-', means: 'cq: anyone there?', motif: morse, ink: 6, from: 'the call itself' }
];

export function rosetta(g: Grid, s: Dialect, open: Open) {
	granite(g);
	serpent(g, s, 'rosetta');
	const wide = g.cols >= 76;
	corner(g, s, 4, 2, () => open('shelf'));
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
		label(g, x + 6, y, c.name);
		g.text(x + 6, y + 1, c.word, s.dim);
		g.hit({ x, y, w: 26, h: 3 }, () => open(c.id));
	});
}

export function course(g: Grid, s: Dialect, c: Course, open: Open) {
	granite(g);
	const band = pic(g);
	for (let x = 0; x < g.cols * CW; x += 32) { c.motif(band, x, 2 * CH); c.motif(band, x, g.rows * CH - 3 * CH); }
	band.ink(c.ink);
	corner(g, s, 2, 0, () => open('shelf'), { label: '< Courses', tap: () => open('rosetta') });
	const mid = (str: string, y: number, fg: number) => g.text(Math.floor((g.cols - str.length) / 2), y, str, fg);
	mid(c.name, 6, s.accent);
	const p = pic(g);
	const k = Math.min(4, Math.floor((g.cols * CW - 16) / (c.word.length * CW)));
	big(p, Math.floor((g.cols * CW - c.word.length * CW * k) / 2), 9 * CH, c.word, k);
	p.ink(s.ink);
	mid(c.means, 14, s.dim);
	mid('The course is not on this', 17, s.dim);
	mid('device yet: sync, or load a copy.', 18, s.dim);
	mid(`motif: ${c.from}`, g.rows - 5, s.dim);
}


const LANG_OF: Record<string, string> = { cymraeg: 'cy', espanol: 'es', latina: 'la', esperanto: 'eo', nihongo: 'ja', nahuatl: 'nah' };
const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The book: the hall of courses, a stone for each. */
export function rosettaBook(): Book {
	const k = kit(STONE), s = STONE;
	let at = '';
	let room: 'Hear' | 'Send' | 'Table' = 'Hear';
	let asked = '';
	const before: string[] = [];
	let answered = '';
	let sending = '';
	let marks = '';
	let pressed = 0;
	let down = false;
	let wait: ReturnType<typeof setTimeout> | undefined;
	let result = '';
	let tab: 'Words' | 'Lessons' = 'Words';
	let shown = false;
	let reading = -1;
	let hroom: 'Letters' | 'Words' | 'Blocks' | 'Table' = 'Letters';
	let hshown = false;

	/** Hangeul: the letters as cards, then words, how blocks are built, and the whole table. */
	function hangul(g: Grid, h: Host) {
		granite(g);
		const w = Math.min(44, g.cols - 4), x = Math.floor((g.cols - w) / 2), bottom = g.rows - 4;
		corner(g, s, x, 1, () => { at = ''; hshown = false; h.go('shelf'); }, { label: '< Courses', tap: () => { at = 'rosetta'; hshown = false; } });
		g.text(x, 3, 'Hangeul', s.accent);
		const band = pic(g);
		for (let bx = 0; bx < g.cols * CW; bx += 32) trio(band, bx, 4 * CH);
		band.ink(12);
		dock(g, s, x, w, g.rows, (['Letters', 'Words', 'Blocks', 'Table'] as const).map((r) => ({ label: r, on: hroom === r, tap: () => { hroom = r; hshown = false; } })));
		let y = 7;
		/** One block taken apart: the block, then its letters. */
		const parts = (bx: number, by: number, block: string) => {
			const [a, v, z] = H.apart(block) ?? ['', '', ''];
			mark(g, bx, by, block, s.ink);
			g.text(bx + 3, by, '=', s.dim);
			let cx = mark(g, bx + 5, by, a, s.accent);
			g.text(cx + 1, by, '+', s.dim);
			cx = mark(g, cx + 3, by, v, s.accent);
			if (z) { g.text(cx + 1, by, '+', s.dim); mark(g, cx + 3, by, z, s.accent); }
			const sounds = [a, v, z].filter(Boolean).map((j) => H.JAMO.find((q) => q.j === j)?.r.split(' ')[0] ?? '?').join(' ');
			g.text(bx + 19, by, sounds.slice(0, w - 19), s.dim);
		};
		if (hroom === 'Letters' || hroom === 'Words') {
			const list = hroom === 'Letters' ? H.LETTERS : H.WORDS, key = hroom === 'Letters' ? 'cards:ko-jamo' : 'cards:ko';
			const today = dayOf(h.today());
			const deck = h.store.get<C.Deck>('rosetta', key) ?? {};
			const queue = C.waiting(list, deck, today);
			g.text(x, y, `${queue.length} waiting, ${Object.keys(deck).length} of ${list.length} met`.slice(0, w), s.dim);
			y += 2;
			const card = queue[0];
			if (!card) { g.text(x, y + 1, 'That is today done. More tomorrow.', s.ink); return; }
			const n = [...card.t].length, k2 = Math.max(1, Math.min(3, Math.floor(w / (n * 2))));
			glyphs(g, x + Math.floor((w - n * 2 * k2) / 2), y, card.t, s.ink, k2);
			y += k2 + 1;
			if (!hshown) { k.tap(g, h, x, y + 1, 'Show', () => { hshown = true; }, true); return; }
			g.text(x, y++, (hroom === 'Words' ? `${card.n}: ${card.en}` : card.en).slice(0, w), s.accent);
			if (hroom === 'Letters') for (const l of wrap(card.n ?? '', w).slice(0, 3)) g.text(x, y++, l, s.dim);
			else [...card.t].slice(0, 5).forEach((b) => { y++; parts(x, y, b); });
			y++;
			const say = (knew: boolean) => () => { h.store.put('rosetta', key, C.answer(deck, card.id, knew, today)); hshown = false; };
			const end = k.tap(g, h, x, Math.min(y + 1, bottom - 2), 'Knew it', say(true), true);
			k.tap(g, h, end + 1, Math.min(y + 1, bottom - 2), 'Again', say(false));
			return;
		}
		if (hroom === 'Blocks') {
			const text = [
				'Letters stack into square blocks, one block a syllable, read from the top left.',
				'A tall vowel stands beside the first letter; a flat one lies under it. A last consonant, if any, sits at the foot.'
			];
			for (const t of text) { for (const l of wrap(t, w)) g.text(x, y++, l, s.ink); y++; }
			for (const [b, why] of [['나', 'beside'], ['무', 'over'], ['산', 'beside, a foot'], ['눈', 'over, a foot'], ['꽃', 'over, a foot']] as const) {
				if (y + 3 > bottom) break;
				parts(x, y, b);
				g.text(x + 19, y + 1, why, s.dim);
				y += 3;
			}
			return;
		}
		// the table: every letter and its sound; tap one for how it was drawn
		const body = { x, y, w, h: bottom - y };
		const across = Math.max(2, Math.floor(w / 11));
		const [from, to] = k.pager(g, h, body, 'htable', Math.ceil(H.JAMO.length / across), 2);
		H.JAMO.slice(from * across, to * across).forEach((q, i) => {
			const bx = x + (i % across) * 11, by = y + Math.floor(i / across) * 2;
			mark(g, bx, by, q.j, q.kind === 'vowel' ? s.accent : s.ink);
			g.text(bx + 3, by, q.r.slice(0, 7), s.dim);
		});
	}

	/** A course: today's words as cards, and the lessons to read. */
	function study(g: Grid, h: Host, c: Course, data: C.Lessons) {
		granite(g);
		const w = Math.min(44, g.cols - 4), x = Math.floor((g.cols - w) / 2), bottom = g.rows - 4;
		const shelf = () => { reading = -1; shown = false; at = ''; h.go('shelf'); };
		const lang = LANG_OF[c.id];
		if (reading >= 0) {
			const l = data.lessons[reading];
			corner(g, s, x, 1, shelf, { label: '< Lessons', tap: () => { reading = -1; } });
			k.flow(g, h, { x, y: 3, w, h: g.rows - 4 }, 'lesson', [{ text: l.title, ink: s.accent }, { text: l.sub, ink: s.dim }, ...l.lines.map((text, i) => ({ text, gap: i === 0 || !text.startsWith('- ') }))]);
			return;
		}
		corner(g, s, x, 1, shelf, { label: '< Courses', tap: () => { at = 'rosetta'; shown = false; } });
		g.text(x, 3, c.name, s.accent);
		const band = pic(g);
		for (let bx = 0; bx < g.cols * CW; bx += 32) c.motif(band, bx, 4 * CH);
		band.ink(c.ink);
		dock(g, s, x, w, g.rows, (['Words', 'Lessons'] as const).map((t) => ({ label: t, on: t === tab, tap: () => { tab = t; shown = false; } })));
		let y = 7;
		if (tab === 'Lessons') {
			const body = { x, y, w, h: bottom - y };
			const [from, to] = k.pager(g, h, body, 'lessons', data.lessons.length, 2);
			data.lessons.slice(from, to).forEach((l, i) => {
				label(g, x, y + i * 2, l.title);
				g.text(x, y + i * 2, l.title.slice(0, w), s.ink);
				g.text(x, y + i * 2 + 1, l.sub.slice(0, w), s.dim);
				g.hit({ x, y: y + i * 2, w, h: 2 }, () => { reading = from + i; k.turn('lesson'); h.redraw(); });
			});
			return;
		}
		const today = dayOf(h.today());
		const key = `cards:${lang}`;
		const deck = h.store.get<C.Deck>('rosetta', key) ?? {};
		const queue = C.waiting(data.words, deck, today);
		g.text(x, y, `${queue.length} waiting, ${Object.keys(deck).length} of ${data.words.length} met`.slice(0, w), s.dim);
		y += 3;
		const word = queue[0];
		if (!word) {
			for (const l of wrap('That is today done. More tomorrow.', w)) g.text(x, y++, l, s.ink);
			return;
		}
		const big_ = word.t.length * 2 <= w;
		if (big_) {
			const art = pic(g);
			big(art, Math.floor((g.cols - word.t.length * 2) / 2) * CW, y * CH, word.t, 2);
			art.ink(s.ink);
			y += 4;
		} else {
			for (const l of wrap(word.t, w)) g.text(x, y++, l, s.ink);
			y++;
		}
		if (!shown) {
			k.tap(g, h, x, y + 1, 'Show', () => { shown = true; }, true);
			return;
		}
		for (const l of wrap(word.en, w)) g.text(x, y++, l, s.accent);
		for (const l of wrap(word.n ?? '', w).slice(0, 4)) g.text(x, y++, l, s.dim);
		const say = (knew: boolean) => () => { h.store.put('rosetta', key, C.answer(deck, word.id, knew, today)); shown = false; };
		const end = k.tap(g, h, x, y + 1, 'Knew it', say(true), true);
		k.tap(g, h, end + 1, y + 1, 'Again', say(false));
	}

	const progress = (h: Host) => h.store.get<M.Progress>('rosetta', 'morse') ?? M.fresh;

	function next(h: Host) {
		asked = M.pick(progress(h), before);
		before.push(asked);
		answered = '';
		M.play(M.CODE[asked]);
	}

	function hear(g: Grid, h: Host, x: number, y: number, w: number) {
		const p = progress(h);
		g.text(x, y, `${p.learned} of ${M.ORDER.length} letters`, s.dim);
		const right = p.last.filter(Boolean).length;
		g.text(x + w - 12, y, `${right} of ${p.last.length}`.padStart(12), s.dim);
		y += 2;
		const end = k.tap(g, h, x, y, asked ? 'Again' : 'Play', () => (asked ? M.play(M.CODE[asked]) : next(h)), !asked);
		if (answered) k.tap(g, h, end + 1, y, 'Next', () => next(h), true);
		y += 3;
		if (!asked) {
			for (const l of wrap('Hear the sound, then tap its letter. Nine right in ten brings a new one.', w)) g.text(x, y++, l, s.ink);
			return;
		}
		const set = M.letters(p).slice().sort();
		const each = 4, across = Math.floor((w + 1) / (each + 1));
		set.forEach((c, i) => {
			const bx = x + (i % across) * (each + 1), by = y + Math.floor(i / across) * 2;
			k.tap(g, h, bx, by, ` ${c.toUpperCase()}`.padEnd(each - 2), () => {
				if (answered) return;
				answered = c;
				h.store.put('rosetta', 'morse', M.heard(progress(h), c === asked));
			}, answered !== '' && c === asked);
		});
		y += Math.ceil(set.length / across) * 2 + 1;
		if (!answered) return;
		g.text(x, y, answered === asked ? 'Right.' : `It was ${asked.toUpperCase()}.`, answered === asked ? s.good : s.warn);
		g.text(x, y + 1, M.CODE[asked].split('').join(' '), s.accent);
		if (progress(h).last.length === 0 && progress(h).learned > 2) g.text(x, y + 3, `New letter: ${M.letters(progress(h)).at(-1)!.toUpperCase()}`, s.accent);
	}

	function send(g: Grid, h: Host, x: number, y: number, w: number) {
		const set = M.letters(progress(h));
		if (!sending) sending = set[Math.floor(Math.random() * set.length)];
		g.text(x, y, 'Send this:', s.dim);
		const art = pic(g);
		big(art, x * CW, (y + 2) * CH, sending.toUpperCase(), 4);
		art.ink(s.ink);
		g.text(x + 7, y + 3, M.CODE[sending].split('').join(' '), s.dim);
		y += 7;
		g.text(x, y, (marks.split('').join(' ') || ' ').slice(0, w), s.accent);
		g.text(x, y + 1, result, result.startsWith('Right') ? s.good : s.warn);
		y += 3;
		const key = { x, y, w, h: Math.max(4, Math.min(10, g.rows - y - 4)) };
		g.fill(key, ' ', s.ink, down ? s.accent : 1);
		g.text(x + Math.floor((w - 3) / 2), key.y + Math.floor(key.h / 2), 'KEY', down ? 0 : s.ink, down ? s.accent : 1);
		h.hold?.(key, (on) => {
			down = on;
			M.tone(on);
			clearTimeout(wait);
			if (on) {
				if (!marks) result = '';
				pressed = Date.now();
			} else {
				// a short press is a dot, a long one a dash; a pause ends the letter
				marks += Date.now() - pressed < 200 ? '.' : '-';
				wait = setTimeout(() => {
					const got = M.decode(marks);
					const right = got === sending;
					result = right ? `Right: ${sending.toUpperCase()}` : `That was ${got ? got.toUpperCase() : 'no letter'}. Again.`;
					marks = '';
					if (right) sending = '';
					h.redraw();
				}, 700);
			}
			h.redraw();
		});
	}

	function table(g: Grid, h: Host, x: number, y: number, w: number) {
		const all = Object.keys(M.CODE).sort((a, b) => Number(/\d/.test(a)) - Number(/\d/.test(b)) || a.localeCompare(b));
		const body = { x, y, w, h: g.rows - y - 4 };
		const across = Math.max(2, Math.floor(w / 11));
		const [from, to] = k.pager(g, h, { ...body, h: body.h }, 'table', Math.ceil(all.length / across), 2);
		all.slice(from * across, to * across).forEach((c, i) => {
			const bx = x + (i % across) * 11, by = y + Math.floor(i / across) * 2;
			g.text(bx, by, c.toUpperCase(), s.accent);
			g.text(bx + 2, by, M.CODE[c], s.ink);
			g.hit({ x: bx, y: by, w: 10, h: 2 }, () => M.play(M.CODE[c]));
		});
	}

	return {
		id: 'rosetta',
		title: 'Rosetta',
		dialect: () => STONE,
		draw(g: Grid, h: Host) {
			const open = (p: string) => {
				if (p === 'shelf') { at = ''; h.go('shelf'); } else at = p;
				h.redraw();
			};
			if (at === 'hangul') { hangul(g, h); return; }
			if (at === 'morse') {
				granite(g);
				const w = Math.min(40, g.cols - 6), x = Math.floor((g.cols - w) / 2);
				const clear = () => { asked = answered = result = marks = ''; };
				corner(g, s, x, 1, () => { clear(); at = ''; h.go('shelf'); }, { label: '< Courses', tap: () => { clear(); at = 'rosetta'; } });
				g.text(x, 3, 'Morse', s.accent);
				dock(g, s, x, w, g.rows, (['Hear', 'Send', 'Table'] as const).map((r) => ({ label: r, on: room === r, tap: () => { room = r; clear(); } })));
				if (room === 'Hear') hear(g, h, x, 5, w);
				else if (room === 'Send') send(g, h, x, 5, w);
				else table(g, h, x, 5, w);
				return;
			}
			const c = COURSES.find((x) => x.id === at);
			const data = c && h.store.get<C.Lessons>('lessons', LANG_OF[c.id]);
			if (c && data) study(g, h, c, data);
			else if (c) course(g, STONE, c, open);
			else rosetta(g, STONE, open);
		}
	};
}
