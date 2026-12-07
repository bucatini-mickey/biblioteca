/**
 * Larder and Stove: the pantry, what can be cooked from it, the shopping list and the recipes. On a phone
 * one leaf; on a wide screen two, the second showing what the first points at.
 */
import { Grid, shade, type Rect } from '../../core/pterm.ts';
import { blackletter, button, grain, heading, leaf, rule, wrap, LAMP } from '../../core/widgets.ts';
import { has } from '../../core/face.ts';
import type { Book, Host } from '../../shell/book.ts';
import * as M from './model.ts';

type Tab = 'Pantry' | 'Cook' | 'Shop' | 'Recipes';
const TABS: Tab[] = ['Pantry', 'Cook', 'Shop', 'Recipes'];
const KITCHENS: [string, string][] = [['Japanese', 'japan'], ['Mexican', 'americas'], ['Italian', 'italy']];
const s = LAMP;

export function larder(): Book {
	let tab: Tab = 'Pantry';
	let open: { recipe?: string; item?: string } = {};
	let kitchen = '';
	const pages: Record<string, number> = {};
	/** What is being typed for. */
	let prompt: { label: string; hint: string } | null = null;
	let note: { text: string; undo?: () => void } | null = null;

	const look = (h: Host, what: typeof open) => { open = what; pages.detail = 0; note = null; h.redraw(); };

	function ask(h: Host, label: string, hint: string, initial: string, done: (v: string) => string | void) {
		prompt = { label, hint };
		note = null;
		h.ask(initial, (v) => {
			prompt = null;
			const complaint = v === null ? null : done(v);
			if (complaint) note = { text: complaint };
		});
	}

	/** A button with a finger's worth of room under it. */
	function tap(g: Grid, h: Host, x: number, y: number, label: string, fn: () => void, on = false): number {
		const end = button(g, s, x, y, label, on);
		g.hit({ x, y, w: end - x, h: 2 }, () => { fn(); h.redraw(); });
		return end;
	}

	/** Which of `total` entries fit, each `tall` rows; turning buttons on the last row if they do not all. */
	function pager(g: Grid, h: Host, r: Rect, key: string, total: number, tall: number): [number, number] {
		let per = Math.max(1, Math.floor(r.h / tall));
		if (total <= per) return [0, total];
		per = Math.max(1, Math.floor((r.h - 2) / tall));
		const count = Math.ceil(total / per), at = Math.min(pages[key] ?? 0, count - 1), y = r.y + r.h - 1;
		const label = `${at + 1} of ${count}`;
		g.text(r.x + Math.floor((r.w - label.length) / 2), y, label, s.dim);
		if (at > 0) tap(g, h, r.x, y, '<', () => (pages[key] = at - 1));
		if (at < count - 1) tap(g, h, r.x + r.w - 3, y, '>', () => (pages[key] = at + 1));
		return [at * per, Math.min(total, (at + 1) * per)];
	}

	function nothing(g: Grid, r: Rect, text: string) {
		wrap(text, r.w).forEach((l, i) => g.text(r.x, r.y + i, l, s.dim));
	}

	function pantry(g: Grid, h: Host, r: Rect) {
		const items = M.stock(h.store);
		tap(g, h, r.x, r.y + r.h - 1, 'Add food', () => ask(h, 'Add food', 'such as: 2 tins chickpeas', '', (v) => { if (v.trim() && !M.addFood(h.store, v, h.today())) return 'Name a food to add.'; }), true);
		const list = { ...r, h: r.h - 2 };
		if (!items.length) return nothing(g, list, 'Nothing in the pantry yet.');
		const [from, to] = pager(g, h, list, 'pantry', items.length, 2);
		items.slice(from, to).forEach(([key, it], i) => {
			const y = r.y + i * 2, plus = r.x + r.w - 3, minus = plus - 4;
			const a = M.amount(it), left = M.L.daysLeft(it, h.today());
			const when = left === null ? '' : left < 0 ? 'past' : left === 0 ? 'today' : left <= 14 ? `${left} d` : it.expires!.slice(8) + '/' + it.expires!.slice(5, 7);
			const nameW = minus - r.x - a.length - (when ? when.length + 1 : 0) - 2;
			g.text(r.x, y, it.name.slice(0, nameW), it.qty > 0 ? s.ink : s.dim);
			g.text(minus - 1 - a.length, y, a, it.qty > 0 ? s.ink : s.warn);
			g.text(minus - 2 - a.length - when.length, y, when, left !== null && left <= 3 ? s.warn : s.dim);
			g.hit({ x: r.x, y, w: minus - r.x, h: 2 }, () => look(h, { item: key }));
			tap(g, h, minus, y, '-', () => M.nudge(h.store, key, -1, h.today()));
			tap(g, h, plus, y, '+', () => M.nudge(h.store, key, 1, h.today()));
		});
	}

	function cook(g: Grid, h: Host, r: Rect) {
		let x = r.x;
		for (const [label, id] of KITCHENS) x = tap(g, h, x, r.y, label, () => { kitchen = kitchen === id ? '' : id; pages.cook = 0; }, kitchen === id) + (r.w >= 34 ? 1 : 0);
		const list = { x: r.x, y: r.y + 2, w: r.w, h: r.h - 2 };
		const found = M.cookable(h.store, h.today()).filter((c) => !kitchen || c.r.ch === kitchen);
		if (!found.length) return nothing(g, list, M.recipes(h.store).length ? 'Nothing within two ingredients of what you have.' : 'No recipes yet.');
		const [from, to] = pager(g, h, list, 'cook', found.length, 2);
		found.slice(from, to).forEach(({ r: rec, need }, i) => {
			const y = list.y + i * 2;
			g.text(r.x, y, need.length ? `need ${need.length}` : 'ready', need.length ? s.warn : s.good);
			const title = wrap(rec.title, r.w - 8);
			g.text(r.x + 8, y, title[0], s.ink);
			if (need.length) g.text(r.x + 8, y + 1, need.map((k) => M.L.displayName(k).toLowerCase()).join(', ').slice(0, r.w - 8), s.dim);
			else if (title[1]) g.text(r.x + 8, y + 1, title[1], s.ink);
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
		let x = r.x;
		for (const [label, id] of KITCHENS) x = tap(g, h, x, r.y, label, () => { kitchen = kitchen === id ? '' : id; pages.recipes = 0; }, kitchen === id) + (r.w >= 34 ? 1 : 0);
		const list = { x: r.x, y: r.y + 2, w: r.w, h: r.h - 2 };
		if (!all.length) return nothing(g, list, 'No recipes yet.');
		const [from, to] = pager(g, h, list, 'recipes', all.length, 2);
		all.slice(from, to).forEach((rec, i) => {
			const y = list.y + i * 2;
			g.text(r.x, y, rec.title.slice(0, r.w - 7), s.ink);
			if (rec.time) g.text(r.x + r.w - Math.min(6, rec.time.length), y, rec.time.slice(0, 6), s.dim);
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

	/** One leaf: the way back, the title, then whatever is being looked at. */
	function inside(g: Grid, r: Rect): Rect {
		return { x: r.x + 1, y: r.y, w: r.w - 2, h: r.h };
	}

	function draw(g: Grid, h: Host) {
		const wide = g.cols >= 76;
		let left: Rect, right: Rect | null = null;
		if (wide) {
			grain(g, { x: 0, y: 0, w: g.cols, h: g.rows }, 15, shade(15, 2), 2, 7);
			const pw = Math.min(38, Math.floor(g.cols / 2)), tall = Math.min(g.rows, 30);
			const x = Math.floor((g.cols - pw * 2) / 2), y = Math.floor((g.rows - tall) / 2);
			left = inside(g, leaf(g, s, { x, y, w: pw, h: tall }));
			right = inside(g, leaf(g, s, { x: x + pw, y, w: pw, h: tall }));
		} else left = inside(g, leaf(g, s, { x: 0, y: 0, w: g.cols, h: g.rows }));

		const detail = !!(open.recipe || open.item);
		const { x, w } = left;
		let y = left.y;
		const back = !wide && detail;
		tap(g, h, x, y, back ? '< Back' : '< Library', () => (back ? look(h, {}) : h.go('shelf')));
		blackletter(g, { x, y: y + 1, w }, 'Larder and Stove', s.accent);
		y += 4;
		let tx = x;
		for (const c of TABS) {
			const on = c === tab;
			const n = c === 'Shop' ? Object.keys(M.shopping(h.store)).length : 0;
			const label = n ? `${c} ${n}` : c;
			g.text(tx, y, label, on ? 0 : s.dim, on ? s.accent : s.ground);
			g.hit({ x: tx, y: y - 0, w: label.length, h: 2 }, () => { tab = c; look(h, {}); });
			tx += label.length + 2;
		}
		rule(g, s, x, y + 1, w);
		y += 2;
		let body = { x, y, w, h: left.y + left.h - 1 - y };

		const typing = h.typing();
		if (typing !== null && prompt) {
			heading(g, s, x, y, w, prompt.label);
			g.text(x, y + 2, (typing + '_').slice(-w), s.ink);
			g.text(x, y + 3, prompt.hint, s.dim);
			const end = tap(g, h, x, y + 5, 'Save', () => h.finish(true), true);
			tap(g, h, end + 1, y + 5, 'Cancel', () => h.finish(false));
			return;
		}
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
		const other = { x: right.x, y: right.y + 1, w: right.w, h: right.h - 2 };
		if (detail) show(other);
		else {
			const word = tab === 'Cook' ? 'In the pantry' : 'What can I cook';
			heading(g, s, other.x, other.y, other.w, word);
			(tab === 'Cook' ? pantry : cook)(g, h, { ...other, y: other.y + 2, h: other.h - 2 });
		}
	}

	return { id: 'larder', title: 'Larder and Stove', dialect: () => s, draw };
}
