/**
 * Reel Ledger: the user's Letterboxd, kept as a silent film's intertitle cards. Black card, cream letters,
 * an Art Deco frame, gold stars, and Letterboxd's three dots as the only other colour. The profile, the
 * diary, the films, the lists and the watchlist come from the newest export; Pick for me draws on the film
 * atlas built on Rosemary (unseen films ranked for each mood).
 *
 * Collection `reel`: profile, diary, films, reviews, watchlist, lists, moods, picks (tools/make-reel.mjs).
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { big, name, pic, wrap, CW, CH, type Dialect } from '../../core/widgets.ts';
import { Plate, PICTURE } from '../../core/tiles.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, gauges, kit } from '../../shell/kit.ts';
import { Buf, develop, nextTheme, reelTheme, type Spot } from './themes.ts';

export const INTERTITLE: Dialect = {
	// 0 card black, 1 smoke, 2 dim, 3 silver, 4 cream, 5 white, 6 orange, 7 green, 8 blue, 9 red, 10 gold,
	// 11 deep green, 12 deep blue, 13 night, 14 plum, 15 brown
	palette: ['#0d0c0b', '#23211e', '#7a7468', '#aca595', '#ece4cf', '#fffaf0', '#ff8000', '#00e054', '#40bcf4', '#c0392b', '#e0b84f', '#0e5a32', '#145a7a', '#141a26', '#5b3b6b', '#5d432c'],
	ground: 0, ink: 4, dim: 2, warn: 6, accent: 10, rule: 3, good: 7, wall: 0, dark: true
};
const s = INTERTITLE;

interface Film { t: string; y?: number; r?: number; on?: string; u?: string }
interface Entry { d: string; t: string; y?: number; r?: number; re?: boolean; tg?: string[] }
interface List { id: string; name: string; about?: string; on?: string; tg?: string[]; url?: string; films: Film[] }
/** A picture made 8-bit on Rosemary (tools/make-posters.py): px one base-36 digit per pixel into pal (cube numbers),
 * or z, the same squeezed (deflate, base64) as it is stored; s screen pixels per picture pixel. A fine poster (one
 * pixel each, fine pattern) carries sm, a coarse copy for when it is drawn small. */
interface Poster { w: number; h: number; s?: number; pal?: number[]; px: string; z?: string; sm?: Poster }
const opened = new Map<string, string | null>(); // z -> px (null while it opens)
/** Opens a squeezed picture in the background; true once it can be drawn. */
function open_(h: Host, a: Poster): boolean {
	if (!a.z || a.px) return true;
	const px = opened.get(a.z);
	if (px) { a.px = px; return true; }
	if (px === undefined && typeof DecompressionStream !== 'undefined') {
		const z = a.z;
		opened.set(z, null);
		const bytes = Uint8Array.from(atob(z), (c) => c.charCodeAt(0));
		new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
			.then((t) => { opened.set(z, t); h.redraw(); }, () => opened.delete(z));
	}
	return false;
}
/** The posters ready to draw (others open meanwhile and redraw the page when they can). */
function posterSet(h: Host): Record<string, Poster> {
	const all = h.store.get<Record<string, Poster>>('reel', 'posters') ?? {}, out: Record<string, Poster> = {};
	for (const [k, a] of Object.entries(all)) {
		const big = { ...a }, sm = a.sm ? { ...a.sm } : undefined;
		if (open_(h, big) && (!sm || open_(h, sm))) out[k] = sm ? { ...big, sm } : big;
	}
	return out;
}
/** The copy that suits a picture drawn w screen pixels wide. */
const fit = (a: Poster, w: number) => (a.sm && w < a.w * (a.s ?? 1) * 0.75 ? a.sm : a);
const inkAt = (a: Poster, x: number, y: number) => { const v = parseInt(a.px[y * a.w + x], 36); return a.pal ? PICTURE + a.pal[v] : v; };
interface Mood { id: string; name: string; group: string; blurb: string }
interface Pick { t: string; y: number; lb?: string; rt: number; dir?: string; c?: string; wl?: number; seen?: number; own?: number; hi?: number; s: number }
/** Letterboxd's own colours for what a film already is to you: wanted soon, owned, watchlist, seen. */
const STANDING = [['hi', 10, 'soon'], ['own', 6, 'owned'], ['wl', 8, 'watchlist'], ['seen', 7, 'seen']] as const;
const standing = (f: Pick) => STANDING.find(([k]) => f[k]);

type Tab = 'Home' | 'Diary' | 'Films' | 'Lists' | 'Pick';

/**
 * How the lists are shelved, after the old Film page on the hobby site: sections, then folds, then lists. A node
 * picks its lists by tag (a tag catches its deeper tags, 'picks' catches 'picks:genre', unless exact); 'rest'
 * skips lists already shown earlier in the same fold. Decades and Challenges are made from the lists themselves,
 * and the two tag trees nest by colon.
 */
