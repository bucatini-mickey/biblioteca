/**
 * Cellarium (the Larder and Stove; the monastery's store-room, kept by the cellarer): the pantry, what can be cooked
 * from it, the shopping list and the recipes, as a kitchen ledger. What came in is written down a line at a time and
 * read back before it is put away. On a wide screen the second page shows what the first points at.
 */
import { choice, el, picture, press, type Kid } from '../../core/sheet.ts';
import type { Dialect } from '../../core/widgets.ts';
import type { Book, Host } from '../../shell/book.ts';
import { draft, foot, type Sheet } from '../../shell/leaf.ts';
import { bannerPixels } from '../banner.ts';
import * as M from './model.ts';

/** A recipe's time, short: "1h 15m", "3½h+" (the + for a soak, a rest or a wait besides), "overnight". */
export function short(time: string | undefined): string {
	if (!time) return '';
	const t = time.toLowerCase();
	if (/overnight|evening to|morning/.test(t)) return 'overnight';
	const m = t.match(/^([\d½–-]+)\s*(min|h|days?)(?:\s+(\d+)\s*min)?/);
	if (!m) return t.slice(0, 8);
	const unit = m[2] === 'min' ? 'm' : m[2] === 'h' ? 'h' : ' d';
	return `${m[1].replace('–', '-')}${unit}${m[3] ? ` ${m[3]}m` : ''}${t.length > m[0].length ? '+' : ''}`;
}

type Tab = 'Pantry' | 'Cook' | 'Shop' | 'Recipes';
const TABS: Tab[] = ['Pantry', 'Cook', 'Shop', 'Recipes'];
/** Names for the recipe chapters; a chapter not named here shows under its own id, so new cuisines appear by themselves. */
const CUISINE: Record<string, string> = { japan: 'Japanese', americas: 'Latin Am.', italy: 'Italian', other: 'Elsewhere', staples: 'Staples', india: 'Indian', china: 'Chinese', korea: 'Korean', thai: 'Thai', france: 'French', spain: 'Spanish', greece: 'Greek', levant: 'Levant', ethiopia: 'Ethiopian', vietnam: 'Vietnamese', mexico: 'Mexican' };
const kitchens = (all: { ch?: string }[]): [string, string][] => [...new Set(all.map((r) => r.ch ?? 'other'))]
	.sort((a, b) => (CUISINE[a] ? 0 : 1) - (CUISINE[b] ? 0 : 1) || a.localeCompare(b)).map((id) => [CUISINE[id] ?? id[0].toUpperCase() + id.slice(1), id]);
/**
 * The final look (Cellar + sage): warm paper and brown ink, sage for what can be done, copper for what is
 * short. The lamp's sixteen, lightened: 0-5 still run dark to light, so the pantry's shelf keeps its shading.
 */
export const CELLAR: Dialect = {
	palette: ['#2b2118', '#5f5040', '#8a7658', '#dccdb0', '#f3ead8', '#faf5ea', '#c98a3a', '#b5653a', '#d0634a', '#a4532a', '#5e8a6c', '#3d6b4f', '#6f8fb0', '#2f4560', '#6b4a6e', '#7a4a2a'],
	ground: 5, ink: 0, dim: 1, warn: 9, accent: 11, rule: 3, good: 10, wall: 5, dark: false
};
const s = CELLAR;

