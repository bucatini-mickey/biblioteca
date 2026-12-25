/**
 * learn.ts - learning Harang beside Esperanto. Letters come in the order the course brings the parts of words that
 * use them, a few at a sitting, and are then read both ways: Harang to Latin and Latin to Harang.
 *
 * Its records are its own, `eo:harang:...` in the rosetta collection; the course's memories (`eo:r:`, `eo:p:` and
 * the rest) and its days are read here and never written.
 */
import type { Store } from '../../../store/store.ts';
import { later } from '../learn/fsrs.ts';
import { bare } from '../learn/morph.ts';
import type { Memory, Plan, Word } from '../learn/plan.ts';
import { DESIGNS, isLetter, tokens, type Design, type Script } from './script.ts';

const COL = 'rosetta', AT = 'eo:harang:';

export interface Settings extends Script {
	/** off unless turned on */
	on: boolean;
	/** In lessons, a word to be understood is shown in Harang alone once its letters are known; a tap shows the Latin. */
	first: boolean;
}
const PLAIN: Settings = { on: false, design: 'bloko', pairs: false, first: false };
export function settings(store: Store): Settings {
	const s = { ...PLAIN, ...store.get<Partial<Settings>>(COL, `${AT}set`) };
	// (a design a later build may add or drop must not leave the page with nothing to draw)
	return DESIGNS.some((d) => d.id === s.design) ? s : { ...s, design: PLAIN.design };
}
export const setSettings = (store: Store, change: Partial<Settings>) => store.put(COL, `${AT}set`, { ...settings(store), ...change });

/** How well a letter is known: level 0 to 5, the day it is next due, times right and wrong. */
export type Letter = [number, string, number, number];
const GAPS = [0, 1, 2, 4, 8, 16];
const key = (design: Design, t: string) => `${AT}l:${design}:${t}`;
export const letter = (store: Store, design: Design, t: string) => store.get<Letter>(COL, key(design, t));
export function meet(store: Store, design: Design, t: string, today: string) {
	if (!letter(store, design, t)) store.put(COL, key(design, t), [0, today, 0, 0] satisfies Letter);
}
/** One answer about one letter. Right moves it up only when it was due, so a single sitting cannot make it firm. */
export function mark(store: Store, design: Design, t: string, ok: boolean, today: string) {
	const [level, due, right, wrong] = letter(store, design, t) ?? [0, today, 0, 0];
	const up = due <= today ? Math.min(5, level + 1) : level;
	const next = ok ? up : Math.max(0, level - 2);
	store.put(COL, key(design, t), [next, ok && up === level && due > today ? due : later(today, GAPS[next]), right + +ok, wrong + +!ok] satisfies Letter);
}

/** The letters of a word, part by part, leaving out what has none (a hyphen, a figure, a foreign letter). */
export function lettersOf(plan: Plan, word: string, sc: Script): string[] {
	return plan.lex.read(word).pieces.flatMap((p) => tokens(p.m, sc)).filter((t) => isLetter(t, sc.design));
}

/** Every letter the course uses, in the order it comes to need them. */
export function order(plan: Plan, sc: Script): string[] {
	const of = (text: string) => tokens(text, sc).filter((t) => isLetter(t, sc.design));
	return [...new Set([...plan.ids.flatMap((id) => of(bare(plan.lex.written(id)).replace(/-/g, ''))), ...plan.words.flatMap((w) => lettersOf(plan, w.w, sc))])];
}

const ENOUGH = 8;
/** The letters in the parts of words he has met: at least the first few, so there is something to begin on. */
export function available(plan: Plan, sc: Script, m: Memory): string[] {
	const all = order(plan, sc), met = new Set(Object.keys(m).filter((id) => plan.home.has(id)).flatMap((id) => tokens(bare(plan.lex.written(id)).replace(/-/g, ''), sc)));
	const out = all.filter((t) => met.has(t));
	for (const t of all) { if (out.length >= ENOUGH) break; if (!out.includes(t)) out.push(t); }
	return all.filter((t) => out.includes(t));
}
export const known = (store: Store, plan: Plan, sc: Script) => order(plan, sc).filter((t) => letter(store, sc.design, t));
/** Whether every letter of this word has been introduced. */
export const readable = (store: Store, plan: Plan, sc: Script, word: string) => {
	const ls = lettersOf(plan, word, sc);
	return ls.length > 0 && ls.every((t) => letter(store, sc.design, t));
};

// ---------------------------------------------------------------- a sitting

export type Task =
	| { kind: 'meet'; t: string }
	/** Harang to Latin: which letter is this? */
	| { kind: 'name'; t: string; options: string[] }
	/** Latin to Harang: which of these is it? */
	| { kind: 'pick'; t: string; options: string[] }
	/** Harang to Latin: read the word, then choose it, or type it. */
	| { kind: 'read'; w: string; en: string; options: string[] }
	| { kind: 'type'; w: string; en: string }
	/** Latin to Harang: choose the word as written, or write it letter by letter. */
	| { kind: 'find'; w: string; en: string; options: string[] }
	| { kind: 'spell'; w: string; en: string; tiles: string[] };

const NEW = 3, FIRST = 5, REVIEW = 6, WORDS = 8;

const PLACES = ['pbfvmŭ', 'tdnl', 'cszr', 'ĉĝŝĵj', 'kgĥh', 'aeiou'];
const VOICED = ['pb', 'td', 'kg', 'ĉĝ', 'sz', 'ŝĵ', 'fv'];
/** The letter that differs only in voice. */
const twin = (c: string) => { const p = VOICED.find((q) => q.includes(c)); return p ? p.replace(c, '') : ''; };

