/**
 * order.ts - which other orders of a sentence say the same. Esperanto lets whole phrases move ("la birdon vidas la
 * kato"), but not the words within one, nor a phrase from one clause into another: "the cat drinks water and the dog
 * milk" is not the same as the other way about, though the words are. So a sentence is cut into clauses, a clause
 * into phrases, and an answer is in order if it is those phrases laid end to end.
 */
import { wordsOf, type Lexicon } from './morph.ts';

type Sort = 'noun' | 'adj' | 'verb' | 'inf' | 'adv' | 'small';
interface Said { w: string; sort: Sort; /** its -j and -n */ bend: string; /** which one, whose: before a noun, but not after it */ table: boolean; person: boolean; /** asks, and so opens its clause */ asks: boolean }
export interface Phrase { words: Said[]; /** a thing named with nothing to say what it is to the verb */ bare: boolean; first: boolean; /** what the next clause ("which I read") is about: it stays beside it */ last: boolean }

function look(lex: Lexicon, w: string): Said {
	const t = lex.t, ps = lex.read(w).pieces, ends = ps.filter((p) => p.k === 'end').map((p) => p.m), isBend = (e: string) => e === 'j' || e === t.object;
	const main = ends.find((e) => !isBend(e)) ?? '', bend = ends.filter(isBend).join(''), base = bend ? w.slice(0, -bend.length) : w;
	const table = t.grid.en[base] !== undefined && ps[0].id.startsWith('t:'), half = table ? ps[1].m : '', person = !!t.pronouns[base];
	const sort: Sort = table ? (half === 'o' ? 'noun' : ['u', 'a', 'es'].includes(half) ? 'adj' : 'adv')
		: person ? 'noun' : main === 'i' ? 'inf' : t.tenses.some((x) => x.m === main) ? 'verb' : main === 'o' ? 'noun' : main === 'a' ? 'adj' : main === 'e' ? 'adv' : 'small';
	return { w, sort, bend, table, person, asks: table && ps[0].m === t.grid.starts[0].m };
}

