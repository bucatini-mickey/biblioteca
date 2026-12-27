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

export const pantry = (s: Store) => s.all<Kept>('pantry');
export const shopping = (s: Store) => s.all<Want>('shopping');
export const recipes = (s: Store): Recipe[] => L.mergeRecipes([], s.all('recipes')).sort((a, b) => a.title.localeCompare(b.title));

/** Soonest best-before first, then by name. */
export const stock = (s: Store): [string, Kept][] =>
	Object.entries(pantry(s)).sort((a, b) => (a[1].expires ?? '9999').localeCompare(b[1].expires ?? '9999') || a[1].name.localeCompare(b[1].name));

export const amount = (it: Stock): string => {
	const q = it.exact ? String(Math.round(it.qty * 100) / 100) : L.fmtQty(it.qty);
	if (MEASURED.test(it.unit)) return `${q} ${it.unit}`;
	return `${q} ${it.qty === 1 ? it.unit.replace(/(?<!ve)s$/, '') : it.unit}`;
};

export const stepOf = (it: Stock) => (!it.exact ? 1 : /^(g|ml)$/.test(it.unit) ? 100 : /^(kg|l)$/.test(it.unit) ? 0.5 : 1);

export function set(s: Store, key: string, patch: Partial<Stock>, today: Date) {
	const old = s.get<Stock>('pantry', key);
	const next: Stock = { name: L.displayName(key), unit: L.KNOWN[key]?.unit ?? 'portions', since: L.dayStr(today), public: false, ...old, qty: old ? estimate(old, today) : 0, ...patch, at: L.dayStr(today) } as Stock;
	if ((old?.qty ?? 0) <= 0 && next.qty > 0) next.since = L.dayStr(today);
	s.put('pantry', key, next);
}