interface Shelf { t: string; kids?: Shelf[]; q?: (l: List) => boolean; rest?: boolean; sort?: (a: List, b: List) => number; make?: 'decades' | 'challenges' | 'list-tags' | 'film-tags' | 'other'; id?: string }
const has = (l: List, tag: string, exact = false) => (l.tg ?? []).some((g) => g === tag || (!exact && g.startsWith(tag + ':')));
const tagged = (tag: string, exact = false) => (l: List) => has(l, tag, exact);
const DECADE = /^(\d{4})s top 4$/i;
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const SHELVES: Shelf[] = [
	{ t: 'Favourites', kids: [
		{ t: '4 favourites', id: '4-favourites' },
		{ t: 'Top 4s', kids: [
			{ t: 'By decade', q: (l) => DECADE.test(l.name.trim()) },
			{ t: 'Other top 4s', q: tagged('top4'), rest: true }] },
		{ t: 'Decade favourites', q: tagged('era') },
		{ t: 'My personal picks', q: tagged('picks', true) },
		{ t: 'Genre favourites', q: tagged('picks:genre') },
		{ t: 'Nation or culture', q: tagged('picks:culture') }] },
	{ t: 'Decades', make: 'decades' },
	{ t: 'Browse', kids: [
		{ t: 'Featured', q: tagged('featured') },
		{ t: 'Particular moods', q: tagged('browse:moods') },
		{ t: 'Story archetypes', q: tagged('browse:archetype') },
		{ t: 'Seasons', q: tagged('browse:seasons'), sort: (a, b) => SEASONS.findIndex((x) => a.name.toLowerCase().includes(x)) - SEASONS.findIndex((x) => b.name.toLowerCase().includes(x)) }] },
	{ t: 'Challenges', make: 'challenges' },
	{ t: 'Rankings', kids: [
		{ t: 'Directors', q: (l) => has(l, 'rank:director') || /^ranking/i.test(l.id) && !has(l, 'rank:series') },
		{ t: 'Series', q: tagged('rank:series') },
		{ t: 'Other rankings', q: tagged('rank'), rest: true }] },
	{ t: 'Collection', kids: [
		{ t: 'My physical collection', id: 'my-physical-collection' },
		{ t: 'Blu-ray wishlists', q: tagged('wishlist') }] },
	{ t: 'For friends', q: tagged('recom:friends') },
	{ t: 'Every list tag', make: 'list-tags' },
	{ t: 'Every film tag', make: 'film-tags' },
	{ t: 'Other lists', make: 'other' }
];
/** A challenge's month, from its name's pun (Gothtober, Lovember) or the day it was made. */
const PUNS: [RegExp, number][] = [[/uary$/i, 1], [/march$/i, 3], [/pril$/i, 4], [/may$/i, 5], [/june$/i, 6], [/july$/i, 7], [/gust$/i, 8], [/tember$/i, 9], [/tober$/i, 10], [/vember$/i, 11], [/ember$/i, 12]];
const challenge = (l: List) => PUNS.some(([re]) => re.test(l.name.trim())) || has(l, 'challenge') || has(l, 'event');
const monthOf = (l: List) => PUNS.find(([re]) => re.test(l.name.trim()))?.[1] ?? Number((l.on ?? '').slice(5, 7) || 1);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A five-pointed star in one cell; `half` keeps its left side only. */
function star(g: Grid, x: number, y: number, half = false) {
	const p = pic(g);
	const cx = x * CW + 3.5, cy = y * CH + 8;
	for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
		if (half && i > 0) continue;
		const a = Math.atan2(j, i) + Math.PI / 2, r = Math.hypot(i, j);
		const edge = 2 + 2.2 * Math.pow(Math.abs(Math.cos(2.5 * a)), 3);
		if (r <= edge) p.dot(Math.round(cx + i), Math.round(cy + j));
	}
	p.ink(s.accent);
}
function stars(g: Grid, x: number, y: number, r?: number) {
	if (!r) return 0;
	for (let i = 0; i < Math.floor(r); i++) star(g, x + i, y);
	if (r % 1) star(g, x + Math.floor(r), y, true);
	return Math.ceil(r);
}

/** Letterboxd's three dots: orange, green, blue. */
function dots(g: Grid, x: number, y: number) {
	[6, 7, 8].forEach((ink, i) => {
		const p = pic(g);
		const cx = x * CW + 4 + i * 11, cy = y * CH + 8;
		for (let j = -4; j <= 4; j++) for (let k = -4; k <= 4; k++) if (j * j + k * k <= 17) p.dot(cx + k, cy + j);
		p.ink(ink);
	});
}

