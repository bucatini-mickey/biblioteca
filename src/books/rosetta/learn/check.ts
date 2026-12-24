/**
 * check.ts - reads an answer kindly and says what was wrong with it: the root, an affix or the ending. A missing
 * hat or a slip of one letter is let through and pointed out; another word order is right where the language
 * allows it. Every part of the answer comes back marked, so only the parts that were wrong are asked again.
 */
import type { Tongue } from './tongue.ts';
import { wordsOf, type Lexicon, type Piece } from './morph.ts';
import { inOrder } from './order.ts';

export interface Mark { id: string; ok: boolean; /** right, but only just (a slip, or a hat left off) */ slip?: boolean }
export interface WordCheck {
	want: string; got: string;
	ok: boolean;
	/** Right but for a hat or one letter. */
	close: boolean;
	marks: Mark[];
	notes: string[];
}
export interface Verdict {
	ok: boolean; close: boolean;
	/** The accepted answer nearest to what was given. */
	best: string;
	words: WordCheck[];
	marks: Mark[];
	notes: string[];
}

/** Letters to change, leave out, add or swap to make one word of the other. */
export function distance(a: string, b: string): number {
	const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
	for (let j = 1; j <= b.length; j++) d[0][j] = j;
	for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
		d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
	}
	return d[a.length][b.length];
}

const pair = (t: Tongue, a: string, b: string) => t.apart[[a, b].sort().join('/')] ?? t.apart[`${a}/${b}`] ?? t.apart[`${b}/${a}`];

