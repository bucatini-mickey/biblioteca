import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE } from '../src/books/rosetta/eo/course.ts';
import type { Built, Part, Sentence, Unit } from '../src/books/rosetta/eo/types.ts';

/*
 * The course says each unit uses only what it or an earlier one has brought in. These tests hold it to that: a
 * small parser takes every word of every sentence apart, and a word passes only if its parts are known by then
 * and the way they are put together has been shown (as one of the unit's words, or as a plain root and ending).
 */

const OPEN = ['o', 'a', 'e', 'i', 'as', 'is', 'os', 'us', 'u'];
/** What may finish a word: -oj, -ajn, -en, a verb ending ... */
const FINISHES = [...['o', 'a'].flatMap((v) => [[v], [v, 'j'], [v, 'n'], [v, 'j', 'n']]), ['e'], ['e', 'n'], ...['i', 'as', 'is', 'os', 'us', 'u'].map((v) => [v])];
const PRONOUNS = ['mi', 'vi', 'li', 'ŝi', 'ĝi', 'ni', 'ili', 'oni', 'si'];
const TABLE = ['ki', 'ti', 'i', 'ĉi', 'neni'];
const TABLE_ENDS = ['o', 'u', 'a', 'es', 'e', 'am', 'al', 'el', 'om'];
/** Which endings each finish of a table word may still take. */
const BENDS: Record<string, string[]> = { o: ['', 'n'], u: ['', 'j', 'n', 'jn'], a: ['', 'j', 'n', 'jn'], e: ['', 'n'] };

const key = (p: Part) => `${p.k}:${p.m}`;
const spell = (parts: Part[]) => parts.map((p) => (p.k === 'pre' ? `${p.m}-` : p.k === 'suf' ? `-${p.m}` : p.k === 'end' ? `.${p.m}` : p.m)).join(' ');
/** A word without its last endings, and those endings. */
function cut(parts: Part[]): { stem: Part[]; ends: string[] } {
	let at = parts.length;
	while (at > 0 && parts[at - 1].k === 'end') at--;
	return { stem: parts.slice(0, at), ends: parts.slice(at).map((p) => p.m) };
}
const words = (text: string) => text.toLowerCase().split(/[^a-zĉĝĥĵŝŭ]+/).filter(Boolean);
const lines = (u: Unit): Sentence[] => [...u.sentences, ...u.speak];
const said = (u: Unit) => lines(u).flatMap((x) => [x.eo, ...(x.alt ?? [])]);

/** What has been met so far. */
class Known {
	parts = new Map<string, Part>();
	/** Words shown whole, by how they are built. */
	exact = new Set<string>();
	/** Stems shown with an ending that can be swapped: "mal- san -ul". */
	stems = new Set<string>();
	add(u: Unit) {
		for (const m of u.roots) this.parts.set(`root:${m}`, { m, k: 'root' });
		for (const a of affixesOf(u)) this.parts.set(key(a), { m: a.m, k: a.k });
		for (const w of u.words) this.show(w);
	}
	show(w: Built) {
		this.exact.add(spell(w.parts));
		const { stem, ends } = cut(w.parts);
		if (stem.length && OPEN.includes(ends[0])) this.stems.add(spell(stem));
	}
	/** Every way to take a word apart into known pieces. */
	readings(word: string): Part[][] {
		const out: Part[][] = [];
		const go = (rest: string, got: Part[]) => {
			if (!rest) { if (got.some((p) => p.k !== 'end')) out.push(got); return; }
			const last = got[got.length - 1];
			for (const p of this.parts.values()) {
				if (!rest.startsWith(p.m)) continue;
				// the finishes of the table go on its five beginnings and nowhere else
				if (p.k === 'suf' && TABLE_ENDS.includes(p.m) && !(got.length === 1 && last.k === 'root' && TABLE.includes(last.m))) continue;
				if (last?.k === 'end' && p.k === 'end' && !['j', 'n'].includes(p.m)) continue;
				go(rest.slice(p.m.length), [...got, p]);
			}
		};
		go(word, []);
		return out;
	}
	taught(parts: Part[]): boolean {
		if (this.exact.has(spell(parts))) return true;
		const { stem, ends } = cut(parts), first = stem[0], last = stem[stem.length - 1];
		if (!last) return false;
		if (stem.length === 1 && PRONOUNS.includes(first.m)) return ends.length === 0 || ends[0] === 'a' || ends.join('') === 'n';
		if (stem.length === 2 && first.k === 'root' && TABLE.includes(first.m) && last.k === 'suf' && last.m in BENDS) return BENDS[last.m].includes(ends.join(''));
		return this.stems.has(spell(stem)) && FINISHES.some((f) => f.join() === ends.join());
	}
}

