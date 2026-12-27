/**
 * Sylva (the Forrester; named for John Evelyn's 1664 book of forest trees): a guide to finding fungi to eat, in the order a day out goes. First what to look for
 * (Quarry: what is in season now, what you want, the rest), then for one of them its parts, the harmful look-alikes
 * and how to tell them apart, where and when to find it, the trees it grows with, and your own record (wanted,
 * found, eaten, places). The trees and the harmful fungi have their own pages. Identification is done by other
 * means: this book never says a thing is safe to eat. What is written comes from the owner's data with its sources.
 *
 * It is worn two ways: at home the look "Herbarium" (an old botany book's ruled plates); "In the woods" a dark
 * field card with large plain letters, for dusk under trees, with the look-alikes on the same page.
 */
import { choice, el, picture, press, type Kid, type Node_ } from '../../core/sheet.ts';
import { LAMP, type Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { draft, foot, type Sheet } from '../../shell/leaf.ts';
import { PIGMENT, birch, oak } from './art.ts';
import { fungus, leafStudy, type Parts } from './forms.ts';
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
	deadly: { mark: 'Deadly', banner: 'Deadly. Never to be eaten.' },
	avoid: { mark: 'Avoid', banner: 'Makes people ill. Leave it.' },
	table: { mark: 'Eaten', banner: 'Eaten, but it has look-alikes.' },
	protected: { mark: 'Protected', banner: 'Protected. Leave it growing.' },
	dubious: { mark: 'Dubious', banner: 'Dubious: poison, drug or law.' }
};
const ORDER = ['deadly', 'avoid', 'table', 'dubious', 'protected'];
const PART_NAMES: Record<string, string> = { cap: 'Cap', gills: 'Gills', underside: 'Beneath', stem: 'Stem', base: 'Base', flesh: 'Flesh', smell: 'Smell', body: 'Body', inside: 'Inside', key: 'Signs' };
/** Words in a fungus's hosts that mean a tree here (conifers name the planted ones; broadleaf names none: too wide). */
const TREE_WORDS: Record<string, string[]> = { 'english-oak': ['oak'], 'common-beech': ['beech'], 'silver-birch': ['birch'], 'scots-pine': ['pine', 'conifer'], 'norway-spruce': ['spruce', 'conifer'], 'european-larch': ['larch', 'conifer'], 'sweet-chestnut': ['chestnut'], 'goat-willow': ['willow'], 'small-leaved-lime': ['lime'] };
const say = (t: Told | string | undefined) => (typeof t === 'string' ? t : t?.text ?? '');