/** The intertitle's frame: a fine double rule with stepped Deco corners. */
function frame(g: Grid, r: Rect) {
	const p = pic(g);
	const x0 = r.x * CW + 3, y0 = r.y * CH + 3, x1 = (r.x + r.w) * CW - 4, y1 = (r.y + r.h) * CH - 4;
	for (const d of [0, 3]) {
		p.rect(x0 + d, y0 + d, x1 - x0 - 2 * d, 1); p.rect(x0 + d, y1 - d, x1 - x0 - 2 * d + 1, 1);
		p.rect(x0 + d, y0 + d, 1, y1 - y0 - 2 * d); p.rect(x1 - d, y0 + d, 1, y1 - y0 - 2 * d);
	}
	// stepped corners, as on a 1920s title card
	for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
		for (let k = 0; k < 3; k++) { p.rect(Math.min(cx, cx + sx * (8 + k * 4)), cy + sy * (6 + k * 3), 8 + k * 4, 1); p.rect(cx + sx * (6 + k * 3), Math.min(cy, cy + sy * (8 + k * 4)), 1, 8 + k * 4); }
	}
	p.ink(s.rule);
}

export function reel(): Book {
	const k = kit(s);
	let tab: Tab = 'Home';
	let list = '';
	let mood = '';
	let order: 'Best' | 'A-Z' | 'Newest' = 'Best';
	let drawn: Pick | null = null;
	let path: string[] = [];

	const get = <T,>(h: Host, key: string) => h.store.get<T>('reel', key);

	function line(g: Grid, x: number, y: number, w: number, f: Film | Entry, lead = '') {
		const right = f.r ? Math.ceil(f.r) + 1 : 0;
		const text = `${lead}${f.t}${f.y ? ` ${f.y}` : ''}`;
		g.text(x, y, text.slice(0, w - right), s.ink);
		if (f.y && text.length <= w - right) g.text(x + text.length - String(f.y).length, y, String(f.y), s.dim);
		stars(g, x + w - right + 1, y, f.r);
	}

	/** Pictures in a row, each as wide as the row allows (up to its own size), sampled down if it must be; returns the rows used. */
	function pictures(g: Grid, r: Rect, y: number, items: { a: Poster; label: string }[], across = 4) {
		const pw = Math.min(9, Math.floor((r.w - (across - 1)) / across)), gap = across > 1 ? Math.floor((r.w - pw * across) / (across - 1)) : 0;
		const plate = new Plate(g, CW, CH);
		let tall = 0;
		items.slice(0, across).forEach(({ a: full, label }, i) => {
			const a = fit(full, pw * CW);
			const tw = Math.min(a.w * (a.s ?? 1), pw * CW), th = Math.round((a.h * tw) / a.w);
			const x0 = (r.x + i * (pw + gap)) * CW, y0 = y * CH;
			for (let j = 0; j < th; j++) for (let k2 = 0; k2 < tw; k2++) plate.set(x0 + k2, y0 + j, inkAt(a, Math.floor((k2 * a.w) / tw), Math.floor((j * a.h) / th)));
			name(g, r.x + i * (pw + gap), y, label);
			tall = Math.max(tall, th);
		});
		plate.paint();
		return Math.ceil(tall / CH);
	}

	/** Backdrops as a strip of film: one frame, sprocket holes above and below, a different film each day; a tap
	 * winds on to the next. The theme's own film comes first, then the favourites, then the rest. */
	let wound = 0;
	function strip(g: Grid, h: Host, r: Rect, y: number, maxRows: number, favs: Film[], posters: Record<string, Poster>) {
		const keys = Object.keys(posters).filter((k) => k.startsWith('banner:'));
		if (!keys.length || maxRows < 5) return 0;
		const t = reelTheme(), first = (k: string) => (t?.film && k === `banner:${t.film}` ? 0 : favs.some((f) => k === `banner:${f.t}|${f.y}`) ? 1 : 2);
		keys.sort((p, q) => first(p) - first(q));
		const day = Math.floor(h.today().getTime() / 864e5);
		const at = keys[(day + wound) % keys.length], a = posters[at];
		const frameRows = maxRows - 2;
		let tw = Math.min(a.w * (a.s ?? 1), r.w * CW - 8), th = Math.round((a.h * tw) / a.w);
		if (th > frameRows * CH) { th = frameRows * CH; tw = Math.round((a.w * th) / a.h); }
		const x0 = r.x * CW + Math.floor((r.w * CW - tw) / 2), y0 = (y + 1) * CH;
		const plate = new Plate(g, CW, CH);
		// the film base, black, a little wider than the frame, with its two rows of holes
		const bx = x0 - 4, bw = tw + 8, top = y0 - 12, bot = y0 + th + 12;
		for (let j = top; j < bot; j++) for (let i = bx; i < bx + bw; i++) plate.set(i, j, 1);
		for (let i = bx + 4; i + 6 < bx + bw; i += 14) for (const hy of [top + 3, y0 + th + 4]) for (let j = 0; j < 5; j++) for (let q = 0; q < 6; q++) plate.set(i + q, hy + j, j === 0 || q === 0 ? 2 : 3);
		for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) plate.set(x0 + i, y0 + j, inkAt(a, Math.floor((i * a.w) / tw), Math.floor((j * a.h) / th)));
		plate.paint();
		const rows = Math.ceil((bot - y * CH) / CH);
		const [title, year] = at.slice(7).split('|'), cap = `${title}, ${year}`;
		g.text(r.x + r.w - Math.min(cap.length, r.w), y + rows, cap.slice(0, r.w), s.dim);
		if (keys.length > 1) g.text(r.x, y + rows, `${keys.indexOf(at) + 1}/${keys.length}`, s.dim);
		name(g, r.x, y, `${cap}: wind on`);
		g.hit({ x: r.x, y, w: r.w, h: rows }, () => { wound++; });
		return rows + 1;
	}

	function profile(g: Grid, h: Host, r: Rect) {
		const p = get<{ joined: string; user: string; favourites: Film[] }>(h, 'profile');
		const films = get<Film[]>(h, 'films') ?? [];
		let y = r.y;
		if (!p) return void g.text(r.x, y, 'No films yet.', s.dim);
		g.text(r.x, y++, `${p.user.toLowerCase()}, since ${MONTHS[Number(p.joined.slice(5, 7)) - 1]} ${p.joined.slice(0, 4)}`, s.dim);
		y++;
		const posters = posterSet(h);
		const favs = p.favourites.slice(0, 4), art = favs.map((f) => posters[`${f.t}|${f.y}`]);
		g.text(r.x, y++, 'Four favourites', s.accent);
		if (art.every(Boolean)) {
			// the user's own posters, 8-bit in the ledger's inks
			y += 1 + pictures(g, r, y + 1, favs.map((f, i) => ({ a: art[i]!, label: f.t })));
			y++;
		} else {
			const each = Math.floor(r.w / 2);
			favs.forEach((f, i) => {
				const x = r.x + (i % 2) * each, at = y + Math.floor(i / 2) * 3;
				wrap(f.t, each - 2).slice(0, 2).forEach((l, j) => g.text(x, at + j, l, s.ink));
				g.text(x, at + 2, String(f.y ?? ''), s.dim);
			});
			y += 7;
		}
		// the film strip in what room is left, keeping the ratings when the page is tall enough for both
		const room = r.y + r.h - y;
		if (room >= 6) y += strip(g, h, r, y, Math.min(10, room >= 18 ? room - 8 : room - 1), favs, posters);
		if (y + 7 > r.y + r.h) return; // no room left for the ratings (a short window)
		// how the ratings fall: one bar per half star, drawn to scale
		g.text(r.x, y++, 'Ratings', s.accent);
		const counts = Array.from({ length: 10 }, (_, i) => films.filter((f) => f.r === (i + 1) / 2).length);
		const most = Math.max(1, ...counts), tall = 3 * CH - 2, bw = Math.max(1, Math.floor((r.w - 4) / 10));
		const bars = pic(g);
		counts.forEach((n, i) => { const hgt = Math.round((n / most) * tall); bars.rect((r.x + 2 + i * bw) * CW + 1, (y + 3) * CH - hgt, bw * CW - 2, hgt); });
		bars.ink(s.dim);
		star(g, r.x, y + 2, true);
		for (let i = 0; i < 5; i++) star(g, r.x + r.w - 1 - (4 - i) % 5 * 0, y + 2);
		y += 4;
		const rated = films.filter((f) => f.r), mean = rated.reduce((a, f) => a + f.r!, 0) / Math.max(1, rated.length);
		g.text(r.x, y++, `${rated.length} rated, ${mean.toFixed(2)} on average`, s.dim);
	}

	function diary(g: Grid, h: Host, r: Rect) {
		const all = get<Entry[]>(h, 'diary') ?? [];
		const rows: ({ head: string } | Entry)[] = [];
		let month = '';
		for (const e of all) {
			const m = e.d.slice(0, 7);
			if (m !== month) { rows.push({ head: `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}` }); month = m; }
			rows.push(e);
		}
		const [from, to] = k.pager(g, h, r, 'diary', rows.length, 1);
		rows.slice(from, to).forEach((row, i) => {
			if ('head' in row) return void g.text(r.x, r.y + i, row.head, s.accent);
			line(g, r.x, r.y + i, r.w, row, `${row.d.slice(8)} ${row.re ? 'r ' : ''}`);
		});
	}

	function filmsPage(g: Grid, h: Host, r: Rect) {
		const top = k.row(g, h, { ...r, h: 2 }, (['Best', 'A-Z', 'Newest'] as const).map((o) => ({ label: o, on: o === order, tap: () => { order = o; k.turn('films'); } })));
		const all = [...(get<Film[]>(h, 'films') ?? [])];
		if (order === 'Best') all.sort((a, b) => (b.r ?? 0) - (a.r ?? 0) || a.t.localeCompare(b.t));
		if (order === 'Newest') all.sort((a, b) => (b.y ?? 0) - (a.y ?? 0));
		const body = { ...r, y: top, h: r.y + r.h - top };
		const [from, to] = k.pager(g, h, body, 'films', all.length, 1);
		all.slice(from, to).forEach((f, i) => line(g, r.x, body.y + i, r.w, f));
	}

	function lists(g: Grid, h: Host, r: Rect) {
		const all = get<List[]>(h, 'lists') ?? [];
		const open = all.find((l) => l.id === list);
		if (open) {
			let y = r.y;
			wrap(open.name.trim(), r.w).slice(0, 2).forEach((l) => g.text(r.x, y++, l, s.accent));
			if (open.tg?.length) g.text(r.x, y++, open.tg.filter((t) => !t.startsWith('with:')).join('  ').slice(0, r.w), s.dim);
			if (open.url && h.open) { k.tap(g, h, r.x, y + 1, 'Open on Letterboxd', () => h.open!(open.url!)); y += 3; }
			// a short list (a top 4) shows its films' posters, where Rosemary has made them
			const posters = posterSet(h);
			const art = open.films.map((f) => ({ a: posters[`${f.t}|${f.y}`], label: f.t })).filter((x) => x.a) as { a: Poster; label: string }[];
			if (open.films.length <= 8 && art.length >= Math.min(4, open.films.length) && r.y + r.h - y > 14) { y++; y += pictures(g, r, y, art) + 1; }
			const about = open.about ? wrap(open.about, r.w).slice(0, 3) : [];
			about.forEach((l) => g.text(r.x, y++, l, s.dim));
			y++;
			const body = { ...r, y, h: r.y + r.h - y };
			const [from, to] = k.pager(g, h, body, 'list', open.films.length, 1);
			open.films.slice(from, to).forEach((f, i) => line(g, r.x, y + i, r.w, f, `${String(from + i + 1).padStart(3)} `));
			return;
		}
		shelves(g, h, r, all);
	}

	/** What a shelf holds: folds under it and lists in it. */
	function inside(node: Shelf, all: List[], h: Host): { folds: Shelf[]; lists: List[] } {
		if (node.kids) return { folds: node.kids, lists: [] };
		if (node.id) return { folds: [], lists: all.filter((l) => l.id === node.id) };
		if (node.make === 'decades') {
			// each decade, and every list that belongs to it: its top 4, its favourites, any list tagged with it
			const of = (l: List) => [...(l.tg ?? []).map((t) => /^(?:top)?(\d{4}s)$/.exec(t)?.[1]), DECADE.exec(l.name.trim())?.[1] && DECADE.exec(l.name.trim())![1] + 's'].filter(Boolean) as string[];
			const ds = [...new Set(all.flatMap(of))].sort();
			return { folds: ds.map((d) => ({ t: d, q: (l: List) => of(l).includes(d) })), lists: [] };
		}
		if (node.make === 'challenges') {
			const ev = all.filter(challenge);
			const years = [...new Set(ev.map((l) => (l.on ?? '').slice(0, 4)))].sort().reverse();
			return { folds: years.map((y) => ({ t: y, kids: [...new Set(ev.filter((l) => l.on?.startsWith(y)).map(monthOf))].sort((a, b) => a - b).map((m) => ({ t: MONTHS[m - 1], q: (l: List) => challenge(l) && !!l.on?.startsWith(y) && monthOf(l) === m })) })), lists: [] };
		}
		if (node.make === 'other') {
			const placed = new Set<List>();
			// every list some shelf above already holds (the tag trees and this fold left out)
			const walk = (n: Shelf) => { const c = resolve(n, all, h); c.lists.forEach((l) => placed.add(l)); c.folds.forEach((f) => { f.xs.forEach((l) => placed.add(l)); if (!f.n.q && !f.n.make?.endsWith('tags')) walk(f.n); }); };
			walk({ t: '', kids: SHELVES.filter((n) => n.make !== 'other' && !n.make?.endsWith('tags')) });
			return { folds: [], lists: all.filter((l) => !placed.has(l)).sort((a, b) => a.name.localeCompare(b.name)) };
		}
		return { folds: [], lists: [] };
	}

	/** Lists inside a fold, 'rest' folds skipping what an earlier sibling showed. */
	function resolve(parent: Shelf, all: List[], h: Host) {
		const { folds, lists: own } = inside(parent, all, h);
		const used = new Set<List>(own);
		const out = folds.map((n) => {
			if (n.q) {
				const xs = all.filter((l) => n.q!(l) && !(n.rest && used.has(l))).sort(n.sort ?? ((a, b) => a.name.trim().localeCompare(b.name.trim(), undefined, { numeric: true })));
				xs.forEach((l) => used.add(l));
				return { n, xs, count: xs.length };
			}
			const c = count(n, all, h);
			return { n, xs: [] as List[], count: c };
		}).filter((x) => x.count > 0);
		return { folds: out, lists: own };
	}
	const count = (n: Shelf, all: List[], h: Host): number => {
		if (n.make === 'list-tags') return all.length;
		if (n.make === 'film-tags') return new Set((get<Entry[]>(h, 'diary') ?? []).flatMap((e) => (e.tg ?? []).filter((t) => !t.startsWith('with:')))).size;
		const r = resolve(n, all, h);
		return r.lists.length + r.folds.reduce((a, f) => a + (f.n.q ? f.count : f.count), 0);
	};

	/** The shelves: a path of fold names from the top, each step tappable; the tag trees take over below their fold. */
	function shelves(g: Grid, h: Host, r: Rect, all: List[]) {
		let y = r.y;
		// find where the path leads
		let node: Shelf = { t: 'Lists', kids: SHELVES };
		let picked: List[] | null = null, depth = 0;
		for (const step of path) {
			if (node.make === 'list-tags' || node.make === 'film-tags') break;
			const here = resolve(node, all, h).folds.find((f) => f.n.t === step);
			if (!here) break;
			depth++;
			node = here.n;
			picked = here.n.q ? here.xs : null;
		}
		const crumbs = ['Lists', ...path];
		let cx = r.x;
		crumbs.forEach((c, i) => {
			const last = i === crumbs.length - 1, text = (i ? ' > ' : '') + c;
			if (cx + text.length > r.x + r.w) return;
			g.text(cx, y, text, last ? s.accent : s.dim);
			if (!last) g.hit({ x: cx, y, w: text.length, h: 1 }, () => { path = path.slice(0, i); k.turn('tree'); h.redraw(); });
			cx += text.length;
		});
		y += 2;
		if (node.make === 'list-tags' || node.make === 'film-tags') return tagTree(g, h, { ...r, y, h: r.y + r.h - y }, all, node.make, path.slice(depth));
		type Row = { fold: string; n: number } | List;
		const rows: Row[] = picked ? picked : (() => { const c = resolve(node, all, h); return [...c.folds.map((f) => ({ fold: f.n.t, n: f.count })), ...c.lists]; })();
		const body = { ...r, y, h: r.y + r.h - y };
		// a blank line between rows: the folds are easier to read and to tap
		const [from, to] = k.pager(g, h, body, 'tree', rows.length, 2);
		rows.slice(from, to).forEach((row, i) => {
			const at = y + i * 2;
			if ('fold' in row) {
				g.text(r.x, at, `${row.fold} >`.slice(0, r.w - 5), s.accent);
				g.text(r.x + r.w - 4, at, String(row.n).padStart(4), s.dim);
				name(g, r.x, at, row.fold);
				g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { path = [...path, row.fold]; k.turn('tree'); h.redraw(); });
			} else {
				g.text(r.x + 1, at, row.name.trim().slice(0, r.w - 6), s.ink);
				g.text(r.x + r.w - 4, at, String(row.films.length).padStart(4), s.dim);
				name(g, r.x + 1, at, row.name);
				g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { list = row.id; k.turn('list'); h.redraw(); });
			}
		});
	}

	/** Lists or film tags as a tree by colon: 'rank:director' files a list under rank, then director. */
	function tagTree(g: Grid, h: Host, r: Rect, all: List[], which: 'list-tags' | 'film-tags', at: string[]) {
		type Item = { name: string; n?: number; id?: string; film?: Film };
		const filed: [string[], Item][] = [];
		if (which === 'list-tags') for (const l of all) for (const t of l.tg?.length ? l.tg : ['untagged']) { if (!t.startsWith('with:')) filed.push([t.split(':'), { name: l.name.trim(), n: l.films.length, id: l.id }]); }
		else {
			const seen = new Set<string>();
			for (const e of get<Entry[]>(h, 'diary') ?? []) for (const t of e.tg ?? []) {
				if (t.startsWith('with:')) continue;
				const id = `${t}|${e.t}|${e.y}`;
				if (!seen.has(id)) { seen.add(id); filed.push([t.split(':'), { name: e.t, film: e }]); }
			}
		}
		const here = filed.filter(([p]) => at.every((seg, i) => p[i] === seg));
		const branches = new Map<string, number>();
		const leaves: Item[] = [];
		for (const [p, item] of here) {
			if (p.length > at.length) branches.set(p[at.length], (branches.get(p[at.length]) ?? 0) + 1);
			else leaves.push(item);
		}
		const rows: ({ branch: string; n: number } | Item)[] = [
			...[...branches].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([branch, n]) => ({ branch, n })),
			...leaves.sort((a, b) => a.name.localeCompare(b.name))
		];
		const [from, to] = k.pager(g, h, r, 'tree', rows.length, 2);
		rows.slice(from, to).forEach((row, i) => {
			const y = r.y + i * 2;
			if ('branch' in row) {
				g.text(r.x, y, `${row.branch} >`.slice(0, r.w - 5), s.accent);
				g.text(r.x + r.w - 4, y, String(row.n).padStart(4), s.dim);
				name(g, r.x, y, row.branch);
				g.hit({ x: r.x, y, w: r.w, h: 2 }, () => { path = [...path, row.branch]; k.turn('tree'); h.redraw(); });
			} else if (row.film) line(g, r.x + 1, y, r.w - 1, row.film);
			else {
				g.text(r.x + 1, y, row.name.slice(0, r.w - 6), s.ink);
				g.text(r.x + r.w - 4, y, String(row.n).padStart(4), s.dim);
				name(g, r.x + 1, y, row.name);
				g.hit({ x: r.x, y, w: r.w, h: 2 }, () => { list = row.id!; k.turn('list'); h.redraw(); });
			}
		});
	}

	function pickPage(g: Grid, h: Host, r: Rect) {
		const moods = get<Mood[]>(h, 'moods') ?? [], picks = get<Record<string, Pick[]>>(h, 'picks') ?? {};
		const chosen = moods.find((m) => m.id === mood);
		if (!chosen) {
			// the moods by group, as a contents page
			const rows: ({ head: string } | Mood)[] = [];
			let group = '';
			for (const m of moods) { if (m.group !== group) { rows.push({ head: m.group }); group = m.group; } rows.push(m); }
			// a blank line between moods, as between the list folds: easier to read and to tap
			const [from, to] = k.pager(g, h, r, 'moods', rows.length, 2);
			rows.slice(from, to).forEach((row, i) => {
				const y = r.y + i * 2;
				if ('head' in row) return void g.text(r.x, y, row.head, s.accent);
				g.text(r.x + 1, y, row.name.slice(0, r.w - 1), s.ink);
				g.hit({ x: r.x, y, w: r.w, h: 2 }, () => { mood = row.id; drawn = null; k.turn('picks'); h.redraw(); });
			});
			return;
		}
		let y = r.y;
		g.text(r.x, y++, chosen.name, s.accent);
		wrap(chosen.blurb, r.w).slice(0, 2).forEach((l) => g.text(r.x, y++, l, s.dim));
		y++;
		const list_ = picks[mood] ?? [];
		const end = k.tap(g, h, r.x, y, 'Pick one for me', () => { drawn = list_[Math.floor(Math.random() * Math.min(10, list_.length))] ?? null; }, true);
		if (drawn) k.tap(g, h, end + 1, y, 'Back to list', () => { drawn = null; });
		y += 2;
		if (!drawn) {
			// the key: each colour named in its colour
			let lx = r.x;
			for (const [, ink, word] of STANDING) { if (lx + word.length > r.x + r.w) break; g.text(lx, y, word, ink); lx += word.length + 2; }
			y += 2;
		}
		if (drawn) {
			// the pick as its own title card
			const card = { x: r.x, y, w: r.w, h: Math.min(12, r.y + r.h - y) };
			frame(g, card);
			const lines = wrap(drawn.t, Math.floor((card.w - 4) / 2));
			const p = pic(g);
			lines.slice(0, 3).forEach((l, i) => big(p, (card.x + Math.floor((card.w - l.length * 2) / 2)) * CW, (card.y + 2 + i * 2) * CH, l, 2));
			p.ink(s.ink);
			name(g, card.x + 2, card.y + 2, drawn.t);
			const sub = `${drawn.y}, ${drawn.rt} min${drawn.dir ? ', ' + drawn.dir : ''}`;
			const at = card.y + 2 + Math.min(3, lines.length) * 2 + 1;
			wrap(sub, card.w - 4).slice(0, 2).forEach((l, i) => g.text(card.x + Math.floor((card.w - l.length) / 2), at + i, l, s.dim));
			const st = standing(drawn);
			if (st) { const said = { soon: 'high on your watchlist', owned: 'on your shelf', watchlist: 'on your watchlist', seen: 'seen before' }[st[2]]; g.text(card.x + Math.floor((card.w - said.length) / 2), at + 2, said, st[1]); }
			// under the card: the film's own page
			const lb = drawn.lb;
			if (lb && h.open && card.y + card.h + 1 < r.y + r.h) k.tap(g, h, r.x, card.y + card.h + 1, 'Open on Letterboxd', () => h.open!(`https://letterboxd.com/film/${lb}/`));
			return;
		}
		const body = { ...r, y, h: r.y + r.h - y };
		const [from, to] = k.pager(g, h, body, 'picks', list_.length, 2);
		list_.slice(from, to).forEach((f, i) => {
			const at = y + i * 2;
			g.text(r.x, at, `${f.t}`.slice(0, r.w - 5), standing(f)?.[1] ?? s.ink);
			g.text(r.x + r.w - 4, at, String(f.y), s.dim);
			g.text(r.x + 1, at + 1, `${f.rt} min${f.dir ? ', ' + f.dir : ''}${f.c ? ', ' + f.c : ''}`.slice(0, r.w - 1), s.dim);
		});
	}

	/** The theme's scene for this width, made once a day (the grain is part of the still). */
	let still: { key: string; b: Buf; spots: Spot[] } | null = null;
	function hero(g: Grid, h: Host, x0: number, y: number, wpx: number, rows: number) {
		const t = reelTheme();
		if (!t) return 0;
		const day = Math.floor(h.today().getTime() / 864e5), key = `${t.id}:${wpx}:${rows}:${day}`;
		if (still?.key !== key) { const b = new Buf(wpx, rows * CH); still = { key, b, spots: t.scene(b, day * 7919 + 17) }; }
		const plate = new Plate(g, CW, CH);
		develop(plate, still.b, x0, y * CH, t.ramps, day);
		plate.paint();
		for (const sp of still.spots) {
			const cell = { x: Math.floor((x0 + sp.x) / CW), y: y + Math.floor(sp.y / CH), w: Math.max(1, Math.ceil(sp.w / CW)), h: Math.max(1, Math.ceil(sp.h / CH)) };
			name(g, cell.x, cell.y, sp.label);
			g.hit(cell, () => {
				list = mood = ''; drawn = null; path = [];
				if (sp.to === 'Favourites') { tab = 'Lists'; path = ['Favourites']; }
				else if (sp.to === 'Watchlist') tab = 'Films';
				else tab = sp.to;
			});
		}
		// a credit, small, under the still
		const credit = `${t.name}, ${t.after}`, cx = Math.floor((x0 + wpx) / CW) - credit.length;
		g.text(cx, y + rows, credit, s.dim);
		name(g, cx, y + rows, 'Next theme');
		g.hit({ x: cx, y: y + rows, w: credit.length, h: 1 }, () => { nextTheme(); still = null; });
		return rows + 1;
	}

	/** A wide screen's home, beside the profile: the theme's still, then the film strip in what room is left. */
	function stage(g: Grid, h: Host, r: Rect) {
		let y = r.y;
		const rows = Math.max(6, Math.min(16, Math.floor(r.h * 0.5)));
		y += hero(g, h, r.x * CW, y, r.w * CW, rows);
		const p = get<{ favourites: Film[] }>(h, 'profile');
		const room = r.y + r.h - y;
		if (room >= 6) strip(g, h, r, y + 1, Math.min(10, room - 1), p?.favourites.slice(0, 4) ?? [], posterSet(h));
	}

	function draw(g: Grid, h: Host) {
		g.clear(s.ink, s.ground);
		const wide = g.cols >= 76;
		const pw = wide ? Math.min(40, Math.floor(g.cols / 2) - 1) : g.cols;
		const left = { x: wide ? Math.floor(g.cols / 2) - pw : 0, y: 0, w: pw, h: g.rows };
		frame(g, left);
		const x = left.x + 2, w = pw - 4;
		const back = list && tab === 'Lists' ? () => { list = ''; } : path.length && tab === 'Lists' ? () => { path = path.slice(0, -1); k.turn('tree'); } : mood && tab === 'Pick' ? () => { if (drawn) drawn = null; else mood = ''; } : null;
		corner(g, s, x, 1, () => { list = mood = ''; drawn = null; h.go('shelf'); }, back ? { label: '< Back', tap: back } : undefined);
		const p = pic(g);
		big(p, (x + Math.floor((w - 22) / 2)) * CW, 3 * CH, 'Reel Ledger', 2);
		p.ink(s.ink);
		name(g, x, 3, 'Reel Ledger');
		dots(g, x + Math.floor((w - 4) / 2), 5);
		let y = 7;
		// the theme's still, on the home (and always beside the pages on a wide screen)
		if (!wide && tab === 'Home') {
			const rows = Math.max(8, Math.min(14, Math.floor(g.rows * 0.24)));
			if (y + rows + 20 < g.rows) y += hero(g, h, left.x * CW + 8, y, pw * CW - 16, rows) + (reelTheme() ? 1 : 0);
		}
		const films = get<Film[]>(h, 'films');
		if (!films) {
			for (const l of wrap('No films yet. The ledger is filled from your Letterboxd export on Rosemary (tools/make-reel.mjs).', w)) g.text(x, y++, l, s.dim);
			return;
		}
		const year = String(h.today().getFullYear());
		const diaryN = (get<Entry[]>(h, 'diary') ?? []).filter((e) => e.d.startsWith(year)).length;
		gauges(g, s, x, y, w, [
			{ n: films.length, label: 'films', tap: () => { tab = 'Films'; } },
			{ n: diaryN, label: `in ${year}`, ink: s.good, tap: () => { tab = 'Diary'; } },
			{ n: (get<Film[]>(h, 'watchlist') ?? []).length, label: 'to watch', ink: s.warn }
		]);
		y += 4;
		const pages: Record<Tab, (g: Grid, h: Host, r: Rect) => void> = { Home: profile, Diary: diary, Films: filmsPage, Lists: lists, Pick: pickPage };
		const tabs: Tab[] = ['Home', 'Diary', 'Films', 'Lists', 'Pick'];
		if (wide) {
			profile(g, h, { x, y, w, h: g.rows - y - 2 });
			const right = { x: Math.floor(g.cols / 2), y: 0, w: pw, h: g.rows };
			frame(g, right);
			const show = tab;
			(show === 'Home' ? stage : pages[show])(g, h, { x: right.x + 2, y: 2, w: right.w - 4, h: g.rows - 6 });
			dock(g, s, right.x + 2, right.w - 4, g.rows - 1, tabs.map((t) => ({ label: t, on: t === show, tap: () => { tab = t; list = mood = ''; path = []; drawn = null; } })));
			return;
		}
		pages[tab](g, h, { x, y, w, h: g.rows - y - 5 });
		dock(g, s, x, w, g.rows - 1, tabs.map((t) => ({ label: t, on: t === tab, tap: () => { tab = t; list = mood = ''; path = []; drawn = null; } })));
	}

	return { id: 'reel', title: 'Reel Ledger', dialect: () => s, draw };
}
