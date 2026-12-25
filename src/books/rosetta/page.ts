/**
 * books.ts - one page for each book that has a direction, all on the same foundation: the grid, the 8 x 16
 * face, the back button top left, the same buttons and taps. What a book changes is its dialect: colours,
 * frame, heading and motif, each motif taken from something real in its subject.
 */
import { say as speak, voiceNote, type Lang } from './speak.ts';
import { Grid, type Rect } from '../../core/pterm.ts';
import { Pic } from '../../core/tiles.ts';
import { pic, big, CW, CH, type Dialect } from '../../core/widgets.ts';
import { rune } from './runes.ts';
import { band, frame } from '../scene.ts';
import { relief } from './stone.ts';
import { banner } from '../banner.ts';
import { wrap, name as label, mark, marks as glyphs } from '../../core/widgets.ts';
import * as H from './hangul.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, kit } from '../../shell/kit.ts';
import * as M from './morse.ts';
import * as C from './cards.ts';
import { COURSE } from './eo/course.ts';
import { ESPERANTO } from './eo/tongue.ts';
import { Plan } from './learn/plan.ts';
import { progress, school } from './learn/book.ts';
import { TALES } from './eo/tales/index.ts';

export type Open = (page: string) => void;

const noise = (a: number, b: number) => ((Math.imul(a * 374761393 + b * 668265263 + 1013, 1274126177) >>> 0) % 1000) / 1000;
const seeded = (seed: number) => { let n = 0; return () => noise(seed, ++n); };


// ---- runestone: Rosetta, the language book ----------------------------------------------------------------

/**
 * The final look (Phrasebook): white pages, warm black, a red cloth and a yellow for the speech bubbles. The
 * granite greys (0-3 and 15) stay, for the stone the course pages are carved in.
 */
export const STONE: Dialect = {
	palette: ['#26282b', '#1e1b18', '#5e5750', '#c9c1b4', '#efe6d6', '#fbf7f0', '#e8694f', '#b8322a', '#f2c14e', '#8c2c1e', '#4f8f4a', '#2e6038', '#3f6fb0', '#243874', '#8a4fa8', '#3a3d41'],
	ground: 5, ink: 1, dim: 2, warn: 9, accent: 7, rule: 3, good: 11, wall: 5, dark: false
};

/** The page: white paper with a few flecks in it. */
function paper(g: Grid) {
	g.clear(STONE.ink, STONE.ground);
	const p = pic(g);
	for (let y = 0; y < g.rows * CH; y += 2) for (let x = 0; x < g.cols * CW; x += 2) if (noise(x, y) > 0.975) p.rect(x, y, 1, 1);
	p.ink(4);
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
	{ id: 'latina', name: 'Lingua Latina', word: 'Salve', means: 'hello', motif: arch, ink: 2, from: 'arch of wedge stones' },
	{ id: 'esperanto', name: 'Esperanto', word: 'Saluton', means: 'hello', motif: star, ink: 10, from: 'the green star' },
	{ id: 'nihongo', name: 'Japanese', word: 'Ohayou', means: 'good morning', motif: waves, ink: 12, from: 'blue sea waves' },
	{ id: 'nahuatl', name: 'Nahuatlahtolli', word: 'Niltze', means: 'hello', motif: fret, ink: 6, from: 'stepped fret' },
	{ id: 'hangul', name: 'Hangeul', word: 'Annyeong', means: 'hi', motif: trio, ink: 12, from: 'heaven, earth and man' },
	{ id: 'morse', name: 'Morse', word: '-.-. --.-', means: 'cq: anyone there?', motif: morse, ink: 6, from: 'the call itself' }
];

/** The page a screen is written on: the whole phone, or a column in the middle of a wide screen; framed. */
function page(g: Grid, s: Dialect, most: number) {
	const pw = Math.min(g.cols, most), left = Math.floor((g.cols - pw) / 2);
	paper(g);
	frame(g, { x: left, y: 0, w: pw, h: g.rows }, s.rule);
	return { x: left + 2, w: pw - 4 };
}

let eo: Plan | undefined;
/** The Esperanto course, made ready the first time it is wanted. */
const esperanto = () => (eo ??= new Plan(ESPERANTO, COURSE));

