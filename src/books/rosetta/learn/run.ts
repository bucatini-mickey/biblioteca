/**
 * run.ts - a sitting on the screen: one question at a time, an answer typed or put together, then what was right
 * and what was not, part by part. The same page serves the day's lesson, a drill and a unit's trial. A phone's
 * keyboard covers the lower half, so everything a typed answer needs stands in the upper rows.
 */
import type { Grid, Rect } from '../../../core/pterm.ts';
import { big, button, name as label, pic, rule, wrap, CW, CH, type Dialect } from '../../../core/widgets.ts';
import type { Host } from '../../../shell/book.ts';
import type { kit } from '../../../shell/kit.ts';
import { corner } from '../../../shell/kit.ts';
import { hush, say } from '../speak.ts';
import { MicError, record, SAYS, type Take } from '../mic.ts';
import * as A from './anatomy.ts';
import type { Harang } from '../harang/page.ts';
import { wordsOf } from './morph.ts';
import type { Mark } from './check.ts';
import { isAffix, isEnding, learnt, NO_DAY, tally, type Day, type Line, type Memory, type Plan } from './plan.ts';
import * as T from './task.ts';

export interface Keeper {
	memory(): Memory;
	/** Keep these parts' new memories (undefined: a part never met before, to be forgotten again). */
	keep(changed: Record<string, Memory[string] | undefined>): void;
	day(change: (d: Day) => Day): void;
	today(): string;
	sound(): boolean;
	/** So many paragraphs of this unit's explanation have been read. */
	told(unit: string, n: number): void;
}

export interface Run {
	title: string;
	tasks: T.Task[];
	maker: T.Maker;
	at: number;
	result: T.Result | null;
	/** Tiles taken, cuts made, halves chosen: whatever the question is answered with. */
	picked: number[];
	draft: string;
	/** A word tapped, to see how it is built. */
	look: string;
	/** A word asked in Harang alone has been shown in Latin too. */
	latin?: boolean;
	/** Parts looked up before answering: known only with help. */
	peeked: Set<string>;
	tally: Day;
	/** Parts lost in this sitting, and parts met. */
	lost: Set<string>; met: string[];
	since: number;
	/** When the last answer was marked: a tap that was meant for the question must not also turn the page. */
	shown: number;
	/** A finished trial has been counted. */
	counted?: boolean;
	before: Record<string, Memory[string] | undefined>;
	marked: { marks: Mark[]; ok: boolean; met: number } | null;
	done: boolean;
	/** A unit's trial: which unit, for what follows it. */
	trial?: number;
	voice: Voice;
}
/** The say-it-aloud card's own state. */
export interface Voice { state: 'idle' | 'asking' | 'on' | 'playing'; level: number; levels: number[]; take?: Take; model: number; trouble: string; stop?: () => void }
export const quiet = (): Voice => ({ state: 'idle', level: 0, levels: [], model: 0, trouble: '' });

export function begin(title: string, tasks: T.Task[], maker: T.Maker, trial?: number): Run {
	return { title, tasks, maker, at: 0, result: null, picked: [], draft: '', look: '', peeked: new Set(), tally: NO_DAY, lost: new Set(), met: [], since: Date.now(), shown: 0, before: {}, marked: null, done: !tasks.length, trial, voice: quiet() };
}

/** Milliseconds an answer stands before Next may be tapped (a double tap on Check would skip it). */
export const PACE = { settle: 350 };

const ASKS: Record<T.Kind, string> = {
	tell: 'How it works', meet: 'New', choose: 'Choose', build: 'Build the word', apart: 'Cut it into its parts', gap: 'Finish the word', word: 'Write the word', form: 'Put the verb right', table: 'Which table word?', write: 'Say it in Esperanto', read: 'What does it say?', hear: 'Write what you hear', say: 'Say it aloud'
};
const TYPED = (t: T.Task) => t.kind === 'word' || t.kind === 'hear' || (t.kind === 'gap' && !t.options) || (t.kind === 'form' && !t.options) || (t.kind === 'table' && t.typed) || ((t.kind === 'write' || t.kind === 'read') && !t.tiles);

/** What Harang adds to a lesson: nothing at all while it is off (../harang/page.ts). */
export type Lettering = Pick<Harang, 'strip' | 'part' | 'alone' | 'large'>;