/** The affixes of a unit with their kinds: the course lists them in order, unit by unit. */
const affixesOf = (() => {
	const by = new Map<string, typeof COURSE.affixes>();
	let at = 0;
	for (const u of COURSE.units) { by.set(u.id, COURSE.affixes.slice(at, at + u.affixes.length)); at += u.affixes.length; }
	return (u: Unit) => by.get(u.id)!;
})();

test('the size of it', () => {
	assert.ok(COURSE.units.length >= 20 && COURSE.units.length <= 26);
	assert.ok(COURSE.roots.length >= 400, `${COURSE.roots.length} roots`);
	for (const u of COURSE.units) {
		assert.ok(u.roots.length >= 8, `${u.id}: ${u.roots.length} roots`);
		assert.ok(u.sentences.length >= 15, `${u.id}: ${u.sentences.length} sentences`);
		assert.ok(u.speak.length >= 5, `${u.id}: ${u.speak.length} to say`);
		assert.ok(u.title && u.aim && u.explain.length >= 2, u.id);
	}
});

test('every word is the sum of its parts', () => {
	for (const u of COURSE.units) for (const w of u.words) {
		assert.equal(w.parts.map((p) => p.m).join(''), w.w);
		assert.ok(w.parts.length && w.parts.every((p) => p.m && ['pre', 'root', 'suf', 'end'].includes(p.k)), w.w);
		assert.ok(w.en.trim(), w.w);
		const { ends } = cut(w.parts);
		assert.ok(!ends.length || ends.join('') === 'n' || ends.join('') === 'j' || ends.join('') === 'jn' || FINISHES.some((f) => f.join() === ends.join()), `${w.w} ends oddly`);
	}
});

test('nothing is brought in twice', () => {
	const once = (what: string, all: string[]) => {
		const seen = new Set<string>();
		for (const x of all) { assert.ok(!seen.has(x), `${what} twice: ${x}`); seen.add(x); }
	};
	once('root', COURSE.roots.map((r) => r.r));
	once('affix', COURSE.affixes.map(key));
	once('unit', COURSE.units.map((u) => u.id));
	once('word', COURSE.units.flatMap((u) => u.words.map((w) => w.w)));
	once('sentence', COURSE.units.flatMap((u) => lines(u).map((x) => x.eo)));
	for (const u of COURSE.units) for (const x of lines(u)) {
		once(`answer to "${x.en}"`, [x.eo, ...(x.alt ?? [])]);
		once(`answer to "${x.eo}"`, [x.en, ...(x.altEn ?? [])]);
	}
	assert.deepEqual(COURSE.units.flatMap((u) => u.roots), COURSE.roots.map((r) => r.r));
	assert.deepEqual(COURSE.units.flatMap((u) => u.affixes), COURSE.affixes.map((a) => a.m));
});

test('no part is used before its unit, and each is shown in it', () => {
	const known = new Known();
	for (const u of COURSE.units) {
		known.add(u);
		for (const w of u.words) for (const p of w.parts) assert.ok(known.parts.has(key(p)), `${u.id}: ${w.w} uses ${key(p)}`);
		const shown = new Set(u.words.flatMap((w) => w.parts.map(key)));
		for (const r of u.roots) assert.ok(shown.has(`root:${r}`), `${u.id}: no word shows ${r}`);
		for (const a of affixesOf(u)) assert.ok(shown.has(key(a)), `${u.id}: no word shows ${key(a)}`);
	}
});

