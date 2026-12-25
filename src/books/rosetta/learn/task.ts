/**
 * task.ts - the questions, and what a sitting is made of. A question is chosen for the part it should bring back,
 * in the form that part is ready for: just met, it is chosen or built from tiles; after that it is typed; once it
 * has held a while, it is asked inside whole sentences and by ear. Pure: chance comes in as a function.
 */
import type { Memory, Line, Plan, Word } from './plan.ts';
import { isEnding, isAffix, FIRM } from './plan.ts';
import { recall } from './fsrs.ts';
import { checkEnglish, checkText, checkWord, distance, gather, means, type Mark, type Verdict } from './check.ts';
import { wordsOf } from './morph.ts';

export type Rng = () => number;
export interface Tile { t: string; id?: string }

export type Task = { ids: string[]; /** asked again after a miss, this many times */ again?: number } & (
	/** A paragraph of the unit's explanation, just before the parts it is about. */
	| { kind: 'tell'; unit: number; at: number; title: string; text: string }
	/** A new part, shown with words that use it. */
	| { kind: 'meet'; id: string; words: { w: string; en: string }[]; lines: Line[] }
	/** Choose the meaning of a word, or the word for a meaning. */
	| { kind: 'choose'; ask: string; to: 'en' | 'eo'; options: string[]; right: string; word: string }
	/** Put a word together from its parts. */
	| { kind: 'build'; en: string; tags: string[]; word: string; tiles: Tile[] }
	/** Cut a word where its parts meet. */
	| { kind: 'apart'; word: string; en: string; cuts: number[] }
	/** The ending left out of a word in a sentence: chosen, or typed. */
	| { kind: 'gap'; line: Line; at: number; stem: string; word: string; options: string[] | null }
	/** A word from its meaning, typed. */
	| { kind: 'word'; en: string; tags: string[]; word: string }
	/** A verb put into a person and a time, typed or chosen. */
	| { kind: 'form'; en: string; who: { w: string; en: string } | null; cue: string; tense: string; word: string; options: string[] | null }
	/** A table word (who, where, always), from its two halves or typed. */
	| { kind: 'table'; en: string; word: string; typed: boolean }
	/** A sentence into the language: from tiles, or typed. */
	| { kind: 'write'; line: Line; tiles: string[] | null }
	/** A sentence into English. */
	| { kind: 'read'; line: Line; tiles: string[] | null }
	/** Written down by ear. */
	| { kind: 'hear'; text: string; en: string }
	/** Said aloud, and judged by the one who said it. */
	| { kind: 'say'; line: Line }
);
export type Kind = Task['kind'];