/** One word against the word wanted. */
export function checkWord(lex: Lexicon, want: string, got: string): WordCheck {
	const t = lex.t, w = want.toLowerCase(), g = t.typed(got).trim().toLowerCase();
	const W = lex.read(w).pieces, all = (ok: boolean, slip = false): Mark[] => W.map((p) => ({ id: p.id, ok, ...(slip ? { slip } : {}) }));
	const out = (ok: boolean, close: boolean, marks: Mark[], notes: string[]): WordCheck => ({ want, got, ok, close, marks, notes });
	if (g === w) return out(true, false, all(true), []);
	if (!g) return out(false, false, all(false), []);
	const another = lex.another(w, g);
	if (t.plain(g) === t.plain(w) && !another) {
		const i = [...w].findIndex((c, k) => c !== g[k]), hat = [...w][i];
		return out(true, true, all(true, true), [t.plain(hat) === hat ? `No hat here: ${hat}, not ${g[i]}.` : `The hat matters: ${hat}, not ${g[i]}.`]);
	}
	const G = lex.read(g);
	const isTable = (p: Piece[]) => p[0]?.id.startsWith('t:');
	const ends = (p: Piece[]) => { let n = p.length; while (n > 0 && p[n - 1].k === 'end') n--; return p.slice(n).map((x) => x.m); };
	const stem = (p: Piece[]) => p.slice(0, p.length - ends(p).length);
	const wantE = ends(W), wantS = stem(W);
	// what was typed: its parts if it is a word; else its ending, looked for even where the root is unknown
	let gotE = ends(G.pieces), gotS = stem(G.pieces);
	if (isTable(W) && !isTable(G.pieces)) {
		const start = [...t.grid.starts].sort((a, b) => b.m.length - a.m.length).find((s) => g.startsWith(s.m));
		if (start) { gotS = [{ m: start.m, k: 'root', id: `t:${start.m}-`, en: start.en, sure: true }, { m: g.slice(start.m.length), k: 'suf', id: '?', en: '', sure: false }]; gotE = []; }
	}
	const wantStr = wantS.map((p) => p.m).join(''), gotStr = gotS.map((p) => p.m).join('');
	const marks: Mark[] = [], notes: string[] = [];
	let slip = false;

	// ---- the stem: roots and affixes
	if (gotStr === wantStr) marks.push(...wantS.map((p) => ({ id: p.id, ok: true })));
	else if (t.plain(gotStr) === t.plain(wantStr) && !another) {
		slip = true;
		marks.push(...wantS.map((p) => ({ id: p.id, ok: true, slip: true })));
		notes.push(`Check the hats: ${wantStr}, not ${gotStr}.`);
	} else if (wantStr.length >= 4 && !isTable(W) && distance(gotStr, wantStr) === 1 && !G.sure) {
		slip = true;
		marks.push(...wantS.map((p) => ({ id: p.id, ok: true, slip: true })));
		notes.push(`A slip in the spelling: ${wantStr}, not ${gotStr}.`);
	} else {
		const left = [...gotS];
		const lost: Piece[] = [];
		// a part is there if the answer has it too, or (where the answer cannot be read) if its letters are there in order
		let at = 0;
		for (const p of wantS) {
			const i = left.findIndex((q) => q.m === p.m && (q.k === p.k || q.id === p.id));
			let ok = i >= 0;
			if (ok) left.splice(i, 1);
			else if (!G.sure && !isTable(W) && p.m.length >= 2) { const j = gotStr.indexOf(p.m, at); if (j >= 0) { ok = true; at = j + p.m.length; } }
			marks.push({ id: p.id, ok });
			if (!ok) lost.push(p);
		}
		for (const p of lost) {
			const other = left.find((q) => (q.k === p.k || (isTable(W) && q.id[0] === 't')) && q.sure && q.m !== p.m);
			const hint = other && pair(t, other.m, p.m);
			if (other) left.splice(left.indexOf(other), 1);
			if (hint) notes.push(hint);
			else if (p.id.startsWith('t:') || p.k !== 'root') notes.push(other ? `${lex.written(other.id)} is "${other.en}"; here ${lex.written(p.id)}, "${p.en}".` : `${lex.written(p.id)} is missing: "${p.en}".`);
			else if (other) notes.push(`${lex.written(other.id)} is "${other.en}". The root here is ${p.m}, "${p.en}".`);
			else notes.push(`The root is ${p.m}: "${p.en}".`);
		}
		// something that should not be there
		if (!lost.length) {
			const more = left.find((q) => q.k !== 'root' && q.sure);
			if (more) notes.push(`${lex.written(more.id)} does not belong here: "${more.en}".`);
			else notes.push(`The stem is ${wantStr}, not ${gotStr}.`);
			marks.forEach((m) => (m.ok = false));
		}
	}

	// ---- the ending: what the word is, then -j, then -n
	const main = (e: string[]) => e.find((x) => x !== 'j' && x !== 'n') ?? '';
	const said = `${lex.written('e:' + (main(wantE) || 'n'))}`;
	let mainOk = true;
	for (const m of wantE) {
		if (m === 'j' || m === t.object) {
			const ok = gotE.includes(m);
			marks.push({ id: 'e:' + m, ok });
			if (!ok) notes.push(m === 'j' ? 'Missing -j: more than one.' : 'Missing -n: it is acted on (or a direction).');
		} else {
			mainOk = main(gotE) === m;
			marks.push({ id: 'e:' + m, ok: mainOk });
			if (!mainOk) notes.push(main(gotE) ? pair(t, main(gotE), m) ?? `${t.says[m]?.line ?? said}` : `It needs its ending. ${t.says[m]?.line ?? ''}`.trim());
		}
	}
	for (const m of ['j', t.object]) if (gotE.includes(m) && !wantE.includes(m) && (mainOk || wantE.length === 0)) {
		marks.push({ id: 'e:' + m, ok: false });
		notes.push(m === 'j' ? 'No -j: there is only one.' : 'No -n: it is not acted on here.');
	}
	const ok = marks.every((m) => m.ok);
	return out(ok, ok && slip, marks, notes);
}

/** The parts of a check that were wrong, by sort. */
export function faults(marks: Mark[]): { root: string[]; affix: string[]; ending: string[] } {
	const out = { root: [] as string[], affix: [] as string[], ending: [] as string[] };
	for (const m of marks) if (!m.ok) out[m.id[0] === 'e' || m.id.startsWith('t:-') ? 'ending' : m.id[0] === 'r' || m.id[0] === 't' ? 'root' : 'affix'].push(m.id);
	return out;
}

/** The same part marked more than once: right only if right every time. */
export function gather(marks: Mark[]): Mark[] {
	const by = new Map<string, Mark>();
	for (const m of marks) { const h = by.get(m.id); by.set(m.id, h ? { id: m.id, ok: h.ok && m.ok, ...(h.slip || m.slip ? { slip: true } : {}) } : m); }
	return [...by.values()];
}