test('every word of every sentence can be built from what has been met', () => {
	const known = new Known(), bad: string[] = [];
	for (const u of COURSE.units) {
		known.add(u);
		for (const text of said(u)) for (const w of words(text)) {
			const all = known.readings(w);
			if (!all.some((r) => known.taught(r))) bad.push(`${u.id}: ${w} (${all.length ? all.map(spell).join(' | ') : 'no reading'}) in "${text}"`);
		}
	}
	assert.deepEqual(bad, []);
});

test('no word can be read two ways, even with everything met', () => {
	const known = new Known(), forms = new Set(COURSE.units.flatMap((u) => [...said(u).flatMap(words), ...u.words.map((w) => w.w)]));
	for (const u of COURSE.units) known.add(u);
	assert.deepEqual([...forms].map((w) => known.readings(w).filter((r) => known.taught(r)).map(spell)).filter((r) => r.length !== 1), []);
});

test('every root is met in a sentence', () => {
	const known = new Known(), met = new Set<string>();
	for (const u of COURSE.units) {
		known.add(u);
		for (const text of said(u)) for (const w of words(text)) for (const r of known.readings(w)) if (known.taught(r)) for (const p of r) met.add(key(p));
	}
	assert.deepEqual(COURSE.roots.filter((r) => !met.has(`root:${r.r}`)).map((r) => r.r), []);
	assert.deepEqual(COURSE.affixes.filter((a) => !met.has(key(a))).map(key), []);
});

test('describing words agree with their things, and -n stays away where it cannot be', () => {
	const known = new Known(), bad: string[] = [];
	for (const u of COURSE.units) known.add(u);
	const read = (w: string) => { const r = known.readings(w).find((x) => known.taught(x)); return r ? cut(r) : { stem: [], ends: [] as string[] }; };
	const NEVER = ['al', 'de', 'el', 'da', 'kun', 'por', 'pri', 'per', 'pro', 'ĉe', 'ĝis', 'dum', 'malgraŭ', 'laŭ'];
	for (const u of COURSE.units) for (const text of said(u)) for (const clause of text.split(/[,;:.?!]/)) {
		const ws = words(clause);
		ws.forEach((w, i) => {
			const a = read(w), b = ws[i + 1] ? read(ws[i + 1]) : null;
			if (a.ends[0] === 'a' && b?.ends[0] === 'o' && a.ends.slice(1).join('') !== b.ends.slice(1).join('')) bad.push(`${w} ${ws[i + 1]}: "${text}"`);
			// "por vin helpi": the -n belongs to the verb that follows
			if (NEVER.includes(w) && !(w === 'por' && ws.slice(i + 1).some((x) => read(x).ends[0] === 'i'))) {
				let j = i + 1;
				while (j < ws.length - 1 && (ws[j] === 'la' || ws[j] === 'ĉi' || (read(ws[j]).ends[0] === 'a' && read(ws[j + 1]).ends[0] === 'o'))) j++;
				if (ws[j]?.endsWith('n') && read(ws[j]).ends.includes('n')) bad.push(`-n after ${w}: "${text}"`);
			}
		});
	}
	assert.deepEqual(bad, []);
});

test('sentences are written out properly', () => {
	for (const u of COURSE.units) for (const x of lines(u)) {
		for (const t of [x.eo, ...(x.alt ?? []), x.en, ...(x.altEn ?? [])]) {
			assert.equal(t, t.normalize('NFC').trim());
			assert.match(t, /^\p{Lu}.*[.!?]$/u, t);
			assert.doesNotMatch(t, / {2}|[<>]/, t);
		}
		for (const t of [x.eo, ...(x.alt ?? [])]) assert.doesNotMatch(t, /[qwxy]/i, t);
	}
});