export const pick = <T>(xs: readonly T[], r: Rng): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
export function shuffle<T>(xs: readonly T[], r: Rng): T[] {
	const a = [...xs];
	for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
	return a;
}
/** Chance from a seed: the same sitting for the same seed. */
export function seeded(seed: number): Rng {
	let a = seed >>> 0;
	return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface Can { voice: boolean; mic: boolean }

/** Everything a question is made from: the plan, what is known, today, and what this sitting has used already. */
export interface Maker { plan: Plan; memory: Memory; today: string; rng: Rng; can: Can; fresh: Set<string>; used: Map<string, number>; /** paragraphs of a unit's explanation read so far, by the unit's id */ told?: Record<string, number> }
const uses = (k: Maker, x: string) => k.used.get(x) ?? 0;
const use = (k: Maker, x: string) => k.used.set(x, uses(k, x) + 1);

/** How far along a part is, which decides the form it is asked in. */
function level(k: Maker, id: string): 0 | 1 | 2 | 3 {
	const m = k.memory[id];
	return !m || (m[0] < 1 && m[4] < 3) ? 0 : m[0] < 3 ? 1 : m[0] < FIRM * 2 ? 2 : 3;
}

const endOf = (w: Word) => w.read.pieces.filter((p) => p.k === 'end').map((p) => p.m);
const stemOf = (word: string, ends: string[]) => word.slice(0, word.length - ends.join('').length);
const plainWord = (w: Word) => !w.w.includes(' ');
const isTable = (w: Word) => w.ids.some((id) => id[0] === 't');

/** Of these, one used least so far in the sitting, that helps with most of what is due. */
function choice<T extends { ids: string[] }>(k: Maker, xs: T[], name: (x: T) => string, want?: Set<string>): T | undefined {
	if (!xs.length) return undefined;
	const score = (x: T) => uses(k, name(x)) * 10 - (want ? x.ids.filter((i) => want.has(i)).length : 0) + k.rng() * 1.5;
	return xs.map((x) => [score(x), x] as const).sort((a, b) => a[0] - b[0])[0][1];
}

/** The words that use a part and are otherwise known. */
export function wordsWith(k: Maker, id: string): Word[] {
	return k.plan.words.filter((w) => plainWord(w) && w.ids.includes(id) && k.plan.ready(w.ids, k.memory, k.fresh));
}
function linesWith(k: Maker, id: string | null, test?: (l: Line) => boolean): Line[] {
	return k.plan.lines.filter((l) => (!id || l.ids.includes(id)) && k.plan.ready(l.ids, k.memory, k.fresh) && (!test || test(l)));
}

// ---------------------------------------------------------------- making one question

/** A word put in the plural, or made the object, where the plain word can take it. */
function bend(k: Maker, w: Word, want?: string): { word: string; tags: string[]; ids: string[] } {
	const e = endOf(w), known = (id: string) => !!k.memory[id] || k.fresh.has(id);
	if (e.length !== 1 || !['o', 'a'].includes(e[0])) return { word: w.w, tags: [], ids: w.ids };
	const j = want === 'e:j' || (known('e:j') && k.rng() < 0.4), n = want === 'e:n' || (known('e:n') && k.rng() < 0.4);
	return { word: w.w + (j ? 'j' : '') + (n ? 'n' : ''), tags: [...(j ? ['plural'] : []), ...(n ? ['object'] : [])], ids: [...w.ids, ...(j ? ['e:j'] : []), ...(n ? ['e:n'] : [])] };
}

function chooseTask(k: Maker, w: Word, id: string): Task | undefined {
	const kin = (x: Word) => x.w !== w.w && x.en !== w.en && !x.w.includes(' ');
	const pool = k.plan.words.filter((x) => kin(x) && x.unit <= Math.max(w.unit, k.plan.current(k.memory)) + 1);
	// the nearest words are the best foils: the same root with another part, or the same part on another root
	const near = shuffle(pool, k.rng).sort((a, b) => b.ids.filter((i) => w.ids.includes(i)).length + (endOf(b).join() === endOf(w).join() ? 0.5 : 0) - a.ids.filter((i) => w.ids.includes(i)).length - (endOf(a).join() === endOf(w).join() ? 0.5 : 0));
	const foils: Word[] = [];
	for (const x of near) if (foils.length < 3 && !foils.some((f) => f.en === x.en || f.w === x.w)) foils.push(x);
	if (foils.length < 2) return undefined;
	const to = k.rng() < 0.5 ? 'en' : 'eo';
	return { kind: 'choose', ids: [id], to, ask: to === 'en' ? w.w : w.en, right: to === 'en' ? w.en : w.w, options: shuffle([w, ...foils], k.rng).map((x) => (to === 'en' ? x.en : x.w)), word: w.w };
}

function buildTask(k: Maker, w: Word, id: string): Task {
	const b = bend(k, w, id), t = k.plan.lex.t, read = k.plan.lex.read(b.word);
	const tiles: Tile[] = read.pieces.map((p) => ({ t: p.m, id: p.id }));
	const have = new Set(read.pieces.map((p) => p.id));
	const add = (ids: string[], n: number) => { for (const x of shuffle(ids.filter((i) => !have.has(i) && k.plan.home.has(i)), k.rng).slice(0, n)) { have.add(x); tiles.push({ t: x.slice(2), id: x }); } };
	const met = Object.keys(k.memory);
	const end = read.pieces.filter((p) => p.k === 'end').map((p) => p.m);
	add((t.near[end[0]] ?? []).map((m) => 'e:' + m), 2);
	add(met.filter(isAffix), 2);
	add(met.filter((i) => i[0] === 'r' && i.length > 4 && !(i.slice(2) in t.small)), 2);
	return { kind: 'build', ids: [id], en: w.en, tags: b.tags, word: b.word, tiles: shuffle(tiles, k.rng) };
}

function apartTask(w: Word, id: string): Task | undefined {
	const ps = w.read.pieces;
	if (ps.length < 3 || isTable(w)) return undefined;
	const cuts: number[] = [];
	ps.reduce((n, p) => { if (n) cuts.push(n); return n + p.m.length; }, 0);
	return { kind: 'apart', ids: [id], word: w.w, en: w.en, cuts };
}

function wordTask(k: Maker, w: Word, id: string): Task {
	const b = bend(k, w, id);
	return { kind: 'word', ids: [id], en: w.en, tags: b.tags, word: b.word };
}

/** The verbs known: course words that end as verbs do, by their stem. */
function verbs(k: Maker): Word[] {
	const seen = new Set<string>();
	return k.plan.words.filter((w) => {
		const e = endOf(w), stem = stemOf(w.w, e);
		if (!plainWord(w) || !k.plan.lex.t.tenses.some((t) => t.m === e[0]) || seen.has(stem)) return false;
		if (!w.ids.filter((i) => !isEnding(i)).every((i) => k.memory[i] || k.fresh.has(i))) return false;
		seen.add(stem);
		return true;
	});
}
export function formTask(k: Maker, id: string, w = choice(k, verbs(k), (x) => 'v' + stemOf(x.w, endOf(x)))): Task | undefined {
	if (!w) return undefined;
	const t = k.plan.lex.t, tenses = t.tenses.filter((x) => k.memory['e:' + x.m] || k.fresh.has('e:' + x.m));
	const tense = tenses.find((x) => 'e:' + x.m === id) ?? (tenses.length ? pick(tenses, k.rng) : undefined);
	if (!tense) return undefined;
	const e = endOf(w), stem = stemOf(w.w, e), roots = w.read.pieces.filter((p) => p.k !== 'end');
	use(k, 'v' + stem);
	const people = t.people.filter((p) => k.memory['r:' + p.w]);
	// (it rains: nobody does it)
	const who = tense.m === 'i' || tense.m === 'u' || !people.length || roots.some((p) => t.nobody.includes(p.m)) ? null : pick(people, k.rng);
	const plain = e[0] === 'i' ? w.en : roots.length === 1 ? k.plan.lex.says(roots[0].id) : w.en;
	const near = [tense.m, ...(t.near[tense.m] ?? []).filter((m) => t.tenses.some((x) => x.m === m))].slice(0, 4);
	return { kind: 'form', ids: [id], en: plain, who, cue: tense.cue, tense: tense.m, word: stem + tense.m, options: level(k, 'e:' + tense.m) === 0 ? shuffle(near.map((m) => stem + m), k.rng) : null };
}

function gapTask(k: Maker, line: Line, id: string): Task | undefined {
	const t = k.plan.lex.t, ws = wordsOf(line.eo);
	const at = shuffle(ws.map((_, i) => i), k.rng).find((i) => { const r = k.plan.lex.read(ws[i]); return r.sure && r.pieces.length > 1 && !r.pieces[0].id.startsWith('t:') && r.pieces.some((p) => p.id === id && p.k === 'end'); });
	if (at === undefined) return undefined;
	const word = ws[at], ends = k.plan.lex.read(word).pieces.filter((p) => p.k === 'end').map((p) => p.m), stem = stemOf(word, ends), main = ends[0];
	let opts: string[];
	if (id === 'e:j' || id === 'e:n') { const base = ends.filter((m) => m !== 'j' && m !== 'n').join(''); opts = t.near.bend.map((b) => base + b); }
	else opts = [main, ...(t.near[main] ?? []).filter((m) => !(k.plan.home.has('e:' + m) && !k.memory['e:' + m] && !k.fresh.has('e:' + m))).slice(0, 3)].map((m) => m + ends.slice(1).join(''));
	opts = [...new Set(opts.filter(Boolean))];
	return { kind: 'gap', ids: [id], line, at, stem, word, options: level(k, id) < 2 && opts.length > 1 ? shuffle(opts, k.rng) : null };
}

/** The words of a sentence as tiles, with foils that differ only in an ending. */
function writeTiles(k: Maker, line: Line): string[] {
	const ws = wordsOf(line.eo).map((w, i) => (i === 0 && k.plan.lex.read(w).sure ? w.toLowerCase() : w)), foils: string[] = [];
	for (const w of shuffle(ws, k.rng)) {
		const ends = k.plan.lex.read(w).pieces.filter((p) => p.k === 'end').map((p) => p.m), stem = stemOf(w, ends);
		if (!ends.length || foils.length >= 3) continue;
		const other = ends.at(-1) === 'n' ? w.slice(0, -1) : ['o', 'a', 'j'].includes(ends.at(-1)!) ? w + 'n' : stem + (k.plan.lex.t.near[ends[0]]?.[0] ?? 'o');
		if (!ws.includes(other) && !foils.includes(other)) foils.push(other);
	}
	return shuffle([...ws, ...foils], k.rng);
}
function readTiles(k: Maker, line: Line): string[] {
	const ws = line.en.replace(/[.,!?;:"]/g, '').split(/\s+/).filter(Boolean).map((w, i) => (i === 0 && !/^(I|I'm|I'll|I'd|I've)$/.test(w) && !line.eo.includes(w) ? w[0].toLowerCase() + w.slice(1) : w));
	const other = shuffle(k.plan.lines.filter((l) => l !== line), k.rng).flatMap((l) => l.en.replace(/[.,!?;:"()]/g, '').toLowerCase().split(/\s+/)).filter((w) => w.length > 2 && !ws.some((x) => x.toLowerCase() === w));
	return shuffle([...ws, ...[...new Set(other)].slice(0, 3)], k.rng);
}
export function lineTask(k: Maker, line: Line, ids: string[], hard: number): Task {
	use(k, line.key);
	const r = k.rng();
	// producing it comes up more than reading it
	if (k.can.voice && hard >= 1 && r < 0.2) return { kind: 'hear', ids, text: line.eo, en: line.en };
	if (r < 0.72) return { kind: 'write', ids, line, tiles: hard >= 2 ? null : writeTiles(k, line) };
	return { kind: 'read', ids, line, tiles: hard >= 3 ? null : readTiles(k, line) };
}

/** A question for one part, in the form it is ready for. `also` are other parts worth bringing in with it. */
export function taskFor(k: Maker, id: string, also = new Set<string>(), lv = level(k, id)): Task | undefined {
	const t = k.plan.lex.t, r = k.rng(), words = wordsWith(k, id);
	const line = () => choice(k, linesWith(k, id), (l) => l.key, also);
	if (id[0] === 't') {
		const all = words.filter(isTable).map((w) => w.w.toLowerCase()).filter((w) => t.grid.en[w]);
		const half = id.slice(2).replace(/-/g, ''), start = id.endsWith('-');
		const own = Object.keys(t.grid.en).filter((w) => (start ? w.startsWith(half) && t.grid.ends.some((e) => half + e.m === w) : w.endsWith(half) && t.grid.starts.some((s) => s.m + half === w)));
		const known = own.filter((w) => k.plan.ready(k.plan.lex.read(w).pieces.map((p) => p.id), k.memory, k.fresh));
		const from = all.length && r < 0.4 ? all : known.length ? known : own;
		if (lv >= 2 && r > 0.7) { const l = line(); if (l) return lineTask(k, l, [id], lv); }
		const w = choice(k, from.map((x) => ({ ids: [] as string[], w: x })), (x) => x.w)!.w;
		use(k, w);
		return { kind: 'table', ids: [id], en: t.grid.en[w], word: w, typed: lv >= 1 };
	}
	if (id[0] === 'e') {
		const m = id.slice(2), tense = t.tenses.some((x) => x.m === m);
		if (r < 0.5) { const l = line(), g = l && gapTask(k, l, id); if (g) { use(k, l.key); return g; } }
		if (tense && r < 0.9) { const f = formTask(k, id); if (f) return f; }
		if (lv >= 2 && r < 0.75) { const l = line(); if (l) return lineTask(k, l, [id], lv); }
		const base = (m === 'j' || m === 'n') ? k.plan.words.filter((w) => plainWord(w) && !isTable(w) && endOf(w).length === 1 && ['o', 'a'].includes(endOf(w)[0]) && k.plan.ready(w.ids, k.memory, k.fresh)) : words;
		const w = choice(k, base, (x) => x.w, also);
		if (w) { use(k, w.w); return lv === 0 ? buildTask(k, w, id) : wordTask(k, w, id); }
		const l = line(), g = l && gapTask(k, l, id);
		return g ?? (l && lineTask(k, l, [id], lv)) ?? undefined;
	}
	// roots, small words and affixes
	const w = choice(k, words, (x) => x.w, also);
	if (lv >= 2 && r < (lv === 3 ? 0.75 : 0.45)) { const l = line(); if (l) return lineTask(k, l, [id], lv); }
	if (w) {
		use(k, w.w);
		const many = w.read.pieces.length;
		if (lv === 0) return (many > 1 && r < 0.7 ? buildTask(k, w, id) : chooseTask(k, w, id)) ?? wordTask(k, w, id);
		if (isAffix(id) || many > 2) {
			if (r > 0.85) { const a = apartTask(w, id); if (a) return a; }
			if (r > 0.6 && lv < 3) return buildTask(k, w, id);
		}
		if (k.can.voice && r > 0.9) return { kind: 'hear', ids: [id], text: w.w, en: w.en };
		if (verbs(k).includes(w) && r > 0.45 && r < 0.75) { const f = formTask(k, id, w); if (f) return f; }
		return wordTask(k, w, id);
	}
	const l = line();
	if (l) return lineTask(k, l, [id], lv);
	// a root the course gives no word for: ask for it by itself
	return { kind: 'word', ids: [id], en: k.plan.lex.says(id), tags: [], word: id.slice(2) };
}

/** The same thing asked in an easier way, after a miss. */
export function easier(k: Maker, t: Task): Task | undefined {
	const again = (t.again ?? 0) + 1;
	if (again > 2 || t.kind === 'say' || t.kind === 'meet' || t.kind === 'tell') return undefined;
	if (t.kind === 'write' && !t.tiles) return { ...t, tiles: writeTiles(k, t.line), again };
	if (t.kind === 'read' && !t.tiles) return { ...t, tiles: readTiles(k, t.line), again };
	if (t.kind === 'table') return { ...t, typed: false, again };
	if (t.kind === 'word') {
		const w = k.plan.words.find((x) => x.w === t.word || t.word.startsWith(x.w));
		if (w && k.plan.lex.read(t.word).pieces.length > 1) return { ...buildTask(k, w, t.ids[0]), ids: t.ids, again };
	}
	if (t.kind === 'gap' && !t.options) return { ...(gapTask({ ...k, memory: {} , fresh: new Set(Object.keys(k.memory)) }, t.line, t.ids[0]) ?? t), ids: t.ids, again };
	return { ...t, again };
}

// ---------------------------------------------------------------- a sitting

export interface Wish { /** about how many questions */ size: number; /** new parts at most */ fresh: number; /** learn from this unit rather than the current one */ unit?: number }

/** A new part with a few words made with it, and the shortest sentences it is in (those already within reach first). */
const meet = (k: Maker, id: string): Task => ({
	kind: 'meet', ids: [id], id, words: wordsWith(k, id).slice(0, 3).map((w) => ({ w: w.w, en: w.en })),
	lines: k.plan.lines.filter((l) => l.ids.includes(id)).sort((a, b) => Number(k.plan.ready(b.ids, k.memory, k.fresh)) - Number(k.plan.ready(a.ids, k.memory, k.fresh)) || a.unit - b.unit || a.eo.length - b.eo.length).slice(0, 2)
});

/** How many new parts a sitting takes on: when much is due, less is new. */
export const room = (due: number, w: Wish): number => (!w.fresh || due > w.size * 2.5 ? 0 : due > w.size * 1.5 ? 1 : due > w.size * 0.75 ? Math.ceil(w.fresh / 2) : due < 4 ? w.fresh + 1 : w.fresh);

/** Today's sitting: what is due, a few new parts met and brought back three times, sentences, and one to say. */
export function sitting(k: Maker, wish: Wish): Task[] {
	const { plan, memory: m, today } = k;
	const due = plan.due(m, today), unit = wish.unit ?? plan.current(m);
	const fresh = plan.stages[unit].ids.filter((id) => !m[id]).slice(0, room(due.length, wish));
	const reviews: Task[] = [], left = new Set(due);
	const most = Math.max(4, wish.size - fresh.length * 3 - 2);
	for (const id of due) {
		if (reviews.length >= most) break;
		if (!left.has(id)) continue;
		const t = taskFor(k, id, left);
		left.delete(id);
		if (!t) continue;
		// a sentence brings back every due part it holds
		const covers = involved(plan, t).filter((x) => left.has(x));
		covers.forEach((x) => left.delete(x));
		reviews.push({ ...t, ids: [id, ...covers] });
	}
	// endings ride along in every sentence and so are seldom due; two are asked for by themselves each time, the weakest first
	const ends = plan.weakest(m, today, (id) => id[0] === 'e').filter((id) => !reviews.some((t) => t.ids.includes(id))).slice(0, 2);
	for (const id of ends) { const l = choice(k, linesWith(k, id), (x) => x.key), verb = plan.lex.t.tenses.some((x) => 'e:' + x.m === id); const t = (verb && k.rng() < 0.6 ? formTask(k, id) : undefined) ?? (l && gapTask(k, l, id)); if (t) { if (t.kind === 'gap') use(k, t.line.key); reviews.splice(Math.floor(k.rng() * (reviews.length + 1)), 0, t); } }
	const next = () => reviews.shift();
	const out: Task[] = [], later: { at: number; id: string }[] = [];
	const push = (t: Task | undefined) => { if (t) out.push(t); };
	push(next()); push(next());
	// the unit's explanation, a paragraph before every other new part, until all of it has been read
	const { unit: of, ids: own } = plan.stages[unit];
	let told = k.told?.[of.id] ?? 0;
	const each = Math.ceil((of.explain.length - told) / Math.max(1, Math.ceil(own.filter((id) => !m[id]).length / 2)));
	fresh.forEach((id, i) => {
		if (i % 2 === 0) for (let n = 0; n < each && told < of.explain.length; n++, told++) push({ kind: 'tell', ids: [], unit, at: told, title: of.title, text: of.explain[told] });
		k.fresh.add(id);
		push(meet(k, id));
		push(taskFor(k, id, new Set(fresh), 0));
		later.push({ at: out.length + 3, id });
		push(next());
		while (later.length && later[0].at <= out.length) push(taskFor(k, later.shift()!.id, new Set(fresh), 1));
	});
	for (const { id } of later) { push(taskFor(k, id, new Set(fresh), 1)); push(next()); }
	// sentences with the new parts in them, or the newest that are ready
	const some = linesWith(k, null, (l) => fresh.some((id) => l.ids.includes(id)));
	const lines = shuffle(some.length ? some : linesWith(k, null, (l) => l.unit >= unit - 1), k.rng).sort((a, b) => uses(k, a.key) - uses(k, b.key));
	for (const l of lines.slice(0, Math.max(fresh.length ? 2 : 1, wish.size - out.length - reviews.length - 1))) { if (out.length + reviews.length >= wish.size + 4) break; push(lineTask(k, l, l.ids.filter((id) => fresh.includes(id)), fresh.length ? 1 : 2)); push(next()); }
	out.push(...reviews);
	// nothing due and nothing new: the weakest parts
	if (out.length < 6) for (const id of plan.weakest(m, today).slice(0, wish.size - out.length)) push(taskFor(k, id));
	const say = plan.stages.slice(0, unit + 1).flatMap((s) => s.speak).filter((l) => plan.ready(l.ids, m, k.fresh));
	const l = choice(k, say.slice(-8), (x) => x.key);
	if (l && k.can.voice) out.push({ kind: 'say', ids: [], line: l });
	return out;
}

/** Ten questions across a unit, all produced, to show it is already known. */
export function trial(k: Maker, unit: number, size = 10): Task[] {
	const st = k.plan.stages[unit], ids = st.ids;
	ids.forEach((id) => k.fresh.add(id));
	const out: Task[] = [], left = new Set(ids);
	for (const l of shuffle(st.lines.filter((x) => k.plan.ready(x.ids, k.memory, k.fresh)), k.rng).slice(0, 4)) { out.push({ kind: 'write', ids: l.ids, line: l, tiles: null }); l.ids.forEach((x) => left.delete(x)); }
	for (const id of shuffle([...left], k.rng)) { if (out.length >= size) break; const t = taskFor(k, id, left, 2); if (t) { out.push(t); involved(k.plan, t).forEach((x) => left.delete(x)); } }
	// a small unit is covered quickly: ask some of it a second way
	for (const id of shuffle(ids, k.rng)) { if (out.length >= size) break; const t = taskFor(k, id, undefined, 2); if (t) out.push(t); }
	// (reading from tiles proves little: such a line is asked for in Esperanto instead)
	return shuffle(out.map((t): Task => (t.kind === 'read' ? { kind: 'write', ids: t.ids, line: t.line, tiles: null } : t)), k.rng);
}

export type Drill = 'verbs' | 'nouns' | 'table' | 'affixes' | 'weak';
/** A run of one thing: verb endings, noun and adjective endings, table words, building words, or the weak spots. */
export function drill(k: Maker, what: Drill, size = 12): Task[] {
	const t = k.plan.lex.t, met = Object.keys(k.memory).filter((id) => k.plan.home.has(id)), out: Task[] = [];
	const weakFirst = (ids: string[]) => shuffle(ids, k.rng).sort((a, b) => (k.memory[a] ? recall(k.memory[a], k.today) - k.memory[a][5] * 0.1 : 0) - (k.memory[b] ? recall(k.memory[b], k.today) - k.memory[b][5] * 0.1 : 0));
	const round = (ids: string[], make: (id: string) => Task | undefined) => { for (let i = 0; ids.length && out.length < size && i < size * 3; i++) { const q = make(ids[i % ids.length]); if (q) out.push(q); } };
	if (what === 'verbs') {
		// a drill of the tenses is open from the start: it is what he came to practise
		t.tenses.forEach((x) => { if (!k.memory['e:' + x.m]) k.fresh.add('e:' + x.m); });
		round(weakFirst(t.tenses.map((x) => 'e:' + x.m)), (id) => formTask(k, id));
	} else if (what === 'nouns') {
		const ids = ['e:o', 'e:a', 'e:e', 'e:j', 'e:n'].filter((id) => k.memory[id]);
		round(weakFirst(ids), (id) => { const l = choice(k, linesWith(k, id), (x) => x.key); if (!l) return undefined; use(k, l.key); return gapTask(k, l, id) ?? taskFor(k, id); });
	} else if (what === 'table') {
		const known = weakFirst(met.filter((id) => id[0] === 't')), all = [...t.grid.starts.map((s) => `t:${s.m}-`), ...t.grid.ends.map((e) => `t:-${e.m}`)];
		if (known.length < 4) all.forEach((id) => k.fresh.add(id));
		round(known.length >= 4 ? known : shuffle(all, k.rng), (id) => taskFor(k, id, new Set(), known.length >= 4 ? undefined : 0));
	} else if (what === 'affixes') {
		round(weakFirst(met.filter(isAffix)), (id) => {
			const w = choice(k, wordsWith(k, id), (x) => x.w);
			if (!w) return undefined;
			use(k, w.w);
			return k.rng() < 0.3 ? apartTask(w, id) ?? buildTask(k, w, id) : level(k, id) >= 2 ? wordTask(k, w, id) : buildTask(k, w, id);
		});
	} else round(k.plan.weakest(k.memory, k.today).slice(0, 10), (id) => taskFor(k, id));
	return out;
}

/** Every part a question touches. */
export function involved(plan: Plan, t: Task): string[] {
	const lex = plan.lex;
	switch (t.kind) {
		case 'tell': case 'meet': case 'choose': return t.ids;
		case 'build': case 'apart': case 'word': case 'table': return lex.ids(t.word);
		case 'gap': return lex.read(t.word).pieces.filter((p) => p.k === 'end').map((p) => p.id);
		case 'form': return lex.ids(`${t.who?.w ?? ''} ${t.word}`);
		case 'hear': return lex.ids(t.text);
		case 'write': case 'read': case 'say': return t.line.ids;
	}
}

// ---------------------------------------------------------------- marking

export interface Result extends Verdict { how: 'made' | 'chosen'; /** what was given, to show back */ gave: string }
const plainly = (ok: boolean, best: string, marks: Mark[], notes: string[], how: Result['how'], gave: string): Result => ({ ok, close: false, best, words: [], marks, notes, how, gave });

/** The answer in the language a question wants, to show and to say. */
export const answerOf = (t: Task): string => (t.kind === 'write' || t.kind === 'read' || t.kind === 'say' ? t.line.eo : t.kind === 'gap' ? t.line.eo : t.kind === 'hear' ? t.text : t.kind === 'form' ? `${t.who ? `${t.who.w} ` : ''}${t.word}` : t.kind === 'meet' ? t.id.slice(2) : t.kind === 'tell' ? '' : t.word);

/** Marks an answer: text typed or tiles joined, an option chosen, or (for a word cut apart) the cuts as "2,5". */
export function mark(plan: Plan, t: Task, gave: string): Result {
	const lex = plan.lex;
	if (!gave.trim() && t.kind !== 'meet' && t.kind !== 'say' && t.kind !== 'tell') {
		// not known: what the question was for goes back, not every part it happens to hold
		const at = involved(plan, t), aimed = at.filter((id) => t.ids.includes(id));
		const ids = t.kind === 'word' || t.kind === 'build' || t.kind === 'apart' ? [...new Set([...aimed, ...at.filter((id) => !isEnding(id))])] : aimed.length ? aimed : at.filter((id) => !isEnding(id)).slice(-1);
		return plainly(false, t.kind === 'read' ? t.line.en : answerOf(t), ids.map((id) => ({ id, ok: false })), [], 'made', '');
	}
	switch (t.kind) {
		case 'tell': case 'meet': return plainly(true, '', [], [], 'chosen', '');
		case 'say': return plainly(gave !== 'no', t.line.eo, [], [], 'made', '');
		case 'choose': {
			const ok = gave === t.right, other = ok ? undefined : plan.words.find((w) => (t.to === 'en' ? w.en : w.w) === gave);
			// the word chosen instead says which part was mistaken
			const wrong = other ? checkWord(lex, t.word, other.w).marks.filter((m) => !m.ok) : [];
			return plainly(ok, t.word, ok || !wrong.length ? t.ids.map((id) => ({ id, ok })) : wrong, other ? [`${other.w} is "${other.en}".`] : [], 'chosen', gave);
		}
		case 'apart': {
			const cuts = gave.split(',').filter(Boolean).map(Number), ok = cuts.length === t.cuts.length && cuts.every((c, i) => c === t.cuts[i]);
			let n = 0;
			// a part is right if both its edges were found and nothing was cut inside it
			const marks = lex.read(t.word).pieces.map((p) => { const from = n; n += p.m.length; const edge = (x: number) => x === 0 || x === t.word.length || cuts.includes(x); return { id: p.id, ok: edge(from) && edge(n) && !cuts.some((c) => c > from && c < n) }; });
			return plainly(ok, t.word, marks, [], 'chosen', gave);
		}
		case 'build': case 'word': case 'table': {
			const c = checkWord(lex, t.word, wordsOf(gave).join(''));
			// a word with the same meaning is not a mistake
			const typed = lex.t.typed(gave).trim().toLowerCase(), base = t.kind === 'word' ? plan.words.find((w) => w.en === t.en && t.word.startsWith(w.w) && t.word.length - w.w.length === t.tags.length)?.w : undefined;
			const bend = base ? t.word.slice(base.length) : '', same = !c.ok && base ? plan.words.find((w) => w.w.toLowerCase() + bend === typed && w.en === t.en) : undefined;
			if (same) return plainly(true, typed, same.ids.map((id) => ({ id, ok: true })), [`${t.word} says it too.`], 'made', gave);
			return { ok: c.ok, close: c.close, best: t.word, words: [c], marks: gather(c.marks), notes: c.notes, how: t.kind === 'word' || (t.kind === 'table' && t.typed) ? 'made' : 'chosen', gave };
		}
		case 'gap': {
			const typed = lex.t.typed(gave).trim().toLowerCase();
			// the ending alone, or the whole word, will do
			const c = checkWord(lex, t.word, typed.startsWith(t.stem.toLowerCase()) && typed.length > t.stem.length ? typed : t.stem + typed.replace(/^-/, ''));
			return { ok: c.ok, close: c.close, best: t.line.eo, words: [c], marks: gather(c.marks.filter((m) => m.id[0] === 'e')), notes: c.notes, how: t.options ? 'chosen' : 'made', gave };
		}
		case 'form': {
			const full = answerOf(t), given = wordsOf(lex.t.typed(gave));
			// the verb alone is enough: the person was given
			const v = given.length === 1 && t.who ? one(lex, t.word, given[0]) : checkText(lex, [full], gave);
			return { ...v, best: full, how: t.options ? 'chosen' : 'made', gave };
		}
		case 'write': return { ...checkText(lex, [t.line.eo, ...t.line.alt], gave), how: t.tiles ? 'chosen' : 'made', gave };
		case 'hear': return { ...checkText(lex, [t.text], gave), how: 'made', gave };
		case 'read': {
			const e = checkEnglish([t.line.en, ...t.line.altEn], gave, plan.english);
			// which roots were missed: those whose meaning is a word that is not in the answer
			const roots = t.line.ids.filter((id) => id[0] === 'r' || id[0] === 's' || id[0] === 'p');
			const marks: Mark[] = e.ok ? t.line.ids.map((id) => ({ id, ok: true })) : roots.filter((id) => e.lost.some((w) => w.length > 2 && means(lex.says(id), w))).map((id) => ({ id, ok: false }));
			const notes = e.ok ? e.notes : [...marks.map((k) => `${lex.written(k.id)} is "${lex.says(k.id)}".`), ...e.notes];
			return { ok: e.ok, close: e.close, best: e.best, words: [], marks, notes, how: 'chosen', gave };
		}
	}
}
function one(lex: Plan['lex'], want: string, got: string): Verdict {
	const c = checkWord(lex, want, got);
	return { ok: c.ok, close: c.close, best: want, words: [c], marks: gather(c.marks), notes: c.notes };
}
/** Whether two answers are near enough that an "I was right" is worth offering. */
export const nearly = (a: string, b: string) => distance(a.toLowerCase(), b.toLowerCase()) <= Math.max(3, b.length / 2);
