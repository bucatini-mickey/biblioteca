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

export const INTERTITLE: Dialect = {
	// 0 card black, 1 smoke, 2 dim, 3 silver, 4 cream, 5 white, 6 orange, 7 green, 8 blue, 9 red, 10 gold,
	// 11 deep green, 12 deep blue, 13 night, 14 plum, 15 brown
	palette: ['#0d0c0b', '#23211e', '#7a7468', '#aca595', '#ece4cf', '#fffaf0', '#ff8000', '#00e054', '#40bcf4', '#c0392b', '#e0b84f', '#0e5a32', '#145a7a', '#141a26', '#5b3b6b', '#5d432c'],
	ground: 0, ink: 4, dim: 2, warn: 6, accent: 10, rule: 3, good: 7, wall: 0, dark: true
};
const s = INTERTITLE;

interface Film { t: string; y?: number; r?: number; on?: string; u?: string }
interface Entry { d: string; t: string; y?: number; r?: number; re?: boolean; tg?: string[] }
interface List { id: string; name: string; about?: string; tg?: string[]; url?: string; films: Film[] }
/** A custom poster made 8-bit on Rosemary (tools/make-posters.py): px one base-36 digit per pixel into pal, pal
 * numbers in the picture cube (ink PICTURE + n); s how many screen pixels each of its pixels wants. Older ones have no pal. */
interface Poster { w: number; h: number; s?: number; pal?: number[]; px: string }
const inkAt = (a: Poster, x: number, y: number) => { const v = parseInt(a.px[y * a.w + x], 36); return a.pal ? PICTURE + a.pal[v] : v; };
interface Mood { id: string; name: string; group: string; blurb: string }
interface Pick { t: string; y: number; rt: number; dir?: string; c?: string; wl?: number; seen?: number; own?: number; hi?: number; s: number }
/** Letterboxd's own colours for what a film already is to you: wanted soon, owned, watchlist, seen. */
const STANDING = [['hi', 10, 'soon'], ['own', 6, 'owned'], ['wl', 8, 'watchlist'], ['seen', 7, 'seen']] as const;
const standing = (f: Pick) => STANDING.find(([k]) => f[k]);

