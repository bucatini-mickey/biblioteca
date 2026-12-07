/**
 * model.ts - the larder's actions on the store. The records are shaped as the old cookbook kept them
 * (pantry and shopping by ingredient key, recipes by id), so moving the data across is a plain copy.
 */
import L, { type Recipe, type Stock } from './logic.cjs';
import type { Store } from '../../store/store.ts';

export type { Recipe, Stock };
export { L };
export interface Want { name: string; qty: number; unit: string; larder?: boolean }

export const UNITS = ['portions', 'g', 'kg', 'ml', 'l', 'tins', 'packs', 'bags', 'jars', 'bottles', 'boxes', 'items'];
const MEASURED = /^(g|kg|ml|l)$/;

export const pantry = (s: Store) => s.all<Stock>('pantry');
export const shopping = (s: Store) => s.all<Want>('shopping');
export const recipes = (s: Store): Recipe[] => L.mergeRecipes([], s.all('recipes')).sort((a, b) => a.title.localeCompare(b.title));

/** Soonest best-before first, then by name. */
export const stock = (s: Store): [string, Stock][] =>
	Object.entries(pantry(s)).sort((a, b) => (a[1].expires ?? '9999').localeCompare(b[1].expires ?? '9999') || a[1].name.localeCompare(b[1].name));

export const amount = (it: Stock): string => {
	const q = it.exact ? String(Math.round(it.qty * 100) / 100) : L.fmtQty(it.qty);
	if (MEASURED.test(it.unit)) return `${q} ${it.unit}`;
	return `${q} ${it.qty === 1 ? it.unit.replace(/(?<!ve)s$/, '') : it.unit}`;
};

export const stepOf = (it: Stock) => (!it.exact ? 1 : /^(g|ml)$/.test(it.unit) ? 100 : /^(kg|l)$/.test(it.unit) ? 0.5 : 1);

export function set(s: Store, key: string, patch: Partial<Stock>, today: Date) {
	const old = s.get<Stock>('pantry', key);
	const next: Stock = { name: L.displayName(key), unit: L.KNOWN[key]?.unit ?? 'portions', since: L.dayStr(today), public: false, ...old, qty: old?.qty ?? 0, ...patch };
	if ((old?.qty ?? 0) <= 0 && next.qty > 0) next.since = L.dayStr(today);
	s.put('pantry', key, next);
}

export function nudge(s: Store, key: string, way: 1 | -1, today: Date) {
	const it = s.get<Stock>('pantry', key);
	if (!it) return;
	const q = it.exact ? Math.max(0, Math.round((it.qty + way * stepOf(it)) * 100) / 100) : L.adjustQty(it.qty, way);
	set(s, key, { qty: q }, today);
}

/** "2 tins chickpeas" into the pantry, added to what is there. Returns the key, or null for nothing to add. */
export function addFood(s: Store, text: string, today: Date): string | null {
	const p = L.parseQuick(text);
	if (!p) return null;
	const old = s.get<Stock>('pantry', p.key);
	set(s, p.key, { name: old?.name ?? p.name, qty: (old?.qty ?? 0) + p.qty, ...(p.unit && !old ? { unit: p.unit } : {}) }, today);
	return p.key;
}

export function wantFood(s: Store, text: string): boolean {
	const p = L.parseQuick(text);
	if (!p) return false;
	const old = s.get<Want>('shopping', p.key);
	s.put('shopping', p.key, { name: p.name, qty: (old?.qty ?? 0) + p.qty, unit: p.unit ?? old?.unit ?? L.KNOWN[p.key]?.unit ?? 'items', larder: true } satisfies Want);
	return true;
}

export function want(s: Store, key: string, qty = 1) {
	if (s.get('shopping', key)) return;
	const it = s.get<Stock>('pantry', key);
	s.put('shopping', key, { name: it?.name ?? L.displayName(key), qty, unit: it?.unit ?? L.KNOWN[key]?.unit ?? 'items', larder: true } satisfies Want);
}

/** Bought: off the list and into the pantry. */
export function got(s: Store, key: string, today: Date) {
	const w = s.get<Want>('shopping', key);
	if (!w) return;
	if (w.larder !== false) {
		const old = s.get<Stock>('pantry', key);
		set(s, key, { name: old?.name ?? w.name, qty: (old?.qty ?? 0) + w.qty, ...(old ? {} : { unit: w.unit }) }, today);
	}
	s.remove('shopping', key);
}

/** The main ingredients of a recipe that the pantry has none of. */
export const missing = (p: Record<string, Stock>, r: Recipe) => Object.keys(r.uses ?? {}).filter((k) => !((p[k]?.qty ?? 0) > 0));

/** What can be cooked, nearest first; among equals, what uses up the most of what is waiting. */
export function cookable(s: Store, today: Date, most = 2): { r: Recipe; need: string[] }[] {
	const p = pantry(s), all = recipes(s).filter((r) => Object.keys(r.uses ?? {}).length);
	const score = new Map(L.useItUp(p, all, today).recipes.map((x) => [x.id, x.score]));
	return all.map((r) => ({ r, need: missing(p, r) })).filter((x) => x.need.length <= most)
		.sort((a, b) => a.need.length - b.need.length || (score.get(b.r.id) ?? 0) - (score.get(a.r.id) ?? 0) || a.r.title.localeCompare(b.r.title));
}

/** Take a cooked recipe's ingredients off the pantry; returns how to put them back. */
export function cooked(s: Store, r: Recipe, today: Date): { changes: string[]; undo: () => void } {
	const changes = L.cookedChanges(pantry(s), r);
	for (const c of changes) set(s, c.key, { qty: c.to }, today);
	return {
		changes: changes.map((c) => `${c.name} ${L.fmtQty(c.from)} to ${L.fmtQty(c.to)}`),
		undo: () => changes.forEach((c) => set(s, c.key, { qty: c.from }, today))
	};
}

/** A best-before as typed: "5" days from now, "12/12", or 2026-12-12. Empty clears it; null is not a date. */
export function parseWhen(text: string, today: Date): string | null {
	const t = text.trim();
	if (!t) return '';
	let m = t.match(/^(\d{1,3})(?:\s*d(?:ays?)?)?$/);
	if (m) return L.dayStr(new Date(today.getFullYear(), today.getMonth(), today.getDate() + Number(m[1])));
	m = t.match(/^(\d{4})-(\d\d)-(\d\d)$/);
	const dm = t.match(/^(\d{1,2})[/.](\d{1,2})$/);
	if (!m && !dm) return null;
	const month = Number(m ? m[2] : dm![2]), day = Number(m ? m[3] : dm![1]);
	let year = m ? Number(m[1]) : today.getFullYear();
	// (a day and month more than a month gone means next year's)
	if (!m && new Date(year, month - 1, day).getTime() < today.getTime() - 31 * 86400000) year++;
	const d = new Date(year, month - 1, day);
	return d.getMonth() === month - 1 && d.getDate() === day ? L.dayStr(d) : null;
}
