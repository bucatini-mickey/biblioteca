/**
 * Sylva (the Forrester; named for John Evelyn's 1664 book of forest trees): a guide to finding fungi to eat, in the order a day out goes. First what to look for
 * (Quarry: what is in season now, what you want, the rest), then for one of them where and when to find it
 * (habitat, months, your own places), the trees it grows with, what harmful look-alikes to watch for and
 * how to tell them apart, a close look at its parts, and your own record (wanted, found, eaten). The trees
 * and the harmful fungi have their own pages behind. Identification is done by other means: this book
 * never says a thing is safe to eat. What is written comes from the owner's data with its sources.
 */
import { Grid, type Rect } from '../../core/pterm.ts';
import { Plate } from '../../core/tiles.ts';
import { blackletter, name, rule, wrap, LAMP, CW, CH, type Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, kit, type Block } from '../../shell/kit.ts';
import { scene } from './art.ts';
import { floor, wood as woodScene } from './floor.ts';
import { frame, under } from '../scene.ts';
import { fungus, leafStudy } from './forms.ts';
import { treeForm, thumb, grove, WOODS } from './woods.ts';

/* lamplight, with the inks a wood needs in the places this page does not use otherwise */
/**
 * The final look (Herbarium): rag paper and iron-gall ink, an old botany book. The lamp's sixteen, with 0-5
 * still running dark to light so the plates keep their shading, the page now on the light end.
 */
const PAPER = ['#2a241a', '#5d5443', '#8a7d62', '#cfc4a6', '#ece6d2', '#f4efdf'];
export const FOREST: Dialect = {
	...LAMP,
	palette: LAMP.palette.map((c, i) => PAPER[i] ?? (i === 9 ? '#8e2a1c' : i === 11 ? '#3a4a2c' : i === 12 ? '#b57c1c' : i === 13 ? '#6a9138' : i === 14 ? '#df3f22' : i === 15 ? '#5b4a2a' : c)),
	ground: 4, ink: 0, dim: 1, warn: 9, accent: 15, rule: 3, good: 11, wall: 4, dark: false
};
const s = FOREST;

export interface Told { text: string; sources?: string[] }
export interface Lookalike { ref?: string; name: string; level?: string; how_to_tell?: string }
/** The owner's own record of one fungus: wanted, the days found and eaten, and where. */
export interface Forage { want?: boolean; found?: string[]; eaten?: string[]; places?: string }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Aug-Nov" from a list of month numbers (1-12), wrapping round the new year. */
function span(months: number[] | undefined): string {
	if (!months?.length) return '';
	if (months.length >= 12) return 'all year';
	const set = new Set(months), start = months.find((m) => !set.has(m === 1 ? 12 : m - 1)) ?? months[0];
	let end = start;
	while (set.has(end === 12 ? 1 : end + 1) && (end === 12 ? 1 : end + 1) !== start) end = end === 12 ? 1 : end + 1;
	return start === end ? MONTHS[start - 1] : `${MONTHS[start - 1]}-${MONTHS[end - 1]}`;
}
export interface Fungus {
	group: 'deadly' | 'avoid' | 'table' | 'protected' | 'dubious';
	months?: number[]; lookalikes?: Lookalike[];
	name: string; latin: string;
	danger?: Told[]; features?: Record<string, Told>;
	spore_print?: Told; habitat?: Told; hosts?: Told; season?: Told;
	confused_with?: Told[]; cautions?: (Told | string)[]; disagreements?: (Told | string)[]; not_confirmed?: (Told | string)[];
	check?: { status: string; links?: string[]; note?: string };
}
export interface Tree {
	name: string; latin: string;
	habit?: Told; bark?: Told; twig?: Told;
	leaf?: Told; bud?: Told; flower_fruit?: Told; season?: Told; where?: Told; confused_with?: Told;
	fungi?: { name: string; group?: string; note?: string }[];
}
interface Step { step: number; question: string; choices: { answer: string; go_to: number | string }[] }

const GROUPS = {
	deadly: { mark: 'deadly', banner: 'DEADLY. Never to be eaten.', bg: 14, fg: 5 },
	avoid: { mark: 'avoid', banner: 'Makes people ill. Leave it.', bg: 7, fg: 0 },
	table: { mark: 'eaten', banner: 'Eaten, but has look-alikes.', bg: 15, fg: 4 },
	protected: { mark: 'protected', banner: 'Protected. Leave it growing.', bg: 11, fg: 4 },
	dubious: { mark: 'dubious', banner: 'Dubious: poison, drug or law.', bg: 9, fg: 5 }
};
const ORDER = ['deadly', 'avoid', 'table', 'dubious', 'protected'];
/** Each kind of harm's colour, for its pip and heading. */
const PIP: Record<string, number> = { deadly: 14, avoid: 7, protected: 13, table: 6, dubious: 9 };
const PART_NAMES: Record<string, string> = { cap: 'cap', gills: 'gills', underside: 'under', stem: 'stem', base: 'base', flesh: 'flesh', smell: 'smell', body: 'body', inside: 'inside', key: 'signs' };
/** Words in a fungus's hosts that mean a tree here (conifers name the planted ones; broadleaf names none: too wide). */
const TREE_WORDS: Record<string, string[]> = { 'english-oak': ['oak'], 'common-beech': ['beech'], 'silver-birch': ['birch'], 'scots-pine': ['pine', 'conifer'], 'norway-spruce': ['spruce', 'conifer'], 'european-larch': ['larch', 'conifer'], 'sweet-chestnut': ['chestnut'], 'goat-willow': ['willow'], 'small-leaved-lime': ['lime'] };
const say = (t: Told | string | undefined) => (typeof t === 'string' ? t : t?.text ?? '');

