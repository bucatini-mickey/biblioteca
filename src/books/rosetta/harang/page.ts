/**
 * page.ts - Harang inside Rosetta's Esperanto course: its own few screens (a drill both ways, the letters, a word
 * part by part, the designs side by side, the switches) and what it adds to a lesson. Off until turned on.
 */
import type { Grid } from '../../../core/pterm.ts';
import { big, button, name as label, pic, rule, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import type { Host } from '../../../shell/book.ts';
import { corner, gauges, type kit } from '../../../shell/kit.ts';
import * as A from '../learn/anatomy.ts';
import { wordsOf } from '../learn/morph.ts';
import type { Memory, Plan } from '../learn/plan.ts';
import * as T from '../learn/task.ts';
import { cells, flow, paint, tag } from './draw.ts';
import * as L from './learn.ts';
import { DESIGNS, isLetter, set, single, stop, type Design, type Part, type Script, type Setting } from './script.ts';

export interface Keeps { today(): string; memory(): Memory }
/** `frame` draws the course's head for a drill in hand, as a lesson does. */
export type Open = (g: Grid, h: Host) => { x: number; w: number };

type Tab = 'Learn' | 'Letters' | 'Explore' | 'Compare' | 'Setup';
const TABS: Tab[] = ['Learn', 'Letters', 'Explore', 'Compare', 'Setup'];
interface Sitting { tasks: L.Task[]; at: number; script: Script; picked: number[]; draft: string; gave: string; ok: boolean | null; right: number; asked: number; shown: number; done: boolean }

/** Milliseconds an answer stands before Next may be tapped. */
export const PACE = { settle: 350 };

export function harang(s: Dialect, k: ReturnType<typeof kit>, plan: Plan, keeper: Keeps) {
	const lex = plan.lex, tongue = lex.t;
	let tab: Tab = 'Learn', word = '', view: Design | '' = '', picked = '', sit: Sitting | null = null, host!: Host;

	const cfg = () => L.settings(host.store);
	const change = (c: Partial<L.Settings>) => L.setSettings(host.store, c);
	const designName = (d: Design) => DESIGNS.find((q) => q.id === d)!.name;

	// ---------------------------------------------------------------- words in Harang

	const partsOf = (w: string): Part[] => lex.read(w).pieces.map((p) => ({ m: p.m, k: p.k, ink: A.inkOf(p.id) }));
	/** A word set out, with what stops after it. */
	const setting = (w: string, sc: Script, down = false, mark = '') => stop(set(partsOf(w), sc, down), mark, sc.design);
	function put(g: Grid, x: number, y: number, st: Setting, w: string, sc: Script, size: number, one?: number) {
		const ps = partsOf(w);
		paint(g, x, y, st, sc.design, size, (i) => one ?? (i < 0 ? s.ink : ps[i]?.ink ?? s.ink));
		tag(g, x, y, `harang:${w}`);
	}
	const sentence = (text: string, sc: Script) => [...text.matchAll(/([\p{L}'’-]+)([.,?!])?/gu)].map((m) => ({ w: m[1], st: setting(m[1], sc, false, m[2] ?? '') }));
	/** Art pixels to a unit, the largest of these at which this is no wider than `w` cells and `rows` tall. */
	const fit = (st: Setting, w: number, rows: number, sizes: number[]) => sizes.find((q) => { const c = cells(st, q); return c.w <= w && c.h <= rows; });

	/** Text in Harang in the rows from `y` to before `end`, if it all fits there; says the row after it. */
	function write(g: Grid, x: number, y: number, w: number, end: number, text: string, sc: Script, sizes = [2, 1.5]): number {
		const words = sentence(text, sc);
		if (!words.length) return y;
		for (const size of sizes) {
			const sts = words.map((q) => q.st), f = flow(sts, w, size);
			if (y + f.rows > end || sts.some((st) => cells(st, size).w > w)) continue;
			words.forEach((q, i) => put(g, x + f.at[i].x, y + f.at[i].y, q.st, q.w, sc, size));
			return y + f.rows;
		}
		return y;
	}

	// ---------------------------------------------------------------- what a lesson asks for

	const lesson = {
		on: () => cfg().on,
		/** The words under a lesson's Latin, where there is room. */
		strip(g: Grid, x: number, y: number, w: number, end: number, text: string): number {
			const c = cfg();
			return c.on ? write(g, x, y, w, end, text, c, [3, 2.5, 2, 1.5]) : y;
		},
		/** Whether this word is to be asked in Harang alone: wanted, and every letter of it introduced. */
		alone: (w: string) => { const c = cfg(); return c.on && c.first && L.readable(host.store, plan, c, w); },
		/** One part of a word, as a card introduces it (an ending or affix by itself). */
		part(g: Grid, x: number, y: number, w: number, end: number, id: string, text: string): number {
			const c = cfg();
			if (!c.on) return y;
			const m = text.replace(/-/g, ''), k_ = id.startsWith('p:') ? 'pre' : id.startsWith('s:') || id.startsWith('t:-') ? 'suf' : id.startsWith('e:') ? 'end' : 'root';
			const st = set([{ m, k: k_, ink: A.inkOf(id) }], c), size = [4, 3, 2.5, 2].find((q) => { const box_ = cells(st, q); return box_.w <= w && y + box_.h <= end; });
			if (!size) return y;
			paint(g, x, y, st, c.design, size, () => A.inkOf(id));
			tag(g, x, y, `harang:${m}`);
			return y + cells(st, size).h;
		},
		large(g: Grid, x: number, y: number, w: number, end: number, text: string): number { return write(g, x, y, w, end, text, cfg(), [4, 3, 2.5, 2]); }
	};

	// ---------------------------------------------------------------- a single letter

	const HINT: Record<Design, (t: string) => string> = {
		bloko(t) {
			if (t.length > 1) return 'aeiou'.includes(t[0]) ? `${t[0]} with the tail that makes ${t[1]}` : `${t}, joined: what comes before is marked on the left, what comes after on the right`;
			if ('aeiou'.includes(t)) return 'a vowel: it lies across the middle of the block';
			const place = 'pbfvmŭ'.includes(t) ? 'lips' : 'tdnl'.includes(t) ? 'tip of the tongue' : 'cszr'.includes(t) ? 'a hiss' : 'ĉĝŝĵj'.includes(t) ? 'a hush' : 'kgĥ'.includes(t) ? 'back of the tongue' : 'breath';
			const how = 'mn'.includes(t) ? 'floor: through the nose' : 'ŭlrj'.includes(t) ? 'tail: it glides' : 'fsŝĥh'.includes(t) ? 'roof: air flows' : 'bdgĝ'.includes(t) ? 'middle bar: voice' : 'vzĵ'.includes(t) ? 'roof and bar: air and voice' : 'bare: stopped';
			return `${place}; ${how}`;
		},
		vocho(t) {
			const place = 'pfbv'.includes(t) ? 'lips (a cup)' : 'tsdz'.includes(t) ? 'teeth (a flick)' : 'ĉŝĝĵ'.includes(t) ? 'roof of the mouth (flat)' : 'kĥgh'.includes(t) ? 'throat (closed)' : '';
			if (!place) return 'aeiou'.includes(t) ? 'a vowel: one bare shape' : 'one stroke of its own';
			const air = 'fsŝĥvzĵh'.includes(t), voice = 'bdĝgvzĵh'.includes(t);
			return `${place}${air ? '; a curl: air' : ''}${voice ? '; upside down: voice' : ''}`;
		},
		stupoj: (t) => ('ĉĝĥĵŝ'.includes(t) ? `a hook above is the hat${'ĝĵ'.includes(t) ? ', the tail is voice' : ''}` : 'bdgvz'.includes(t) ? (t === 'b' ? 'much as in Latin' : 'the partner without voice, and a tail below') : 'the Latin shape in one stroke')
	};

	/** A framed letter that can be tapped. */
	function box(g: Grid, x: number, y: number, t: string, d: Design, size: number, ink: number, tap: (() => void) | null, on = false) {
		const st = single(t, d), c = cells(st, size), w = c.w + 2, ht = c.h + 1;
		if (on) g.fill({ x, y, w, h: ht }, ' ', s.ink, 4);
		const p = pic(g), px = x * CW + 2, py = y * CH, pw = w * CW - 4, ph = ht * CH - 2;
		p.rect(px, py, pw, 1); p.rect(px, py + ph - 1, pw, 1); p.rect(px, py, 1, ph); p.rect(px + pw - 1, py, 1, ph);
		p.ink(s.rule);
		// (in the middle of its frame, to the pixel)
		const dy = Math.max(0, (ph - st.h * size) / 2 - 1) / size;
		paint(g, x + 1, y, { ...st, strokes: st.strokes.map((q) => ({ part: q.part, line: q.line.map(([a, b]): [number, number] => [a, b + dy]) })) }, d, size, () => ink);
		if (tap) g.hit({ x, y, w, h: ht }, () => { tap(); host.redraw(); });
		return { w, h: ht };
	}
	const boxSize = (d: Design, size: number) => { const c = cells(single('p', d), size); return { w: c.w + 2, h: c.h + 1 }; };

	// ---------------------------------------------------------------- the drill

	function begin() {
		const c = cfg(), tasks = L.sitting(host.store, plan, c, keeper.memory(), keeper.today(), T.seeded(Date.now()));
		sit = { tasks, at: 0, script: { design: c.design, pairs: c.pairs }, picked: [], draft: '', gave: '', ok: null, right: 0, asked: 0, shown: 0, done: !tasks.length };
		opened();
	}
	/** A typed answer raises the keyboard as its question opens. */
	function opened() { if (sit && !sit.done && sit.tasks[sit.at].kind === 'type') type(); }
	function type() { host.ask(sit!.draft, (v) => { if (v === null || !sit) return; sit.draft = v; if (v.trim()) check(v); }, true); }
	function check(gave: string) {
		const r = sit!, task = r.tasks[r.at];
		if (r.ok !== null) return;
		if (host.typing() !== null) host.finish(false);
		r.gave = task.kind === 'type' ? tongue.typed(gave.trim()).toLowerCase() : gave;
		r.ok = L.answer(host.store, plan, r.script, task, r.gave, keeper.today());
		r.asked++;
		r.right += +r.ok;
		r.shown = Date.now();
	}
	function next() {
		const r = sit!;
		const task = r.tasks[r.at];
		if (task.kind === 'meet') L.answer(host.store, plan, r.script, task, '', keeper.today());
		r.at++; r.ok = null; r.picked = []; r.draft = r.gave = '';
		if (r.at >= r.tasks.length) r.done = true; else opened();
	}
	const spelling = (r: Sitting, task: L.Task) => (task.kind === 'spell' ? r.picked.map((i) => task.tiles[i]).join('') : '');

	function question(g: Grid, h: Host, r: Sitting, x: number, y: number, w: number, bottom: number) {
		const task = r.tasks[r.at], sc = r.script, d = sc.design;
		const heading = (t: string) => { g.text(x, y, t, s.dim); y += 2; };
		const latin = (t: string, size: number) => { const p = pic(g), n = [...t].length, q = Math.max(1, Math.min(size, Math.floor(w / n))), at = x + Math.floor((w - n * q) / 2); big(p, at * CW, y * CH, t, q); p.ink(s.ink); label(g, at, y, t); y += q + 1; };
		const centred = (st: Setting, size: number) => x + Math.max(0, Math.floor((w - cells(st, size).w) / 2));
		const shownWord = (wd: string, rows: number) => { const st = setting(wd, sc), size = fit(st, w, rows, [6, 5, 4, 3, 2.5, 2, 1.5]) ?? 1.5; put(g, centred(st, size), y, st, wd, sc, size); y += cells(st, size).h + 1; };
		const foot = (items: { label: string; on?: boolean; tap: () => void }[]) => { let at = x; for (const it of items) at = k.tap(g, h, at, bottom, it.label, it.tap, it.on) + 1; };
		const keys = (list: string[]) => h.keys?.((key) => { const n = Number(key) - 1; if (list[n] === undefined) return false; check(list[n]); return true; });

		switch (task.kind) {
			case 'meet': {
				heading(task.t.length > 1 ? 'A joined pair' : 'A new letter');
				latin(task.t, 4);
				const st = single(task.t, d), size = 8;
				paint(g, centred(st, size), y, st, d, size, () => s.ink);
				tag(g, centred(st, size), y, `harang:${task.t}`);
				y += cells(st, size).h + 1;
				for (const l of wrap(HINT[d](task.t), w)) g.text(x, y++, l, s.ink);
				y++;
				const uses = plan.words.filter((q) => L.lettersOf(plan, q.w, sc).includes(task.t));
				const ex = uses.find((q) => L.readable(host.store, plan, sc, q.w)) ?? uses[0];
				if (ex && y + 6 < bottom) {
					rule(g, s, x, y - 1, w);
					const n = A.parted(g, x, y, ex.w, ex.read.pieces);
					if (n + 2 + ex.en.length <= x + w) g.text(n + 2, y, ex.en, s.dim); else g.text(x, ++y, ex.en.slice(0, w), s.dim);
					write(g, x, y + 2, w, bottom - 1, ex.w, sc, [3, 2, 1.5]);
				}
				foot([{ label: 'Next', on: true, tap: next }]);
				h.keys?.((key) => { if (key !== 'Enter' && key !== ' ') return false; next(); return true; });
				return;
			}
			case 'name': {
				heading('Which letter is this?');
				const st = single(task.t, d), size = 9;
				paint(g, centred(st, size), y, st, d, size, () => s.ink);
				tag(g, centred(st, size), y, `harang:${task.t}`);
				y += cells(st, size).h + 2;
				const half = Math.floor(w / 2);
				task.options.forEach((o, i) => {
					const bx = x + (i % 2) * half, by = y + Math.floor(i / 2) * 3;
					button(g, s, bx, by, o.padStart(Math.ceil((half - 4) / 2)).padEnd(half - 4));
					g.hit({ x: bx, y: by, w: half - 1, h: 2 }, () => { check(o); h.redraw(); });
					label(g, bx, by, `option:${o}`);
				});
				keys(task.options);
				return;
			}
			case 'pick': {
				heading('Which one is this?');
				latin(task.t, 6);
				y++;
				const b = boxSize(d, 5), gap = 2, from = x + Math.max(0, Math.floor((w - 2 * b.w - gap) / 2));
				task.options.forEach((o, i) => {
					const bx = from + (i % 2) * (b.w + gap), by = y + Math.floor(i / 2) * (b.h + 1);
					box(g, bx, by, o, d, 5, s.ink, () => check(o));
					label(g, bx, by, `option:${o}`);
				});
				keys(task.options);
				return;
			}
			case 'read': {
				heading('Read it. Which word is it?');
				// one under another where there is room for the word and four of them, else two by two
				const two = bottom - y < 4 * 3 + 5, down = two ? 2 * 3 : 4 * 3;
				shownWord(task.w, Math.max(2, Math.min(9, bottom - y - down - 1)));
				const top = Math.max(y, bottom - 1 - down), half = two ? Math.floor(w / 2) : w;
				task.options.forEach((o, i) => {
					const bx = x + (two ? (i % 2) * half : 0), by = top + (two ? Math.floor(i / 2) : i) * 3;
					button(g, s, bx, by, o.padEnd(half - (two ? 4 : 2)));
					g.hit({ x: bx, y: by, w: half - 1, h: 2 }, () => { check(o); h.redraw(); });
					label(g, bx, by, `option:${o}`);
				});
				foot([{ label: "Don't know", tap: () => check('') }]);
				keys(task.options);
				return;
			}
			case 'find': {
				const short = g.rows < 34;
				heading('Find this word in Harang');
				latin(task.w, short ? 2 : 3);
				g.text(x, y, task.en.slice(0, w), s.dim);
				y += short ? 1 : 2;
				// (never smaller than 1.5: below that two words can be drawn alike)
				const sizes = [3, 2.5, 2, 1.5], n = task.options.length;
				const fits = (across: number) => sizes.find((q) => {
					const cs = task.options.map((o) => cells(setting(o, sc), q)), tall = Math.max(...cs.map((c) => c.h));
					return cs.every((c) => c.w <= Math.floor(w / across) - 3) && Math.ceil(n / across) * (tall + 1) <= bottom - y;
				});
				const one = fits(1), across = one ? 1 : 2, size = one ?? fits(2) ?? 1.5;
				const tall = Math.max(...task.options.map((o) => cells(setting(o, sc), size).h)), half = Math.floor(w / across);
				task.options.forEach((o, i) => {
					const st = setting(o, sc), ht = tall + 1, bx = x + (i % across) * half, by = y + Math.floor(i / across) * ht;
					g.text(bx, by + Math.floor((tall - 1) / 2), `${i + 1}`, s.dim);
					put(g, bx + 3, by, st, o, sc, size, s.ink);
					label(g, bx, by, `option:${o}`);
					g.hit({ x: bx, y: by, w: half - 1, h: tall }, () => { check(o); h.redraw(); });
				});
				foot([{ label: "Don't know", tap: () => check('') }]);
				keys(task.options);
				return;
			}
			case 'spell': {
				const short = g.rows < 34;
				if (short) y -= 1;
				heading('Write it in Harang');
				latin(task.w, short ? 1 : 3);
				g.text(x, y, task.en.slice(0, w), s.dim);
				y += short ? 1 : 2;
				// the largest tiles that leave every one of them above the buttons; failing that, fewer spare ones
				const need = L.lettersOf(plan, task.w, sc);
				let size = 2.5, shown = task.tiles.map((_, i) => i);
				const layout = () => { const b = boxSize(d, size), across = Math.max(1, Math.floor((w + 1) / (b.w + 1))), lines = Math.max(1, Math.ceil(need.length / across)); return { b, across, lines, rows: lines * b.h + 1 + Math.ceil(shown.length / across) * b.h }; };
				for (const q of [2.5, 2, 1.5]) { size = q; if (y + layout().rows <= bottom) break; }
				while (y + layout().rows > bottom) {
					const spare = [...shown].reverse().find((i) => !need.includes(task.tiles[i]) && !r.picked.includes(i));
					if (spare === undefined) break;
					shown = shown.filter((i) => i !== spare);
				}
				const { b, across, lines } = layout(), gap = y + layout().rows + lines + 2 <= bottom ? 1 : 0;
				// what has been written so far: letter by letter, as it will be read
				const made = r.picked.map((i) => task.tiles[i]);
				made.forEach((t, i) => paint(g, x + (i % across) * (b.w + 1) + 1, y + Math.floor(i / across) * b.h, single(t, d), d, size, () => s.accent));
				rule(g, s, x, y + b.h * lines, w);
				y += b.h * lines + 1 + gap;
				shown.forEach((i, n) => {
					const t = task.tiles[i], bx = x + (n % across) * (b.w + 1), by = y + Math.floor(n / across) * (b.h + gap);
					box(g, bx, by, t, d, size, r.picked.includes(i) ? s.rule : s.ink, r.picked.includes(i) ? null : () => r.picked.push(i));
					if (!r.picked.includes(i)) label(g, bx, by, `tile:${t}`);
				});
				foot([...(r.picked.length ? [{ label: 'Check', on: true, tap: () => check(spelling(r, task)) }, { label: 'Undo', tap: () => { r.picked.pop(); } }] : []), { label: "Don't know", tap: () => check('') }]);
				h.keys?.((key) => { if (key === 'Enter' && r.picked.length) check(spelling(r, task)); else if (key === 'Backspace' && r.picked.length) r.picked.pop(); else return false; return true; });
				return;
			}
			case 'type': {
				const short = g.rows < 26;
				if (short) y -= 1;
				heading('Read it, type it in Latin');
				shownWord(task.w, short ? 3 : 6);
				if (short) y -= 1;
				const live = h.typing(), text = tongue.typed(live ?? r.draft), p = pic(g);
				p.rect(x * CW, y * CH - 6, w * CW, 1); p.rect(x * CW, (y + 1) * CH + 5, w * CW, 1); p.rect(x * CW, y * CH - 6, 1, CH + 12); p.rect((x + w) * CW - 1, y * CH - 6, 1, CH + 12);
				p.ink(live !== null ? s.accent : s.rule);
				g.text(x + 1, y, text || (live !== null ? '' : 'Tap to type'), text ? s.ink : s.dim);
				if (live !== null) g.text(x + 1 + text.length, y, '_', s.accent);
				label(g, x, y, 'Type here');
				g.hit({ x, y: y - 1, w, h: 3 }, () => { if (h.typing() === null) type(); });
				y += 3;
				const each = Math.floor(w / tongue.letters.length);
				tongue.letters.forEach((c, i) => { k.tap(g, h, x + i * each, y, ` ${c} `, () => { if (h.typing() === null) { r.draft += c; type(); } else h.retype?.(h.typing()! + c); }); label(g, x + i * each, y, c); });
				y += 3;
				const end = k.tap(g, h, x, y, 'Check', () => { const v = h.typing() ?? r.draft; if (v.trim()) check(v); else type(); }, true);
				k.tap(g, h, end + 1, y, "Don't know", () => check(''));
				return;
			}
		}
	}

	function answered(g: Grid, h: Host, r: Sitting, x: number, y: number, w: number, bottom: number) {
		const task = r.tasks[r.at] as Exclude<L.Task, { kind: 'meet' }>, sc = r.script, ok = r.ok!;
		g.fill({ x: x - 1, y, w: w + 2, h: 1 }, ' ', 5, ok ? s.good : s.warn);
		const head = ok ? 'Right' : r.gave ? 'Not quite' : 'The answer';
		g.text(x, y, head, 5, ok ? s.good : s.warn);
		label(g, x, y, head);
		y += 2;
		if (task.kind === 'name' || task.kind === 'pick') {
			const show = (t: string, note: string) => {
				const st = single(t, sc.design), size = 6, c = cells(st, size);
				paint(g, x, y, st, sc.design, size, () => s.ink);
				g.text(x + c.w + 2, y, note, s.dim);
				const p = pic(g);
				big(p, (x + c.w + 2) * CW, (y + 1) * CH, t, 2);
				p.ink(s.ink);
				wrap(HINT[sc.design](t), w - c.w - 2).forEach((l, i) => g.text(x + c.w + 2, y + 3 + i, l, s.dim));
				y += Math.max(c.h, 3 + wrap(HINT[sc.design](t), w - c.w - 2).length) + 1;
			};
			show(task.t, ok ? '' : 'It is');
			if (!ok && r.gave && isLetter(r.gave, sc.design)) { rule(g, s, x, y - 1, w); y++; show(r.gave, 'You chose'); }
		} else {
			y = A.grand(g, lex, x, y, w, task.w, 2) + 1;
			y = write(g, x, y, w, bottom - 4, task.w, sc, [4, 3, 2, 1.5]) + 1;
			g.text(x, y, task.en.slice(0, w), s.ink);
			y += 2;
			if (!ok && r.gave) { g.text(x, y++, `You: ${task.kind === 'spell' ? r.picked.map((i) => (task as { tiles: string[] }).tiles[i]).join(' ') : r.gave}`.slice(0, w), s.dim); y++; }
			if (y < bottom - 2) A.meanings(g, s, lex, x, y, w, task.w, bottom - 1);
		}
		k.tap(g, h, x, bottom, 'Next', () => { if (Date.now() - r.shown >= PACE.settle) next(); }, true);
		h.keys?.((key) => { if (key !== 'Enter' && key !== ' ') return false; next(); return true; });
	}

	/** The drill in hand, on a page of its own. */
	function run(g: Grid, h: Host, frame: Open, library: () => void) {
		const r = sit!, { x, w } = frame(g, h), bottom = g.rows - 3;
		const leave = () => { if (h.typing() !== null) h.finish(false); sit = null; };
		corner(g, s, x, 1, () => { leave(); library(); }, { label: r.done ? '< Back' : '< Stop', tap: () => { leave(); h.redraw(); } });
		if (r.done) {
			g.text(x, 4, 'Done', s.accent);
			gauges(g, s, x, 5, w, [{ n: r.right, label: `of ${r.asked}`, ink: s.good }, { n: L.known(h.store, plan, r.script).length, label: 'letters met' }]);
			const end = k.tap(g, h, x, 10, 'Done', () => { sit = null; }, true);
			k.tap(g, h, end + 1, 10, 'Another', begin);
			h.keys?.((key) => { if (key !== 'Enter') return false; sit = null; return true; });
			return;
		}
		const count = `${r.at + 1}/${r.tasks.length}`;
		g.text(x + w - count.length, 1, count, s.dim);
		if (r.ok !== null) answered(g, h, r, x, 4, w, bottom);
		else question(g, h, r, x, 4, w, bottom);
	}

	// ---------------------------------------------------------------- the pages

	function drillTab(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const c = cfg(), have = L.known(h.store, plan, c), all = L.order(plan, c), today = keeper.today();
		const due = have.filter((t) => L.letter(h.store, c.design, t)![1] <= today).length;
		gauges(g, s, x, y, w, [{ n: have.length, label: 'met', ink: 11 }, { n: all.length, label: 'in all', ink: s.ink }, { n: due, label: 'due', ink: due ? s.accent : s.good }]);
		y += 4;
		const fresh = L.available(plan, c, keeper.memory()).filter((t) => !have.includes(t));
		y = k.row(g, h, { x, y, w, h: 2 }, [{ label: have.length ? 'Drill Harang' : 'Meet the first letters', on: true, tap: begin }]) + 1;
		const say = fresh.length ? `Next: ${fresh.slice(0, have.length ? 3 : 5).join(' ')}` : 'No new letters until the lessons bring new ones: review and reading.';
		for (const l of wrap(say, w)) g.text(x, y++, l, s.ink);
		y++;
		const d = DESIGNS.find((q) => q.id === c.design)!;
		g.text(x, y++, `${d.name}${c.design === 'bloko' && c.pairs ? ', pairs joined' : ''}`, s.accent);
		for (const l of wrap(d.idea, w)) g.text(x, y++, l, s.dim);
		y++;
		if (y + 6 < bottom) write(g, x, y, w, bottom, 'Saluton! Mi lernas Esperanton.', c, [3, 2, 1.5]);
	}

	function letters(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const c = cfg(), d = c.design, all = L.order(plan, c);
		const by = [...'pbfvmŭtdnlcszrĉĝŝĵjkgĥhaeiou'];
		const list = [...by.filter((t) => all.includes(t)), ...all.filter((t) => !by.includes(t)).sort()];
		const b = boxSize(d, 3), cw = b.w + 1, ch = b.h + 2, across = Math.max(1, Math.floor((w + 1) / cw));
		const rows = Math.max(1, Math.floor((bottom - y - 3) / ch)), per = rows * across;
		for (const l of wrap('Black: met. Pale: still to come. Tap one.', w)) g.text(x, y++, l, s.dim);
		const top = y;
		const [from, to] = k.pager(g, h, { x, y: top, w, h: bottom - top - 2 }, `harang letters ${d}`, Math.ceil(list.length / per), Math.max(1, bottom - top - 4));
		list.slice(from * per, Math.max(to, from + 1) * per).forEach((t, i) => {
			const bx = x + (i % across) * cw, by_ = top + Math.floor(i / across) * ch, met = !!L.letter(h.store, d, t);
			g.text(bx + 1, by_, t, t === picked ? s.accent : s.ink);
			box(g, bx, by_ + 1, t, d, 3, met ? s.ink : s.rule, () => { picked = t; }, t === picked);
			label(g, bx, by_ + 1, `letter:${t}`);
		});
		if (picked && list.includes(picked)) wrap(`${picked}: ${HINT[d](picked)}`, w).slice(0, 2).forEach((l, i) => g.text(x, bottom - 1 + i, l, s.ink));
	}

	/** The field a word is looked up in; returns the row under it. */
	function field(g: Grid, h: Host, x: number, y: number, w: number): number {
		const live = h.typing(), text = tongue.typed(live ?? word), p = pic(g);
		p.rect(x * CW, y * CH - 6, w * CW, 1); p.rect(x * CW, (y + 1) * CH + 5, w * CW, 1); p.rect(x * CW, y * CH - 6, 1, CH + 12); p.rect((x + w) * CW - 1, y * CH - 6, 1, CH + 12);
		p.ink(live !== null ? s.accent : s.rule);
		g.text(x + 1, y, text || (live !== null ? '' : 'Any Esperanto word'), text ? s.ink : s.dim);
		if (live !== null) g.text(x + 1 + text.length, y, '_', s.accent);
		label(g, x, y, 'Harang look up');
		g.hit({ x, y: y - 1, w, h: 3 }, () => { h.ask(live ?? '', (v) => { if (v !== null && v.trim()) word = wordsOf(tongue.typed(v.trim()).toLowerCase())[0] ?? word; }, true); });
		return y + 3;
	}
	/** The word shown: the one asked for, else one from the lessons. */
	const looked = () => word || (plan.words.find((q) => q.w === 'malsanulejo')?.w ?? plan.words[0].w);

	function explore(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const c = cfg();
		y = field(g, h, x, y, w);
		const sc: Script = { design: view || c.design, pairs: c.pairs };
		y = k.row(g, h, { x, y, w, h: 2 }, DESIGNS.map((d) => ({ label: d.name, on: d.id === sc.design, tap: () => { view = d.id; } }))) + 1;
		const wd = looked(), read = lex.read(wd), en = lex.gloss(wd);
		y = A.grand(g, lex, x, y, w, read.w, 2) + 1;
		if (en) g.text(x, y++, en.slice(0, w), s.ink);
		y++;
		const downward = DESIGNS.find((d) => d.id === sc.design)!.downward;
		const parts = partsOf(wd);
		const column = set(parts, sc, true), tallest = [3, 2.5, 2, 1.5, 1.2].find((q) => cells(column, q).h <= bottom - y - 3 && cells(column, q).w <= Math.floor(w / 3));
		if (!downward || !tallest) {
			// read across (Latin-rooted letters always; the others when a column will not fit): each part on a row of its own, then the whole
			parts.forEach((p, i) => {
				const st = set([p], sc), size = fit(st, w - 9, 6, [3, 2, 1.5]) ?? 1.5, c_ = cells(st, size);
				if (y + c_.h > bottom) return;
				g.text(x, y + Math.floor((c_.h - 1) / 2), p.m, p.ink);
				paint(g, x + 9, y, st, sc.design, size, () => p.ink);
				g.text(x + 9 + c_.w + 2, y + Math.floor((c_.h - 1) / 2), (read.pieces[i].en || '').slice(0, Math.max(0, w - c_.w - 11)), s.dim);
				y += c_.h + 1;
			});
			write(g, x, y + 1, w, bottom + 1, wd, sc, [3, 2, 1.5]);
			return;
		}
		// down the page, Latin beside each part; and across, as a lesson shows it
		const st = column, size = tallest;
		const c_ = cells(st, size);
		put(g, x, y, st, wd, sc, size);
		const at = x + Math.max(c_.w + 2, 8);
		let free = y;
		parts.forEach((p, i) => {
			const row = Math.max(free, y + Math.floor((st.spans[i][0] * size) / CH));
			if (row > bottom - 3) return;
			g.text(at, row, p.m, p.ink);
			const says = wrap(read.pieces[i].en || '', x + w - at - p.m.length - 1);
			says.slice(0, 2).forEach((l, n) => g.text(at + p.m.length + 1, row + n, l, s.dim));
			free = row + Math.max(1, Math.min(2, says.length));
		});
		write(g, x, Math.max(y + c_.h, free) + 1, w, bottom + 1, wd, sc, [3, 2, 1.5]);
	}

	function compare(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const c = cfg();
		y = field(g, h, x, y, w);
		const wd = looked();
		y = A.grand(g, lex, x, y, w, lex.read(wd).w, 2) + 1;
		const rows: [string, Script][] = [['Blocks', { design: 'bloko', pairs: false }], ['Blocks, pairs joined', { design: 'bloko', pairs: true }], ['Voĉo', { design: 'vocho', pairs: false }], ['Ŝtupoj', { design: 'stupoj', pairs: false }]];
		const room = Math.floor((bottom - y + 1) / rows.length) - 1;
		for (const [name, sc] of rows) {
			const st = setting(wd, sc), size = fit(st, w, room, [4, 3, 2.5, 2, 1.5]) ?? 1.2;
			if (y + 1 + cells(st, size).h > bottom + 1) break;
			const on = sc.design === c.design && (sc.design !== 'bloko' || sc.pairs === c.pairs);
			g.text(x, y, on ? `${name} (in use)` : name, on ? s.accent : s.dim);
			label(g, x, y, `use:${name}`);
			g.hit({ x, y, w, h: 1 + cells(st, size).h }, () => { change({ design: sc.design, pairs: sc.pairs }); h.redraw(); });
			paint(g, x, y + 1, st, sc.design, size, (i) => partsOf(wd)[i]?.ink ?? s.ink);
			y += cells(st, size).h + 2;
		}
	}

	function setup(g: Grid, h: Host, x: number, y: number, w: number, bottom: number) {
		const c = cfg(), tight = bottom - y < 16;
		/** A choice under its title; on a short wide page, beside it. */
		const row = (title: string, list: [string, Partial<L.Settings>, boolean][]) => {
			const beside = tight && w >= 50, at = beside ? x + 26 : x;
			g.text(x, y, title.slice(0, beside ? 25 : w), s.ink);
			if (!beside) y++;
			y = k.row(g, h, { x: at, y, w: x + w - at, h: 2 }, list.map(([l, q, on]) => ({ label: l, on, tap: () => change(q) }))) + (tight ? 0 : 1);
		};
		row('Harang in the lessons', [['Off', { on: false }, !c.on], ['On', { on: true }, c.on]]);
		row('Letters', DESIGNS.map((d) => [d.name, { design: d.id }, c.design === d.id]));
		if (c.design === 'bloko') row('Common pairs (st, pr, aj)', [['Apart', { pairs: false }, !c.pairs], ['Joined', { pairs: true }, c.pairs]]);
		row('A word to be understood', [['Both', { first: false }, !c.first], ['Harang first', { first: true }, c.first]]);
		for (const l of wrap(`Each design keeps its own count of letters met, so switching loses nothing. Your Esperanto progress is never changed by the Harang drill.`, w)) { if (y > bottom) break; g.text(x, y++, l, s.dim); }
	}

	/** The Harang pages, under the course's head. `back` leads to Today. */
	function page(g: Grid, h: Host, x: number, y: number, w: number, bottom: number, back: () => void) {
		const on = cfg().on;
		y = k.row(g, h, { x, y, w, h: 2 }, [{ label: '< Today', tap: () => { if (h.typing() !== null) h.finish(false); back(); } }, ...(on ? TABS : (['Setup'] as Tab[])).map((q) => ({ label: q, on: q === tab, tap: () => { if (h.typing() !== null) h.finish(false); tab = q; } }))]) + 1;
		if (!on) { setup(g, h, x, y, w, bottom); return; }
		if (tab === 'Learn') drillTab(g, h, x, y, w, bottom);
		else if (tab === 'Letters') letters(g, h, x, y, w, bottom);
		else if (tab === 'Explore') explore(g, h, x, y, w, bottom);
		else if (tab === 'Compare') compare(g, h, x, y, w, bottom);
		else setup(g, h, x, y, w, bottom);
	}

	return {
		...lesson,
		/** Called at the head of every drawing. */
		use(h: Host) { host = h; },
		page, run,
		drilling: () => !!sit,
		show(t: 'Learn' | 'Explore' | 'Setup', w = '') { tab = t; if (w) { word = w.toLowerCase(); view = ''; } },
		/** Leaving the course: a finished drill is put away. */
		leave() { if (sit?.done) sit = null; },
		/** For the screenshot script and the tests. */
		asking: () => { const q = sit && !sit.done ? sit.tasks[sit.at] : null; return q && { harang: true, kind: q.kind, task: q, shown: sit!.ok !== null, ok: sit!.ok, at: sit!.at, of: sit!.tasks.length }; }
	};
}
export type Harang = ReturnType<typeof harang>;