/** How far on a course is: waiting today, met, of how many (null if its words are not on this device). */
export function standing(h: Host, c: Course): { wait?: number; met: number; total: number } | null {
	const today = dayOf(h.today());
	if (c.id === 'morse') { const p = h.store.get<M.Progress>('rosetta', 'morse') ?? M.fresh; return { met: p.learned, total: M.ORDER.length }; }
	// Esperanto keeps its schedule on the parts of words; until that is begun, its older cards stand for it
	if (c.id === 'esperanto') { const p = progress(h.store, esperanto(), 'eo', today); if (p) return p; if (!h.store.get<C.Deck>('rosetta', 'cards:eo')) return { met: 0, total: esperanto().ids.length }; }
	const sets: [C.Word[], string][] = c.id === 'hangul' ? [[H.LETTERS, 'cards:ko-jamo'], [H.WORDS, 'cards:ko']] : [];
	if (c.id !== 'hangul') { const data = h.store.get<C.Lessons>('lessons', LANG_OF[c.id]); if (!data) return null; sets.push([data.words, `cards:${LANG_OF[c.id]}`]); }
	let wait = 0, met = 0, total = 0;
	for (const [words, key] of sets) {
		const deck = h.store.get<C.Deck>('rosetta', key) ?? {};
		wait += C.waiting(words, deck, today).length; met += Object.keys(deck).length; total += words.length;
	}
	return { wait, met, total };
}

/** A thin bar, `share` of it filled in `ink`, on the rule's track. */
function bar(g: Grid, s: Dialect, x: number, y: number, w: number, share: number, ink: number) {
	const track = pic(g), fill = pic(g), py = y * CH + 1;
	for (let i = 0; i < w * CW; i++) (i < Math.round(share * w * CW) ? fill : track).rect(x * CW + i, py, 1, 2);
	track.ink(s.rule);
	fill.ink(ink);
}

/** The hall: the stone with its three scripts, then a course to each row, with how far each has gone. */
export function rosetta(g: Grid, h: Host, s: Dialect, open: Open) {
	const wide = g.cols >= 76, { x, w } = page(g, s, 84);
	corner(g, s, x, 1, () => open('shelf'));
	const title = pic(g);
	[...'rosetta'].forEach((c, i) => rune(title, Math.floor((g.cols * CW - 7 * 18) / 2) + i * 18, 3 * CH, c, 2));
	title.ink(s.ink);
	const name = 'Rosetta';
	g.text(Math.floor((g.cols - name.length) / 2), 5, name, s.dim);
	// every course must show: rows close up, then the stone narrows, before anything is left off
	const across = wide ? 2 : 1, per = Math.ceil(COURSES.length / across);
	let step = wide ? 3 : 4, rows = g.rows - 9 - per * step - 2;
	if (rows < 4 && step > 3) { step = 3; rows = g.rows - 9 - per * step - 1; }
	const need = per * step;
	rows = Math.min(9, rows);
	// the phrasebook's speech bubbles, in several scripts, where the stone stood
	const y0 = rows >= 3 ? banner(g, s, 'rosetta', x - 1, 7, w + 2, Math.max(1, Math.min(3, Math.floor((rows * CH) / 24)))) + 1 : 7;
	const cw = Math.floor((w - (across - 1) * 4) / across);
	COURSES.forEach((c, n) => {
		const cx = x + (n % across) * (cw + 4), y = y0 + Math.floor(n / across) * step;
		if (y + 3 > g.rows - 2) return;
		const p = pic(g);
		c.motif(p, cx * CW, y * CH);
		p.ink(c.ink);
		const tx = cx + 6, tw = cw - 6, st = standing(h, c);
		g.text(tx, y, c.name.slice(0, tw), s.ink);
		label(g, tx, y, c.name);
		g.text(tx, y + 1, c.word.slice(0, tw), s.dim);
		if (st) {
			const today = st.wait ? `${st.wait} today` : st.wait === 0 ? 'done today' : '';
			if (today) g.text(tx + tw - today.length, y, today, st.wait ? s.accent : s.good);
			const of = `${st.met}/${st.total}`;
			g.text(tx + tw - of.length, y + 1, of, s.dim);
			bar(g, s, tx, y + 2, tw, st.total ? st.met / st.total : 0, c.ink);
		}
		g.hit({ x: cx, y, w: cw, h: 3 }, () => open(c.id));
	});
	const foot = w < 36 ? 'A page to each. Say it aloud.' : 'A page to each tongue. Say it aloud.';
	if (y0 + need <= g.rows - 2) g.text(Math.floor((g.cols - foot.length) / 2), g.rows - 2, foot, s.dim);
}