/** A whole answer in the language, against each accepted one; the nearest is the one judged by. */
export function checkText(lex: Lexicon, wants: string[], got: string): Verdict {
	const tries = wants.map((w) => one(lex, w, got));
	return tries.reduce((a, b) => (b.cost < a.cost ? b : a)).v;
}

/** "tiu ĉi" says what "ĉi tiu" does: the answer is read the way round the sentence has it. */
function near2(lex: Lexicon, got: string[], want: string[]): string[] {
	const out = [...got], has = (a: string, b: string) => want.some((w, i) => w === a && want[i + 1] === b);
	for (let i = 0; i + 1 < out.length; i++) { const [a, b] = [out[i], out[i + 1]]; if (lex.t.flow.floats.some((f) => (f === a && lex.table(b)) || (f === b && lex.table(a))) && !has(a, b) && has(b, a)) { out[i] = b; out[i + 1] = a; i++; } }
	return out;
}

function one(lex: Lexicon, want: string, got: string): { v: Verdict; cost: number } {
	const t = lex.t, W = wordsOf(want).map((w) => w.toLowerCase()), G = near2(lex, wordsOf(t.typed(got)).map((w) => w.toLowerCase()), W);
	const to: number[] = Array(W.length).fill(-1), used = new Set<number>();
	const near = (i: number, js: number[]) => js.sort((a, b) => Math.abs(a - i) - Math.abs(b - i))[0];
	const match = (fits: (w: string, g: string) => boolean) => W.forEach((w, i) => {
		if (to[i] >= 0) return;
		const j = near(i, G.map((_, k) => k).filter((k) => !used.has(k) && fits(w, G[k])));
		if (j !== undefined) { to[i] = j; used.add(j); }
	});
	const root = (w: string) => lex.read(w).pieces.find((p) => p.k === 'root')?.m ?? w;
	match((w, g) => w === g);
	match((w, g) => t.plain(w) === t.plain(g));
	match((w, g) => root(w) === root(g));
	match((w, g) => distance(w, g) <= Math.max(1, Math.floor(w.length / 3)));
	// what is left over pairs off in order, if it is the same sort of word (one with an ending, or one without)
	const flat = (w: string) => !lex.read(w).pieces.some((p) => p.k === 'end');
	match((w, g) => flat(w) === flat(g) && !(flat(w) && t.small[w] && t.small[g] === undefined));
	const words = W.map((w, i) => checkWord(lex, w, to[i] >= 0 ? G[to[i]] : ''));
	const extra = G.filter((_, j) => !used.has(j));
	const notes: string[] = [];
	words.forEach((c) => { if (!c.got) notes.push(`"${c.want}" is missing${lex.says('r:' + c.want) ? `: ${lex.says('r:' + c.want)}` : ''}.`); else notes.push(...c.notes); });
	for (const e of extra) notes.push(`"${e}" is not needed.`);
	const right = words.every((c) => c.ok) && !extra.length;
	// the order: whole phrases may move about their own clause; what is inside a phrase may not
	const straight = to.every((j, i) => i === 0 || j < 0 || to[i - 1] < 0 || j > to[i - 1]);
	let order = true;
	if (right && !straight) {
		order = inOrder(lex, want, G, (w, g) => w === g || checkWord(lex, w, g).ok);
		notes.push(order ? 'Word order is free here; this is the usual one.' : 'The words are right; their order is not.');
	}
	const marks = gather(words.flatMap((c) => c.marks));
	const cost = words.reduce((s, c) => s + (c.ok ? (c.close ? 0.2 : 0) : 0.5 + 0.5 * (c.marks.filter((m) => !m.ok).length / Math.max(1, c.marks.length))), 0) + extra.length * 0.6 + (straight ? 0 : order ? 0.05 : 0.5);
	return { v: { ok: right && order, close: right && order && words.some((c) => c.close), best: want, words, marks, notes: [...new Set(notes)] }, cost };
}

// ---------------------------------------------------------------- answers in English