const CSS = `
.larder{background:#faf5ea;color:#2b2118;--dim:#5f5040;--sage:#2f5a41;--copper:#9a4722;--line:#e2d5ba}
.larder h1,.larder h2,.larder .num{font-family:Fraunces,Georgia,serif;font-weight:600}
.larder h1{font-size:46px;line-height:1;letter-spacing:-.02em}
.larder h1.long{font-size:34px;line-height:1.08}
.larder h2{font-size:20px;display:flex;justify-content:space-between;align-items:baseline}
.larder h2 span{font:400 14px Inter,system-ui,sans-serif;color:var(--dim)}
.larder .top{color:var(--dim)}.larder .top .right{color:var(--sage)}
.larder .dim{color:var(--dim)}.larder .copper{color:var(--copper)}.larder .sage{color:var(--sage)}.larder .small{font-size:14px}
.larder .under{margin:8px 0 12px;color:var(--dim)}
.larder .shelf{display:flex;justify-content:center;margin:0 -20px 20px;overflow:hidden}
.larder section{margin-bottom:22px}
.larder .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:24px}
.larder .it{width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:46px;border-bottom:1px solid var(--line);line-height:1.25}
.larder .it .q{color:var(--dim);font-size:14px;white-space:nowrap;text-align:right}
.larder .it .num{font-size:24px;font-weight:500;line-height:1;white-space:nowrap}
.larder .it .num small{font:400 14px Inter,system-ui,sans-serif;color:var(--dim);margin-left:4px}
.larder .it .soon{display:block;font-size:14px;font-weight:500;color:var(--copper)}
.larder .big{background:var(--sage);color:#fdf9ef;border-radius:6px}
.larder .line,.larder .chip{border:1.5px solid var(--sage);color:var(--sage);border-radius:6px;padding:0 16px;font-weight:600;font-size:15px;text-align:center;background:none}
.larder .line.warm{border-color:var(--copper);color:var(--copper)}
.larder .chip{border:1px solid #b3a481;color:inherit;padding:0 13px;font-weight:500}
.larder .chip[aria-pressed=true]{background:#2b2118;border-color:#2b2118;color:#faf5ea}
.larder .chips{margin:18px 0 20px}
.larder .barwrap,.larder .foot{background:#faf5ea;border-top:1px solid var(--line)}
.larder .barwrap+.foot{border-top-color:transparent}
.larder .foot{color:var(--dim)}.larder .tab[aria-current],.larder .tab .n{color:var(--sage)}.larder .tab{font-size:15px}
.larder textarea,.larder input[type=text]{width:100%;padding:12px 16px;border:2px solid var(--sage);border-radius:6px;background:#fffdf7;font-family:Fraunces,Georgia,serif;font-size:21px;line-height:34px}
.larder textarea{height:164px}
.larder .read{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;align-items:baseline;padding:11px 0;border-bottom:1px solid var(--line)}
.larder .read b{font-size:17px;font-weight:500}.larder .read .num{font-size:20px;font-weight:500}.larder .read .small{grid-column:1/-1;color:var(--dim)}
.larder .facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:2px solid;border-bottom:1px solid var(--line);margin:18px 0 16px}
.larder .facts>div{padding:10px 8px 12px 14px;border-left:1px solid var(--line)}.larder .facts>div:first-child{padding-left:0;border:0}
.larder .facts dt{font-size:13px;color:var(--dim)}.larder .facts dd{font-size:21px;font-weight:500;line-height:1.2;margin-top:2px}.larder .facts dd.long{font-size:16px}
.larder .short,.larder .note{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-radius:6px;background:#f1e3cd;margin-bottom:18px;font-size:15px;line-height:1.4}
.larder .short strong{font-weight:600}.larder .short button,.larder .note button{flex:none}
.larder .note{background:#e3e9d8}
.larder .ing{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;padding:8px 0;border-bottom:1px solid var(--line);line-height:1.35}
.larder .ing .num{text-align:right}.larder .ing small{display:block;font-size:14px;font-weight:500;color:var(--copper)}.larder .ing .whole{grid-column:1/-1}
.larder .part{font-weight:600;color:var(--sage);padding:16px 0 4px}
.larder .method li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;padding:12px 0;border-bottom:1px solid var(--line);font-size:17px;line-height:1.5}
.larder .method .num{font-size:24px;color:var(--sage);line-height:1.1}
.larder .field{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)}
.larder .field .num{font-size:26px;font-weight:500;line-height:1.15}
.larder .step{display:flex;gap:8px}.larder .step button{width:52px;padding:0;font-size:24px;line-height:1}
.larder .bin{color:var(--copper);text-decoration:underline;text-underline-offset:3px}
`;