/** A course's head: the way out, its name, and its motif cut in the stone. Returns the row under the band. */
function head(g: Grid, h: Host, s: Dialect, c: Course, x: number, w: number, out: () => void, back: { label: string; tap: () => void }) {
	corner(g, s, x, 1, out, back);
	g.text(x, 3, c.name, s.accent);
	const st = standing(h, c);
	if (st) { const of = `${st.met} of ${st.total} met`; g.text(x + w - of.length, 3, of, s.dim); }
	return 4 + band(g, h, `relief-${c.id}`, relief(c.motif, s.palette[c.ink]), (x - 1) * CW, 4, (w + 2) * CW, 3);
}

/** A card in the middle of the page: the word, and (once shown) what it means. Returns the row under it. */
function card(g: Grid, s: Dialect, x: number, y: number, w: number, word: string, means: string | undefined, tall = 9) {
	frame(g, { x, y, w, h: tall }, s.rule);
	const len = [...word].length, k = len * 3 <= w - 6 && tall >= 11 ? 3 : len * 2 <= w - 4 ? 2 : 1;
	const top = y + Math.max(1, Math.floor((tall - k - 3) / 2));
	if (k > 1) {
		const art = pic(g);
		big(art, (x + Math.floor((w - len * k) / 2)) * CW, top * CH, word, k);
		art.ink(s.ink);
		label(g, x + 2, top, word);
	} else wrap(word, w - 4).slice(0, 2).forEach((l, i) => g.text(x + Math.floor((w - l.length) / 2), top + i, l, s.ink));
	if (means) wrap(means, w - 4).slice(0, 2).forEach((l, i) => g.text(x + Math.floor((w - l.length) / 2), top + Math.max(k, 2) + 1 + i, l, s.accent));
	return y + tall + 1;
}

/** The words first met today, each with what it means: today's learning, to read over. */
function metToday(g: Grid, s: Dialect, x: number, y: number, w: number, end: number, words: C.Word[], deck: C.Deck, today: string) {
	const met = words.filter((q) => deck[q.id]?.[2] === today);
	if (!met.length || y + 2 >= end) return;
	g.text(x, y++, 'Met today', s.accent);
	for (const q of met.slice(0, end - y)) {
		g.text(x, y, q.t.slice(0, Math.floor(w / 2) - 1), s.ink);
		g.text(x + Math.floor(w / 2), y++, q.en.slice(0, w - Math.floor(w / 2)), s.dim);
	}
}

/** Today at a glance: a pip for each word answered today, a hollow one for each still waiting. */
function pips(g: Grid, s: Dialect, x: number, y: number, w: number, done: number, waiting: number) {
	const full = pic(g), hollow = pic(g), n = Math.min(done + waiting, Math.floor((w * CW) / 8));
	for (let i = 0; i < n; i++) {
		const px = x * CW + i * 8, py = y * CH + 5;
		if (i < done) full.rect(px, py, 5, 5);
		else { hollow.rect(px, py, 5, 1); hollow.rect(px, py + 4, 5, 1); hollow.rect(px, py, 1, 5); hollow.rect(px + 4, py, 1, 5); }
	}
	full.ink(s.accent);
	hollow.ink(s.dim);
}

export function course(g: Grid, h: Host, s: Dialect, c: Course, open: Open) {
	const { x, w } = page(g, s, 60);
	const y = head(g, h, s, c, x, w, () => open('shelf'), { label: '< Courses', tap: () => open('rosetta') });
	card(g, s, x, y + 1, w, c.word, c.means);
	wrap('The course is not on this device yet: sync, or load a copy.', w).forEach((l, i) => g.text(x, y + 12 + i, l, s.dim));
	g.text(x, g.rows - 3, `motif: ${c.from}`.slice(0, w), s.dim);
}

