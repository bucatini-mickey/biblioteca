/**
 * tales.ts - what the reading room knows without a screen: each story read once against the course (which parts it
 * uses, which of them are met), what a word in it says, the questions asked afterwards, how a text is walked
 * through aloud, and what is kept of it. The texts themselves are in ../eo/tales.
 */
import type { Ask, Tale } from '../eo/tales/types.ts';
import { bare, WORD, wordsOf, type Piece } from './morph.ts';
import type { Line, Memory, Plan } from './plan.ts';
import { shuffle, type Rng } from './task.ts';

export interface Told { tale: Tale; /** the unit it belongs to */ at: number; lines: Line[]; /** every part of it the course teaches */ ids: string[]; who: string[] }

/** What is kept of a story: the days it was read, heard and said through, and its best score. */
export interface Kept { read?: string; heard?: string; said?: string; best?: [right: number, of: number]; day?: string; times?: number }

/** What a word in a story says: in English, and (if it is another form) the course's word it is a form of. */
export interface Sense { en: string; of?: string; pieces: Piece[]; name?: boolean; /** made in this story, not taught by itself */ made?: boolean }

export class Shelf {
	readonly all: Told[];
	readonly plan: Plan;
	private stems?: Map<string, { w: string; en: string }>;

	constructor(plan: Plan, tales: Tale[]) {
		this.plan = plan;
		const units = plan.stages.map((s) => s.unit.id);
		this.all = tales.map((tale): Told => {
			const at = units.indexOf(tale.unit);
			const lines = tale.lines.map(([eo, en], i): Line => ({ eo, en, alt: [], altEn: [], ids: this.partsOf(tale, eo), unit: at, key: `tale.${tale.id}.${i}` }));
			return { tale, at, lines, ids: [...new Set([...this.partsOf(tale, tale.title), ...lines.flatMap((l) => l.ids)])], who: tale.who ?? [] };
		});
	}

	private partsOf(tale: Tale, text: string): string[] {
		return [...new Set(wordsOf(text).filter((w) => !isName(tale, w)).flatMap((w) => this.plan.lex.read(w).pieces.map((p) => p.id)).filter((id) => this.plan.home.has(id)))];
	}

	/** The parts of a story not met yet. */
	ahead(t: Told, m: Memory): string[] { return t.ids.filter((id) => !m[id]); }

	/** The story to read next: of the unread ones whose parts are all met, the first from two units back on (what is far behind is easy, not next). */
	next(m: Memory, kept: (id: string) => Kept | undefined, unit = 0): Told | undefined {
		const ready = this.all.filter((t) => !kept(t.tale.id)?.read && !this.ahead(t, m).length);
		return ready.find((t) => t.at >= unit - 2) ?? ready[0];
	}

	/** What a word says here. */
	sense(t: Told, word: string): Sense {
		if (isName(t.tale, word)) return { en: 'a name', name: true, pieces: this.named(word) };
		const lex = this.plan.lex, pieces = lex.read(word).pieces, exact = lex.gloss(word);
		if (exact) return { en: exact, pieces };
		const key = stem(pieces);
		for (const [w, en] of Object.entries(t.tale.built ?? {})) if (stem(lex.read(w).pieces) === key) return { en, pieces, made: true, ...(w === word.toLowerCase() ? {} : { of: w }) };
		if (!this.stems) { this.stems = new Map(); for (const v of this.plan.words) { const k = stem(v.read.pieces); if (!this.stems.has(k)) this.stems.set(k, { w: v.w, en: v.en }); } }
		const had = pieces.length > 1 ? this.stems.get(key) : undefined;
		return had ? { en: had.en, of: had.w, pieces } : { en: pieces.length === 1 ? pieces[0].en : '', pieces };
	}

	/** A name, with the -n it may carry. */
	private named(word: string): Piece[] {
		const n = this.plan.lex.t.object, cut = word.length > 3 && word.endsWith(n) ? word.slice(0, -1) : word, name: Piece = { m: cut, k: 'root', id: 'r:' + cut, en: 'a name', sure: true };
		return cut === word ? [name] : [name, { m: n, k: 'end', id: 'e:' + n, en: this.plan.lex.says('e:' + n), sure: true }];
	}
}

const stem = (ps: Piece[]) => { let n = ps.length; while (n > 0 && ps[n - 1].k === 'end') n--; return ps.slice(0, n).map((p) => p.id).join(); };
/** A name of someone in the story, with or without -n. (Nigra and Kato are words, and are read as such.) */
export const isName = (t: Tale, w: string) => !!t.names?.some((n) => w === n || w === n + 'n');