/** Amounts at the head of an ingredient's line ("2 tbsp oil"), to be set apart in their own column. */
const MEASURE = /^((?:about |a |an )?[\d½¼¾⅓⅔][\d½¼¾⅓⅔.,/–-]*(?: ?[x×] ?\d+)?(?: ?(?:g|kg|ml|l|cm|tbsp|tsp|tins?|cloves?|cups?|packs?|slices?|sticks?|sprigs?|large|small|medium|bunch(?:es)?|handfuls?)(?![a-z])){0,2})\s+(.+)$/i;

export function larder(): Book {
	let tab: Tab = 'Pantry';
	let open: { recipe?: string; item?: string } = {};
	let kitchen = '';
	/** the page where several things are written down at once: come in, or to buy */
	let writing: '' | 'came' | 'buy' = '';
	/** cooking: the method alone, large */
	let cooking = false;
	let note: { text: string; undo?: () => void } | null = null;
	/** the food in hand: what is being typed about it */
	let typed = { qty: '', when: '' };

	const look = (h: Host, what: typeof open) => { open = what; note = null; cooking = false; typed = { qty: '', when: '' }; h.redraw(); };
	const go = (h: Host, change: () => void) => () => { change(); h.redraw(); };
	const names = (keys: string[]) => keys.map((k) => M.L.displayName(k).toLowerCase()).join(', ');
	const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

	/** What there is of a food now, how sure that is, and how soon it wants using. */
	function state(it: M.Kept, now: Date) {
		const est = M.estimate(it, now), left = M.L.daysLeft(it, now), runs = M.lasts(it, now);
		const soon = est > 0 && ((left !== null && left <= 3) || (runs !== null && runs <= 3));
		const when = est <= 0 ? '' : left !== null ? (left < 0 ? 'past its date' : left === 0 ? 'use today' : left <= 14 ? `${left} day${left === 1 ? '' : 's'} left` : '') : runs !== null && runs <= 14 ? `about ${runs} day${runs === 1 ? '' : 's'} left` : '';
		return { est, soon, when, guess: est > 0 && (!!it.rough || est !== it.qty), amount: M.amount({ ...it, qty: est }) };
	}

	const shelf = () => { const px = bannerPixels('cellarium'), inks = [...new Set(px.flat().filter((c): c is string => !!c))]; return el('div', { class: 'shelf' }, picture('shelf', 96, 24, 4, inks, 'A shelf of jars, crocks, bottles and tins', (p) => px.forEach((r, y) => r.forEach((c, x) => { if (c) p.set(x, y, inks.indexOf(c)); })))); };

	function pantry(h: Host, full = true): Kid[] {
		const now = h.today(), items = M.stock(h.store), said = items.map(([key, it]) => ({ key, it, ...state(it, now) }));
		const inHand = said.filter((x) => x.est > 0), soon = inHand.filter((x) => x.soon), rest = inHand.filter((x) => !x.soon);
		const groups: [string, typeof said][] = [['Use soon', soon], ['Tins and jars', rest.filter((x) => /^(tins|jars|bottles)$/.test(x.it.unit))], ['By weight', rest.filter((x) => /^(g|kg|ml|l)$/.test(x.it.unit))], ['Loose', rest.filter((x) => !/^(tins|jars|bottles|g|kg|ml|l)$/.test(x.it.unit))], ['Run out', said.filter((x) => x.est <= 0)]];
		return [
			full ? [el('h1', null, 'Pantry'), el('p', { class: 'under' }, `${inHand.length} thing${inHand.length === 1 ? '' : 's'} in. ${soon.length ? `${soon.length} to use soon.` : 'Nothing to use up this week.'}`), shelf()] : null,
			!items.length ? el('p', { class: 'dim' }, 'Nothing in the pantry yet.') : null,
			groups.filter(([, list]) => list.length).map(([title, list]) => el('section', { key: title }, el('h2', null, title, el('span', null, list.length)),
				el('ul', { class: title === 'Tins and jars' ? 'pair' : undefined }, list.map(({ key, it, when, soon, guess, amount }) => {
					const [n, ...unit] = amount.split(' ');
					return el('li', { key }, press('it', () => look(h, { item: key }), null,
						el('span', null, it.name, when && title !== 'Run out' ? el('span', { class: soon ? 'soon' : 'dim small', style: 'display:block' }, when) : null),
						title === 'By weight' ? el('span', { class: 'num' }, guess ? '~' : '', n, el('small', null, unit.join(' '))) : title === 'Run out' ? null : el('span', { class: 'q' }, guess ? 'about ' : '', amount)));
				}))))
		];
	}

	const kitchenChips = (h: Host) => { const all = kitchens(M.recipes(h.store)); return all.length < 2 ? el('div', { style: 'height:16px' }) : el('div', { class: 'row chips' }, choice('All', !kitchen, go(h, () => { kitchen = ''; })), all.map(([label, id]) => choice(label, kitchen === id, go(h, () => { kitchen = kitchen === id ? '' : id; })))); };
	const dish = (h: Host, rec: M.Recipe, under: Kid) => el('li', { key: rec.id }, press('it', () => look(h, { recipe: rec.id }), null, el('span', { style: 'padding:8px 0;font-size:17px;font-weight:500' }, rec.title, under), el('span', { class: 'q' }, short(rec.time))));

	function cook(h: Host, full = true): Kid[] {
		const found = M.cookable(h.store, h.today()).filter((c) => !kitchen || c.r.ch === kitchen), ready = found.filter((c) => !c.need.length), nearly = found.filter((c) => c.need.length);
		return [
			full ? [el('h1', null, 'Cook'), kitchenChips(h)] : null,
			!found.length ? el('p', { class: 'dim' }, M.recipes(h.store).length ? 'Nothing within two ingredients of what you have.' : 'No recipes yet.') : null,
			ready.length ? el('section', null, el('h2', null, 'Ready now', el('span', null, ready.length)), el('ul', null, ready.map((c) => dish(h, c.r, el('span', { class: 'dim small', style: 'display:block;font-weight:400' }, CUISINE[c.r.ch ?? 'other'] ?? c.r.ch))))) : null,
			nearly.length ? el('section', null, el('h2', null, 'One or two short', el('span', null, nearly.length)), el('ul', null, nearly.map((c) => dish(h, c.r, el('span', { class: 'copper small', style: 'display:block;font-weight:400' }, `no ${names(c.need)}`))))) : null
		];
	}

	function recipes(h: Host): Kid[] {
		const all = M.recipes(h.store).filter((x) => !kitchen || x.ch === kitchen);
		return [el('h1', null, 'Recipes'), kitchenChips(h), all.length ? el('ul', null, all.map((r) => dish(h, r, null))) : el('p', { class: 'dim' }, 'No recipes yet.')];
	}

	function shop(h: Host): Kid[] {
		const items = Object.entries(M.shopping(h.store)).sort((a, b) => a[1].name.localeCompare(b[1].name));
		return [
			el('h1', null, 'Shop'), el('p', { class: 'under' }, items.length ? 'Tap Got it, and it goes into the pantry.' : 'Nothing to buy.'),
			el('ul', null, items.map(([key, w]) => el('li', { class: 'it', key, style: 'min-height:60px' }, el('span', { style: 'font-size:17px;font-weight:500' }, w.name, el('span', { class: 'dim small', style: 'display:block;font-weight:400' }, M.amount({ ...w }))),
				press('line', go(h, () => M.got(h.store, key, h.today())), { 'aria-label': `Got ${w.name}` }, 'Got it'))))
		];
	}

	/** Several things at once: a line each, and under them how each line is read. */
	function write(h: Host): Kid[] {
		const buy = writing === 'buy', id = `larder-${writing}`, text = draft.get(id);
		const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
		const read = buy ? [] : M.readLines(h.store, text, h.today());
		return [
			el('h1', null, buy ? 'What to buy?' : 'What came in?'), el('label', { for: 'came', class: 'under', style: 'display:block' }, 'One thing to a line. Enter starts the next.'),
			el('textarea', { id: 'came', key: id, value: text, autocapitalize: 'off', placeholder: buy ? '6 eggs\n2 tins tomatoes' : '6 eggs, best before Friday\nhalf a tin of coconut milk\nout of nduja', onInput: (ev) => { draft.set(id, (ev.target as HTMLTextAreaElement).value); h.redraw(); } }),
			!buy && lines.length ? [el('h2', { style: 'margin:24px 0 2px' }, 'Read as'), el('ul', null, read.map((r) => el('li', { class: 'read' }, el('b', { class: r.name ? undefined : 'copper' }, r.name || r.line), el('span', { class: 'num' }, r.change), el('span', { class: 'small' }, r.name ? r.after : 'No food found in this line; it will be left out.'))))] : null
		];
	}
	function writeBar(h: Host): Kid {
		const buy = writing === 'buy', id = `larder-${writing}`, text = draft.get(id), lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
		const n = buy ? lines.length : M.readLines(h.store, text, h.today()).filter((r) => r.name).length;
		return press('big', () => {
			if (!n) return;
			if (buy) { const lost = lines.filter((l) => !M.wantFood(h.store, l)); draft.set(id, lost.join('\n')); note = { text: lost.length ? `Not understood, so not added: ${lost.join('; ')}.` : `${n} on the list.` }; if (lost.length < lines.length) writing = ''; }
			else { const told = M.tellLines(h.store, text, h.today()); draft.set(id, told.left.join('\n')); note = { text: told.lines.join(' ') + (told.left.length ? ` Left out: ${told.left.join('; ')}.` : ''), undo: () => { told.undo(); draft.set(id, text); } }; writing = ''; }
			h.redraw(); h.top?.();
		}, { disabled: !n, style: n ? undefined : 'opacity:.45' }, buy ? (n > 1 ? `Add ${n} to the list` : 'Add to the list') : n > 1 ? `Put away ${n} things` : 'Put it away');
	}

	function recipe(h: Host, id: string): Kid[] {
		const rec = M.recipes(h.store).find((x) => x.id === id);
		if (!rec) return [el('p', null, 'That recipe is gone.')];
		const need = M.missing(M.pantry(h.store), rec), method = el('ol', { class: 'method' }, rec.method.map((m, i) => el('li', null, el('span', { class: 'num' }, i + 1), el('span', null, m))));
		const title = el('h1', { class: rec.title.length > 18 ? 'long' : undefined }, rec.title);
		if (cooking) return [title, el('div', { style: 'height:12px' }), method];
		const facts = ([['Time', rec.time], ['Serves', rec.serves], ['Cost', rec.cost]] as [string, unknown][]).filter(([, v]) => v);
		return [
			title, rec.native || CUISINE[rec.ch ?? ''] ? el('p', { class: 'under', style: 'margin-bottom:0' }, [rec.native, CUISINE[rec.ch ?? '']].filter(Boolean).join(', ')) : null,
			facts.length ? el('dl', { class: 'facts', style: `grid-template-columns:repeat(${facts.length},minmax(0,1fr))` }, facts.map(([k, v]) => el('div', null, el('dt', null, k), el('dd', { class: String(v).length > 9 ? 'num long' : 'num' }, String(v))))) : null,
			need.length ? el('div', { class: 'short' }, el('p', null, el('strong', null, need.length === 1 ? 'One thing short.' : `${need.length} things short.`), el('br', null), `No ${names(need)}.`),
				need.every((k) => M.shopping(h.store)[k]) ? el('span', { class: 'sage' }, 'On the list') : press('line warm', go(h, () => { need.forEach((k) => M.want(h.store, k, rec.uses[k])); }), null, 'Add to Shop')) : null,
			el('h2', null, 'You need'), el('ul', { style: 'margin-bottom:24px' }, rec.ingredients.map((i) => { if (i.startsWith('#')) return el('li', { class: 'part' }, i.replace(/^#\s*/, '')); const m = i.match(MEASURE); return el('li', { class: 'ing' }, m && m[1].length <= 12 ? [el('span', { class: 'num' }, m[1]), el('span', null, m[2])] : el('span', { class: 'whole' }, i)); })),
			el('h2', null, 'How'), method, rec.why ? el('p', { class: 'dim', style: 'margin-top:18px' }, rec.why) : null, rec.swaps ? el('p', { class: 'dim', style: 'margin-top:12px' }, `Swaps: ${rec.swaps}`) : null
		];
	}
	function recipeBar(h: Host, id: string): Kid {
		const rec = M.recipes(h.store).find((x) => x.id === id);
		if (!rec) return null;
		const cooked = () => { const done = M.cooked(h.store, rec, h.today()); cooking = false; note = done.changes.length ? { text: `Used: ${done.changes.join(', ')}.`, undo: done.undo } : { text: 'Nothing to take off the pantry.' }; h.redraw(); h.top?.(); };
		return cooking ? press('big', cooked, null, 'Cooked it') : [press('big', () => { cooking = true; note = null; h.redraw(); h.top?.(); }, null, 'Start cooking'), press('line', cooked, { style: 'min-height:52px' }, 'Cooked it')];
	}

	function item(h: Host, key: string): Kid[] {
		const it = M.pantry(h.store)[key];
		if (!it) return [el('p', null, 'That is gone from the pantry.')];
		const st = state(it, h.today()), store = h.store;
		const box = (id: 'qty' | 'when', label: string, hint: string, done: (v: string) => string | void) => {
			const save = () => { const v = typed[id].trim(), wrong = v ? done(v) : ''; if (wrong) note = { text: wrong }; else { typed[id] = ''; note = null; } h.redraw(); };
			return el('div', { style: 'grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin-top:6px' },
				el('input', { type: 'text', 'aria-label': label, placeholder: hint, value: typed[id], inputmode: id === 'qty' ? 'decimal' : undefined, style: 'font-size:17px;padding:4px 12px;border-width:1px', onInput: (ev) => { typed[id] = (ev.target as HTMLInputElement).value; }, onKeydown: (ev) => { if ((ev as KeyboardEvent).key === 'Enter') save(); } }), press('line', save, null, 'Set'));
		};
		return [
			el('h1', { class: it.name.length > 14 ? 'long' : undefined }, it.name), el('p', { class: 'under' }, it.since ? `In since ${day(it.since)}` : ''),
			el('div', { class: 'field' }, el('div', null, el('div', { class: 'dim small' }, st.guess ? 'Probably there' : 'There is'), el('div', { class: 'num' }, st.amount)),
				el('div', { class: 'step' }, press('line', go(h, () => M.nudge(store, key, -1, h.today())), { 'aria-label': 'Less' }, '−'), press('line', go(h, () => M.nudge(store, key, 1, h.today())), { 'aria-label': 'More' }, '+')),
				box('qty', `How much, in ${it.unit}`, `or type it, in ${it.unit}`, (v) => { const n = Number(v.replace(',', '.')); if (!(n >= 0 && n < 100000)) return 'That is not a number.'; M.set(store, key, { qty: n, exact: true }, h.today()); })),
			el('div', { class: 'field' }, el('label', { for: 'unit' }, el('span', { class: 'dim small' }, 'Counted in')),
				el('select', { id: 'unit', style: 'min-height:44px;padding:0 10px;border:1px solid #b3a481;border-radius:6px;background:#fffdf7', onChange: (ev) => { const unit = (ev.target as HTMLSelectElement).value; M.set(store, key, { unit, exact: /^(g|kg|ml|l)$/.test(unit) }, h.today()); h.redraw(); } }, [...new Set([...M.UNITS, it.unit])].map((u) => el('option', { value: u, selected: u === it.unit }, u)))),
			el('div', { class: 'field' }, el('div', null, el('div', { class: 'dim small' }, 'Best before'), el('div', { class: 'num' }, it.expires ? day(it.expires) : 'Not set')),
				it.expires ? press('bin', go(h, () => M.set(store, key, { expires: undefined }, h.today())), null, 'Clear') : null,
				box('when', 'Best before', 'days from now, or 12/12', (v) => { const w = M.parseWhen(v, h.today()); if (w === null) return 'Type a number of days, or day/month.'; M.set(store, key, { expires: w || undefined }, h.today()); })),
			el('div', { class: 'row', style: 'margin-top:20px;justify-content:space-between' },
				M.shopping(store)[key] ? el('span', { class: 'sage', style: 'padding:10px 0' }, 'On the shopping list') : press('line', go(h, () => { M.want(store, key); }), null, 'Add to Shop'),
				press('bin', go(h, () => { store.remove('pantry', key); open = {}; note = { text: `${it.name} removed.`, undo: () => store.put('pantry', key, it) }; }), null, 'Remove'))
		];
	}

	function page(h: Host, wide: boolean): Sheet {
		const detail = !!(open.recipe || open.item), noted = note && el('div', { class: 'note', role: 'status' }, el('p', null, note.text), note.undo ? press('line', go(h, () => { note!.undo!(); note = null; }), null, 'Undo') : null);
		const list = (): Kid[] => (tab === 'Pantry' ? pantry(h) : tab === 'Cook' ? cook(h) : tab === 'Shop' ? shop(h) : recipes(h));
		const show = (): Kid[] => (writing ? write(h) : open.recipe ? recipe(h, open.recipe) : item(h, open.item!));
		const deep = writing || detail;
		const back = writing ? go(h, () => { writing = ''; }) : cooking ? go(h, () => { cooking = false; }) : detail ? () => look(h, {}) : null;
		const bar = writing ? writeBar(h) : open.recipe ? recipeBar(h, open.recipe) : detail && !wide ? null : tab === 'Pantry' ? press('big', () => { writing = 'came'; note = null; h.redraw(); }, null, 'Add what came in') : tab === 'Shop' ? press('big', () => { writing = 'buy'; note = null; h.redraw(); }, null, 'Add to the list') : null;
		const second = (): Kid[] => (deep ? show() : [el('h2', { style: 'font-size:26px;margin:4px 0 14px' }, tab === 'Cook' ? 'In the pantry' : 'What can I cook'), tab === 'Cook' ? pantry(h, false) : cook(h, false)]);
		return { css: CSS, ground: '#faf5ea', at: [tab, open.recipe, open.item, writing, cooking].join('/'), body: el('div', { class: 'sheet larder', key: 'larder' },
			el('div', { class: 'page' },
				el('header', { class: wide ? 'top wide-top' : 'top' }, press('back', back ?? (() => { look(h, {}); h.go('shelf'); }), null, el('span', { class: 'chev', 'aria-hidden': 'true' }), back ? 'Back' : 'Library')),
				wide ? el('div', { class: 'in wide' }, el('div', null, list()), el('div', null, noted, second())) : el('div', { class: 'in' }, noted, deep ? show() : list())),
			bar ? el('div', { class: 'barwrap' }, el('div', { class: 'bar' }, bar)) : null,
			(writing || cooking) && !wide ? null : foot(TABS.map((t) => ({ label: t, on: t === tab, n: t === 'Shop' ? Object.keys(M.shopping(h.store)).length : 0, tap: () => { tab = t; writing = ''; look(h, {}); } })))) };
	}

	return { id: 'larder', title: 'Cellarium', dialect: () => s, sheet: page };
}
