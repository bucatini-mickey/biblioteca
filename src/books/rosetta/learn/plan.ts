/**
 * plan.ts - what has been learnt, what is due, and what a sitting holds. The schedule is kept on parts (roots,
 * affixes, endings, halves of table words), each with its own memory, so a word is as known as its parts are.
 * No screen and no store: memories come in and go out as plain records.
 */
import type { Course, Unit } from '../eo/types.ts';
import { known, later, recall, review, type Grade, type Mem } from './fsrs.ts';
import { Lexicon, wordsOf, type Reading } from './morph.ts';
import type { Tongue } from './tongue.ts';
import { english, type Mark } from './check.ts';

/** Every part met, by id. */
export type Memory = Record<string, Mem>;

export interface Word { w: string; en: string; read: Reading; ids: string[]; unit: number }
export interface Line { eo: string; en: string; alt: string[]; altEn: string[]; ids: string[]; unit: number; key: string }
export interface Stage { unit: Unit; at: number; /** the parts first met here, in the order they are taught */ ids: string[]; words: Word[]; lines: Line[]; speak: Line[] }

/** A course made ready: every word and sentence read once, every part given to the unit that first needs it. */
export class Plan {
	readonly lex: Lexicon;
	readonly stages: Stage[] = [];
	readonly words: Word[] = [];
	readonly lines: Line[] = [];
	/** Every part the course teaches, and the unit it is taught in. */
	readonly home = new Map<string, number>();

	constructor(t: Tongue, course: Course) {
		const lex = (this.lex = new Lexicon(t, course));
		// a part is taught where the course says; one it never lists is taught where it is first used
		const listed = new Map<string, number>();
		const say = (id: string, n: number) => { if (!listed.has(id)) listed.set(id, n); };
		course.units.forEach((u, n) => { for (const a of u.affixes) for (const id of lex.idsOf(a, lex.course.affixes.find((x) => x.m === a)?.k)) say(id, n); for (const r of u.roots) for (const id of lex.idsOf(r)) say(id, n); });
		course.units.forEach((unit, at) => {
			const line = (kind: string) => (s: Unit['sentences'][number], i: number): Line => ({ eo: s.eo, en: s.en, alt: s.alt ?? [], altEn: s.altEn ?? [], ids: lex.ids(s.eo), unit: at, key: `${unit.id}${kind}${i}` });
			const st: Stage = {
				unit, at, ids: [], speak: unit.speak.map(line('s')), lines: unit.sentences.map(line('.')),
				words: unit.words.map((b) => { const read = lex.read(b.w); return { w: b.w, en: b.en, read, ids: [...new Set(read.pieces.map((p) => p.id))], unit: at }; })
			};
			const teach = (id: string) => { if (this.home.has(id) || (listed.get(id) ?? at) > at) return; const known = lex.says(id); if (!known) return; this.home.set(id, at); st.ids.push(id); };
			// taught in the order the unit's words need them, then whatever else it lists, then what its sentences use
			for (const w of st.words) for (const id of w.ids) teach(id);
			for (const [id, n] of listed) if (n === at) teach(id);
			for (const l of st.lines) for (const id of l.ids) teach(id);
			this.stages.push(st);
			this.words.push(...st.words);
			this.lines.push(...st.lines);
		});
	}

	private spoken?: Set<string>;
	/** Every English word the course uses: a typed answer one letter out is no slip if it is another of these. */
	get english(): Set<string> {
		return (this.spoken ??= new Set([...this.words.map((w) => w.en), ...this.lex.course.roots.map((r) => r.en), ...this.lines.flatMap((l) => [l.en, ...l.altEn])].flatMap(english)));
	}

	/** Every part taught, in course order. */
	get ids(): string[] { return this.stages.flatMap((s) => s.ids); }

	/** The unit being learnt: the first with a part not yet met (the last, when all are). */
	current(m: Memory): number {
		const n = this.stages.findIndex((s) => s.ids.some((id) => !m[id]));
		return n < 0 ? this.stages.length - 1 : n;
	}

	/** How a unit stands: parts met, parts firmly known (a week or more), of how many. */
	standing(n: number, m: Memory): { met: number; firm: number; total: number } {
		const ids = this.stages[n].ids;
		return { met: ids.filter((id) => m[id]).length, firm: ids.filter((id) => (m[id]?.[0] ?? 0) >= FIRM).length, total: ids.length };
	}