/** A sentence as clauses, each cut into the phrases that move whole. */
export function phrases(lex: Lexicon, text: string): Phrase[][] {
	const { glue, flow, object } = lex.t, out: Phrase[][] = [], clauses: Said[][] = [], finite = (xs: Said[]) => xs.some((x) => x.sort === 'verb');
	for (const piece of text.split(/[,;:.!?]+/)) {
		let now: Said[] = [];
		const all = wordsOf(piece).map((w) => look(lex, w.toLowerCase()));
		all.forEach((x, i) => {
			// "and" opens a clause only if there is a verb on both sides of it
			if (now.length && flow.openers.includes(x.w) && finite(now) && finite(all.slice(i))) { clauses.push(now); now = []; }
			now.push(x);
		});
		if (now.length) clauses.push(now);
	}
	const leads = (x: Said) => glue.includes(x.w) && !flow.stress.includes(x.w) || flow.links.includes(x.w);
	for (const c of clauses) {
		const cut: Said[][] = [], number = (x: Said) => flow.numbers.test(x.w);
		let i = 0;
		/** One phrase from here: what leads up to a word, the word, and what trails it. */
		const take = (): Said[] => {
			const got: Said[] = [];
			while (i < c.length) {
				const x = c[i], next = c[i + 1];
				got.push(x);
				i++;
				if (!next) return got;
				// "tiu ĉi libro": the word that floats after "tiu" does not end the phrase
				if (x.table && flow.floats.includes(next.w) && !c[i + 1]?.table) continue;
				if (flow.floats.includes(x.w) && got.at(-2)?.table) { if (got.at(-2)!.sort === 'adj' && (next.sort === 'noun' && !next.person || next.sort === 'adj' && !next.table)) continue; break; }
				const led = (glue.includes(x.w) || flow.links.includes(x.w)) && !(x.sort === 'adj' && next.sort !== 'noun' && next.sort !== 'adj' && !number(next));
				// a describing word goes with the thing after it, if they agree; so do a number, and how much it is so
				const agrees = x.sort === 'adj' && (next.sort === 'noun' && !next.person || next.sort === 'adj') && (x.bend === next.bend || x.w.endsWith('es') || number(next));
				const counts = number(x) && (number(next) || next.sort === 'noun' || next.sort === 'adj'), how = x.sort === 'adv' && !x.asks && next.sort === 'adj' && !next.table;
				if (!led && !agrees && !counts && !how) break;
			}
			// "bread and cheese", "a glass of water", "as tall as you", "you yourself", "floro bela"
			while (i < c.length) {
				const x = c[i], last = got.at(-1)!;
				if (flow.after.includes(x.w) || (flow.floats.includes(x.w) && last.table && !(c[i + 1]?.table))) { got.push(x); i++; }
				else if (last.sort === 'noun' && !last.person && x.sort === 'adj' && !x.table && x.bend === last.bend) { got.push(x); i++; }
				else if (flow.links.includes(x.w) && last.sort !== 'verb' || flow.joins.includes(x.w) && c[i + 1] || x.asks && cut.length) { got.push(x); i++; got.push(...take()); }
				else if (got.length > 1 && leads(got[0]) && last.sort === 'inf' && x.sort !== 'verb' && [x, c[i + 1], c[i + 2]].some((q) => q?.bend.includes(object))) got.push(...take());
				else break;
			}
			return got;
		};
		while (i < c.length) {
			if (!cut.length && flow.openers.includes(c[i].w)) { cut.push([c[i]]); i++; } else cut.push(take());
		}
		out.push(cut.map((words, n): Phrase => {
			const at = words.findIndex((x) => x.sort === 'noun' || (x.table && x.sort === 'adj' && words.length === 1)), head = words[at];
			return {
				words,
				last: false,
				first: n === 0 && (flow.openers.includes(words[0].w) || words.some((x) => x.asks)),
				bare: !!head && !head.bend.includes(object) && !words.some((x, k) => x.sort === 'verb' || (k < at && leads(x) && x.sort !== 'adj'))
			};
		}));
	}
	out.forEach((ps, n) => { if (n && ps[0]?.first && ps[0].words.some((x) => x.asks && x.sort === 'adj')) out[n - 1].at(-1)!.last = true; });
	return out;
}

/** The ways a phrase itself may be said: as it is, or with its one describing word on the other side of the thing ("floro bela"). */
function ways(p: Phrase): string[][] {
	const as = p.words.map((x) => x.w), n = p.words.findIndex((x) => x.sort === 'noun'), a = p.words[n - 1];
	const one = n > 0 && a.sort === 'adj' && !a.table && a.bend === p.words[n].bend && p.words.filter((x) => x.sort === 'noun' || x.sort === 'adj').length === 2;
	return one ? [as, [...as.slice(0, n - 1), as[n], as[n - 1], ...as.slice(n + 1)]] : [as];
}

/** Whether these words are the sentence's own phrases in an order that keeps its sense. */
export function inOrder(lex: Lexicon, want: string, got: string[], same: (want: string, got: string) => boolean): boolean {
	const clauses = phrases(lex, want);
	const lay = (n: number, left: Phrase[], at: number): boolean => {
		if (!left.length) return n + 1 < clauses.length ? lay(n + 1, clauses[n + 1], at) : at === got.length;
		// what opens a clause comes first, and of two things merely named the first stays first: nothing else tells which is which
		const opens = left.find((p) => p.first), named = left.find((p) => p.bare);
		return left.some((p) => (!opens || p === opens) && (!p.bare || p === named) && (!p.last || left.length === 1)
			&& ways(p).some((ws) => ws.every((w, k) => got[at + k] !== undefined && same(w, got[at + k])) && lay(n, left.filter((q) => q !== p), at + ws.length)));
	};
	return clauses.length > 0 && lay(0, clauses[0], 0);
}