function shuffle<T>(list: T[], rng: () => number): T[] {
	const a = [...list];
	for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
	return a;
}
/** Three letters that could be taken for this one, and itself, in any order. */
function likely(t: string, all: string[], rng: () => number): string[] {
	const near = (u: string) => (u.length === t.length ? 2 : 0) + (PLACES.some((p) => p.includes(t.at(-1)!) && p.includes(u.at(-1)!)) ? 3 : 0) + (twin(t) === u ? 2 : 0) + rng();
	const others = all.filter((u) => u !== t).map((u) => [near(u), u] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map((q) => q[1]);
	return shuffle([t, ...others], rng);
}
/** Words to take for this one: one a single letter out, the rest the likest words of the course. */
function alike(plan: Plan, w: string, rng: () => number): string[] {
	const swaps = [...w].flatMap((c, i) => (twin(c) ? [w.slice(0, i) + twin(c) + w.slice(i + 1)] : []));
	const out = new Set<string>(shuffle(swaps, rng).slice(0, 1));
	const score = (u: string) => [...w].filter((c, i) => u[i] === c).length * 2 - Math.abs(u.length - w.length) * 2 + rng();
	const real = [...new Set(plan.words.map((q) => q.w.toLowerCase()))].filter((u) => u !== w).map((u) => [score(u), u] as const).sort((a, b) => b[0] - a[0]);
	for (const [, u] of real) { if (out.size >= 3) break; out.add(u); }
	return shuffle([w, ...out], rng);
}

export function sitting(store: Store, plan: Plan, sc: Script, m: Memory, today: string, rng: () => number): Task[] {
	const have = known(store, plan, sc), can = available(plan, sc, m), all = order(plan, sc);
	const fresh = can.filter((t) => !have.includes(t)).slice(0, have.length ? NEW : FIRST);
	const due = have.map((t) => [t, letter(store, sc.design, t)!] as const).filter(([, l]) => l[1] <= today).sort((a, b) => a[1][0] - b[1][0]).slice(0, REVIEW).map((q) => q[0]);
	const name = (t: string): Task => ({ kind: 'name', t, options: likely(t, [...new Set([...have, ...fresh, ...all])], rng) });
	const pick = (t: string): Task => ({ kind: 'pick', t, options: likely(t, [...new Set([...have, ...fresh, ...all])], rng) });
	const out: Task[] = [];
	// new letters: shown two at a time, then each asked both ways
	for (let i = 0; i < fresh.length; i += 2) {
		const two = fresh.slice(i, i + 2);
		out.push(...two.map((t): Task => ({ kind: 'meet', t })), ...shuffle(two.map(name), rng), ...shuffle(two.map(pick), rng));
	}
	out.push(...shuffle(due.map((t, i) => (i % 2 ? pick(t) : name(t))), rng));
	// words made of the letters introduced by now: those with new letters first, then words whose parts are met
	const sure = new Set([...have, ...fresh]);
	const can_ = plan.words.filter((q) => { const ls = lettersOf(plan, q.w, sc); return ls.length > 1 && /^\p{L}+$/u.test(q.w) && ls.every((t) => sure.has(t)); });
	const rank = (q: Word) => (lettersOf(plan, q.w, sc).some((t) => fresh.includes(t)) ? 2 : 0) + (q.ids.every((id) => m[id]) ? 3 : 0) + rng() * 2;
	const words = [...new Map(can_.map((q) => [q.w.toLowerCase(), q])).values()].map((q) => [rank(q), q] as const).sort((a, b) => b[0] - a[0]).slice(0, WORDS).map((q) => q[1]);
	out.push(...shuffle(words, rng).map((q, i): Task => {
		const w = q.w.toLowerCase(), en = q.en;
		if (i % 4 === 0) return { kind: 'read', w, en, options: alike(plan, w, rng) };
		if (i % 4 === 1) return { kind: 'find', w, en, options: alike(plan, w, rng) };
		if (i % 4 === 2) {
			const ls = lettersOf(plan, w, sc), more = shuffle(all.filter((t) => sure.has(t) && !ls.includes(t)), rng).slice(0, Math.max(2, 8 - ls.length));
			return { kind: 'spell', w, en, tiles: shuffle([...ls, ...more], rng) };
		}
		return { kind: 'type', w, en };
	}));
	return out;
}

/** What was answered, set down against the letters it shows. Returns whether it was right. */
export function answer(store: Store, plan: Plan, sc: Script, task: Task, gave: string, today: string): boolean {
	const d = sc.design;
	if (task.kind === 'meet') { meet(store, d, task.t, today); return true; }
	if (task.kind === 'name' || task.kind === 'pick') {
		const ok = gave === task.t;
		mark(store, d, task.t, ok, today);
		return ok;
	}
	const ok = gave === task.w, want = lettersOf(plan, task.w, sc);
	if (ok) for (const t of new Set(want)) mark(store, d, t, true, today);
	// wrong: only the letters that were read or written as another, when the two can be laid side by side
	else if (task.kind === 'type' || task.kind === 'spell') {
		const got = task.kind === 'spell' ? gave.match(spelt(want, task.tiles)) ?? [] : lettersOf(plan, gave, sc);
		if (got.length === want.length) for (const t of new Set(want.filter((t, i) => got[i] !== t))) mark(store, d, t, false, today);
	} else if ([...gave].length === [...task.w].length) {
		const got = lettersOf(plan, gave, sc);
		if (got.length === want.length) for (const t of new Set(want.filter((t, i) => got[i] !== t))) mark(store, d, t, false, today);
	}
	return ok;
}
/** The tiles a spelling was made of: the longest first, so a joined pair is read as one. */
const spelt = (want: string[], tiles: string[]) => new RegExp([...new Set([...want, ...tiles])].sort((a, b) => b.length - a.length).join('|'), 'g');