// ---------------------------------------------------------------- questions

export interface Question {
	/** say: a statement, true or false; ask: a question with answers; hear: which line was spoken; who: who said it */
	kind: 'say' | 'ask' | 'hear' | 'who';
	/** What is shown (for `hear`, nothing: `text` is spoken), and whether it is Esperanto. */
	text: string; eo: boolean;
	en: string;
	options: string[]; right: string;
	/** Whether the answers are Esperanto. */
	eoOptions: boolean;
	/** The line that has the answer, from 0. */
	at: number;
}
export const TRUE = 'True', FALSE = 'Not so';

/** The questions on a story: its own, in the story's order, with one line to tell by ear and one speaker to name. */
export function questions(t: Told, rng: Rng, voice: boolean): Question[] {
	const own = t.tale.asks.map((a: Ask): Question => 'say' in a
		? { kind: 'say', text: a.say, eo: true, en: a.en, options: [TRUE, FALSE], right: a.ok ? TRUE : FALSE, eoOptions: false, at: a.at - 1 }
		: { kind: 'ask', text: a.ask, eo: !!a.en, en: a.en ?? '', options: shuffle(a.opts, rng), right: a.opts[0], eoOptions: !!a.en, at: a.at - 1 });
	const out = own;
	// (only lines that differ, and are short enough to hold in the ear)
	const texts = [...new Map(t.lines.map((l, i) => [l.eo, { eo: l.eo, en: l.en, i }])).values()], short = shuffle(texts.filter((l) => wordsOf(l.eo).length <= 9 && wordsOf(l.eo).length >= 2), rng);
	if (voice && short.length >= 3) out.splice(Math.min(2, out.length), 0, { kind: 'hear', text: short[0].eo, eo: true, en: short[0].en, options: shuffle(short.slice(0, 3).map((l) => l.eo), rng), right: short[0].eo, eoOptions: true, at: short[0].i });
	if (t.who.length > 1) {
		// one that is plainly somebody's: not the first line, and long enough to tell by
		const said = shuffle(texts.filter((l) => l.i > 1 && wordsOf(l.eo).length >= 3), rng)[0];
		if (said) out.push({ kind: 'who', text: said.eo, eo: true, en: said.en, options: [...t.who], right: t.who[t.tale.lines[said.i][2] ?? 0], eoOptions: true, at: said.i });
	}
	return out;
}

// ---------------------------------------------------------------- aloud

/** How long to leave for a line to be repeated: a little more than the model took, or a guess from its syllables. */
export function room(plan: Plan, text: string, model: number): number {
	const n = wordsOf(text).reduce((a, w) => a + plan.lex.t.syllables(w).parts.length, 0);
	return Math.max(1.2, (model || n * 0.24) * 1.35 + 0.5);
}

/** Someone to walk through a text: says lines, waits, and can be stopped at any point. */
export interface Walk { stop(): void; on(): boolean }
export interface Step { /** say this line; settles with the seconds it took */ say(i: number): Promise<number>; /** wait so many seconds */ wait(secs: number): Promise<void>; /** the line and what is being done with it have changed */ show(i: number, doing: 'say' | 'wait'): void; end(finished: boolean): void }

/**
 * Goes through the lines from `from`. `gap` gives the seconds to leave after a line (for saying it oneself), given
 * how long it took; `mine` picks the lines that are not spoken, at which the walk stops for good (the part one plays).
 */
export function walk(lines: number, from: number, s: Step, gap: (i: number, secs: number) => number, mine?: (i: number) => boolean): Walk {
	let live = true;
	void (async () => {
		for (let i = from; i < lines && live; i++) {
			if (mine?.(i)) { live = false; s.show(i, 'wait'); return; }
			s.show(i, 'say');
			const secs = await s.say(i);
			if (!live) return;
			const g = gap(i, secs);
			if (g > 0) { s.show(i, 'wait'); await s.wait(g); }
		}
		if (live) { live = false; s.end(true); }
	})();
	return { stop() { if (live) { live = false; s.end(false); } }, on: () => live };
}

// ---------------------------------------------------------------- what is kept

export const keptId = (lang: string, id: string) => `${lang}:tale:${id}`;
export function scored(k: Kept, right: number, of: number, day: string): Kept {
	const better = !k.best || right / of >= k.best[0] / k.best[1];
	return { ...k, best: better ? [right, of] : k.best, day, times: (k.times ?? 0) + 1 };
}

/** The words of a story, each once, as they stand in it. */
export const vocabulary = (t: Told): string[] => [...new Set(t.lines.flatMap((l) => l.eo.match(WORD) ?? []))].map(bare);