const SHORT: Record<string, string> = { "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is', "we're": 'we are', "they're": 'they are', "that's": 'that is', "there's": 'there is', "what's": 'what is', "where's": 'where is', "who's": 'who is', "can't": 'can not', cannot: 'can not', "won't": 'will not', "let's": 'let us' };
/** English plainly: contractions opened, stops and case dropped. */
export const english = (s: string): string[] => s.toLowerCase().replace(/’/g, "'").replace(/\(.*?\)/g, ' ').replace(/[a-z']+/g, (w) => SHORT[w] ?? w.replace(/n't$/, ' not').replace(/'ll$/, ' will').replace(/'ve$/, ' have').replace(/'d$/, ' would')).replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(' ').filter(Boolean);
/** A word cut back so that read, reads and reading are one: the language has one present where English has two. */
const lean = (w: string) => { let s = w; if (s.length > 4) s = s.replace(/ing$/, ''); if (s.length > 3) s = s.replace(/([^s])s$/, '$1').replace(/ie$/, 'y'); return s.replace(/(.)\1$/, '$1').replace(/e$/, ''); };
/** Words that carry no part of the answer: articles, and the helpers of the present. */
const DROP = new Set(['a', 'an', 'the', 'do', 'does']);
const canon = (ws: string[]) => ws.filter((w, i) => !DROP.has(w) && !(/^(am|is|are)$/.test(w) && ws.slice(i + 1, i + 5).some((x) => /...ing$/.test(x) && !/^(thing|something|nothing|everything|anything|morning|evening|king|spring|string|ring)$/.test(x)))).map(lean);

export interface EnglishCheck { ok: boolean; close: boolean; best: string; notes: string[]; /** words of the best answer that were not given */ lost: string[] }

/** Forms so near each other in spelling that one is another tense, not a slip. */
const TENSES = new Set('sang sung sing sings drank drunk drink drinks wrote write writes written knew know knows grew grow grows threw throw throws began begin begins begun swam swim stood stand stands held hold holds fell fall falls felt feel feels woke wake wakes broke break breaks spoke speak speaks rose rise rises shone shine shines sent send sends spent spend spends lost lose loses found find finds sold sell sells told tell tells went want wants gave give gives came come comes took take takes made make makes left leave leaves lived live lives'.split(' '));

/** An English answer: articles, contractions, -ing and one-letter slips are forgiven. */
export function checkEnglish(wants: string[], got: string, words?: Set<string>): EnglishCheck {
	// (one letter out is a slip only if it does not make another word: house for horse is a mistake)
	const real = new Set(english(got).filter((v) => TENSES.has(v) || words?.has(v)).map(lean));
	const g = english(got), gc = canon(g);
	let best: { e: EnglishCheck; cost: number } | null = null;
	for (const want of wants) {
		const w = english(want), wc = canon(w);
		const left = [...gc], lost: string[] = [];
		let slips = 0;
		wc.forEach((x) => {
			let j = left.indexOf(x);
			if (j < 0) { j = left.findIndex((y) => x.length >= 4 && !real.has(y) && distance(x, y) === 1); if (j >= 0) slips++; }
			if (j >= 0) left.splice(j, 1);
			else lost.push(w.find((v) => lean(v) === x) ?? x);
		});
		const same = !lost.length && !left.length;
		const order = gc.length === wc.length && gc.every((x, i) => distance(x, wc[i]) <= 1);
		const the = same && order && w.filter((x) => x === 'the').length !== g.filter((x) => x === 'the').length;
		const cost = lost.length + left.length * 0.7 + slips * 0.1 + (order ? 0 : 0.4) + (the ? 0.05 : 0);
		const e: EnglishCheck = { ok: same && order, close: same && order && slips > 0, best: want, lost, notes: slips && same && order ? ['One letter out.'] : the ? ['Mind "the": la is there or not on purpose.'] : same && !order ? ['The words are right; their order is not.'] : [] };
		if (!best || cost < best.cost) best = { e, cost };
	}
	return best!.e;
}
/** Whether an English word stands for one of a root's meanings ("speak" for "speak, talk"). */
export const means = (gloss: string, word: string) => english(gloss.replace(/[,;/]/g, ' ')).some((x) => lean(x) === lean(word));