	/** Whether every part in this list is met (parts the course never teaches, such as names, do not count). */
	ready(ids: string[], m: Memory, also?: Set<string>): boolean {
		return ids.every((id) => m[id] || also?.has(id) || !this.home.has(id));
	}

	due(m: Memory, today: string): string[] {
		return Object.keys(m).filter((id) => this.home.has(id) && m[id][3] <= today).sort((a, b) => recall(m[a], today) - recall(m[b], today));
	}

	/** The parts most often lost or least sure, weakest first. */
	weakest(m: Memory, today: string, kind?: (id: string) => boolean): string[] {
		const score = (id: string) => m[id][5] * 2 + m[id][1] / 3 + (1 - recall(m[id], today)) * 6 - Math.log2(1 + m[id][0]);
		return Object.keys(m).filter((id) => this.home.has(id) && m[id][4] > 0 && (!kind || kind(id))).sort((a, b) => score(b) - score(a));
	}

	/** Counting these units as already known: their parts come up for checking over the next days, a few a day. */
	take(units: number[], m: Memory, today: string, perDay = 14): Memory {
		const out: Memory = {}, ids = units.flatMap((n) => this.stages[n].ids).filter((id) => !m[id]);
		ids.forEach((id, i) => { out[id] = known(3 + Math.floor((ids.length - 1 - i) / perDay), today); });
		return out;
	}
}

/** Days of stability at which a part counts as firmly known. */
export const FIRM = 7;
export const isEnding = (id: string) => id[0] === 'e' || id.startsWith('t:-');
export const isAffix = (id: string) => id[0] === 'p' || id[0] === 's';

/** The state of one part in a word, for a page. */
export function state(m: Mem | undefined, today: string): 'new' | 'due' | 'young' | 'firm' {
	return !m ? 'new' : m[3] <= today ? 'due' : m[0] >= FIRM ? 'firm' : 'young';
}

/**
 * What an answer changes. A part that was wrong goes back; one that was right moves on, less far if it was only
 * recognised or slipped. Being right again on the same day changes nothing: only a night's gap shows it is kept.
 */
export function learnt(m: Memory, marks: Mark[], how: 'made' | 'chosen', today: string): Memory {
	const out: Memory = {};
	for (const k of marks) {
		if (k.id === '?') continue;
		const had = m[k.id];
		if (k.ok) {
			if (had && had[2] === today) continue;
			if (had && how === 'chosen' && had[3] > today) continue;
		} else if (had && had[2] === today && had[0] < 1) continue; // already sent back today
		const g: Grade = !k.ok ? 1 : how === 'chosen' || k.slip ? 2 : 3;
		out[k.id] = review(had, g, today, k.id);
	}
	return out;
}

/** What a day's work came to. */
export interface Day { n: number; ok: number; root: [right: number, wrong: number]; affix: [number, number]; end: [number, number]; met: number; secs: number }
export const NO_DAY: Day = { n: 0, ok: 0, root: [0, 0], affix: [0, 0], end: [0, 0], met: 0, secs: 0 };
export function tally(d: Day, marks: Mark[], ok: boolean): Day {
	const out: Day = { ...d, n: d.n + 1, ok: d.ok + (ok ? 1 : 0), root: [...d.root], affix: [...d.affix], end: [...d.end] };
	for (const k of marks) { const row = isEnding(k.id) ? out.end : isAffix(k.id) ? out.affix : out.root; row[k.ok ? 0 : 1]++; }
	return out;
}
/** Days in a row with some work, ending today or yesterday. */
export function streak(days: Set<string>, today: string): number {
	let at = days.has(today) ? today : later(today, -1), n = 0;
	while (days.has(at)) { n++; at = later(at, -1); }
	return n;
}

/** The old cards' words, as memories of their roots: a word in a higher box gives its root a longer head start. */
export function fromCards(plan: Plan, words: { id: string; t: string }[], deck: Record<string, [number, string, string]>, today: string): Memory {
	const DAYS = [0, 1, 3, 7, 14, 30], out: Memory = {};
	for (const w of words) {
		const box = deck[w.id]?.[0] ?? 0;
		if (box < 1) continue;
		for (const x of wordsOf(w.t)) for (const p of plan.lex.read(x).pieces) {
			if (!plan.home.has(p.id) || (out[p.id]?.[0] ?? 0) >= DAYS[box]) continue;
			const due = deck[w.id][1];
			out[p.id] = [DAYS[box], 5, later(due, -DAYS[box]), due, 0, 0];
		}
	}
	return out;
}
