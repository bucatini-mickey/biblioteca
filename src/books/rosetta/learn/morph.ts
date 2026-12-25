/**
 * morph.ts - takes a word apart. The course's own words come first, exactly as it splits them (so "kolego" is
 * koleg + o, never kol + eg + o); any other word is cut at its ending, and its stem into prefixes, roots and
 * suffixes the cheapest way that holds together. Every part has an id, the same one wherever it is met, which is
 * what the schedule is kept on. No screen, no store.
 */
import type { Built, Course, Part } from '../eo/types.ts';
import type { Kind, Tongue } from './tongue.ts';

/** A part of a word with what it says. `sure` is false for a root neither the course nor the grammar knows. */
export interface Piece { m: string; k: Kind; id: string; en: string; sure: boolean }
export interface Reading { w: string; pieces: Piece[]; sure: boolean; /** worked out from parts, not a word the course gives */ guess?: boolean }

/** r: a root or small word, p: a prefix, s: a suffix, e: an ending, t: half of a table word ("t:ki-", "t:-am"). */
const ID: Record<Kind, string> = { root: 'r:', pre: 'p:', suf: 's:', end: 'e:' };

/** Letters and the marks inside words; the rest of a sentence is spaces and stops. */
export const WORD = /[\p{L}'’-]+/gu;
export const wordsOf = (text: string): string[] => text.match(WORD) ?? [];

export class Lexicon {
	readonly t: Tongue;
	readonly course: Course;
	private roots = new Map<string, string>();
	private notes = new Map<string, string>();
	private affix = new Map<string, string>();
	private stems = new Map<string, Part[]>();
	private exact = new Map<string, Part[]>();
	private seen = new Map<string, Reading>();
	private longest = 0;
	private taught = new Set<string>();

	constructor(t: Tongue, course: Course) {
		this.t = t;
		this.course = course;
		for (const [w, en] of [...Object.entries(t.small), ...Object.entries(t.pronouns)]) this.roots.set(w, en);
		for (const a of t.affixes) this.affix.set(a.k + a.m, a.en);
		for (const a of course.affixes) {
			if (a.k === 'end') { if (a.note) this.notes.set('e:' + bare(a.m), a.note); continue; }
			// (the table's finishes, -u, -am, -om, are pieces of its 45 words and of no others: kosta is not kost + -a of "what kind")
			if (this.finish(a.m, a.k)) continue;
			this.affix.set(a.k + bare(a.m), a.means);
			if (a.note) this.notes.set(ID[a.k] + bare(a.m), a.note);
		}
		for (const r of course.roots) { this.roots.set(bare(r.r), r.en); if (r.note) this.notes.set('r:' + bare(r.r), r.note); }
		for (const a of course.affixes) if (a.k !== 'end') this.taught.add(ID[a.k] + bare(a.m));
		for (const r of course.roots) this.taught.add('r:' + bare(r.r));
		for (const r of this.roots.keys()) this.longest = Math.max(this.longest, r.length);
		for (const u of course.units) for (const b of u.words) this.learn(b);
	}

	/** A course word, by its whole form and by its stem, so its other forms are split the same way. */
	private learn(b: Built) {
		const w = b.w.toLowerCase();
		if (this.table(w)) return;
		const parts = b.parts.flatMap((p) => (p.k === 'end' ? this.splitEnd(p.m).map((m): Part => ({ m, k: 'end' })) : [{ ...p, m: bare(p.m).toLowerCase() }]));
		if (parts.map((p) => p.m).join('') !== w) return;
		// the first way a word is met stands: Esperanto is a name long before it is also "one who hopes"
		if (!this.exact.has(w)) this.exact.set(w, parts);
		// (only the endings at the end are taken off: multekosta keeps the -e- in the middle of it)
		const stem = parts.slice(0, parts.length - [...parts].reverse().findIndex((p) => p.k !== 'end')), whole = stem.map((p) => p.m).join('');
		if (stem.length < parts.length && !this.stems.has(whole)) this.stems.set(whole, stem);
	}

	/** Whether this is a finish of the table and not a suffix as well. */
	private finish(m: string, k?: Kind): boolean { return k === 'suf' && !this.t.affixes.some((a) => a.k === 'suf' && a.m === bare(m)) && this.t.grid.ends.some((e) => e.m === bare(m)); }

	/** "ojn" as o, j, n. */
	splitEnd(m: string): string[] {
		const e = bare(m);
		return this.t.endings.find((x) => x.parts.join('') === e)?.parts ?? [e];
	}

	/** What a part says, by its id. */
	says(id: string): string {
		const m = bare(id.slice(2)), g = this.t.grid;
		if (id[0] === 't') return id.endsWith('-') ? g.starts.find((s) => s.m === m)?.en ?? '' : g.ends.find((s) => s.m === m)?.en ?? '';
		if (id[0] === 'e') return this.t.says[m]?.short ?? '';
		return (id[0] === 'r' ? this.roots.get(m) ?? this.affix.get('suf' + m) : this.affix.get((id[0] === 'p' ? 'pre' : 'suf') + m)) ?? '';
	}
	note(id: string): string { return this.notes.get(id) ?? ''; }

	/** A part as it is written alone: hund, mal-, -ej-, -as, ki-, -am. */
	written(id: string): string {
		const m = id.slice(2);
		return id[0] === 'p' ? `${m}-` : id[0] === 's' ? `-${m}-` : id[0] === 'e' ? `-${m}` : m;
	}

	/** The ids a course's root or affix is scheduled under (a table word is its two halves). */
	idsOf(m: string, k?: Kind): string[] {
		const w = bare(m).toLowerCase(), g = this.t.grid;
		if (k === 'end') return this.splitEnd(w).map((x) => 'e:' + x);
		if (!k && g.en[w]) return this.table(w)!.map((p) => p.id);
		if (k !== 'suf' && !(w in this.t.small) && !this.t.affixes.some((a) => a.k === 'pre' && a.m === w) && g.starts.some((s) => s.m === w)) return [`t:${w}-`];
		if (k === 'suf' && !this.t.affixes.some((a) => a.k === 'suf' && a.m === w) && g.ends.some((e) => e.m === w)) return [`t:-${w}`];
		return [ID[k ?? 'root'] + w];
	}

	private piece(m: string, k: Kind): Piece {
		// an affix standing as a root of its own ("ejo", a place) is the same thing to learn
		const id = k === 'root' && !this.roots.has(m) && this.affix.has('suf' + m) ? 's:' + m : k === 'root' && !this.roots.has(m) && this.affix.has('pre' + m) ? 'p:' + m : ID[k] + m;
		const en = this.says(id);
		return { m, k, id, en, sure: !!en || k === 'end' };
	}

	/** A table word (kiam, ĉiujn, nenien), as its start, its finish and any -j -n. */
	table(w: string): Piece[] | null {
		const g = this.t.grid;
		for (const tail of ['', 'j', 'n', 'jn']) {
			if (!w.endsWith(tail)) continue;
			const base = w.slice(0, w.length - tail.length);
			if (!g.en[base]) continue;
			const s = g.starts.find((x) => base.startsWith(x.m) && g.ends.some((e) => e.m === base.slice(x.m.length)))!, e = base.slice(s.m.length);
			if (tail && !g.bends.includes(e) && !(tail === 'n' && g.moves.includes(e))) continue;
			return [{ m: s.m, k: 'root', id: `t:${s.m}-`, en: s.en, sure: true }, { m: e, k: 'suf', id: `t:-${e}`, en: g.ends.find((x) => x.m === e)!.en, sure: true }, ...[...tail].map((m) => this.piece(m, 'end'))];
		}
		return null;
	}

	/** The ending a word finishes with, longest first, leaving at least `room` letters before it. */
	ending(w: string, room = 1): string[] {
		let best: string[] = [];
		for (const e of this.t.endings) { const m = e.parts.join(''); if (w.endsWith(m) && w.length - m.length >= room && m.length > best.join('').length) best = e.parts; }
		return best;
	}

	/** The cheapest way to cut a stem into parts, or null. */
	private cut(stem: string): { parts: Part[]; cost: number } | null {
		const n = stem.length;
		type At = { cost: number; parts: Part[] };
		// two states at each letter: before any root (prefixes only so far), and after one
		const before: (At | null)[] = Array(n + 1).fill(null), after: (At | null)[] = Array(n + 1).fill(null);
		before[0] = { cost: 0, parts: [] };
		const put = (row: (At | null)[], i: number, from: At, cost: number, ...p: Part[]) => { if (!row[i] || row[i]!.cost > from.cost + cost) row[i] = { cost: from.cost + cost, parts: [...from.parts, ...p] }; };
		for (let i = 0; i < n; i++) for (const [state, from] of [['before', before[i]], ['after', after[i]]] as const) {
			if (!from) continue;
			for (let j = i + 1; j <= Math.min(n, i + this.longest); j++) {
				const m = stem.slice(i, j), more = state === 'after' ? 0.5 : 0;
				if (this.roots.has(m) && !this.t.alone.includes(m)) put(after, j, from, 1 + more + (m.length < 3 ? 0.5 : 0) - m.length * 0.01, { m, k: 'root' });
				else if (this.t.grid.en[m]) put(after, j, from, 1.3 + more, { m, k: 'root' });
				if (state === 'before' && this.affix.has('pre' + m)) put(before, j, from, 1.05, { m, k: 'pre' });
				if (state === 'after' && this.affix.has('suf' + m)) put(after, j, from, 1.05, { m, k: 'suf' });
				if (state === 'before' && this.affix.has('suf' + m)) put(after, j, from, 1.9, { m, k: 'root' });
				if (state === 'before' && j === n && this.affix.has('pre' + m) && from.parts.length === 0) put(after, j, from, 1.9, { m, k: 'root' });
				// the o that joins two roots
				if (state === 'after' && this.t.link.includes(m) && from.parts.at(-1)?.k === 'root' && j < n) put(after, j, from, 0.6, { m, k: 'end' });
			}
		}
		const best = after[n];
		return best && best.parts.at(-1)?.k !== 'end' ? best : null;
	}

	/** A stem with a root nobody here knows: what affixes can be seen round it. */
	private guess(stem: string): Part[] {
		let rest = stem;
		const pre: Part[] = [], suf: Part[] = [];
		for (const a of this.t.affixes) if (a.k === 'pre' && a.m.length > 2 && rest.startsWith(a.m) && rest.length - a.m.length >= 3) { pre.push({ m: a.m, k: 'pre' }); rest = rest.slice(a.m.length); break; }
		return [...pre, { m: rest, k: 'root' }, ...suf];
	}

	/** A word taken apart. */
	read(word: string): Reading {
		const w = this.t.typed(word).toLowerCase().replace(/’/g, "'");
		const had = this.seen.get(w);
		if (had) return had;
		const r = this.work(w);
		this.seen.set(w, r);
		return r;
	}

	private work(w: string): Reading {
		const g = this.t.grid;
		const done = (parts: Part[]): Reading => {
			// (a table word inside another, iom in iometa, is still its two halves)
			parts = parts.flatMap((p): Part[] => { const t = p.k === 'root' && !this.roots.has(p.m) && g.en[p.m] ? this.table(p.m) : null; return t ? t.map(({ m, k }) => ({ m, k })) : [p]; });
			const pieces = parts.map((p) => this.piece(p.m, p.k));
			// a table word with more built on it (tiea, of that place; iomete, a little) keeps its two halves
			parts.forEach((p, i) => {
				const start = g.starts.find((x) => x.m === p.m), end = parts[i + 1]?.k === 'suf' && g.ends.find((x) => x.m === parts[i + 1].m);
				if (!start || !end) return;
				pieces[i] = { ...pieces[i], id: `t:${start.m}-`, en: start.en, sure: true };
				pieces[i + 1] = { ...pieces[i + 1], id: `t:-${end.m}`, en: end.en, sure: true };
			});
			return { w, pieces, sure: pieces.every((p) => p.sure) };
		};
		const t = this.table(w);
		if (t) return { w, pieces: t, sure: true };
		const own = this.exact.get(w);
		if (own) return done(own);
		if (this.roots.has(w)) return done([{ m: w, k: 'root' }]);
		let best: { parts: Part[]; cost: number; own: boolean } | null = null;
		const offer = (parts: Part[], cost: number, own = false) => { if (!best || cost < best.cost) best = { parts, cost, own }; };
		for (const e of this.t.endings) {
			const m = e.parts.join(''), stem = w.slice(0, w.length - m.length);
			if (!w.endsWith(m) || !stem) continue;
			const end = e.parts.map((x): Part => ({ m: x, k: 'end' }));
			const course = this.stems.get(stem);
			if (course) offer([...course, ...end], 0.5, true);
			else { const c = this.cut(stem); if (c) offer([...c.parts, ...end], c.cost); }
		}
		// a pronoun or small word with -n alone (min, neniun)
		if (w.endsWith(this.t.object) && this.t.pronouns[w.slice(0, -1)]) offer([{ m: w.slice(0, -1), k: 'root' }, { m: this.t.object, k: 'end' }], 0.4, true);
		const compound = this.cut(w);
		if (compound) offer(compound.parts, compound.cost + 0.4);
		if (best) { const { parts, own } = best as { parts: Part[]; own: boolean }; return { ...done(parts), guess: !own }; }
		const end = this.ending(w, 2);
		return done([...this.guess(w.slice(0, w.length - end.join('').length)), ...end.map((m): Part => ({ m, k: 'end' }))]);
	}

	/** Whether a hat left off (or put on) makes another word the course teaches: si for ŝi, -ig- for -iĝ-, aga for aĝa. */
	another(want: string, got: string): boolean {
		const W = this.read(want), G = this.read(got);
		if (!G.sure) return false;
		const differ = G.pieces.filter((p) => !W.pieces.some((q) => q.id === p.id));
		return differ.length > 0 && differ.every((p) => p.k === 'end' || this.taught.has(p.id));
	}

	/** Every part of a sentence, by id, once each. */
	ids(text: string): string[] {
		return [...new Set(wordsOf(text).flatMap((w) => this.read(w).pieces.map((p) => p.id)))];
	}

	/** What a word says, put together from its parts: the course's own words if it has them. */
	gloss(word: string): string {
		const w = this.t.typed(word).toLowerCase(), g = this.t.grid;
		if (g.en[w]) return g.en[w];
		for (const u of this.course.units) for (const b of u.words) if (b.w.toLowerCase() === w) return b.en;
		return '';
	}
}

/** A part without the dashes it may be written with: "-ej-" is ej. */
export const bare = (m: string) => m.replace(/^-|-$/g, '');