export function forrester(): Book {
	const k = kit(s);
	let tab: 'Quarry' | 'Trees' | 'Woods' | 'Dubia' | 'Beware' = 'Quarry';
	let wood = '';
	let leafOf: 'Find' | 'Trees' | 'Beware' | 'Look' | 'Log' = 'Find';
	let keyOpen = false;
	let typing = '';
	let filter = '';
	let open: { fungus?: string; tree?: string } = {};
	let view: 'Look' | 'Facts' = 'Look';
	let part = '';
	let step = 1;
	let winter = false;

	const fungi = (h: Host) => Object.entries(h.store.all<Fungus>('fungi')).sort((a, b) => ORDER.indexOf(a[1].group) - ORDER.indexOf(b[1].group) || a[1].name.localeCompare(b[1].name));
	const trees = (h: Host) => Object.entries(h.store.all<Tree>('trees')).sort((a, b) => a[1].name.localeCompare(b[1].name));
	const lookAt = (what: typeof open) => { open = what; view = 'Look'; leafOf = 'Find'; part = ''; k.turn('facts'); k.turn('part'); k.turn('leaf'); };
	const record = (h: Host, id: string) => h.store.get<Forage>('forage', id) ?? {};
	/** A list row's little picture, three cells wide and two tall, at the row's left. */
	const pictured = (g: Grid, x: number, y: number, what: { fungus?: string; tree?: string }) => { const p = new Plate(g, CW, CH); thumb(p, x * CW, y * CH, 3 * CW - 2, 2 * CH - 1, what); p.paint(); };
	const keep = (h: Host, id: string, change: (r: Forage) => Forage) => h.store.put('forage', id, change(record(h, id)));
	const month = (h: Host) => h.today().getMonth() + 1;
	const today = (h: Host) => { const d = h.today(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
	/**
	 * The trees a fungus grows with, in the order its hosts name them (the ones it grows with most first), then any
	 * whose page names it. `main` marks those named before 'also', 'sometimes', 'occasionally' or 'rarely'.
	 */
	function treesFor(h: Host, f: Fungus): { id: string; t: Tree; main: boolean }[] {
		const hosts = say(f.hosts).toLowerCase(), first = f.name.toLowerCase().split(/[ /]/)[0];
		const lesser = hosts.search(/\b(also|some|sometimes|occasionally|rarely|other)\b/);
		const out: { id: string; t: Tree; main: boolean; at: number }[] = [];
		for (const [id, t] of trees(h)) {
			const words = [...t.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !['common', 'english', 'european', 'norway', 'scots', 'silver', 'small', 'leaved', 'sweet', 'goat'].includes(w)), ...(TREE_WORDS[id] ?? [])];
			const at = Math.min(...words.map((w) => { const i = hosts.search(new RegExp(`\\b${w}`)); return i < 0 ? Infinity : i; }));
			const named = (t.fungi ?? []).some((x) => x.name.toLowerCase().includes(first));
			if (at < Infinity || named) out.push({ id, t, main: at < Infinity && (lesser < 0 || at < lesser), at: at < Infinity ? at : 1e6 });
		}
		return out.sort((a, b) => a.at - b.at || a.t.name.localeCompare(b.t.name));
	}

	// ---- one fungus to find: Find, Trees, Beware, Look, Record

	function quarryLeaf(g: Grid, h: Host, r: Rect, id: string, f: Fungus) {
		const mine = record(h, id), now = f.months?.includes(month(h));
		if (leafOf === 'Find') {
			let y = r.y;
			if (f.group === 'dubious') for (const d of (f.danger ?? []).map(say)) for (const l of wrap(d, r.w).slice(0, 6)) g.text(r.x, y++, l, s.warn);
			if (f.group === 'dubious') y++;
			g.text(r.x, y, 'When', s.accent);
			g.text(r.x + 7, y++, `${span(f.months) || '?'}${now ? ', in season now' : ''}`.slice(0, r.w - 7), now ? s.good : s.ink);
			for (const l of wrap(say(f.season), r.w - 2).slice(0, 4)) g.text(r.x + 2, y++, l, s.dim);
			y++;
			// the trees to seek, each a tap to its page: what the wood you want looks like
			const seek = treesFor(h, f);
			if (seek.length) {
				g.text(r.x, y, 'Seek', s.accent);
				let tx = r.x + 7, lesser = false;
				for (const { id: tid, t, main } of seek) {
					const plain = t.name.replace(/ \(.*\)/, '').replace(/^(Common|English|European|Norway|Silver|Small-leaved|Goat) /, '');
					const word = plain[0].toUpperCase() + plain.slice(1);
					// the trees it grows with most first; then, after 'also', the rest
					if (!main && !lesser) { lesser = true; y += 2; tx = r.x + 7; g.text(r.x + 1, y, 'also', s.dim); }
					if (tx + word.length + 2 > r.x + r.w) { y += 2; tx = r.x + 7; }
					if (y >= r.y + r.h - 4) break;
					tx = k.tap(g, h, tx, y, word, () => { lookAt({ tree: tid }); h.redraw(); }, main) + 1;
				}
				y += 2;
				if (r.y + r.h - y > 8) { for (const l of wrap('Tap a tree to learn to know it.', r.w).slice(0, 2)) g.text(r.x, y++, l, s.dim); y++; }
			}
			const blocks: Block[] = [
				{ text: 'Where', ink: s.accent }, { text: say(f.habitat) || 'Not written.' },
				...(f.hosts ? [{ text: 'With', ink: s.accent, gap: true }, { text: say(f.hosts) }] : []),
				...(f.group === 'table' ? [{ text: 'Your places', ink: s.accent, gap: true }, { text: mine.places || 'None yet: add them under Log.', ink: mine.places ? s.ink : s.dim }] : [])
			];
			if (r.y + r.h - y >= 3) k.flow(g, h, { x: r.x, y, w: r.w, h: r.y + r.h - y }, 'leaf', blocks);
		} else if (leafOf === 'Trees') {
			const list = treesFor(h, f);
			let y = r.y;
			// the wood to look for, then each tree: where it grows, and how to know it (leaf, then bark)
			for (const l of wrap(say(f.habitat), r.w).slice(0, 2)) g.text(r.x, y++, l, s.ink);
			for (const l of wrap(say(f.hosts) || 'No trees named: it grows in the open.', r.w).slice(0, 2)) g.text(r.x, y++, l, s.dim);
			y++;
			const each = 7, body = { x: r.x, y, w: r.w, h: r.y + r.h - y };
			const [from, to] = k.pager(g, h, body, 'leaf', list.length, each);
			const first = f.name.toLowerCase().split(/[ /]/)[0];
			list.slice(from, to).forEach(({ id: tid, t, main }, i) => {
				const at = y + i * each;
				g.text(r.x, at, t.name.slice(0, r.w - 6), main ? s.good : s.ink);
				g.text(r.x + r.w - 5, at, 'see >', s.accent);
				g.text(r.x + 2, at + 1, t.latin.slice(0, r.w - 2), s.dim);
				const note = t.fungi?.find((x) => x.name.toLowerCase().includes(first))?.note;
				const lines = [
					...wrap(`Where: ${say(t.where)}`, r.w - 2).slice(0, 2),
					...wrap(`Know it: ${[say(t.leaf), say(t.bark)].filter(Boolean).join(' Bark: ')}`, r.w - 2).slice(0, note ? 2 : 3),
					...(note ? wrap(note, r.w - 2).slice(0, 1) : [])
				];
				lines.slice(0, 5).forEach((l, j) => g.text(r.x + 2, at + 2 + j, l, j < 2 ? s.ink : s.dim));
				name(g, r.x, at, t.name);
				g.hit({ x: r.x, y: at, w: r.w, h: each - 1 }, () => { lookAt({ tree: tid }); h.redraw(); });
			});
		} else if (leafOf === 'Beware') {
			const like = f.lookalikes ?? [];
			const blocks: Block[] = [];
			if (!like.length && f.confused_with?.length) blocks.push(...f.confused_with.map((c) => ({ text: say(c), gap: true })));
			const body = { x: r.x, y: r.y, w: r.w, h: r.h - (f.cautions?.length ? 4 : 0) };
			const [from, to] = k.pager(g, h, body, 'leaf', like.length, 5);
			like.slice(from, to).forEach((l, i) => {
				const at = r.y + i * 5, bad = l.level === 'deadly' || l.level === 'avoid';
				g.text(r.x, at, l.name.slice(0, r.w - 8), bad ? s.warn : s.ink);
				if (l.level) g.text(r.x + r.w - l.level.length, at, l.level, bad ? s.warn : s.dim);
				wrap(l.how_to_tell ?? '', r.w - 2).slice(0, 3).forEach((t, j) => g.text(r.x + 2, at + 1 + j, t, s.ink));
				name(g, r.x, at, l.name);
				if (l.ref && h.store.get('fungi', l.ref)) g.hit({ x: r.x, y: at, w: r.w, h: 4 }, () => { lookAt({ fungus: l.ref }); h.redraw(); });
			});
			if (blocks.length) k.flow(g, h, body, 'leaf', blocks);
			if (f.cautions?.length) k.flow(g, h, { x: r.x, y: r.y + r.h - 3, w: r.w, h: 3 }, 'care', [{ text: `Take care: ${f.cautions.map(say).join(' ')}`, ink: s.warn }]);
		} else if (leafOf === 'Look') specimen(g, h, r, id, f);
		else {
			let y = r.y;
			const end = k.tap(g, h, r.x, y, mine.want ? 'Wanted' : 'Want to find', () => keep(h, id, (x) => ({ ...x, want: !x.want })), !!mine.want);
			void end;
			y += 2;
			const e2 = k.tap(g, h, r.x, y, 'Found today', () => keep(h, id, (x) => ({ ...x, found: [...(x.found ?? []), today(h)] })));
			k.tap(g, h, e2 + 1, y, 'Ate today', () => keep(h, id, (x) => ({ ...x, eaten: [...(x.eaten ?? []), today(h)] })));
			y += 2;
			k.tap(g, h, r.x, y, mine.places ? 'Edit places' : 'Add places', () => { typing = 'places'; h.ask(mine.places ?? '', (v) => { typing = ''; if (v !== null) keep(h, id, (x) => ({ ...x, places: v.trim() })); }); });
			y += 3;
			const days = (list?: string[]) => (list?.length ? list.slice(-4).map((d) => d.slice(5)).join(', ') + (list.length > 4 ? ` and ${list.length - 4} more` : '') : 'not yet');
			k.flow(g, h, { x: r.x, y, w: r.w, h: r.y + r.h - y }, 'leaf', [
				{ text: 'Found', ink: s.accent }, { text: days(mine.found) },
				{ text: 'Eaten', ink: s.accent, gap: true }, { text: days(mine.eaten) },
				{ text: 'Places', ink: s.accent, gap: true }, { text: mine.places || 'none yet', ink: mine.places ? s.ink : s.dim }
			]);
		}
	}

	function warning(g: Grid, x: number, y: number, w: number) {
		const text = "Study only. Eat nothing on this book's word.";
		wrap(text, w).forEach((l, i) => g.text(x, y + i, l, s.dim));
	}

	function point(g: Grid, r: Rect, at: [number, number] | undefined) {
		if (!at) return;
		const p = new Plate(g, CW, CH, r);
		const [x, y] = at.map(Math.round), end = (r.x + r.w) * CW - 2;
		for (let i = x; i < end; i++) { p.set(i, y, s.accent); p.set(i, y + 1, s.accent); p.set(i, y + 2, 0); }
		for (let j = -4; j <= 5; j++) for (let i = -4; i <= 5; i++) { const d = Math.hypot(i - 0.5, j - 0.5); if (d <= 4.6) p.set(x + i, y + j, d > 2.8 ? 0 : s.accent); }
		p.paint();
	}

	// ---- one fungus

	function facts(h: Host, f: Fungus): Block[] {
		const out: Block[] = [];
		const section = (title: string, lines: string[], ink = s.ink) => {
			if (!lines.length) return;
			out.push({ text: title, ink: s.accent, gap: true }, ...lines.map((text) => ({ text, ink })));
		};
		section('Danger', (f.danger ?? []).map(say), s.warn);
		section('Confused with', (f.confused_with ?? []).map(say), s.warn);
		for (const [key, v] of Object.entries(f.features ?? {})) section(PART_NAMES[key] ?? key, [v.text]);
		section('spore print', f.spore_print ? [f.spore_print.text] : []);
		section('where', [say(f.habitat), say(f.hosts) && `With: ${say(f.hosts)}`].filter(Boolean));
		section('when', f.season ? [f.season.text] : []);
		section('take care', (f.cautions ?? []).map(say), s.warn);
		section('sources disagree', (f.disagreements ?? []).map(say), s.warn);
		section('not confirmed', (f.not_confirmed ?? []).map(say), s.dim);
		const sources = h.store.get<Record<string, { title: string }>>('guide', 'sources') ?? {};
		section('read from', (f.check?.links ?? []).map((id) => sources[id]?.title ?? id), s.dim);
		return out;
	}

	function parts(f: Fungus): [string, string][] {
		const list: [string, string][] = Object.entries(f.features ?? {}).map(([key, v]) => [key, v.text]);
		if (f.spore_print) list.push(['spores', f.spore_print.text]);
		const where = [say(f.habitat), say(f.hosts) && `With: ${say(f.hosts)}`].filter(Boolean).join(' ');
		if (where) list.push(['where', where]);
		if (f.season) list.push(['when', f.season.text]);
		if (f.confused_with?.length) list.push(['like', f.confused_with.map(say).join(' ')]);
		return list;
	}

	function specimen(g: Grid, h: Host, r: Rect, id: string, f: Fungus) {
		const all = parts(f);
		if (!all.some(([key]) => key === part)) part = all[0]?.[0] ?? '';
		// buttons and their words sit under the drawing; count their rows first
		let across = 0, rows = 1;
		for (const [key] of all) {
			const n = (PART_NAMES[key] ?? key).length + 3;
			if (across + n - 1 > r.w && across) { rows++; across = 0; }
			across += n;
		}
		const textRows = Math.max(5, Math.min(9, Math.floor(r.h * 0.22)));
		const plate = { x: r.x, y: r.y, w: r.w, h: Math.max(8, r.h - rows * 2 - textRows - 1) };
		const p = new Plate(g, CW, CH, plate);
		const at = fungus(p, plate.x * CW, plate.y * CH, plate.w * CW, plate.h * CH, id);
		p.paint();
		point(g, plate, at[part]);
		g.text(r.x, plate.y + plate.h, 'Diagram of form, not a likeness.'.slice(0, r.w), s.dim);
		const y = k.row(g, h, { x: r.x, y: plate.y + plate.h + 1, w: r.w, h: rows * 2 }, all.map(([key]) => ({ label: PART_NAMES[key] ?? key, on: key === part, tap: () => { part = key; k.turn('part'); } })));
		k.flow(g, h, { x: r.x, y, w: r.w, h: r.y + r.h - y }, 'part', [{ text: all.find(([key]) => key === part)?.[1] ?? '', ink: part === 'like' ? s.warn : s.ink }]);
	}

	function closeFungus(g: Grid, h: Host, x: number, w: number, wide: boolean) {
		const id = open.fungus!;
		const f = h.store.get<Fungus>('fungi', id);
		if (!f) return lookAt({});
		const group = GROUPS[f.group];
		leave(g, h, x);
		let y = 3;
		for (const l of wrap(f.name, w)) g.text(x, y++, l, s.accent);
		g.text(x, y++, f.latin.slice(0, w), s.dim);
		g.fill({ x, y, w, h: 1 }, ' ', group.fg, group.bg);
		g.text(x + 1, y++, group.banner.slice(0, w - 1), group.fg, group.bg);
		const checked = f.check?.status === 'checked';
		g.text(x, y++, (checked ? 'Checked in two sources.' : 'Not yet checked in two sources.').slice(0, w), checked ? s.good : s.warn);
		y++;
		const foot = g.rows - (wide ? 3 : 5);
		warning(g, x, foot, w);
		if (typing) { g.text(x, y, 'Where you find it', s.accent); wrap(`${h.typing() ?? ''}_`, w).slice(-6).forEach((l, i) => g.text(x, y + 2 + i, l, s.ink)); const e = k.tap(g, h, x, y + 9, 'Keep', () => h.finish(true), true); k.tap(g, h, e + 1, y + 9, 'Cancel', () => h.finish(false)); return; }
		if (f.group === 'table' || f.group === 'dubious') {
			const log = f.group === 'table' ? ['Log'] : [];
			const leaves = (wide ? ['Find', 'Trees', 'Beware', ...log] : ['Find', 'Trees', 'Beware', 'Look', ...log]) as (typeof leafOf)[];
			if (!leaves.includes(leafOf)) leafOf = 'Find';
			const pick = leaves.map((v) => ({ label: v, on: leafOf === v, tap: () => { leafOf = v; k.turn('leaf'); } }));
			if (wide) {
				const yy = k.row(g, h, { x, y, w, h: 4 }, pick) + 1;
				quarryLeaf(g, h, { x, y: yy, w, h: foot - yy - 1 }, id, f);
				specimen(g, h, { x: x + w + 5, y: 1, w: g.cols - x - w - 7, h: g.rows - 2 }, id, f);
			} else {
				dock(g, s, x, w, g.rows, pick);
				quarryLeaf(g, h, { x, y, w, h: foot - y - 1 }, id, f);
			}
			return;
		}
		if (wide) {
			k.flow(g, h, { x, y, w, h: foot - y - 1 }, 'facts', facts(h, f));
			specimen(g, h, { x: x + w + 5, y: 1, w: g.cols - x - w - 7, h: g.rows - 2 }, id, f);
			return;
		}
		dock(g, s, x, w, g.rows, (['Look', 'Facts'] as const).map((v) => ({ label: v, on: view === v, tap: () => { view = v; } })));
		const body = { x, y, w, h: foot - y - 1 };
		if (view === 'Look') specimen(g, h, body, id, f);
		else k.flow(g, h, body, 'facts', facts(h, f));
	}

	/** The corner of a close look: out to the shelf, or back to the list. */
	function leave(g: Grid, h: Host, x: number) {
		corner(g, s, x, 1, () => { lookAt({}); h.go('shelf'); }, { label: '< Back', tap: () => lookAt({}) });
	}

	// ---- one tree

	function closeTree(g: Grid, h: Host, x: number, w: number, wide: boolean) {
		const id = open.tree!;
		const t = h.store.get<Tree>('trees', id);
		if (!t) return lookAt({});
		leave(g, h, x);
		let y = 3;
		for (const l of wrap(t.name, w)) g.text(x, y++, l, s.accent);
		for (const l of wrap(t.latin, w)) g.text(x, y++, l, s.dim);
		rule(g, s, x, y, w);
		y += 1;
		const whole = id === 'english-oak' ? 'oak' : id === 'silver-birch' ? 'birch' : null;
		const told: [string, Told | undefined][] = [['where', t.where], ['leaf', t.leaf], ['bark', t.bark], ['shape', t.habit], ['bud', t.bud], ['twig', t.twig], ['fruit', t.flower_fruit], ['season', t.season], ['like', t.confused_with]];
		const names = ['whole', ...told.filter(([, v]) => v).map(([key]) => key), ...(t.fungi?.length ? ['fungi'] : [])];
		if (!names.includes(part)) part = names[0];
		const foot = g.rows - 3;
		warning(g, x, foot, w);
		const picture = wide ? { x: x + w + 5, y: 1, w: g.cols - x - w - 7, h: g.rows - 2 } : { x, y, w, h: Math.max(8, Math.floor((foot - y) * 0.52)) };
		if (part === 'whole' && whole && wide) scene(g, picture, whole);
		else if (part === 'whole') {
			const p = new Plate(g, CW, CH, picture), side = Math.min(picture.w * CW, picture.h * CH * 1.1);
			treeForm(p, picture.x * CW + (picture.w * CW - side) / 2, picture.y * CH + 4, side, picture.h * CH - 8, id);
			p.paint();
		} else {
			const p = new Plate(g, CW, CH, picture);
			leafStudy(p, picture.x * CW, picture.y * CH, picture.w * CW, picture.h * CH, id);
			p.paint();
		}
		if (!wide) y = picture.y + picture.h + 1;
		y = k.row(g, h, { x, y, w, h: 4 }, names.map((n) => ({ label: n, on: n === part, tap: () => { part = n; k.turn('part'); } })));
		const body = { x, y, w, h: foot - y - 1 };
		if (part === 'fungi') {
			const known = fungi(h);
			const list = (t.fungi ?? []).map((f) => ({ ...f, hit: known.find(([, v]) => f.name.toLowerCase().includes(v.name.toLowerCase())) }));
			const [from, to] = k.pager(g, h, body, 'part', list.length, 2);
			list.slice(from, to).forEach((f, i) => {
				const at = body.y + i * 2;
				g.text(x, at, f.name.slice(0, w - 10), s.ink);
				if (f.hit) {
					const mark = GROUPS[f.hit[1].group].mark;
					g.text(x + w - mark.length, at, mark, f.hit[1].group === 'table' ? s.dim : s.warn);
					g.hit({ x, y: at, w, h: 2 }, () => { lookAt({ fungus: f.hit![0] }); h.redraw(); });
				}
				g.text(x, at + 1, (f.note ?? '').slice(0, w), s.dim);
			});
		} else if (part === 'whole') k.flow(g, h, body, 'part', [{ text: say(t.habit) || 'Its shape as it stands.' }, ...(t.where ? [{ text: say(t.where), ink: s.dim, gap: true }] : [])]);
		else k.flow(g, h, body, 'part', [{ text: say(told.find(([key]) => key === part)?.[1]) }]);
	}

	// ---- the lists

	/** The year as twelve small squares at the end of a row: filled in the months it fruits, this month marked. */
	function year(g: Grid, x: number, y: number, months: number[] | undefined, now: number) {
		const p = new Plate(g, CW, CH), set = new Set(months ?? []);
		for (let m = 1; m <= 12; m++) {
			const px = x * CW + (m - 1) * 6, py = y * CH + 5;
			for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
				if (set.has(m)) p.set(px + i, py + j, m === now ? s.accent : s.good);
				else if (j === 4) p.set(px + i, py + j, s.rule);
			}
			if (m === now) for (let i = 0; i < 5; i++) p.set(px + i, py + 7, s.accent);
		}
		p.paint();
	}
	/** The first clause of a text, cut at a word if it will not fit. */
	const clause = (t: string, w: number) => { let c = t.split(/[;.]/)[0].trim(); if (c.length > w) c = c.slice(0, w + 1).replace(/[ ,]+\S*$/, ''); return c; };

	/** What to look for: in season now, then wanted, then the rest; wanted first within each. */
	function quarry(g: Grid, h: Host, r: Rect) {
		const m = month(h), all = fungi(h).filter(([, f]) => f.group === 'table');
		const want = (id: string) => (record(h, id).want ? 0 : 1);
		const now = all.filter(([, f]) => f.months?.includes(m)).sort((a, b) => want(a[0]) - want(b[0]));
		const wanted = all.filter(([id, f]) => !f.months?.includes(m) && record(h, id).want);
		const rest = all.filter(([id, f]) => !f.months?.includes(m) && !record(h, id).want);
		const rows: ({ head: string } | { id: string; f: Fungus })[] = [];
		for (const [head, list] of [[`In season now (${MONTHS[m - 1]})`, now], ['Wanted, later in the year', wanted], ['The rest', rest]] as const) {
			if (!list.length) continue;
			rows.push({ head });
			rows.push(...list.map(([id, f]) => ({ id, f })));
		}
		const [from, to] = k.pager(g, h, r, 'quarry', rows.length, 2);
		rows.slice(from, to).forEach((row, i) => {
			const at = r.y + i * 2;
			if ('head' in row) { g.text(r.x, at + 1, row.head.slice(0, r.w), s.accent); return; }
			const mine = record(h, row.id);
			pictured(g, r.x, at, { fungus: row.id });
			g.text(r.x + 3, at, `${mine.want ? '*' : ' '} ${row.f.name}`.slice(0, r.w - 14), mine.want ? s.accent : s.ink);
			year(g, r.x + r.w - 9, at, row.f.months, m);
			const tally = [mine.found?.length ? `found ${mine.found.length}` : '', mine.eaten?.length ? `eaten ${mine.eaten.length}` : ''].filter(Boolean).join(', ');
			g.text(r.x + 5, at + 1, tally || clause(say(row.f.hosts) || say(row.f.habitat), r.w - 5), tally ? s.good : s.dim);
			name(g, r.x + 5, at, row.f.name);
			g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { lookAt({ fungus: row.id }); h.redraw(); });
		});
	}

	/** The kinds of woodland: each a row with its trees drawn small; opened, what it is, how to know it, and its
	 * trees and fungi to tap through to. */
	function woods(g: Grid, h: Host, r: Rect) {
		const open_ = WOODS.find((w) => w.id === wood);
		if (!open_) {
			const [from, to] = k.pager(g, h, r, 'woods', WOODS.length, 3);
			WOODS.slice(from, to).forEach((w, i) => {
				const at = r.y + i * 3;
				const p = new Plate(g, CW, CH);
				grove(p, r.x * CW, at * CH + 1, 6 * CW - 2, 2 * CH + 12, w.trees.slice(0, 3));
				p.paint();
				g.text(r.x + 7, at, w.name.slice(0, r.w - 7), s.ink);
				wrap(w.what, r.w - 7).slice(0, 2).forEach((l, j) => g.text(r.x + 7, at + 1 + j, l, s.dim));
				name(g, r.x + 7, at, w.name);
				g.hit({ x: r.x, y: at, w: r.w, h: 3 }, () => { wood = w.id; k.turn('wood'); h.redraw(); });
			});
			return;
		}
		let y = r.y;
		g.text(r.x, y++, open_.name.slice(0, r.w), s.accent);
		const tall = Math.max(5, Math.min(9, Math.floor(r.h * 0.22)));
		const p = new Plate(g, CW, CH);
		grove(p, r.x * CW, y * CH + 4, r.w * CW, tall * CH - 6, open_.trees);
		p.paint();
		y += tall + 1;
		const known = new Map(fungi(h)), treeOf = new Map(trees(h));
		const blocks: Block[] = [{ text: open_.what }, { text: 'How to know it', ink: s.accent, gap: true }, { text: open_.know }];
		if (open_.others) blocks.push({ text: `Also: ${open_.others}.`, ink: s.dim });
		k.flow(g, h, { x: r.x, y, w: r.w, h: Math.max(4, r.y + r.h - y - 6) }, 'wood', blocks);
		// its trees and fungi, each a tap through to its page
		let ty = r.y + r.h - 5, tx = r.x;
		g.text(r.x, ty++, 'Trees', s.accent);
		for (const id of open_.trees) { const t = treeOf.get(id); if (!t) continue; const word = t.name.replace(/ \(.*\)/, ''); if (tx + word.length + 2 > r.x + r.w) break; tx = k.tap(g, h, tx, ty, word, () => { lookAt({ tree: id }); h.redraw(); }) + 1; }
		ty += 1; tx = r.x;
		g.text(r.x, ty++, 'Fungi to look for', s.accent);
		for (const id of open_.fungi) { const f = known.get(id); if (!f) continue; const word = f.name.replace(/ \(.*\)| \/.*/, ''); if (tx + word.length + 2 > r.x + r.w) break; tx = k.tap(g, h, tx, ty, word, () => { lookAt({ fungus: id }); h.redraw(); }, f.group === 'table') + 1; }
	}

	/** Dubia: the doubtful ones. Edible only under conditions, or a drug, or against the law: known, not eaten. */
	function dubia(g: Grid, h: Host, r: Rect) {
		let y = r.y;
		for (const l of wrap('Not for eating. Some are poison unless cooked, some are drugs, one is against the law to pick for use. Known, so as to know them.', r.w)) g.text(r.x, y++, l, s.dim);
		y++;
		const list = fungi(h).filter(([, f]) => f.group === 'dubious');
		const body = { x: r.x, y, w: r.w, h: r.y + r.h - y };
		const [from, to] = k.pager(g, h, body, 'dubia', list.length, 3);
		list.slice(from, to).forEach(([id, f], i) => {
			const at = y + i * 3;
			pictured(g, r.x, at, { fungus: id });
			g.text(r.x + 4, at, f.name.slice(0, r.w - 15), s.ink);
			year(g, r.x + r.w - 9, at, f.months, month(h));
			g.text(r.x + 4, at + 1, f.latin.slice(0, r.w - 4), s.dim);
			name(g, r.x + 4, at, f.name);
			g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { lookAt({ fungus: id }); h.redraw(); });
		});
	}

	/** The harmful ones, worst first, and the rules for picking. */
	function beware(g: Grid, h: Host, r: Rect) {
		const y = k.row(g, h, r, [{ label: 'Harmful', on: !keyOpen, tap: () => { keyOpen = false; } }, { label: 'Rules', on: keyOpen, tap: () => { keyOpen = true; } }]);
		const body = { x: r.x, y, w: r.w, h: r.y + r.h - y };
		if (keyOpen) return safety(g, h, body);
		// under a heading for each kind of harm, each with its colour, worst first
		const rows: ({ head: string; ink: number } | { id: string; f: Fungus })[] = [];
		for (const [group, head] of [['deadly', 'Deadly'], ['avoid', 'Makes people ill'], ['protected', 'Protected: leave it']] as const) {
			const list = fungi(h).filter(([, f]) => f.group === group);
			if (!list.length) continue;
			rows.push({ head: `${head} (${list.length})`, ink: PIP[group] });
			rows.push(...list.map(([id, f]) => ({ id, f })));
		}
		const [from, to] = k.pager(g, h, body, 'fungi', rows.length, 2);
		rows.slice(from, to).forEach((row, i) => {
			const at = body.y + i * 2;
			if ('head' in row) { g.text(r.x, at + 1, row.head.slice(0, r.w), row.ink); return; }
			pictured(g, r.x, at, { fungus: row.id });
			const pip = new Plate(g, CW, CH);
			for (let j = 0; j < 6; j++) for (let q = 0; q < 6; q++) pip.set((r.x + 3) * CW + 2 + q, at * CH + 5 + j, PIP[row.f.group]);
			pip.paint();
			g.text(r.x + 5, at, row.f.name.slice(0, r.w - 5), s.ink);
			g.text(r.x + 5, at + 1, row.f.latin.slice(0, r.w - 5), s.dim);
			name(g, r.x + 5, at, row.f.name);
			g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { lookAt({ fungus: row.id }); h.redraw(); });
		});
	}

	function fungiList(g: Grid, h: Host, r: Rect) {
		const y = k.row(g, h, r, [['', 'All'], ['deadly', 'Deadly'], ['avoid', 'Avoid'], ['table', 'Eaten']].map(([id, label]) => ({ label, on: filter === id, tap: () => { filter = id; k.turn('fungi'); } })));
		const list = fungi(h).filter(([, f]) => !filter || f.group === filter);
		const body = { x: r.x, y, w: r.w, h: r.y + r.h - y };
		const [from, to] = k.pager(g, h, body, 'fungi', list.length, 2);
		list.slice(from, to).forEach(([id, f], i) => {
			const at = body.y + i * 2, mark = GROUPS[f.group].mark;
			g.text(r.x, at, f.name.slice(0, r.w - mark.length - 1), s.ink);
			g.text(r.x + r.w - mark.length, at, mark, f.group === 'table' ? s.dim : f.group === 'protected' ? s.good : s.warn);
			g.text(r.x, at + 1, f.latin.slice(0, r.w), s.dim);
			name(g, r.x, at, f.name);
			g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { lookAt({ fungus: id }); h.redraw(); });
		});
	}

	function treeList(g: Grid, h: Host, r: Rect) {
		const y0 = k.row(g, h, r, [{ label: 'All trees', on: !keyOpen, tap: () => { keyOpen = false; } }, { label: 'Name a tree', on: keyOpen, tap: () => { keyOpen = true; } }]);
		const rest = { x: r.x, y: y0, w: r.w, h: r.y + r.h - y0 };
		if (keyOpen) return treeKey(g, h, rest);
		r = rest;
		const list = trees(h);
		const [from, to] = k.pager(g, h, r, 'trees', list.length, 2);
		list.slice(from, to).forEach(([id, t], i) => {
			const at = r.y + i * 2;
			pictured(g, r.x, at, { tree: id });
			g.text(r.x + 4, at, t.name.slice(0, r.w - 4), s.ink);
			g.text(r.x + 4, at + 1, t.latin.slice(0, r.w - 4), s.dim);
			name(g, r.x + 4, at, t.name);
			g.hit({ x: r.x, y: at, w: r.w, h: 2 }, () => { lookAt({ tree: id }); h.redraw(); });
		});
	}

	function treeKey(g: Grid, h: Host, r: Rect) {
		const name = (id: string) => h.store.get<Tree>('trees', id)?.name ?? id;
		let y = k.row(g, h, r, [
			{ label: 'By leaf', on: !winter, tap: () => { winter = false; } },
			{ label: 'In winter', on: winter, tap: () => { winter = true; } }
		]);
		if (winter) {
			const clues = h.store.get<{ clue: string; tree: string }[]>('guide', 'keyWinter') ?? [];
			const body = { x: r.x, y, w: r.w, h: r.y + r.h - y };
			const [from, to] = k.pager(g, h, body, 'winter', clues.length, 2);
			clues.slice(from, to).forEach((c, i) => {
				g.text(r.x, y + i * 2, c.clue.slice(0, r.w), s.ink);
				g.text(r.x + 2, y + i * 2 + 1, name(c.tree).slice(0, r.w - 2), s.good);
				g.hit({ x: r.x, y: y + i * 2, w: r.w, h: 2 }, () => { lookAt({ tree: c.tree }); h.redraw(); });
			});
			return;
		}
		const steps = h.store.get<Step[]>('guide', 'keyLeaf') ?? [];
		const now = steps.find((q) => q.step === step) ?? steps[0];
		if (!now) return;
		for (const l of wrap(now.question, r.w)) g.text(r.x, y++, l, s.accent);
		y++;
		for (const c of now.choices) {
			k.tap(g, h, r.x, y, c.answer.slice(0, r.w - 2), () => {
				if (typeof c.go_to === 'number') step = c.go_to;
				else { step = 1; lookAt({ tree: c.go_to }); }
			});
			y += 2;
		}
		if (now.step !== 1) k.tap(g, h, r.x, y + 1, 'Start again', () => { step = 1; });
	}

	function safety(g: Grid, h: Host, r: Rect) {
		const sf = h.store.get<{ rule?: string[]; also?: Told[]; emergency?: Told[] }>('guide', 'safety');
		const about = h.store.get<{ rule?: string; checked?: string; missing?: string }>('guide', 'about');
		k.flow(g, h, r, 'safety', [
			...(sf?.rule ?? []).map((text) => ({ text, ink: s.warn, gap: true })),
			{ text: 'If someone has eaten one', ink: s.accent, gap: true },
			...(sf?.emergency ?? []).map((t) => ({ text: t.text })),
			{ text: 'Picking', ink: s.accent, gap: true },
			...(sf?.also ?? []).map((t) => ({ text: t.text })),
			{ text: 'What "checked" means', ink: s.accent, gap: true },
			{ text: about?.rule ?? '', ink: s.dim },
			{ text: about?.missing ?? '', ink: s.warn, gap: true }
		]);
	}

	return {
		id: 'forrester',
		title: 'Sylva',
		dialect: () => s,
		draw(g: Grid, h: Host) {
			g.clear(s.ink, s.ground);
			const wide = g.cols >= 76;
			const x = 2, w = wide ? 36 : g.cols - 4;
			// the hairline round the page; on a wide screen a second round the picture beside it
			frame(g, { x: 0, y: 0, w: w + 4, h: g.rows }, s.rule);
			if (wide) frame(g, { x: w + 4, y: 0, w: g.cols - w - 4, h: g.rows }, s.rule);
			if (open.fungus) return closeFungus(g, h, x, w, wide);
			if (open.tree) return closeTree(g, h, x, w, wide);
			corner(g, s, x, 1, () => { wood = ''; h.go('shelf'); }, tab === 'Woods' && wood ? { label: '< Back', tap: () => { wood = ''; } } : undefined);
			blackletter(g, { x, y: 2, w }, 'Sylva', s.accent);
			dock(g, s, x, w, g.rows, (['Quarry', 'Trees', 'Woods', 'Dubia', 'Beware'] as const).map((t) => ({ label: t, on: t === tab, lead: t === 'Quarry', tap: () => { tab = t; keyOpen = false; wood = ''; } })));
			const foot = g.rows - 5;
			warning(g, x, foot, w);
			let r = { x, y: 5, w, h: foot - 6 };
			// on a phone, the tab's own scene across the top: the floor with what is in season, the deadly, the
			// doubtful by night, or the trees of the guide
			if (!wide) {
				const all = fungi(h), m = month(h), ids = (want: (f: Fungus) => boolean) => all.filter(([, f]) => want(f)).map(([id]) => id).slice(0, 6);
				const sc = tab === 'Trees' || tab === 'Woods' ? woodScene(trees(h).map(([id]) => id).slice(0, 9)) : tab === 'Beware' ? floor(ids((f) => f.group === 'deadly')) : tab === 'Dubia' ? floor(ids((f) => f.group === 'dubious'), true) : floor(ids((f) => f.group === 'table' && !!f.months?.includes(m)));
				r = under(g, h, `sylva-${tab}-${all.length}-${m}`, sc, r, r.h >= 34 ? 5 : 3);
			}
			const empty = !Object.keys(h.store.all('fungi')).length;
			if (empty) {
				wrap('The field guide is not on this device yet. Open Keys and data, then Sync now, or Load a copy.', w).forEach((l, i) => g.text(x, r.y + i, l, s.ink));
				if (!wide) scene(g, { x: 1, y: r.y + 5, w: g.cols - 2, h: foot - r.y - 6 }, 'birch');
				void rule;
			} else if (tab === 'Quarry') quarry(g, h, r);
			else if (tab === 'Trees') treeList(g, h, r);
			else if (tab === 'Woods') woods(g, h, r);
			else if (tab === 'Dubia') dubia(g, h, r);
			else beware(g, h, r);
			if (wide) scene(g, { x: x + w + 5, y: 1, w: g.cols - x - w - 7, h: g.rows - 2 }, tab === 'Trees' ? 'oak' : 'birch');
		}
	};
}