const CSS = `
.sylva{background:var(--bg);color:var(--ink);font-family:'Crimson Pro',Georgia,serif;font-size:18px;line-height:1.35;--bg:#ece6d2;--plate:#f3eedd;--ink:#2a241a;--dim:#5d5443;--line:#cfc4a3;--mark:#3a4a2c;--on:#f3ecd6;--bad:#8a1f14;--head:'IM Fell DW Pica',Georgia,serif}
.sylva h1,.sylva h2,.sylva h3{font-family:var(--head);font-weight:400;line-height:1.05}
.sylva h1{font-size:50px}.sylva h1.long{font-size:40px}.sylva h2{font-size:25px;margin:22px 0 8px}
.sylva h2.ruled{border-top:2px solid;padding-top:12px}
.sylva .top{font-size:17px;color:var(--dim)}.sylva .top .right{color:var(--mark)}
.sylva .dim{color:var(--dim)}.sylva .bad{color:var(--bad);font-weight:600}.sylva .small{font-size:16px}
.sylva .latin{font-style:italic;color:var(--dim)}
.sylva .plate{border:1px solid var(--ink);padding:3px;display:block}
.sylva .plate>span{display:flex;align-items:flex-end;justify-content:center;border:2px solid var(--ink);background:var(--plate);overflow:hidden;position:relative}
.sylva .open{display:block;width:100%}
.sylva .open h3{font-size:23px;margin-top:8px}.sylva .open.lead h3{font-size:31px}
.sylva .open p{line-height:1.25;color:var(--dim);font-size:16px;margin-top:2px}
.sylva .pair{align-items:start;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:18px}
.sylva .it{width:100%;display:flex;align-items:center;gap:12px;min-height:54px;padding:5px 0;border-top:1px solid var(--line);line-height:1.2}
.sylva .it>span:nth-child(2){flex:1;min-width:0}.sylva .it b{font-weight:500;font-size:19px;display:block}.sylva .it small{font-size:16px;color:var(--dim);display:block}
.sylva .strip{display:grid;grid-template-columns:repeat(12,7px);gap:2px;flex:none}
.sylva .strip i{height:12px;box-shadow:inset 0 0 0 1px var(--line)}.sylva .strip i.y{background:var(--mark);box-shadow:none}
.sylva .year{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:3px;margin:14px 0 16px}
.sylva .year i{font-style:normal;font-weight:600;font-size:16px;height:30px;display:grid;place-items:center;color:var(--dim);box-shadow:inset 0 0 0 1px var(--line)}
.sylva .year i.y{background:var(--mark);color:var(--on);box-shadow:none}.sylva .year i.now{outline:2px solid var(--ink);outline-offset:1px}
.sylva .told{display:grid;grid-template-columns:78px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid var(--line);width:100%;line-height:1.3;align-items:baseline}
.sylva .told i{font-style:italic;color:var(--dim)}.sylva .told[aria-pressed=true]{background:var(--plate)}.sylva .told[aria-pressed=true] i{color:var(--ink);font-weight:600}
.sylva .point{position:absolute;width:22px;height:22px;border:3px solid var(--bad);border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 2px var(--plate)}
.sylva .like{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line);width:100%;line-height:1.3}
.sylva .like b{font-weight:600;font-size:19px}.sylva .like em{font-style:normal}
.sylva .chip{min-height:44px;border:1px solid var(--dim);padding:0 14px;font-weight:500;font-size:17px;text-align:center}
.sylva .chip[aria-pressed=true]{background:var(--mark);border-color:var(--mark);color:var(--on)}
.sylva .chips{margin:14px 0}
.sylva .big{background:var(--mark);color:var(--on)}
.sylva .call{position:relative;min-height:350px}
.sylva .call>.pic{position:absolute;right:-14px;bottom:0}
.sylva .call>div{position:relative;width:132px;padding-top:12px;min-height:104px}
.sylva .call h3{font-size:22px;display:flex;align-items:center;gap:8px;white-space:nowrap}.sylva .call h3::after{content:'';flex:none;height:1px;width:var(--to);background:currentColor}
.sylva .call p{font-size:16px;line-height:1.2;color:var(--dim);margin-top:3px}
.sylva .leafy{display:grid;grid-template-columns:76px minmax(0,1fr);gap:18px;align-items:center;border-top:2px solid;padding:14px 0}
.sylva .leafy h2{margin:0 0 3px}
.sylva textarea{height:120px;border:1px solid var(--dim);background:var(--plate);padding:12px 14px;font-size:19px}
.sylva .tally{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sylva .tally button{border:1px solid var(--dim);padding:10px 14px}.sylva .tally b{display:block;font:400 30px/1.1 var(--head)}
.sylva .study{flex:none;text-align:center;font-size:15px;line-height:1.2;padding:7px 12px 6px;border-top:1px solid var(--line);color:var(--ink)}
.sylva .foot{background:var(--bg)}.sylva .tab{color:var(--dim);font-size:17px}.sylva .tab[aria-current]{color:var(--mark)}
.sylva.wood{font-family:'Schibsted Grotesk',system-ui,sans-serif;font-size:17px;--bg:#121a14;--plate:#1d2a1e;--ink:#f3f0e2;--dim:#b3bda9;--line:#33402f;--mark:#ffb938;--on:#201400;--bad:#ff8a70;--head:'Schibsted Grotesk',system-ui,sans-serif}
.sylva.wood h1,.sylva.wood h2,.sylva.wood h3{font-weight:800;letter-spacing:-.03em}.sylva.wood h2{font-size:21px;letter-spacing:-.01em}.sylva.wood .open h3{font-size:20px}.sylva.wood .open.lead h3{font-size:28px}.sylva.wood .call h3{font-size:18px}
.sylva.wood .plate{border:0;padding:0}.sylva.wood .plate>span{border:0}.sylva.wood .latin,.sylva.wood .told i{font-style:normal}
.sylva.wood .top,.sylva.wood .tab{font-size:15px}.sylva.wood .chip,.sylva.wood .it small,.sylva.wood .open p{font-size:15px}.sylva.wood .it b,.sylva.wood .like b{font-size:17px;font-weight:700}
.sylva.wood .call p{font-size:15px}
.sylva.wood .year i{height:30px;font-size:13px;font-weight:700;background:#1d2a1e;box-shadow:none}.sylva.wood .year i.y{background:#4d6a45;color:var(--ink)}.sylva.wood .year i.now{outline:2px solid var(--ink)}.sylva.wood .year i.y.now{background:var(--mark);color:var(--on);outline:0}
.sylva.wood .strip i.y{background:#7fa672}
.sylva .card{background:var(--plate);margin:-52px -20px 18px;padding-top:52px;display:flex;justify-content:center;overflow:hidden}
.sylva .card+h1{font-size:50px;line-height:.95}.sylva .card+h1.long{font-size:38px}
.sylva .signs{font-size:22px;font-weight:500;line-height:1.25;color:var(--mark);margin:10px 0 0}
.sylva .top{position:relative;z-index:1}
@media (min-width:800px){.sylva .wide{gap:0 72px}.sylva .card{margin:0 0 18px;padding-top:0}}
`;