export function runner(s: Dialect, k: ReturnType<typeof kit>, plan: Plan, keeper: Keeper, hg: Lettering) {
	const lex = plan.lex, t = lex.t;
	const speak = (text: string, slow = false) => void say(t.lang, text, slow);

	// ---------------------------------------------------------------- the flow of a sitting

	function type(r: Run, h: Host) {
		h.ask(r.draft, (v) => {
			if (v === null) return;
			r.draft = v;
			if (v.trim()) check(r, h, v);
		}, true);
	}

	function check(r: Run, h: Host, gave: string) {
		const task = r.tasks[r.at];
		if (r.result || !task) return;
		if (h.typing() !== null) { r.draft = h.typing()!; h.finish(false); }
		r.result = T.mark(plan, task, gave);
		r.shown = Date.now();
		r.look = '';
		// asked in Harang alone and lost: that may be the new letters, so no part of the word is counted against him
		const unread = task.kind === 'choose' && task.to === 'en' && !r.latin && !r.result.ok && hg.alone(task.word);
		const marks = unread ? [] : r.result.marks.filter((m) => plan.home.has(m.id)).map((m) => (m.ok && r.peeked.has(m.id) ? { ...m, ok: false } : m));
		settle(r, marks, r.result.ok);
		if (!r.result.ok) { const e = T.easier(r.maker, task); if (e) r.tasks.splice(Math.min(r.tasks.length, r.at + 4), 0, e); }
		if (keeper.sound() && task.kind !== 'say' && task.kind !== 'hear') speak(T.answerOf(task));
	}

	/** Keep what an answer showed. */
	function settle(r: Run, marks: Mark[], ok: boolean) {
		const m = keeper.memory(), change = learnt(m, marks, r.result!.how, keeper.today());
		r.before = Object.fromEntries(Object.keys(change).map((id) => [id, m[id]]));
		keeper.keep(change);
		r.tally = tally(r.tally, marks, ok);
		marks.filter((x) => !x.ok).forEach((x) => r.lost.add(x.id));
		const met = Object.keys(change).filter((id) => !m[id]);
		r.met.push(...met.filter((id) => !r.met.includes(id)));
		r.marked = { marks, ok, met: met.length };
		const secs = Math.min(90, (Date.now() - r.since) / 1000);
		r.since = Date.now();
		keeper.day((d) => ({ ...tally(d, marks, ok), met: d.met + met.length, secs: Math.round(d.secs + secs) }));
	}

	/** The checker was too strict: take its marks back and count the answer right. */
	function right(r: Run) {
		const task = r.tasks[r.at], was = r.marked!;
		keeper.keep(r.before);
		const undo = (d: Day): Day => { const b = tally(NO_DAY, was.marks, was.ok), sub = (a: [number, number], c: [number, number]): [number, number] => [Math.max(0, a[0] - c[0]), Math.max(0, a[1] - c[1])]; return { ...d, n: Math.max(0, d.n - 1), ok: Math.max(0, d.ok - b.ok), met: Math.max(0, d.met - was.met), root: sub(d.root, b.root), affix: sub(d.affix, b.affix), end: sub(d.end, b.end) }; };
		r.tally = undo(r.tally);
		keeper.day(undo);
		was.marks.forEach((x) => r.lost.delete(x.id));
		const next = r.tasks.findIndex((x, i) => i > r.at && x.again && x.ids === task.ids);
		if (next > 0) r.tasks.splice(next, 1);
		r.result = { ...r.result!, ok: true, close: false, notes: ['Counted right.'], marks: [] };
		settle(r, T.involved(plan, task).filter((id) => plan.home.has(id)).map((id) => ({ id, ok: true })), true);
	}

	function next(r: Run, h: Host) {
		hush();
		r.voice.stop?.();
		const read = r.tasks[r.at];
		if (read?.kind === 'tell') keeper.told(plan.stages[read.unit].unit.id, read.at + 1);
		r.at++;
		r.result = null;
		r.picked = [];
		r.draft = r.look = '';
		r.latin = false;
		r.peeked = new Set();
		r.marked = null;
		r.voice = quiet();
		r.since = Date.now();
		if (r.at >= r.tasks.length) { r.done = true; return; }
		enter(r, h);
	}

	/** What a question does as it opens: raises the keyboard, or is heard. (Called from the tap that opens it.) */
	function enter(r: Run, h: Host) {
		const task = r.tasks[r.at];
		if (!task) return;
		if (task.kind === 'hear') speak(task.text);
		else if (keeper.sound() && task.kind === 'meet' && task.words[0]) speak(task.words[0].w);
		else if (keeper.sound() && task.kind === 'say') void model(r, h, task.line.eo, false);
		if (TYPED(task)) type(r, h);
	}

	/** Leave out what needs listening or speaking for the rest of this sitting. */
	function noSound(r: Run, h: Host) {
		h.finish(false);
		r.tasks = r.tasks.filter((x, i) => i <= r.at || (x.kind !== 'hear' && x.kind !== 'say'));
		next(r, h);
	}

	// ---------------------------------------------------------------- parts of the page

	/** The line at the foot: the way on, and what goes with it. */
	function foot(g: Grid, h: Host, x: number, y: number, items: { label: string; on?: boolean; tap: () => void }[]) {
		let at = x;
		for (const it of items) at = k.tap(g, h, at, y, it.label, it.tap, it.on) + 1;
	}

	/** The field being typed in, the letters a keyboard lacks, and the buttons. Returns the row after them. */
	function field(g: Grid, h: Host, r: Run, x: number, y: number, w: number, opts: { hats: boolean; hint?: string; more?: { label: string; tap: () => void }[] }): number {
		const live = h.typing(), text = opts.hats ? t.typed(live ?? r.draft) : live ?? r.draft;
		const lines = text ? wrap(text, w - 3) : [''], tall = Math.max(1, lines.length);
		const p = pic(g);
		p.rect(x * CW, y * CH - 6, w * CW, 1); p.rect(x * CW, (y + tall) * CH + 5, w * CW, 1);
		p.rect(x * CW, y * CH - 6, 1, tall * CH + 12); p.rect((x + w) * CW - 1, y * CH - 6, 1, tall * CH + 12);
		p.ink(live !== null ? s.accent : s.rule);
		lines.forEach((l, i) => g.text(x + 1, y + i, l, s.ink));
		if (live !== null) g.text(x + 1 + (lines.at(-1) ?? '').length + (/\s$/.test(text) && text.trim() ? 1 : 0), y + tall - 1, '_', s.accent);
		else if (!text) g.text(x + 1, y, opts.hint ?? 'Tap to type', s.dim);
		label(g, x, y, 'Type here');
		g.hit({ x, y: y - 1, w, h: tall + 2 }, () => { if (h.typing() === null) type(r, h); });
		let row = y + tall + 1;
		if (opts.hats) {
			const each = Math.floor(w / t.letters.length);
			t.letters.forEach((c, i) => {
				const bx = x + i * each;
				key(g, bx, row, each - 1, c);
				g.hit({ x: bx, y: row, w: each, h: 2 }, () => { if (h.typing() === null) { r.draft += c; type(r, h); } else h.retype?.(h.typing()! + c); });
			});
			row += 3;
		}
		foot(g, h, x, row, [
			{ label: 'Check', on: true, tap: () => { const v = h.typing() ?? r.draft; if (v.trim()) check(r, h, v); else if (h.typing() === null) type(r, h); } },
			{ label: "Don't know", tap: () => check(r, h, '') },
			...(opts.more ?? [])
		]);
		return row + 2;
	}

	/** A key two rows tall, so a letter keeps its hat clear of the edge. */
	function key(g: Grid, x: number, y: number, w: number, c: string) {
		const p = pic(g), px = x * CW + 1, py = y * CH, pw = w * CW - 2, ph = 2 * CH - 6;
		p.rect(px + 2, py, pw - 4, 1); p.rect(px + 2, py + ph - 1, pw - 4, 1); p.rect(px, py + 2, 1, ph - 4); p.rect(px + pw - 1, py + 2, 1, ph - 4); p.dot(px + 1, py + 1); p.dot(px + pw - 2, py + 1); p.dot(px + 1, py + ph - 2); p.dot(px + pw - 2, py + ph - 2);
		big(p, px + Math.floor((pw - CW) / 2), py + 5, c, 1);
		p.ink(s.ink);
		label(g, x, y, c);
	}

	/** On a phone what is tapped stands low, by the thumb; on a wide page it follows on. */
	const low = (g: Grid, y: number, rows: number, bottom: number) => (g.rows > 40 && g.cols >= 60 ? y : Math.max(y, bottom - 1 - rows));
	const tileRows = (texts: string[], w: number) => { let at = 0, rows = 2; for (const t_ of texts) { const n = t_.length + 2; if (at + n > w) { at = 0; rows += 2; } at += n + 1; } return rows; };

	/** Tiles to tap, in rows; those taken are left as gaps. Returns the row after them. */
	function tiles(g: Grid, h: Host, r: Run, x: number, y: number, w: number, texts: string[], ink?: (i: number) => number): number {
		let at = x, row = y;
		texts.forEach((text, i) => {
			const n = text.length + 2;
			if (at + n > x + w) { at = x; row += 2; }
			if (r.picked.includes(i)) { for (let c = 0; c < n; c++) g.text(at + c, row, '.', s.rule); }
			else {
				button(g, s, at, row, text);
				if (ink) g.tint({ x: at + 1, y: row, w: text.length, h: 1 }, ink(i), null);
				g.hit({ x: at, y: row, w: n, h: 2 }, () => { r.picked.push(i); });
			}
			at += n + 1;
		});
		return row + 2;
	}

	/** Small notes on the form wanted: plural, object. */
	function tags(g: Grid, x: number, y: number, list: string[]) {
		let at = x;
		for (const l of list) { g.fill({ x: at, y, w: l.length + 2, h: 1 }, ' ', s.ink, 4); g.text(at + 1, y, l, 12, 4); at += l.length + 3; }
	}

	/** English to be put across, as large as fits. */
	function prompt(g: Grid, x: number, y: number, w: number, text: string): number {
		const twice = wrap(text, Math.floor(w / 2));
		if (twice.length <= 2 && twice.every((l) => l.length * 2 <= w)) { twice.forEach((l, i) => { const p = pic(g); big(p, x * CW, (y + i * 2) * CH, l, 2); p.ink(s.ink); label(g, x, y + i * 2, l); }); return y + twice.length * 2; }
		const lines = wrap(text, w);
		lines.forEach((l, i) => g.text(x, y + i, l, s.ink));
		return y + lines.length;
	}

	const cutWord = (task: Extract<T.Task, { kind: 'apart' }>, r: Run) => [...r.picked].sort((a, b) => a - b).join(',');

	/** What has been put together so far, and whether that is an answer yet. */
	function made(task: T.Task, r: Run): string {
		if (task.kind === 'build') return r.picked.map((i) => task.tiles[i].t).join('');
		if ((task.kind === 'write' || task.kind === 'read') && task.tiles) return r.picked.map((i) => task.tiles![i]).join(' ');
		if (task.kind === 'table') return (t.grid.starts[r.picked[0]]?.m ?? '') + (t.grid.ends[r.picked[1]]?.m ?? '');
		if (task.kind === 'apart') return cutWord(task, r);
		return '';
	}

	// ---------------------------------------------------------------- the questions

	function ask(g: Grid, h: Host, r: Run, task: T.Task, x: number, y: number, w: number, bottom: number) {
		const checkButton = (row: number, on = true, back = true) => foot(g, h, x, low(g, row, 0, bottom + 1), [
			...(on ? [{ label: 'Check', on: true, tap: () => check(r, h, made(task, r)) }] : []),
			...(back && r.picked.length ? [{ label: 'Undo', tap: () => { r.picked.pop(); } }] : []),
			{ label: "Don't know", tap: () => check(r, h, '') }
		]);
		const keys = (fn: (key: string) => boolean) => h.keys?.(fn);
		const options = (from: number, list: string[]) => {
			const gap = g.rows > 34 ? 1 : 0;
			let row = low(g, from, list.reduce((a, o) => a + Math.max(2, wrap(o, w - 5).length + 1) + gap, 0), bottom);
			list.forEach((o, i) => {
				const lines = wrap(o, w - 5), tall = Math.max(2, lines.length + 1);
				g.text(x, row, `${i + 1}`, s.dim);
				if (lines.length < 2) button(g, s, x + 2, row, o.padEnd(w - 4));
				else { const p = pic(g); p.rect((x + 2) * CW + 2, row * CH - 3, (w - 2) * CW - 4, 1); p.rect((x + 2) * CW + 2, (row + lines.length) * CH + 2, (w - 2) * CW - 4, 1); p.ink(s.rule); lines.forEach((l, j) => g.text(x + 3, row + j, l, s.ink)); }
				label(g, x + 2, row, o);
				g.hit({ x, y: row, w, h: tall }, () => { check(r, h, o); h.redraw(); });
				row += tall + gap;
			});
			keys((key) => { const n = Number(key) - 1; if (list[n] === undefined) return false; check(r, h, list[n]); return true; });
			foot(g, h, x, low(g, row + 1, 0, bottom + 1), [{ label: "Don't know", tap: () => check(r, h, '') }]);
		};
		const enterKey = (more?: (key: string) => boolean) => keys((key) => { if (key === 'Enter' && made(task, r)) { check(r, h, made(task, r)); return true; } if (key === 'Backspace' && r.picked.length) { r.picked.pop(); return true; } return more?.(key) ?? false; });

		switch (task.kind) {
			case 'tell': {
				for (const l of wrap(task.title, w)) g.text(x, y++, l, s.accent);
				y++;
				for (const l of wrap(task.text, w)) g.text(x, y++, l, s.ink);
				foot(g, h, x, bottom, [{ label: 'Next', on: true, tap: () => next(r, h) }]);
				keys((key) => { if (key !== 'Enter' && key !== ' ') return false; next(r, h); return true; });
				return;
			}
			case 'meet': {
				const id = task.id, sort = id.startsWith('t:') ? 'half of a table word' : id[0] === 'p' ? 'prefix' : id[0] === 's' ? 'suffix' : id[0] === 'e' ? 'ending' : t.small[id.slice(2)] || t.pronouns[id.slice(2)] ? 'word' : 'root';
				g.text(x, y, `A new ${sort}`, s.dim);
				y += 2;
				const w0 = lex.written(id), kk = A.size(w0.length, w, 4), art = pic(g);
				big(art, x * CW, y * CH, w0, kk);
				art.ink(A.inkOf(id));
				label(g, x, y, w0);
				g.hit({ x, y, w: w0.length * kk, h: kk }, () => speak(task.words[0]?.w ?? id.slice(2).replace(/-/g, '')));
				y += kk + 1;
				const under = hg.part(g, x, y, w, y + 5, id, w0);
				if (under > y) y = under + 1;
				for (const l of wrap(lex.says(id), Math.floor(w / 2)).slice(0, 2)) { const p = pic(g); big(p, x * CW, y * CH, l, 2); p.ink(s.ink); label(g, x, y, l); y += 2; }
				const more = lex.note(id) || (id[0] === 'e' ? t.says[id.slice(2)]?.line : '');
				if (more) { y++; for (const l of wrap(more, w).slice(0, 4)) g.text(x, y++, l, s.dim); }
				y++;
				if (task.words.length || task.lines.length) { rule(g, s, x, y, w); y += 1; }
				for (const ex of task.words) {
					if (y + 3 > bottom) break;
					if (ex.w === id.slice(2)) continue;
					const n = A.parted(g, x, y, ex.w, lex.read(ex.w).pieces);
					g.hit({ x, y, w: w, h: 2 }, () => speak(ex.w));
					if (n + 2 + ex.en.length > x + w) g.text(x + 1, ++y, ex.en.slice(0, w - 1), s.ink);
					else g.text(n + 2, y, ex.en, s.ink);
					y = A.meanings(g, s, lex, x + 1, y + 1, w - 1, ex.w, bottom) + 1;
				}
				for (const l of task.lines) {
					const rows = wrap(l.eo, w).length + wrap(l.en, w).length;
					if (y + rows + 1 > bottom) break;
					const from = y;
					y = A.sentence(g, lex, x, y, w, l.eo);
					for (const q of wrap(l.en, w)) g.text(x, y++, q, s.dim);
					g.hit({ x, y: from, w, h: rows }, () => speak(l.eo));
					y++;
				}
				foot(g, h, x, bottom, [{ label: 'Next', on: true, tap: () => next(r, h) }, { label: 'Hear', tap: () => speak(task.words[0]?.w ?? id.slice(2)) }]);
				keys((key) => { if (key !== 'Enter' && key !== ' ') return false; next(r, h); return true; });
				return;
			}
			case 'choose': {
				if (task.to === 'en' && !r.latin && hg.alone(task.word)) {
					const from = y + 1;
					y = hg.large(g, x, from, w, from + 9, task.word);
					g.hit({ x, y: from, w, h: y - from }, () => speak(task.word));
					k.tap(g, h, x, y, 'Show Latin', () => { r.latin = true; });
					y += 1;
				} else if (task.to === 'en') { y = A.grand(g, lex, x, y + 1, w, task.word, 3); g.hit({ x, y: y - 3, w, h: 3 }, () => speak(task.word)); y = hg.strip(g, x, y, w, y + 6, task.word); }
				else y = prompt(g, x, y + 1, w, task.ask);
				options(y + 2, task.options);
				return;
			}
			case 'build': {
				y = prompt(g, x, y + 1, w, task.en);
				tags(g, x, y, task.tags);
				y += task.tags.length ? 2 : 1;
				const so = r.picked.map((i) => task.tiles[i]);
				if (so.length) {
					const word = so.map((p) => p.t).join(''), kk = A.size(word.length, w, 2);
					A.parted(g, x, y, word, so.map((p) => ({ m: p.t, id: p.id ?? 'r:', k: 'root', en: '', sure: true })), kk);
				}
				rule(g, s, x, y + 2, w);
				y = tiles(g, h, r, x, low(g, y + 4, tileRows(task.tiles.map((p) => p.t), w), bottom), w, task.tiles.map((p) => p.t), (i) => A.inkOf(task.tiles[i].id ?? 'r:'));
				checkButton(y + 1, r.picked.length > 0);
				enterKey();
				return;
			}
			case 'apart': {
				g.text(x, y, 'Tap where the parts meet.', s.dim);
				y += 3;
				const word = task.word, kk = A.size(word.length, w, 3), x0 = x + Math.floor((w - word.length * kk) / 2), art = pic(g), cuts = pic(g);
				big(art, x0 * CW, y * CH, word, kk);
				art.ink(s.ink);
				label(g, x0, y, word);
				for (const c of r.picked) cuts.rect((x0 + c * kk) * CW - 1, y * CH - 8, 2, kk * CH + 16);
				cuts.ink(s.accent);
				g.hit({ x, y: y - 1, w, h: kk + 2 }, (cx) => { const c = Math.round((cx + 0.5 - x0) / kk); if (c < 1 || c >= word.length) return; const i = r.picked.indexOf(c); if (i < 0) r.picked.push(c); else r.picked.splice(i, 1); });
				y += kk + 2;
				g.text(x + Math.floor((w - Math.min(w, task.en.length)) / 2), y, task.en.slice(0, w), s.dim);
				g.text(x, y + 2, `${r.picked.length + 1} part${r.picked.length ? 's' : ''} so far`, s.dim);
				checkButton(y + 4);
				enterKey();
				return;
			}
			case 'gap': {
				const hole = task.stem + '_'.repeat(3);
				let i = -1;
				const text = task.line.eo.replace(/[\p{L}'’-]+/gu, (v) => (++i === task.at ? hole : v));
				y++;
				for (const l of wrap(text, w)) {
					g.text(x, y, l, s.ink);
					const at = l.indexOf(hole);
					if (at >= 0) { g.text(x + at, y, task.stem, 11); g.text(x + at + task.stem.length, y, '___', s.accent); }
					y++;
				}
				y++;
				for (const l of wrap(task.line.en, w)) g.text(x, y++, l, s.dim);
				y++;
				if (task.options) {
					const row = low(g, y + 1, 2, bottom);
					let at = x;
					for (const o of task.options) at = k.tap(g, h, at, row, `-${o}`, () => check(r, h, o)) + 2;
					keys((key) => { const o = task.options![Number(key) - 1]; if (o === undefined) return false; check(r, h, o); return true; });
					foot(g, h, x, low(g, row + 3, 0, bottom + 1), [{ label: "Don't know", tap: () => check(r, h, '') }]);
				} else field(g, h, r, x, y + 1, w, { hats: false, hint: `${task.stem}...` });
				return;
			}
			case 'word': {
				y = prompt(g, x, y, w, task.en);
				tags(g, x, y, task.tags);
				field(g, h, r, x, y + (task.tags.length ? 2 : 1), w, { hats: true });
				return;
			}
			case 'form': {
				y = prompt(g, x, y, w, task.en);
				tags(g, x, y, [...(task.who ? [task.who.en] : []), task.cue]);
				y += 2;
				if (task.options) {
					g.text(x, y, task.who ? `${task.who.w} ...` : '...', s.accent);
					options(y + 2, task.options);
				} else field(g, h, r, x, y + 1, w, { hats: true, hint: task.who ? `${task.who.w} ...` : 'Tap to type' });
				return;
			}
			case 'table': {
				y = prompt(g, x, y, w, task.en);
				if (task.typed) { field(g, h, r, x, y + 1, w, { hats: true }); return; }
				y++;
				const [a, b] = r.picked, word = pic(g);
				big(word, x * CW, y * CH, `${t.grid.starts[a]?.m ?? '__'}${t.grid.ends[b]?.m ?? '__'}`, 2);
				word.ink(s.accent);
				y += 3;
				const across = w >= 48 ? 3 : 2, step = y + 19 <= bottom ? 2 : 1;
				const group = (title: string, list: { m: string; en: string }[], n: 0 | 1) => {
					g.text(x, y++, title, s.dim);
					const cw = Math.floor(w / across);
					list.forEach((p, i) => {
						const bx = x + (i % across) * cw, by = y + Math.floor(i / across) * step, on = r.picked[n] === i;
						const m = n ? `-${p.m}` : `${p.m}-`;
						if (on) g.fill({ x: bx, y: by, w: cw - 1, h: 1 }, ' ', s.ink, 4);
						g.text(bx, by, m, n ? 12 : 11);
						g.text(bx + m.length + 1, by, (p.en.length > cw - m.length - 2 ? p.en.split(',')[0] : p.en).slice(0, cw - m.length - 2), s.dim);
						label(g, bx, by, m);
						g.hit({ x: bx, y: by, w: cw, h: step }, () => { r.picked[n] = i; });
					});
					y += Math.ceil(list.length / across) * step + 1;
				};
				group('It begins', t.grid.starts, 0);
				group('and ends', t.grid.ends, 1);
				checkButton(y, a !== undefined && b !== undefined, false);
				enterKey();
				return;
			}
			case 'write': {
				y = prompt(g, x, y, w, task.line.en);
				if (!task.tiles) { field(g, h, r, x, y + 1, w, { hats: true }); return; }
				answerLine(g, r, task.tiles, x, y + 1, w);
				y = tiles(g, h, r, x, low(g, y + 5, tileRows(task.tiles, w), bottom), w, task.tiles);
				checkButton(y + 1, r.picked.length > 0);
				enterKey();
				return;
			}
			case 'read': {
				y = A.sentence(g, lex, x, y + 1, w, task.line.eo, (v) => { r.look = r.look === v ? '' : v; if (r.look) for (const p of lex.read(v).pieces) if (p.k !== 'end') r.peeked.add(p.id); }, r.look);
				// (above the tiles, or clear of the keyboard)
				const under = hg.strip(g, x, y + 1, w, task.tiles ? bottom - tileRows(task.tiles, w) - 10 : 15, task.line.eo);
				if (under > y + 1) y = under;
				if (r.look) y = A.meanings(g, s, lex, x + 1, y + 1, w - 1, r.look);
				else if (y < 10) g.text(x, y + 1, 'Tap a word you need help with.', s.dim);
				y = Math.max(y + 1, 10);
				if (!task.tiles) { field(g, h, r, x, y + 1, w, { hats: false }); return; }
				answerLine(g, r, task.tiles, x, y, w);
				y = tiles(g, h, r, x, low(g, y + 4, tileRows(task.tiles, w), bottom), w, task.tiles);
				checkButton(y + 1, r.picked.length > 0);
				enterKey();
				return;
			}
			case 'hear': {
				foot(g, h, x, y + 1, [{ label: ' Hear ', on: true, tap: () => speak(task.text) }, { label: 'Slowly', tap: () => speak(task.text, true) }, { label: "Can't now", tap: () => noSound(r, h) }]);
				field(g, h, r, x, y + 5, w, { hats: true });
				return;
			}
			case 'say': {
				aloud(g, h, r.voice, task.line, x, y, w, bottom - 3, () => h.redraw());
				foot(g, h, x, bottom, [{ label: 'Said it', on: true, tap: () => { check(r, h, 'yes'); next(r, h); } }, { label: 'Skip', tap: () => next(r, h) }]);
				keys((key) => { if (key !== 'Enter') return false; check(r, h, 'yes'); next(r, h); return true; });
				return;
			}
		}
	}

	/** The words taken so far, on two ruled lines. */
	function answerLine(g: Grid, r: Run, texts: string[], x: number, y: number, w: number) {
		const lines = wrap(r.picked.map((i) => texts[i]).join(' '), w);
		for (let i = 0; i < Math.max(2, lines.length); i++) { g.text(x, y + i, lines[i] ?? '', s.ink); if (!lines[i]) rule(g, s, x, y + i, w); }
	}

	// ---------------------------------------------------------------- saying it

	async function model(r: { voice: Voice }, h: Host, text: string, slow: boolean) {
		const v = r.voice;
		v.state = 'playing';
		h.redraw();
		const secs = await say(t.lang, text, slow);
		if (!slow && secs) v.model = secs;
		if (v.state === 'playing') v.state = 'idle';
		h.redraw();
	}

	async function take(v: Voice, h: Host) {
		hush();
		v.trouble = '';
		v.state = 'asking';
		v.levels = [];
		h.redraw();
		try {
			const rec = await record((n) => { v.level = n; v.levels.push(n); h.redraw(); });
			v.state = 'on';
			let over = false;
			const end = async () => {
				if (over) return;
				over = true;
				clearTimeout(most);
				try { v.take = await rec.stop(); } catch (e) { v.trouble = e instanceof MicError ? SAYS[e.why] : SAYS.failed; }
				v.state = 'idle';
				v.stop = undefined;
				h.redraw();
			};
			// (left running, a take ends by itself)
			const most = setTimeout(() => void end(), 15000);
			v.stop = () => void end();
		} catch (e) { v.state = 'idle'; v.trouble = e instanceof MicError ? SAYS[e.why] : SAYS.failed; }
		h.redraw();
	}

	/** A line to say: its beat, the model, a take of one's own, and the two one after the other. */
	function aloud(g: Grid, h: Host, v: Voice, line: Line, x: number, y: number, w: number, bottom: number, _done: () => void) {
		y = A.sentence(g, lex, x, y + 1, w, line.eo);
		y = hg.strip(g, x, y, w, bottom - 14, line.eo);
		for (const l of wrap(line.en, w)) g.text(x, y++, l, s.dim);
		y++;
		// the beat: every syllable, the stressed one in capitals and in the accent
		let at = x;
		for (const word of wordsOf(line.eo)) {
			const { parts, stress } = t.syllables(word), n = parts.join('-').length;
			if (at + n > x + w) { at = x; y++; }
			parts.forEach((p, i) => { const loud = i === stress && parts.length > 1; at = g.text(at, y, loud ? p.toUpperCase() : p.toLowerCase(), loud ? s.accent : s.ink); if (i < parts.length - 1) at = g.text(at, y, '-', s.rule); });
			at++;
		}
		y += 2;
		foot(g, h, x, y, [{ label: 'Hear', on: !v.take, tap: () => void model({ voice: v }, h, line.eo, false) }, { label: 'Slowly', tap: () => void model({ voice: v }, h, line.eo, true) }]);
		y += 2;
		if (v.state === 'on') foot(g, h, x, y, [{ label: 'Stop', on: true, tap: () => v.stop?.() }]);
		else foot(g, h, x, y, [{ label: v.take ? 'Record again' : 'Record yourself', tap: () => void take(v, h) }]);
		y += 2;
		if (v.take && v.state !== 'on') {
			foot(g, h, x, y, [{ label: 'Mine', tap: () => void v.take!.play() }, { label: 'Model, then mine', on: true, tap: () => { void model({ voice: v }, h, line.eo, false).then(() => v.take?.play()); } }]);
			y += 2;
		}
		if (v.state === 'asking') g.text(x, y, 'Waiting for the microphone...', s.dim);
		else if (v.trouble) for (const l of wrap(v.trouble, w)) { if (y > bottom) break; g.text(x, y++, l, s.warn); }
		else if (v.state === 'on') { wave(g, x, y, w, v.levels.slice(-w * 2), s.accent); }
		else if (v.take && y + 3 <= bottom) {
			wave(g, x, y, w, v.take.shape, 11);
			const long = v.model ? v.take.secs / v.model : 0, secs = (n: number) => `${n.toFixed(1)}s`;
			const says = !long ? `Yours: ${secs(v.take.secs)}` : `Yours ${secs(v.take.secs)}, the model ${secs(v.model)}: ${long > 1.35 ? 'slower' : long < 0.75 ? 'faster' : 'much the same pace'}`;
			wrap(says, w).forEach((l, i) => { if (y + 3 + i <= bottom) g.text(x, y + 3 + i, l, s.dim); });
		}
	}

	/** Loudness as bars about a middle line, three rows tall. */
	function wave(g: Grid, x: number, y: number, w: number, levels: number[], ink: number) {
		const p = pic(g), n = Math.min(levels.length, Math.floor((w * CW) / 3)), step = Math.max(3, Math.floor((w * CW) / Math.max(n, 1)));
		for (let i = 0; i < n; i++) { const tall = Math.max(1, Math.round(levels[i] * 22)); p.rect(x * CW + i * Math.min(step, 4), y * CH + 24 - tall, 2, tall * 2); }
		p.ink(ink);
	}

	// ---------------------------------------------------------------- what came of it

	function told(g: Grid, h: Host, r: Run, task: T.Task, x: number, y: number, w: number, bottom: number) {
		const res = r.result!, right_ = res.ok, words = task.kind === 'apart' || task.kind === 'choose' ? '' : res.gave.trim();
		const ink = right_ ? s.good : s.warn;
		g.fill({ x: x - 1, y, w: w + 2, h: 1 }, ' ', 5, ink);
		const head = right_ ? (res.close ? 'Right, but for a slip' : 'Right') : res.gave ? 'Not quite' : 'The answer';
		g.text(x, y, head, 5, ink);
		label(g, x, y, head);
		y += 2;
		// the heart of it: which part was wrong
		if (!right_ && res.gave && res.marks.length) {
			const groups: [string, Mark[], number][] = [['Root', res.marks.filter((m) => !isEnding(m.id) && !isAffix(m.id)), 11], ['Affix', res.marks.filter((m) => isAffix(m.id)), 14], ['Ending', res.marks.filter((m) => isEnding(m.id)), 12]];
			let at = x;
			// (nothing wrong in any part: a word too many, or out of its place)
			if (res.marks.every((m) => m.ok)) g.text(at, y, 'Every part right, but:', s.good);
			else for (const [name, list, col] of groups) {
				if (!list.length) continue;
				const bad = list.filter((m) => !m.ok).length;
				g.text(at, y, name, col);
				at = g.text(at + name.length + 1, y, bad ? 'wrong' : 'right', bad ? s.warn : s.good) + 2;
			}
			y += 2;
		}
		if (words && !(right_ && !res.close && task.kind !== 'read' && !res.notes.length)) {
			const gave = task.kind === 'read' ? words : t.typed(words);
			wrap(`You: ${gave}`, w).slice(0, 3).forEach((l) => g.text(x, y++, l, s.dim));
		}
		// the answer, every word shown built
		const eo = task.kind === 'write' && res.best ? res.best : T.answerOf(task), single = !eo.includes(' ');
		if (single) { y = A.grand(g, lex, x, y + (words ? 1 : 0), w, eo, 2) + 1; }
		else y = A.sentence(g, lex, x, y, w, eo, (v) => { r.look = r.look === v ? '' : v; speak(v); }, r.look);
		y = hg.strip(g, x, y, w, Math.min(y + 8, bottom - 9), eo);
		const en = task.kind === 'read' ? res.best : task.kind === 'write' || task.kind === 'gap' ? task.line.en : task.kind === 'form' ? `${task.who ? `${task.who.en}, ` : ''}${task.cue}: ${task.en}` : 'en' in task ? task.en : task.kind === 'choose' ? (task.to === 'en' ? task.right : task.ask) : lex.gloss(eo);
		const tag = 'tags' in task && task.tags.length ? ` (${task.tags.join(', ')})` : '';
		for (const l of wrap(en + tag, w).slice(0, 3)) g.text(x, y++, l, s.ink);
		y++;
		for (const n of res.notes.slice(0, 4)) for (const l of wrap(n, w)) { if (y < bottom - 4) g.text(x, y++, l, right_ ? s.dim : s.ink); }
		if (res.notes.length) y++;
		if (r.look && !single) { A.parted(g, x, y, r.look, lex.read(r.look).pieces); y = A.meanings(g, s, lex, x + 1, y + 1, w - 1, r.look, bottom - 1) + 1; }
		else {
			const whole = single && lex.read(eo).pieces.length === 1;
			if (y < bottom - 2 && !whole) { rule(g, s, x, y, w); y++; }
			if (whole) { /* nothing to take apart */ }
			else if (single) y = A.meanings(g, s, lex, x, y, w, eo, bottom - 1);
			else y = A.table(g, s, lex, x, y, w, eo, bottom - 1);
		}
		const lenient = !right_ && !!res.gave && (task.kind === 'read' || task.kind === 'word' || task.kind === 'write' || task.kind === 'form');
		foot(g, h, x, bottom, [{ label: 'Next', on: true, tap: () => { if (Date.now() - r.shown >= PACE.settle) next(r, h); } }, { label: 'Hear', tap: () => speak(eo) }, ...(lenient ? [{ label: 'I was right', tap: () => right(r) }] : [])]);
		h.keys?.((key) => { if (key === 'Enter' || key === ' ') next(r, h); else if (key === 'h') speak(eo); else return false; return true; });
	}

	// ---------------------------------------------------------------- the page

	/** `out` leaves the sitting; `more` begins another. */
	function draw(g: Grid, h: Host, r: Run, box: Rect, library: () => void, out: () => void, finish: (g: Grid, x: number, y: number, w: number, bottom: number) => void) {
		const { x, w } = box, bottom = g.rows - 3;
		const leave = (go: () => void) => () => { hush(); r.voice.stop?.(); if (h.typing() !== null) h.finish(false); go(); };
		corner(g, s, x, 1, leave(library), { label: r.done ? '< Back' : '< Stop', tap: leave(out) });
		if (r.done) { finish(g, x, 4, w, bottom); return; }
		const task = r.tasks[r.at], count = `${r.at + 1}/${r.tasks.length}`;
		g.text(x + w - count.length, 1, count, s.dim);
		const track = pic(g), fill = pic(g), full = Math.round((r.at / r.tasks.length) * w * CW);
		for (let i = 0; i < w * CW; i++) (i < full ? fill : track).rect(x * CW + i, 2 * CH + 10, 1, 3);
		track.ink(s.rule);
		fill.ink(s.accent);
		if (r.result) { told(g, h, r, task, x, 4, w, bottom); return; }
		if (task.kind !== 'meet') g.text(x, 4, task.kind === 'choose' ? (task.to === 'en' ? 'What does it mean?' : 'Which word is it?') : task.again ? `${ASKS[task.kind]}: again` : ASKS[task.kind], s.dim);
		ask(g, h, r, task, x, task.kind === 'meet' ? 4 : 6, w, bottom);
	}

	return { draw, enter, aloud, next, check };
}