const LANG_OF: Record<string, string> = { cymraeg: 'cy', espanol: 'es', latina: 'la', esperanto: 'eo', nihongo: 'ja', nahuatl: 'nah' };
/** A Hear button: says the word in the course's voice; returns where it ends. */
const hear_ = (k: ReturnType<typeof kit>, g: Grid, h: Host, x: number, y: number, lang: Lang, text: string) => k.tap(g, h, x, y, 'Hear', () => speak(lang, text));
const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The book: the hall of courses, a stone for each. */
export function rosettaBook(): Book & { asking(): unknown } {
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
		const { x, w } = page(g, s, 60), bottom = g.rows - 4;
		let y = head(g, h, s, COURSES.find((c) => c.id === 'hangul')!, x, w, () => { at = ''; hshown = false; h.go('shelf'); }, { label: '< Courses', tap: () => { at = 'rosetta'; hshown = false; } });
		dock(g, s, x, w, g.rows, (['Letters', 'Words', 'Blocks', 'Table'] as const).map((r) => ({ label: r, on: hroom === r, lead: r === 'Letters', tap: () => { hroom = r; hshown = false; } })));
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
			const queue = C.waiting(list, deck, today), done = Object.values(deck).filter((d) => d[1] > today && d[2] === today).length;
			g.text(x, y, `${queue.length} waiting`, s.dim);
			pips(g, s, x + 12, y, w - 12, Math.min(done, 24), queue.length);
			y += 2;
			const card = queue[0];
			if (!card) { g.text(x, y + 1, 'That is today done. More tomorrow.', s.ink); return; }
			// the letter or word on its card, as large as it will go
			frame(g, { x, y, w, h: 9 }, s.rule);
			const n = [...card.t].length, k2 = Math.max(1, Math.min(3, Math.floor((w - 4) / (n * 2))));
			glyphs(g, x + Math.floor((w - n * 2 * k2) / 2), y + Math.max(1, Math.floor((7 - k2 * 2) / 2)) + (k2 === 3 ? 0 : 1), card.t, s.ink, k2);
			if (hshown) g.text(x + Math.floor((w - Math.min(w - 4, (hroom === 'Words' ? `${card.n}: ${card.en}` : card.en).length)) / 2), y + 7, (hroom === 'Words' ? `${card.n}: ${card.en}` : card.en).slice(0, w - 4), s.accent);
			y += 10;
			if (!hshown) {
				const end = k.tap(g, h, x, y, 'Show', () => { hshown = true; }, true);
				hear_(k, g, h, end + 1, y, 'ko', card.t);
				g.text(x, y + 2, voiceNote('ko').slice(0, w), s.dim);
				return;
			}
			if (hroom === 'Letters') for (const l of wrap(card.n ?? '', w).slice(0, 3)) g.text(x, y++, l, s.dim);
			else [...card.t].slice(0, 5).forEach((b) => { y++; parts(x, y, b); });
			y++;
			const say = (knew: boolean) => () => { h.store.put('rosetta', key, C.answer(deck, card.id, knew, today)); hshown = false; };
			const end = k.tap(g, h, x, Math.min(y + 1, bottom - 2), 'Knew it', say(true), true);
			hear_(k, g, h, k.tap(g, h, end + 1, Math.min(y + 1, bottom - 2), 'Again', say(false)) + 1, Math.min(y + 1, bottom - 2), 'ko', card.t);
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
		const { x, w } = page(g, s, 60), bottom = g.rows - 4;
		const shelf = () => { reading = -1; shown = false; at = ''; h.go('shelf'); };
		const lang = LANG_OF[c.id];
		if (reading >= 0) {
			const l = data.lessons[reading];
			corner(g, s, x, 1, shelf, { label: '< Lessons', tap: () => { reading = -1; } });
			k.flow(g, h, { x, y: 3, w, h: g.rows - 4 }, 'lesson', [{ text: l.title, ink: s.accent }, { text: l.sub, ink: s.dim }, ...l.lines.map((text, i) => ({ text, gap: i === 0 || !text.startsWith('- ') }))]);
			return;
		}
		let y = head(g, h, s, c, x, w, shelf, { label: '< Courses', tap: () => { at = 'rosetta'; shown = false; } });
		dock(g, s, x, w, g.rows, (['Words', 'Lessons'] as const).map((t) => ({ label: t, on: t === tab, lead: t === 'Words', tap: () => { tab = t; shown = false; } })));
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
		const queue = C.waiting(data.words, deck, today), done = Object.values(deck).filter((d) => d[1] > today && d[2] === today).length;
		g.text(x, y, `${queue.length} waiting`, s.dim);
		pips(g, s, x + 12, y, w - 12, done, queue.length);
		y += 2;
		const word = queue[0];
		if (!word) {
			for (const l of wrap('That is today done. More tomorrow.', w)) g.text(x, y++, l, s.ink);
			return;
		}
		y = card(g, s, x, y, w, word.t, shown ? word.en : undefined, Math.max(7, Math.min(13, Math.floor((bottom - y) * 0.45))));
		const voice = lang as Lang;
		if (!shown) {
			const end = k.tap(g, h, x, y, 'Show', () => { shown = true; }, true);
			hear_(k, g, h, end + 1, y, voice, word.t);
			g.text(x, y + 2, voiceNote(voice).slice(0, w), s.dim);
			metToday(g, s, x, y + 4, w, bottom - 1, data.words, deck, today);
			return;
		}
		for (const l of wrap(word.n ?? '', w).slice(0, 4)) g.text(x, y++, l, s.dim);
		const say = (knew: boolean) => () => { h.store.put('rosetta', key, C.answer(deck, word.id, knew, today)); shown = false; };
		const end = k.tap(g, h, x, y + 1, 'Knew it', say(true), true);
		hear_(k, g, h, k.tap(g, h, end + 1, y + 1, 'Again', say(false)) + 1, y + 1, voice, word.t);
		metToday(g, s, x, y + 4, w, bottom - 1, data.words, deck, today);
	}

	let opened: ReturnType<typeof school> | undefined;
	const lessons = () => (opened ??= school(s, esperanto(), {
		open(g, h, most, tall) {
			const { x, w } = page(g, s, most), c = COURSES.find((q) => q.id === 'esperanto')!;
			if (!tall) return { x, w, y: 3 };
			return { x, w, y: head(g, h, s, c, x, w, () => { at = ''; lessons().leave(); h.go('shelf'); }, { label: '< Courses', tap: () => { at = 'rosetta'; lessons().leave(); } }) };
		},
		library(h) { at = ''; h.go('shelf'); },
		older: (h) => (h.store.get<C.Lessons>('lessons', 'eo') ? { label: 'Old cards', tap: () => { at = 'esperanto-cards'; } } : null),
		today: (h) => dayOf(h.today())
	}, TALES));

	const morseAt = (h: Host) => h.store.get<M.Progress>('rosetta', 'morse') ?? M.fresh;

	function next(h: Host) {
		asked = M.pick(morseAt(h), before);
		before.push(asked);
		answered = '';
		M.play(M.CODE[asked]);
	}

	function hear(g: Grid, h: Host, x: number, y: number, w: number) {
		const p = morseAt(h);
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
				h.store.put('rosetta', 'morse', M.heard(morseAt(h), c === asked));
			}, answered !== '' && c === asked);
		});
		y += Math.ceil(set.length / across) * 2 + 1;
		if (!answered) return;
		g.text(x, y, answered === asked ? 'Right.' : `It was ${asked.toUpperCase()}.`, answered === asked ? s.good : s.warn);
		g.text(x, y + 1, M.CODE[asked].split('').join(' '), s.accent);
		if (morseAt(h).last.length === 0 && morseAt(h).learned > 2) g.text(x, y + 3, `New letter: ${M.letters(morseAt(h)).at(-1)!.toUpperCase()}`, s.accent);
	}

	function send(g: Grid, h: Host, x: number, y: number, w: number) {
		const set = M.letters(morseAt(h));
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
		asking: () => opened?.asking(),
		// one question at a time wants little room, so a laptop shows it twice the size
		cells: () => (at === 'esperanto' && opened?.sitting() ? [64, 24] : null),
		draw(g: Grid, h: Host) {
			const open = (p: string) => {
				if (p === 'shelf') { at = ''; h.go('shelf'); } else at = p;
				h.redraw();
			};
			if (at === 'hangul') { hangul(g, h); return; }
			if (at === 'morse') {
				const { x, w } = page(g, s, 56);
				const clear = () => { asked = answered = result = marks = ''; };
				const y = head(g, h, s, COURSES.find((c) => c.id === 'morse')!, x, w, () => { clear(); at = ''; h.go('shelf'); }, { label: '< Courses', tap: () => { clear(); at = 'rosetta'; } });
				dock(g, s, x, w, g.rows, (['Hear', 'Send', 'Table'] as const).map((r) => ({ label: r, on: room === r, lead: r === 'Hear', tap: () => { room = r; clear(); } })));
				if (room === 'Hear') hear(g, h, x, y, w);
				else if (room === 'Send') send(g, h, x, y, w);
				else table(g, h, x, y, w);
				return;
			}
			if (at === 'esperanto') { lessons().draw(g, h); return; }
			const c = COURSES.find((x) => x.id === at.replace(/-cards$/, ''));
			const data = c && h.store.get<C.Lessons>('lessons', LANG_OF[c.id]);
			if (c && data) study(g, h, c, data);
			else if (c) course(g, h, STONE, c, open);
			else rosetta(g, h, STONE, open);
		}
	};
}