/** The first clause of a text; too long, it ends at a comma, or at a word with dots to say there is more. */
const clause = (t: string, n: number) => {
	const c = t.split(/[;.]/)[0].trim();
	if (c.length <= n) return c;
	const cut = c.slice(0, n + 1), comma = cut.lastIndexOf(',');
	return comma > n * 0.4 ? cut.slice(0, comma) : `${cut.replace(/[ ,]+\S*$/, '')}…`;
};
/** "Silver birch (with downy birch)": the name, and what is in the brackets. */
const plain = (name: string) => name.replace(/ \(.*\)/, '');
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function forrester(): Book {
	let tab: 'Quarry' | 'Trees' | 'Woods' | 'Dubia' | 'Beware' = 'Quarry';
	let wood = '';
	let keyOpen = false;
	let open: { fungus?: string; tree?: string } = {};
	/** the pages gone through to reach the one open, for the way back */
	let trail: (typeof open)[] = [];
	let logging = false;
	let part = '';
	let step = 1;
	let winter = false;

	const fungi = (h: Host) => Object.entries(h.store.all<Fungus>('fungi')).sort((a, b) => ORDER.indexOf(a[1].group) - ORDER.indexOf(b[1].group) || a[1].name.localeCompare(b[1].name));
	const trees = (h: Host) => Object.entries(h.store.all<Tree>('trees')).sort((a, b) => a[1].name.localeCompare(b[1].name));
	const go = (h: Host, change: () => void) => () => { change(); h.redraw(); };
	const lookAt = (h: Host, what: typeof open) => go(h, () => { if (open.fungus || open.tree) trail.push(open); open = what; part = ''; logging = false; });
	const home = () => { open = {}; trail = []; part = ''; logging = false; };
	const record = (h: Host, id: string) => h.store.get<Forage>('forage', id) ?? {};
	const keep = (h: Host, id: string, change: (r: Forage) => Forage) => h.store.put('forage', id, change(record(h, id)));
	const month = (h: Host) => h.today().getMonth() + 1;
	const today = (h: Host) => { const d = h.today(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
	/** Worn for the woods: kept on this device, since it goes out with it. */
	const dark = () => draft.get('sylva-wood') === 'on';
	const turn = (h: Host) => press('', go(h, () => draft.set('sylva-wood', dark() ? '' : 'on')), null, dark() ? 'At home' : 'In the woods');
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


	// ---- pictures
	const P = PIGMENT;
	const small = (what: { fungus?: string; tree?: string }) => picture(`t-${what.fungus ?? what.tree}`, 44, 40, 1, P, '', (p) => thumb(p, 0, 0, 44, 38, what));
	/**
	 * A fungus's drawing made to fill its box: drawn as large as goes in, then moved to the middle. The forms leave
	 * differing room above themselves, so each is first drawn on nothing and measured.
	 */
	interface Fit { w: number; h: number; dx: number; dy: number; at: Parts }
	const fits = new Map<string, Fit>();
	function fit(id: string, w: number, h: number): Fit {
		const key = `${id}/${w}x${h}`, had = fits.get(key);
		if (had) return had;
		let made: Fit | undefined;
		for (let tall = h * 2.2; !made; tall -= 5) {
			const box = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
			const at = fungus({ set(x, y) { box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); } }, 0, 0, w, tall, id);
			const wide = box.x1 - box.x0, high = box.y1 - box.y0;
			if ((wide <= w - 6 && high <= h - 8) || tall < h * 0.7) made = { w, h: tall, dx: Math.round((w - wide) / 2 - box.x0), dy: Math.round(h - 5 - box.y1), at };
		}
		fits.set(key, made);
		return made;
	}
	const fungusPic = (id: string, w: number, h: number, k: number, name: string) => picture(`f-${id}`, w, h, k, P, `${name}: a diagram of its form`, (p) => { const m = fit(id, w, h); fungus({ set: (x, y, ink) => p.set(x + m.dx, y + m.dy, ink) }, 0, 0, m.w, m.h, id); });
	/** Where a part lies on the large drawing. */
	const placed = (id: string, key: string): [number, number] | undefined => { const m = fit(id, 168, 112), at = m.at[key]; return at && [at[0] + m.dx, at[1] + m.dy]; };
	const treePic = (id: string, w: number, h: number, name: string) => picture(`w-${id}`, w, h, 1, P, `${name}, its shape`, (p) => (h < 200 ? treeForm(p, 0, 0, w, h, id) : id === 'silver-birch' ? birch(p, w / 2, h - 3, h * 0.94, w * 0.8) : id === 'english-oak' ? oak(p, w / 2, h - 3, h * 0.96, w * 0.8) : treeForm(p, 0, 0, w, h, id)));
	const plate = (...kids: Kid[]) => el('span', { class: 'plate' }, el('span', null, ...kids));

	const strip = (months: number[] | undefined) => el('span', { class: 'strip', role: 'img', 'aria-label': `In season ${span(months) || 'not known'}` }, MONTHS.map((_, i) => el('i', { class: months?.includes(i + 1) ? 'y' : undefined })));
	const year = (h: Host, months: number[] | undefined) => el('div', { class: 'year', role: 'img', 'aria-label': `In season ${span(months) || 'not known'}; it is ${MONTH[month(h) - 1]}` }, MONTHS.map((m, i) => el('i', { class: [months?.includes(i + 1) ? 'y' : '', i + 1 === month(h) ? 'now' : ''].join(' ').trim() || undefined }, m[0])));
	/** A row to press: picture, name, a line under it, and what is at its end. */
	const row = (h: Host, what: typeof open, name: string, under: string, end?: Kid) => el('li', { key: what.fungus ?? what.tree }, press('it', lookAt(h, what), null, small(what), el('span', null, el('b', null, name), under ? el('small', null, under) : null), end));

	// ---- the lists

	/** What to look for: in season now on plates, wanted first; then the rest with the months they come. */
	function quarry(h: Host): Kid[] {
		const m = month(h), all = fungi(h).filter(([, f]) => f.group === 'table'), want = (id: string) => (record(h, id).want ? 0 : 1);
		const now = all.filter(([, f]) => f.months?.includes(m)).sort((a, b) => want(a[0]) - want(b[0])), rest = all.filter(([, f]) => !f.months?.includes(m)).sort((a, b) => want(a[0]) - want(b[0]));
		const tally = (id: string) => { const r = record(h, id); return [r.want ? 'wanted' : '', r.found?.length ? `found ${r.found.length}` : '', r.eaten?.length ? `eaten ${r.eaten.length}` : ''].filter(Boolean).join(', '); };
		const under = (f: Fungus, n: number) => clause(say(f.hosts) || say(f.habitat), n);
		const [first, ...others] = now;
		return [
			el('h1', null, MONTH[m - 1]), el('p', { class: 'dim', style: 'margin:6px 0 14px' }, now.length ? `${now.length} to look for this month.` : 'Nothing in season to look for this month.'),
			first ? press('open lead', lookAt(h, { fungus: first[0] }), null, plate(fungusPic(first[0], 168, 84, 2, first[1].name)), el('h3', null, plain(first[1].name)), el('p', null, el('span', { class: 'latin' }, first[1].latin), '. ', tally(first[0]) || under(first[1], 60))) : null,
			others.length ? el('div', { class: 'pair' }, others.map(([id, f]) => press('open', lookAt(h, { fungus: id }), { key: id }, plate(fungusPic(id, 148, 104, 1, f.name)), el('h3', null, plain(f.name)), el('p', null, tally(id) || under(f, 44))))) : null,
			rest.length ? [el('h2', null, 'Resting until their season'), el('ul', null, rest.map(([id, f]) => row(h, { fungus: id }, f.name, tally(id) || under(f, 34), strip(f.months))))] : null
		];
	}

	function treeList(h: Host): Kid[] {
		return [
			el('h1', null, 'Trees'), el('div', { class: 'row chips' }, choice('All trees', !keyOpen, go(h, () => { keyOpen = false; })), choice('Name a tree', keyOpen, go(h, () => { keyOpen = true; }))),
			keyOpen ? treeKey(h) : el('div', { class: 'pair' }, trees(h).map(([id, t]) => press('open', lookAt(h, { tree: id }), { key: id }, plate(treePic(id, 148, 130, t.name)), el('h3', null, plain(t.name)), el('p', { class: 'latin' }, t.latin.split(';')[0]))))
		];
	}

	function treeKey(h: Host): Kid[] {
		const name = (id: string) => h.store.get<Tree>('trees', id)?.name ?? id;
		const which = el('div', { class: 'row', style: 'margin-bottom:18px' }, choice('By leaf', !winter, go(h, () => { winter = false; })), choice('In winter', winter, go(h, () => { winter = true; })));
		if (winter) return [which, el('ul', null, (h.store.get<{ clue: string; tree: string }[]>('guide', 'keyWinter') ?? []).map((c) => el('li', null, press('it', lookAt(h, { tree: c.tree }), null, small({ tree: c.tree }), el('span', null, el('b', null, c.clue), el('small', null, name(c.tree)))))))];
		const steps = h.store.get<Step[]>('guide', 'keyLeaf') ?? [], now = steps.find((q) => q.step === step) ?? steps[0];
		if (!now) return [which];
		return [which, el('h2', { style: 'margin-top:0' }, now.question), el('ul', null, now.choices.map((c) => el('li', null, press('it', typeof c.go_to === 'number' ? go(h, () => { step = c.go_to as number; }) : () => { step = 1; lookAt(h, { tree: c.go_to as string })(); }, null, el('span', null, el('b', null, c.answer)))))),
			now.step !== 1 ? el('div', { class: 'chips' }, press('chip', go(h, () => { step = 1; }), null, 'Start again')) : null];
	}

	/** The kinds of woodland: each with its trees drawn; opened, what it is, how to know it, and its trees and fungi. */
	function woods(h: Host, one: (typeof WOODS)[number] | null = WOODS.find((w) => w.id === wood) ?? null): Kid[] {
		const stand = (w: (typeof WOODS)[number], tall: number) => plate(picture(`g-${w.id}`, 330, tall, 1, P, `${w.name}: its trees`, (p) => grove(p, 0, 0, 330, tall - 4, w.trees)));
		if (!one) return [el('h1', { style: 'margin-bottom:14px' }, 'Woods'), WOODS.map((w) => press('open', go(h, () => { wood = w.id; }), { key: w.id, style: 'margin-bottom:22px' }, stand(w, 96), el('h3', null, w.name), el('p', null, w.what.split(/(?<=\.) /)[0])))];
		const known = new Map(fungi(h)), treeOf = new Map(trees(h));
		return [
			stand(one, 130), el('h1', { class: 'long', style: 'margin:14px 0 8px' }, one.name), el('p', null, one.what),
			el('h2', null, 'How to know it'), el('p', null, one.know), one.others ? el('p', { class: 'dim', style: 'margin-top:8px' }, `Also: ${one.others}.`) : null,
			el('h2', null, 'Its trees'), el('ul', null, one.trees.filter((id) => treeOf.has(id)).map((id) => row(h, { tree: id }, plain(treeOf.get(id)!.name), clause(say(treeOf.get(id)!.leaf), 60)))),
			el('h2', null, 'Fungi to know there'), el('ul', null, one.fungi.filter((id) => known.has(id)).map((id) => { const f = known.get(id)!; return row(h, { fungus: id }, f.name, f.latin, mark(f)); }))
		];
	}
	const mark = (f: Fungus) => el('span', { class: f.group === 'table' ? 'dim' : 'bad' }, GROUPS[f.group].mark);

	/** Dubia: the doubtful ones. Edible only under conditions, or a drug, or against the law: known, not eaten. */
	const dubia = (h: Host): Kid[] => [
		el('h1', null, 'Dubia'), el('p', { style: 'margin:8px 0 16px' }, 'Not for eating. Some are poison unless cooked, some are drugs, one is against the law to pick for use. Known, so as to know them.'),
		el('ul', null, fungi(h).filter(([, f]) => f.group === 'dubious').map(([id, f]) => row(h, { fungus: id }, f.name, f.latin, strip(f.months))))
	];

	/** The harmful ones, worst first, and the rules for picking. */
	function beware(h: Host): Kid[] {
		return [
			el('h1', null, 'Beware'), el('div', { class: 'row chips' }, choice('Harmful', !keyOpen, go(h, () => { keyOpen = false; })), choice('Rules', keyOpen, go(h, () => { keyOpen = true; }))),
			keyOpen ? safety(h) : ([['deadly', 'Deadly'], ['avoid', 'Makes people ill'], ['protected', 'Protected: leave it growing']] as const).map(([group, head]) => {
				const list = fungi(h).filter(([, f]) => f.group === group);
				return list.length ? [el('h2', { class: group === 'protected' ? undefined : 'bad' }, head), el('ul', null, list.map(([id, f]) => row(h, { fungus: id }, f.name, f.latin)))] : null;
			})
		];
	}

	function safety(h: Host): Kid[] {
		const sf = h.store.get<{ rule?: string[]; also?: Told[]; emergency?: Told[] }>('guide', 'safety'), about = h.store.get<{ rule?: string; checked?: string; missing?: string }>('guide', 'about');
		const lines = (list: string[], cls?: string) => list.map((t) => el('p', { class: cls, style: 'margin-bottom:10px' }, t));
		return [
			lines(sf?.rule ?? [], 'bad'), el('h2', null, 'If someone has eaten one'), lines((sf?.emergency ?? []).map(say)), el('h2', null, 'Picking'), lines((sf?.also ?? []).map(say)),
			el('h2', null, 'What "checked" means'), lines([about?.rule ?? ''], 'dim'), lines([about?.missing ?? ''])
		];
	}

	// ---- one fungus

	const told = (label: string, text: string, bad = false) => (text ? el('div', { class: 'told' }, el('i', null, label), el('span', { class: bad ? 'bad' : undefined }, text)) : null);

	/** The harmful ones it is taken for, and how to tell: on the first page, not behind a button. */
	function likes(h: Host, f: Fungus): Kid {
		const like = f.lookalikes ?? [];
		if (!like.length) return (f.confused_with ?? []).map((c) => el('p', { style: 'margin-bottom:8px' }, say(c)));
		return el('ul', null, like.map((l) => {
			const known = l.ref && h.store.get('fungi', l.ref), level = l.level ? l.level[0].toUpperCase() + l.level.slice(1) : '', bad = l.level === 'deadly' || l.level === 'poisonous';
			const said = [known ? small({ fungus: l.ref }) : el('span', null), el('span', null, el('b', null, l.name), ' ', el('em', { class: bad ? 'bad' : 'dim' }, level), el('br', null), el('span', { class: 'dim' }, l.how_to_tell ?? ''))];
			return el('li', null, known ? press('like', lookAt(h, { fungus: l.ref }), null, said) : el('div', { class: 'like' }, said));
		}));
	}

	function onePage(h: Host, id: string): Kid[] {
		const f = h.store.get<Fungus>('fungi', id);
		if (!f) return [el('p', null, 'That page is gone.')];
		const night = dark(), mine = record(h, id), checked = f.check?.status === 'checked', features = Object.entries(f.features ?? {});
		const seek = treesFor(h, f), long = plain(f.name).length > 14 ? 'long' : undefined;
		const banner = el('p', { style: 'margin-top:8px' }, el('span', { class: f.group === 'deadly' || f.group === 'avoid' || f.group === 'dubious' ? 'bad' : undefined }, GROUPS[f.group].banner), checked ? ' Checked in two sources.' : el('span', { class: 'bad' }, ' Not yet checked in two sources.'));
		const at = placed(id, part);
		const danger = (f.danger ?? []).map((d) => el('p', { class: 'bad', style: 'margin-top:10px' }, say(d)));
		const alike = f.lookalikes?.length || f.confused_with?.length ? [el('h2', { class: 'ruled' }, night ? 'Stop if it is one of these' : 'Not to be mistaken for'), likes(h, f)] : null;
		// what tells it from others: its underside before its cap, and its smell
		const signs = ['underside', 'gills', 'key', 'body', 'cap'].map((key) => f.features?.[key]?.text).find(Boolean) ?? '', smell = f.features?.smell?.text;
		return [
			night ? el('div', { class: 'card' }, fungusPic(id, 95, 76, 4, f.name))
				: plate(fungusPic(`${id}`, 168, 112, 2, f.name), at ? el('span', { class: 'point', style: `left:calc(50% + ${Math.round((at[0] - 84) * 2)}px);top:${Math.round(at[1] * 2)}px` }) : null),
			el('h1', { class: long, style: night ? undefined : 'margin-top:12px' }, plain(f.name)),
			night ? el('p', { class: 'signs' }, [signs, smell && !/smell/i.test(signs) ? `Smell: ${smell[0].toLowerCase()}${smell.slice(1)}` : ''].filter(Boolean).join(' ')) : el('p', { class: 'dim' }, el('span', { class: 'latin' }, f.latin), /\(/.test(f.name) ? `, ${f.name.match(/\((.*)\)/)?.[1]}` : '', '. A diagram of form, not a likeness.'),
			banner, danger, f.months?.length ? year(h, f.months) : null, night ? alike : null,
			el('div', night ? { style: 'margin-top:22px' } : null, features.map(([key, v]) => (night || !placed(id, key) ? told(PART_NAMES[key] ?? key, v.text) : press('told', go(h, () => { part = part === key ? '' : key; }), { 'aria-pressed': part === key ? 'true' : 'false' }, el('i', null, PART_NAMES[key] ?? key), el('span', null, v.text)))), told('Spores', say(f.spore_print))),
			night ? null : alike,
			(f.cautions ?? []).length ? el('p', { class: 'bad', style: 'margin-top:14px' }, (f.cautions ?? []).map(say).join(' ')) : null,
			el('h2', { class: 'ruled' }, 'Where to look'), el('p', null, [say(f.habitat), f.hosts ? `With: ${say(f.hosts)}` : ''].filter(Boolean).join(' ')), f.season ? el('p', { class: 'dim', style: 'margin:8px 0' }, say(f.season)) : null,
			mine.places ? told('Your places', mine.places) : null,
			seek.length ? el('ul', { style: 'margin-top:8px' }, seek.map(({ id: tid, t, main }) => row(h, { tree: tid }, plain(t.name), clause(say(t.bark) || say(t.leaf), 60), main ? null : el('span', { class: 'dim small' }, 'also')))) : null,
			(f.disagreements ?? []).length ? [el('h2', null, 'Where the sources disagree'), (f.disagreements ?? []).map((d) => el('p', { style: 'margin-bottom:8px' }, say(d)))] : null,
			(f.not_confirmed ?? []).length ? [el('h2', null, 'Not confirmed'), (f.not_confirmed ?? []).map((d) => el('p', { class: 'dim', style: 'margin-bottom:8px' }, say(d)))] : null,
			(f.check?.links ?? []).length ? el('p', { class: 'dim small', style: 'margin-top:18px' }, `Read from: ${(f.check!.links ?? []).map((x) => (h.store.get<Record<string, { title: string }>>('guide', 'sources') ?? {})[x]?.title ?? x).join('; ')}.`) : null
		];
	}

	/** Your own record of one fungus: wanted, found, eaten, and where. */
	function log(h: Host, id: string): Kid[] {
		const f = h.store.get<Fungus>('fungi', id)!, mine = record(h, id), last = (list?: string[]) => (list?.length ? `${list.length}, last ${new Date(`${list[list.length - 1]}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Not yet');
		const now = today(h), mark_ = (key: 'found' | 'eaten', label: string) => { const on = mine[key]?.includes(now); return press('', go(h, () => keep(h, id, (x) => ({ ...x, [key]: on ? (x[key] ?? []).filter((d) => d !== now) : [...(x[key] ?? []), now] }))), null, el('b', null, on ? `${label} today ✓` : `${label} today`), el('span', { class: 'dim' }, last(mine[key]))); };
		return [
			el('h1', { class: 'long' }, f.name), el('div', { class: 'row', style: 'margin:16px 0' }, choice(mine.want ? 'Wanted' : 'Want to find it', !!mine.want, go(h, () => keep(h, id, (x) => ({ ...x, want: !x.want }))))),
			el('div', { class: 'tally' }, mark_('found', 'Found'), mark_('eaten', 'Ate')),
			el('h2', null, 'Your places'), el('textarea', { key: `places-${id}`, 'aria-label': 'Where you find it', placeholder: 'Where you find it', value: mine.places ?? '', onInput: (ev) => { const v = (ev.target as HTMLTextAreaElement).value; keep(h, id, (x) => ({ ...x, places: v })); } }),
			el('p', { class: 'dim small', style: 'margin-top:8px' }, 'Kept as you type.')
		];
	}

	// ---- one tree

	function oneTree(h: Host, id: string): Kid[] {
		const t = h.store.get<Tree>('trees', id);
		if (!t) return [el('p', null, 'That page is gone.')];
		const known = fungi(h), also = t.name.match(/\((.*)\)/)?.[1];
		const calls = ([['Shape', t.habit, 34], ['Bark', t.bark, 74], ['Twig', t.twig ?? t.bud, 64]] as [string, Told | undefined, number][]).filter(([, v]) => v);
		return [
			el('h1', { class: plain(t.name).length > 14 ? 'long' : undefined }, plain(t.name)), el('p', { class: 'latin', style: 'margin-top:4px' }, `${t.latin}${also ? ` (${also})` : ''}`),
			el('div', { class: 'call' }, treePic(`${id}`, 260, 340, plain(t.name)), calls.map(([label, v, to]) => el('div', null, el('h3', { style: `--to:${to}px` }, label), el('p', null, clause(say(v), 62))))),
			el('div', { class: 'leafy' }, picture(`l-${id}`, 76, 112, 1, P, 'Its leaf', (p) => leafStudy(p, 0, 0, 76, 112, id)), el('div', null, el('h2', null, 'Leaf'), say(t.leaf) || 'Not written.')),
			told('Where', say(t.where)), told('Bark', say(t.bark)), told('Shape', say(t.habit)), told('Twig', say(t.twig)), told('Bud', say(t.bud)), told('Fruit', say(t.flower_fruit)), told('Season', say(t.season)), told('Taken for', say(t.confused_with)),
			t.fungi?.length ? [el('h2', { class: 'ruled' }, 'Look beneath it for'), el('ul', null, t.fungi.map((x) => { const hit = known.find(([, v]) => x.name.toLowerCase().includes(v.name.toLowerCase())); return hit ? row(h, { fungus: hit[0] }, x.name, x.note ?? '', mark(hit[1])) : el('li', { class: 'it' }, el('span', { style: 'width:44px' }), el('span', null, el('b', null, x.name), el('small', null, x.note ?? ''))); }))] : null
		];
	}

	function page(h: Host, wide: boolean): Sheet {
		const empty = !Object.keys(h.store.all('fungi')).length, deep = !!(open.fungus || open.tree), night = dark();
		const list = (): Kid[] => (empty ? [el('h1', { class: 'long' }, 'Sylva'), el('p', { style: 'margin-top:12px' }, 'The field guide is not on this device yet. Open Keys and data, then Sync now, or Load a copy.')]
			: tab === 'Quarry' ? quarry(h) : tab === 'Trees' ? treeList(h) : tab === 'Woods' ? woods(h) : tab === 'Dubia' ? dubia(h) : beware(h));
		const one = (): Kid[] => (open.tree ? oneTree(h, open.tree) : logging ? log(h, open.fungus!) : onePage(h, open.fungus!));
		// a laptop shows a page beside its list from the start: the first of the list
		const first = (want: (f: Fungus) => boolean) => { const it = fungi(h).find(([, f]) => want(f)); return it ? onePage(h, it[0]) : []; }, tree = trees(h)[0];
		const lead = (): Kid[] => (tab === 'Quarry' ? first((f) => f.group === 'table' && !!f.months?.includes(month(h))) : tab === 'Trees' ? (tree ? oneTree(h, tree[0]) : []) : tab === 'Woods' ? woods(h, WOODS.find((w) => w.id === wood) ?? WOODS[0]) : tab === 'Dubia' ? first((f) => f.group === 'dubious') : first(() => true));
		const back = logging ? go(h, () => { logging = false; }) : deep ? go(h, () => { open = trail.pop() ?? {}; part = ''; }) : wood && tab === 'Woods' ? go(h, () => { wood = ''; }) : null;
		const eaten = open.fungus && !logging && h.store.get<Fungus>('fungi', open.fungus)?.group === 'table';
		const right: Kid = [eaten ? press('', go(h, () => { logging = true; }), null, 'Log a find') : null, logging ? null : turn(h)];
		const body: Node_ = wide && !empty ? el('div', { class: 'in wide' }, el('div', null, tab === 'Woods' ? woods(h, null) : list()), el('div', null, deep ? one() : lead())) : el('div', { class: 'in' }, deep ? one() : list());
		return { css: CSS, ground: night ? '#121a14' : '#ece6d2', at: [tab, wood, keyOpen, open.fungus, open.tree, logging].join('/'), body: el('div', { class: night ? 'sheet sylva wood' : 'sheet sylva', key: 'sylva' },
			el('div', { class: 'page' }, el('header', { class: wide ? 'top wide-top' : 'top' }, press('back', back ?? (() => { home(); wood = ''; h.go('shelf'); }), null, el('span', { class: 'chev', 'aria-hidden': 'true' }), back ? 'Back' : 'Library'), el('div', { class: 'right' }, right)), body),
			el('p', { class: 'study' }, "Study only. Eat nothing on this book's word."),
			foot((['Quarry', 'Trees', 'Woods', 'Dubia', 'Beware'] as const).map((t) => ({ label: t, on: t === tab, tap: go(h, () => { tab = t; keyOpen = false; wood = ''; home(); }) })))) };
	}

	return { id: 'forrester', title: 'Sylva', dialect: () => s, sheet: page };
}
