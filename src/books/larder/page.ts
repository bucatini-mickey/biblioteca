/**
 * Cellarium (the Larder and Stove; the monastery's store-room, kept by the cellarer): the pantry, what can be cooked from it, the shopping list and the recipes. On a phone
 * one leaf; on a wide screen two, the second showing what the first points at.
 */
import { Grid, shade, type Rect } from '../../core/pterm.ts';
import { blackletter, grain, heading, name, rule, wrap, type Dialect } from '../../core/widgets.ts';
import { has } from '../../core/face.ts';
import type { Book, Host } from '../../shell/book.ts';
import { corner, dock, gauges, kit } from '../../shell/kit.ts';
import * as M from './model.ts';
import { band, frame, under } from '../scene.ts';
import { Plate } from '../../core/tiles.ts';
import { CW, CH } from '../../core/widgets.ts';
import { fullness, shelf, things } from './shelf.ts';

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

export function larder(): Book {
	let tab: Tab = 'Pantry';
	let open: { recipe?: string; item?: string } = {};
	let kitchen = '';
	const k = kit(s), { tap, pager } = k;
	/** What is being typed for. */
	let prompt: { label: string; hint: string } | null = null;
	let note: { text: string; undo?: () => void } | null = null;

	const look = (h: Host, what: typeof open) => { open = what; k.turn('detail'); note = null; h.redraw(); };

	function ask(h: Host, label: string, hint: string, initial: string, done: (v: string) => string | void) {
		prompt = { label, hint };
		note = null;
		h.ask(initial, (v) => {
			prompt = null;
			const complaint = v === null ? null : done(v);
			if (complaint) note = { text: complaint };
		});
	}

	function nothing(g: Grid, r: Rect, text: string) {
		wrap(text, r.w).forEach((l, i) => g.text(r.x, r.y + i, l, s.dim));
	}

	function pantry(g: Grid, h: Host, r: Rect) {
		const items = M.stock(h.store);
		tap(g, h, r.x, r.y + r.h - 1, 'Tell the larder', () => ask(h, 'Tell the larder', 'maybe half a can of coconut milk / out of eggs / bought 6 eggs, best before friday / used 200g flour', '', (v) => {
			if (!v.trim()) return;
			const told = M.tell(h.store, v, h.today());
			if (!told.heard) return 'I could not find a food in that.';
			note = { text: told.lines.join(' '), undo: told.undo };
		}), true);
		const list = { ...r, h: r.h - 2 };
		if (!items.length) return nothing(g, list, 'Nothing in the pantry yet.');
		const [from, to] = pager(g, h, list, 'pantry', items.length, 2);
		items.slice(from, to).forEach(([key, it], i) => {
			const y = r.y + i * 2, plus = r.x + r.w - 3, minus = plus - 4;
			const est = M.estimate(it, h.today()), guess = it.rough || est !== it.qty;
			const a = (guess && est > 0 ? '~' : '') + M.amount({ ...it, qty: est }), left = M.L.daysLeft(it, h.today()), runs = M.lasts(it, h.today());
			const when = est <= 0 ? '' : left === null ? (runs !== null && runs <= 14 && est > 0 ? `~${runs} d` : '') : left < 0 ? 'past' : left === 0 ? 'today' : left <= 14 ? `${left} d` : it.expires!.slice(8) + '/' + it.expires!.slice(5, 7);
			const nameW = minus - r.x - a.length - (when ? when.length + 1 : 0) - 2;
			g.text(r.x, y, it.name.slice(0, nameW), it.qty > 0 ? s.ink : s.dim);
			g.text(minus - 1 - a.length, y, a, it.qty > 0 ? s.ink : s.warn);
			g.text(minus - 2 - a.length - when.length, y, when, (left ?? runs ?? 99) <= 3 ? s.warn : s.dim);
			// how full it is, a hairline under the name
			const gauge = new Plate(g, CW, CH), gw = Math.min(6, nameW) * CW, fill = Math.round(fullness(it, h.today()) * gw);
			for (let i = 0; i < gw; i++) { gauge.set(r.x * CW + i, (y + 1) * CH + 1, i < fill ? ((left ?? runs ?? 99) <= 3 ? s.warn : s.good) : s.rule); if (i < fill) gauge.set(r.x * CW + i, (y + 1) * CH + 2, (left ?? runs ?? 99) <= 3 ? s.warn : s.good); }
			gauge.paint();
			g.hit({ x: r.x, y, w: minus - r.x, h: 2 }, () => look(h, { item: key }));
			tap(g, h, minus, y, '-', () => M.nudge(h.store, key, -1, h.today()));
			tap(g, h, plus, y, '+', () => M.nudge(h.store, key, 1, h.today()));
		});
	}

	function cook(g: Grid, h: Host, r: Rect) {
		const top = k.row(g, h, { ...r, h: 4 }, kitchens(M.recipes(h.store)).map(([label, id]) => ({ label, on: kitchen === id, tap: () => { kitchen = kitchen === id ? '' : id; k.turn('cook'); } })));
		const list = { x: r.x, y: top, w: r.w, h: r.y + r.h - top };
		const found = M.cookable(h.store, h.today()).filter((c) => !kitchen || c.r.ch === kitchen);
		if (!found.length) return nothing(g, list, M.recipes(h.store).length ? 'Nothing within two ingredients of what you have.' : 'No recipes yet.');
		// under two headings: what can be cooked now, and what wants one or two things more
		const ready = found.filter((c) => !c.need.length), short_ = found.filter((c) => c.need.length);
		const rows: ({ head: string; ink: number } | (typeof found)[number])[] = [
			...(ready.length ? [{ head: `Ready now (${ready.length})`, ink: s.good }, ...ready] : []),
			...(short_.length ? [{ head: `One or two short (${short_.length})`, ink: s.warn }, ...short_] : [])
		];
		const [from, to] = pager(g, h, list, 'cook', rows.length, 2);
		rows.slice(from, to).forEach((row, i) => {
			const y = list.y + i * 2;
			if ('head' in row) { heading(g, s, r.x, y + 1, r.w, row.head); g.text(r.x, y + 1, row.head, row.ink); return; }
			const { r: rec, need } = row, when = short(rec.time);
			g.text(r.x, y, rec.title.slice(0, r.w - when.length - 1), s.ink);
			g.text(r.x + r.w - when.length, y, when, s.dim);
			const kitchen_ = CUISINE[rec.ch ?? 'other'] ?? rec.ch ?? '';
			if (need.length) g.text(r.x + 1, y + 1, `no ${need.map((k) => M.L.displayName(k).toLowerCase()).join(', ')}`.slice(0, r.w - 1), s.warn);
			else { g.text(r.x + 1, y + 1, kitchen_.slice(0, r.w - 1), s.dim); name(g, r.x + 1, y + 1, 'ready'); }
			name(g, r.x, y, rec.title);
			g.hit({ x: r.x, y, w: r.w, h: 2 }, () => look(h, { recipe: rec.id }));
		});
	}

	function shop(g: Grid, h: Host, r: Rect) {
		const items = Object.entries(M.shopping(h.store)).sort((a, b) => a[1].name.localeCompare(b[1].name));
		tap(g, h, r.x, r.y + r.h - 1, 'Add to list', () => ask(h, 'To buy', 'such as: 6 eggs', '', (v) => { if (v.trim() && !M.wantFood(h.store, v)) return 'Name something to buy.'; }), true);
		const list = { ...r, h: r.h - 2 };
		if (!items.length) return nothing(g, list, 'Nothing to buy.');
		const [from, to] = pager(g, h, list, 'shop', items.length, 2);
		items.slice(from, to).forEach(([key, w], i) => {
			const y = r.y + i * 2;
			g.text(r.x, y, w.name.slice(0, r.w - 20), s.ink);
			g.text(r.x + r.w - 19, y, M.amount({ ...w, qty: w.qty }).slice(0, 11), s.dim);
			tap(g, h, r.x + r.w - 5, y, 'got', () => M.got(h.store, key, h.today()));
		});
	}

	function shelfOfRecipes(g: Grid, h: Host, r: Rect) {
		const all = M.recipes(h.store).filter((x) => !kitchen || x.ch === kitchen);
		const top = k.row(g, h, { ...r, h: 4 }, kitchens(M.recipes(h.store)).map(([label, id]) => ({ label, on: kitchen === id, tap: () => { kitchen = kitchen === id ? '' : id; k.turn('recipes'); } })));
		const list = { x: r.x, y: top, w: r.w, h: r.y + r.h - top };
		if (!all.length) return nothing(g, list, 'No recipes yet.');
		const [from, to] = pager(g, h, list, 'recipes', all.length, 2);
		all.slice(from, to).forEach((rec, i) => {
			const y = list.y + i * 2;
			const when = short(rec.time);
			g.text(r.x, y, rec.title.slice(0, r.w - when.length - 1), s.ink);
			g.text(r.x + r.w - when.length, y, when, s.dim);
			g.hit({ x: r.x, y, w: r.w, h: 2 }, () => look(h, { recipe: rec.id }));
		});
	}

	function recipe(g: Grid, h: Host, r: Rect, id: string) {
		const rec = M.recipes(h.store).find((x) => x.id === id);
		if (!rec) return look(h, {});
		const need = M.missing(M.pantry(h.store), rec);
		const lines: [string, number][] = [];
		const add = (text: string, ink: number, indent = 0) => wrap(text, r.w - indent).forEach((l) => lines.push([' '.repeat(indent) + l, ink]));
		add(rec.title, s.accent);
		// (a name in a script the face has no letters for is left out)
		add([rec.native && [...rec.native].every(has) ? rec.native : '', rec.serves && `serves ${rec.serves}`, rec.time, rec.cost].filter(Boolean).join(' - '), s.dim);
		if (need.length) add(`You have no ${need.map((k) => M.L.displayName(k).toLowerCase()).join(', ')}.`, s.warn);
		lines.push(['', 0]);
		for (const i of rec.ingredients) add(i, s.ink, 1);
		lines.push(['', 0]);
		rec.method.forEach((m, n) => { wrap(m, r.w - 3).forEach((l, i) => lines.push([(i ? '   ' : `${n + 1}. `.padEnd(3)) + l, s.ink])); lines.push(['', 0]); });
		if (rec.why) add(rec.why, s.dim);
		let x = tap(g, h, r.x, r.y + r.h - 1, 'Cooked it', () => {
			const done = M.cooked(h.store, rec, h.today());
			note = done.changes.length ? { text: `Used: ${done.changes.join(', ')}.`, undo: done.undo } : { text: 'Nothing to take off the pantry.' };
		}, true);
		if (need.length) tap(g, h, x + 1, r.y + r.h - 1, 'Shop for it', () => { need.forEach((k) => M.want(h.store, k, rec.uses[k])); note = { text: 'Added to the shopping list.' }; });
		const body = { ...r, h: r.h - 2 };
		const [from, to] = pager(g, h, body, 'detail', lines.length, 1);
		lines.slice(from, to).forEach(([l, ink], i) => g.text(r.x, r.y + i, l, ink));
	}

	function item(g: Grid, h: Host, r: Rect, key: string) {
		const it = M.pantry(h.store)[key];
		if (!it) return look(h, {});
		g.text(r.x, r.y, it.name.slice(0, r.w), s.accent);
		g.text(r.x, r.y + 1, it.since ? `in since ${it.since}` : '', s.dim);
		let y = r.y + 3;
		const row = (label: string, value: string, action: string, fn: () => void) => {
			g.text(r.x, y, label, s.dim);
			g.text(r.x + 13, y, value.slice(0, r.w - 13 - action.length - 3), s.ink);
			tap(g, h, r.x + r.w - action.length - 2, y, action, fn);
			y += 3;
		};
		row('How much', M.amount(it), 'set', () => ask(h, `How much, in ${it.unit}`, 'a number', '', (v) => {
			const n = Number(v.replace(',', '.'));
			if (!v.trim()) return;
			if (!(n >= 0 && n < 100000)) return 'That is not a number.';
			M.set(h.store, key, { qty: n, exact: true }, h.today());
		}));
		row('Counted in', it.unit, 'change', () => {
			const unit = M.UNITS[(M.UNITS.indexOf(it.unit) + 1) % M.UNITS.length];
			M.set(h.store, key, { unit, exact: /^(g|kg|ml|l)$/.test(unit) }, h.today());
		});
		row('Best before', it.expires ?? 'not set', 'set', () => ask(h, 'Best before', 'days from now, or 12/12', '', (v) => {
			const when = M.parseWhen(v, h.today());
			if (when === null) return 'Type a number of days, or day/month.';
			M.set(h.store, key, { expires: when || undefined }, h.today());
		}));
		const x = tap(g, h, r.x, y, 'Add to shopping', () => { M.want(h.store, key); note = { text: 'On the shopping list.' }; });
		tap(g, h, x + 1, y, 'Remove', () => {
			h.store.remove('pantry', key);
			open = {};
			note = { text: `${it.name} removed.`, undo: () => h.store.put('pantry', key, it) };
		});
	}

	/** One page, framed: returns the space inside. */
	function page(g: Grid, r: Rect): Rect {
		g.fill(r, ' ', s.ink, s.ground);
		frame(g, r, s.rule);
		return { x: r.x + 2, y: r.y, w: r.w - 4, h: r.h };
	}

	function draw(g: Grid, h: Host) {
		const wide = g.cols >= 76;
		let left: Rect, right: Rect | null = null;
		if (wide) {
			grain(g, { x: 0, y: 0, w: g.cols, h: g.rows }, 15, shade(15, 2), 2, 7);
			const pw = Math.min(46, Math.floor(g.cols / 2)), tall = g.rows;
			const x = Math.floor((g.cols - pw * 2) / 2), y = 0;
			left = page(g, { x, y, w: pw, h: tall });
			right = page(g, { x: x + pw, y, w: pw, h: tall });
		} else left = page(g, { x: 0, y: 0, w: g.cols, h: g.rows });

		const detail = !!(open.recipe || open.item);
		const { x, w } = left;
		let y = left.y;
		corner(g, s, x, y + 1, () => { look(h, {}); h.go('shelf'); }, !wide && detail ? { label: '< Back', tap: () => look(h, {}) } : undefined);
		blackletter(g, { x, y: y + 2, w }, 'Cellarium', s.accent);
		y += 5;
		const end = left.y + left.h;
		const typing = h.typing();
		const stocked = things(h.store, h.today());
		const shelfScene = shelf(stocked), shelfKey = `shelf-${stocked.map((t) => `${t.name}${Math.round(t.n * 4)}${t.soon ? '!' : ''}${Math.round(t.fill * 8)}`).join('.')}`;
		// on a phone the pantry's shelf across the top; on a wide screen it heads the other page
		if (!wide && !detail && typing === null && left.h >= 40) y += band(g, h, shelfKey, shelfScene, (x - 1) * CW, y, (w + 2) * CW, 5);
		else rule(g, s, x, y, w), y++;
		if (!detail && typing === null) {
			const now = h.today(), stock = M.stock(h.store);
			const soon = stock.filter(([, it]) => { const e = M.estimate(it, now); if (e <= 0) return false; const l = M.L.daysLeft(it, now), r = M.lasts(it, now); return (l !== null && l <= 3) || (r !== null && r <= 3); }).length;
			const ready = M.cookable(h.store, now, 0).length;
			const buy = Object.keys(M.shopping(h.store)).length;
			gauges(g, s, x, y, w, [
				{ n: soon, label: 'use soon', ink: soon ? s.warn : s.dim, tap: () => { tab = 'Pantry'; look(h, {}); } },
				{ n: ready, label: 'cook now', ink: s.good, tap: () => { tab = 'Cook'; look(h, {}); } },
				{ n: buy, label: 'to buy', tap: () => { tab = 'Shop'; look(h, {}); } }
			]);
			rule(g, s, x, y + 3, w);
			y += 4;
		}
		let body = { x, y, w, h: end - 3 - y };

		if (typing !== null && prompt) {
			heading(g, s, x, y, w, prompt.label);
			g.text(x, y + 2, (typing + '_').slice(-w), s.ink);
			g.text(x, y + 3, prompt.hint, s.dim);
			const next = tap(g, h, x, y + 5, 'Save', () => h.finish(true), true);
			tap(g, h, next + 1, y + 5, 'Cancel', () => h.finish(false));
			return;
		}
		dock(g, s, x, w, end, TABS.map((c) => {
			const n = c === 'Shop' ? Object.keys(M.shopping(h.store)).length : 0;
			return { label: n ? `${c} ${n}` : c, on: c === tab, lead: c === 'Cook', tap: () => { tab = c; look(h, {}); } };
		}));
		if (note) {
			const lines = wrap(note.text, w - 8).slice(0, 3);
			lines.forEach((l, i) => g.text(x, body.y + i, l, s.good));
			const undo = note.undo;
			if (undo) tap(g, h, x + w - 6, body.y, 'Undo', () => { undo(); note = null; });
			const used = lines.length + 1;
			body = { ...body, y: body.y + used, h: body.h - used };
		}

		const list = (r: Rect) => ({ Pantry: pantry, Cook: cook, Shop: shop, Recipes: shelfOfRecipes })[tab](g, h, r);
		const show = (r: Rect) => (open.recipe ? recipe(g, h, r, open.recipe) : item(g, h, r, open.item!));
		if (!right) return detail ? show(body) : list(body);
		list(body);
		let other = { x: right.x, y: right.y + 1, w: right.w, h: right.h - 2 };
		if (detail) show(other);
		else {
			other = under(g, h, shelfKey, shelfScene, other, 4);
			const word = tab === 'Cook' ? 'In the pantry' : 'What can I cook';
			heading(g, s, other.x, other.y, other.w, word);
			(tab === 'Cook' ? pantry : cook)(g, h, { ...other, y: other.y + 2, h: other.h - 2 });
		}
	}

	return { id: 'larder', title: 'Cellarium', dialect: () => s, draw };
}