export function nudge(s: Store, key: string, way: 1 | -1, today: Date) {
	const it = s.get<Stock>('pantry', key);
	if (!it) return;
	const was = estimate(it, today);
	const q = it.exact ? Math.max(0, Math.round((was + way * stepOf(it)) * 100) / 100) : L.adjustQty(was, way);
	set(s, key, { qty: q }, today);
	account(s, key, way > 0 ? { added: q - was } : { used: was - q }, today);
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
		const old = s.get<Kept>('pantry', key);
		set(s, key, { name: old?.name ?? w.name, qty: (old ? estimate(old, today) : 0) + w.qty, ...(old ? {} : { unit: w.unit }) }, today);
		if (old?.seen) account(s, key, { added: w.qty }, today);
		else sight(s, key, w.qty, today);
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
	for (const c of changes) { set(s, c.key, { qty: c.to }, today); account(s, c.key, { used: c.from - c.to }, today); }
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

// ---- reckoning ------------------------------------------------------------------------------------
//
// Like a robot finding its way (SLAM): between sightings the larder is reckoned from what is known to
// have happened (bought, cooked, used); a sighting ("I have half a tin", "out of eggs") puts the estimate
// right, and the gap between reckoning and sighting is learned as the food's quiet drain per day (milk
// drunk, snacks), so later estimates drift less.

import { hear, type Said } from './say.ts';
export { hear };

export interface Seen { qty: number; day: string; added: number; used: number }
export type Kept = Stock & { seen?: Seen; drain?: number; rough?: boolean; at?: string };

const dayGap = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00') - Date.parse(a + 'T12:00:00')) / 86400000);

/** What is probably there today: the last known amount less the learned drain since. */
export function estimate(it: Kept, today: Date): number {
	if (!it.drain || it.qty <= 0) return it.qty;
	const from = it.at ?? it.seen?.day ?? it.since;
	const days = from ? Math.max(0, dayGap(from, L.dayStr(today))) : 0;
	return Math.max(0, Math.round((it.qty - it.drain * days) * 100) / 100);
}

/** Days until it is probably gone, from the drain; null when nothing is learned. */
export function lasts(it: Kept, today: Date): number | null {
	if (!it.drain || it.drain <= 0) return null;
	return Math.round(estimate(it, today) / it.drain);
}

/** Keep the count of what came in and went out since the last sighting. */
function account(s: Store, key: string, change: { added?: number; used?: number }, today: Date) {
	const it = s.get<Kept>('pantry', key);
	if (!it) return;
	const seen = it.seen ?? { qty: 0, day: L.dayStr(today), added: 0, used: 0 };
	s.put('pantry', key, { ...it, seen: { ...seen, added: seen.added + (change.added ?? 0), used: seen.used + (change.used ?? 0) } });
}

/** A sighting: put the amount right and learn the drain from the gap. */
export function sight(s: Store, key: string, qty: number, today: Date, rough = false, typedName?: string) {
	const it = s.get<Kept>('pantry', key);
	const day = L.dayStr(today);
	let drain = it?.drain;
	if (it?.seen) {
		const days = dayGap(it.seen.day, day);
		const reckoned = it.seen.qty + it.seen.added - it.seen.used;
		// (a same-day correction teaches nothing about time)
		if (days >= 1) {
			const per = Math.max(0, (reckoned - qty) / days);
			drain = drain === undefined ? per : Math.round((0.5 * drain + 0.5 * per) * 1000) / 1000;
		}
	}
	set(s, key, { name: it?.name ?? typedName ?? L.displayName(key), qty, rough, seen: { qty, day, added: 0, used: 0 }, ...(drain !== undefined ? { drain } : {}) } as Partial<Kept>, today);
}

const CONVERT: Record<string, [string, number]> = { kg: ['g', 1000], g: ['kg', 0.001], l: ['ml', 1000], ml: ['l', 0.001] };
/** An amount said in one unit, in the unit the larder keeps it in (or null if they do not meet). */
function inUnit(qty: number, said: string | null, kept: string): number | null {
	if (!said || said === kept) return qty;
	const c = CONVERT[said];
	if (c && c[0] === kept) return qty * c[1];
	if (!/^(g|kg|ml|l)$/.test(said) && !/^(g|kg|ml|l)$/.test(kept)) return qty;
	return null;
}

export interface Told { lines: string[]; undo: () => void; heard: number }

/** Apply a sentence. Returns what changed, in words, and how to put it all back. */
export function tell(s: Store, text: string, today: Date): Told {
	const said = hear(text, today);
	const before = new Map<string, Kept | undefined>();
	const lines: string[] = [];
	for (const it of said) {
		if (!before.has(it.key)) before.set(it.key, s.get<Kept>('pantry', it.key));
		lines.push(apply(s, it, today));
	}
	return {
		lines, heard: said.length,
		undo: () => before.forEach((old, key) => (old ? s.put('pantry', key, old) : s.remove('pantry', key)))
	};
}

/** One line of a list as it will be taken: the food, what changes, and what there will then be. `name` is empty when no food is found. */
export interface Read { line: string; name: string; change: string; after: string }

/** Read a list a line at a time, changing nothing. Each line stands alone ("out of nduja" says nothing of the next). */
export function readLines(s: Store, text: string, today: Date): Read[] {
	const now = new Map<string, number>(), out: Read[] = [];
	for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
		const said = hear(line, today);
		if (!said.length) out.push({ line, name: '', change: '', after: '' });
		for (const it of said) {
			// tried on a copy that holds only this food, so the page can say exactly what putting it away will do
			const old = s.get<Kept>('pantry', it.key), was = now.get(it.key) ?? (old ? estimate(old, today) : 0);
			let held: Kept | undefined = old && { ...old, qty: was, at: L.dayStr(today) };
			const copy = { get: () => held, put: (_c: string, _k: string, v: unknown) => { held = v as Kept; } } as unknown as Store;
			apply(copy, it, today);
			const next = held as Kept | undefined, qty = next?.qty ?? 0, shown = (q: number) => amount({ ...(next as Kept), qty: q });
			now.set(it.key, qty);
			const bits = [it.expires ? `Best before ${new Date(`${it.expires}T12:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}` : '', !old && it.verb === 'add' ? 'new to the pantry' : was > 0 ? `Was ${shown(was)}` : '', qty <= 0 ? 'none left' : was > 0 && it.verb !== 'have' ? `now ${shown(qty)}` : ''].filter(Boolean).join(', ').replace(/^[a-z]/, (c) => c.toUpperCase());
			out.push({ line, name: old?.name ?? it.name, change: it.verb === 'add' ? `+${shown(qty - was)}` : it.verb === 'use' ? `−${shown(was - qty)}` : `${qty > 0 && it.rough ? 'about ' : ''}${shown(qty)}`, after: bits });
		}
	}
	return out;
}

/** Put a list away, a line at a time. `left`: the lines no food was found in. */
export function tellLines(s: Store, text: string, today: Date): Told & { left: string[] } {
	const told: Told[] = [], left: string[] = [];
	for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) { const t = tell(s, line, today); if (t.heard) told.push(t); else left.push(line); }
	return { lines: told.flatMap((t) => t.lines), heard: told.reduce((a, t) => a + t.heard, 0), undo: () => [...told].reverse().forEach((t) => t.undo()), left };
}

function apply(s: Store, it: Said, today: Date): string {
	const old = s.get<Kept>('pantry', it.key);
	const unit = old && old.qty > 0 ? old.unit : it.unit ?? old?.unit ?? L.KNOWN[it.key]?.unit ?? 'items';
	const exact = !it.rough && it.qty !== null && /^(g|kg|ml|l)$/.test(unit);
	const now = old ? estimate(old, today) : 0;
	const amount = it.qty === null ? null : inUnit(it.qty, it.unit, unit);
	const show = (q: number) => amount === null && it.qty !== null ? `${it.qty} ${it.unit}` : M_amount({ ...(old ?? {}), name: it.name, unit, qty: q, exact } as Kept);
	const name = old?.name ?? it.name;
	if (it.expires) set(s, it.key, { name, unit, expires: it.expires }, today);
	switch (it.verb) {
		case 'out':
			sight(s, it.key, 0, today, false, name);
			return `${name}: none left.`;
		case 'low': {
			const base = old?.seen ? old.seen.qty + old.seen.added : now;
			const q = Math.min(now || 1, Math.max(0.25, Math.round(base * 0.2 * 4) / 4));
			sight(s, it.key, q, today, true, name);
			return `${name}: nearly gone (about ${show(q)}).`;
		}
		case 'have': {
			const q = amount ?? (now > 0 ? now : 1);
			if (!old || old.qty <= 0) set(s, it.key, { name, unit }, today);
			sight(s, it.key, q, today, it.rough || amount === null, name);
			if (exact) set(s, it.key, { exact: true }, today);
			return `${name}: ${it.rough || amount === null ? 'about ' : ''}${show(q)}.`;
		}
		case 'add': {
			const q = amount ?? 1;
			set(s, it.key, { name, unit, qty: now + q, ...(old ? {} : { rough: it.rough || it.qty === null }), ...(exact && !old ? { exact } : {}) }, today);
			if (!old?.seen) sight(s, it.key, now + q, today, it.rough, name);
			else account(s, it.key, { added: q }, today);
			return `${name}: +${show(q)}, now ${show(now + q)}.`;
		}
		case 'use': {
			const q = amount ?? (old?.exact ? stepOf(old) : 1);
			const left = Math.max(0, Math.round((now - q) * 100) / 100);
			set(s, it.key, { name, unit, qty: left }, today);
			account(s, it.key, { used: Math.min(q, now) }, today);
			return `${name}: -${show(q)}, ${left > 0 ? `${show(left)} left` : 'none left'}.`;
		}
	}
}
const M_amount = (it: Kept) => amount(it);