type Tab = 'Home' | 'Diary' | 'Films' | 'Lists' | 'Pick';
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
	let by: 'Lists' | 'Tags' = 'Lists';

	const get = <T,>(h: Host, key: string) => h.store.get<T>('reel', key);

	function line(g: Grid, x: number, y: number, w: number, f: Film | Entry, lead = '') {
		const right = f.r ? Math.ceil(f.r) + 1 : 0;
		const text = `${lead}${f.t}${f.y ? ` ${f.y}` : ''}`;
		g.text(x, y, text.slice(0, w - right), s.ink);
		if (f.y && text.length <= w - right) g.text(x + text.length - String(f.y).length, y, String(f.y), s.dim);
		stars(g, x + w - right + 1, y, f.r);
	}

	function profile(g: Grid, h: Host, r: Rect) {
		const p = get<{ joined: string; user: string; favourites: Film[] }>(h, 'profile');
		const films = get<Film[]>(h, 'films') ?? [];
		let y = r.y;
		if (!p) return void g.text(r.x, y, 'No films yet.', s.dim);
		g.text(r.x, y++, `${p.user.toLowerCase()}, since ${MONTHS[Number(p.joined.slice(5, 7)) - 1]} ${p.joined.slice(0, 4)}`, s.dim);
		y++;
		g.text(r.x, y++, 'Four favourites', s.accent);
		const posters = get<Record<string, Poster>>(h, 'posters') ?? {};
		const favs = p.favourites.slice(0, 4), art = favs.map((f) => posters[`${f.t}|${f.y}`]);
		// four across, each as wide as the row allows (up to its own 72 px), sampled down if it must be
		const pw = Math.min(9, Math.floor((r.w - 3) / 4)), gap = Math.floor((r.w - pw * 4) / 3);
		if (art.every(Boolean)) {
			// the user's own posters, 8-bit in the ledger's inks
			const plate = new Plate(g, CW, CH);
			let tall = 0;
			favs.forEach((f, i) => {
				const a = art[i]!, tw = Math.min(a.w * (a.s ?? 1), pw * CW), th = Math.round((a.h * tw) / a.w);
				const x0 = (r.x + i * (pw + gap)) * CW, y0 = (y + 1) * CH;
				for (let j = 0; j < th; j++) for (let k2 = 0; k2 < tw; k2++) plate.set(x0 + k2, y0 + j, inkAt(a, Math.floor((k2 * a.w) / tw), Math.floor((j * a.h) / th)));
				name(g, r.x + i * (pw + gap), y + 1, f.t);
				tall = Math.max(tall, th);
			});
			plate.paint();
			y += 2 + Math.ceil(tall / CH);
		} else {
			const each = Math.floor(r.w / 2);
			favs.forEach((f, i) => {
				const x = r.x + (i % 2) * each, at = y + Math.floor(i / 2) * 3;
				wrap(f.t, each - 2).slice(0, 2).forEach((l, j) => g.text(x, at + j, l, s.ink));
				g.text(x, at + 2, String(f.y ?? ''), s.dim);
			});
			y += 7;
		}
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
			g.text(r.x, y++, open.name.slice(0, r.w), s.accent);
			if (open.tg?.length) g.text(r.x, y++, open.tg.filter((t) => !t.startsWith('with:')).join('  ').slice(0, r.w), s.dim);
			if (open.url && h.open) { k.tap(g, h, r.x, y, 'Open on Letterboxd', () => h.open!(open.url!)); y += 2; }
			const about = open.about ? wrap(open.about, r.w).slice(0, 3) : [];
			about.forEach((l) => g.text(r.x, y++, l, s.dim));
			y++;
			const body = { ...r, y, h: r.y + r.h - y };
			const [from, to] = k.pager(g, h, body, 'list', open.films.length, 1);
			open.films.slice(from, to).forEach((f, i) => line(g, r.x, y + i, r.w, f, `${String(from + i + 1).padStart(3)} `));
			return;
		}
		tree(g, h, r, all);
	}

	/** Lists and film tags as a tree: 'rank:director' files a list under rank, then director. */
	function tree(g: Grid, h: Host, r: Rect, all: List[]) {
		let y = k.row(g, h, { ...r, h: 2 }, (['Lists', 'Tags'] as const).map((b) => ({ label: `By ${b === 'Lists' ? 'list tag' : 'film tag'}`, on: by === b, tap: () => { by = b; path = []; k.turn('tree'); } })));
		// what is filed where: each item under each of its tags (private 'with:' tags left out)
		type Item = { name: string; n?: number; id?: string; film?: Film };
		const filed: [string[], Item][] = [];
		if (by === 'Lists') for (const l of all) for (const t of l.tg?.length ? l.tg : ['untagged']) filed.push([t.split(':'), { name: l.name, n: l.films.length, id: l.id }]);
		else {
			const seen = new Map<string, Entry>();
			for (const e of get<Entry[]>(h, 'diary') ?? []) for (const t of e.tg ?? []) {
				if (t.startsWith('with:')) continue;
				const id = `${t}|${e.t}|${e.y}`;
				if (!seen.has(id)) { seen.set(id, e); filed.push([t.split(':'), { name: e.t, film: e }]); }
			}
		}
		const here = filed.filter(([p]) => path.every((seg, i) => p[i] === seg));
		const branches = new Map<string, number>();
		const leaves: Item[] = [];
		for (const [p, item] of here) {
			if (p.length > path.length) branches.set(p[path.length], (branches.get(p[path.length]) ?? 0) + 1);
			else leaves.push(item);
		}
		// where you are, each step tappable
		const crumbs = [by === 'Lists' ? 'All lists' : 'All tags', ...path];
		let cx = r.x;
		crumbs.forEach((c, i) => {
			const last = i === crumbs.length - 1, text = (i ? ' > ' : '') + c;
			if (cx + text.length > r.x + r.w) return;
			g.text(cx, y, text, last ? s.accent : s.dim);
			if (!last) g.hit({ x: cx, y, w: text.length, h: 1 }, () => { path = path.slice(0, i); k.turn('tree'); h.redraw(); });
			cx += text.length;
		});
		y += 2;
		const rows: ({ branch: string; n: number } | Item)[] = [
			...[...branches].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([branch, n]) => ({ branch, n })),
			...leaves.sort((a, b) => a.name.localeCompare(b.name))
		];
		const body = { ...r, y, h: r.y + r.h - y };
		const [from, to] = k.pager(g, h, body, 'tree', rows.length, 1);
		rows.slice(from, to).forEach((row, i) => {
			const at = y + i;
			if ('branch' in row) {
				g.text(r.x, at, `${row.branch}/`.slice(0, r.w - 5), s.accent);
				g.text(r.x + r.w - 4, at, String(row.n).padStart(4), s.dim);
				name(g, r.x, at, row.branch);
				g.hit({ x: r.x, y: at, w: r.w, h: 1 }, () => { path = [...path, row.branch]; k.turn('tree'); h.redraw(); });
			} else if (row.film) line(g, r.x + 1, at, r.w - 1, row.film);
			else {
				g.text(r.x + 1, at, row.name.slice(0, r.w - 6), s.ink);
				g.text(r.x + r.w - 4, at, String(row.n).padStart(4), s.dim);
				name(g, r.x + 1, at, row.name);
				g.hit({ x: r.x, y: at, w: r.w, h: 1 }, () => { list = row.id!; k.turn('list'); h.redraw(); });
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
			const [from, to] = k.pager(g, h, r, 'moods', rows.length, 1);
			rows.slice(from, to).forEach((row, i) => {
				const y = r.y + i;
				if ('head' in row) return void g.text(r.x, y, row.head, s.accent);
				g.text(r.x + 1, y, row.name.slice(0, r.w - 1), s.ink);
				g.hit({ x: r.x, y, w: r.w, h: 1 }, () => { mood = row.id; drawn = null; k.turn('picks'); h.redraw(); });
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
		const tabs: Tab[] = wide ? ['Diary', 'Films', 'Lists', 'Pick'] : ['Home', 'Diary', 'Films', 'Lists', 'Pick'];
		if (wide) {
			profile(g, h, { x, y, w, h: g.rows - y - 2 });
			const right = { x: Math.floor(g.cols / 2), y: 0, w: pw, h: g.rows };
			frame(g, right);
			const show = tab === 'Home' ? 'Diary' : tab;
			pages[show](g, h, { x: right.x + 2, y: 2, w: right.w - 4, h: g.rows - 6 });
			dock(g, s, right.x + 2, right.w - 4, g.rows - 1, tabs.map((t) => ({ label: t, on: t === show, tap: () => { tab = t; list = mood = ''; path = []; drawn = null; } })));
			return;
		}
		pages[tab](g, h, { x, y, w, h: g.rows - y - 5 });
		dock(g, s, x, w, g.rows - 1, tabs.map((t) => ({ label: t, on: t === tab, tap: () => { tab = t; list = mood = ''; path = []; drawn = null; } })));
	}

	return { id: 'reel', title: 'Reel Ledger', dialect: () => s, draw };
}
