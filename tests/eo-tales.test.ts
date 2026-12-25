import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSE } from '../src/books/rosetta/eo/course.ts';
import { ESPERANTO } from '../src/books/rosetta/eo/tongue.ts';
import { TALES, type Tale } from '../src/books/rosetta/eo/tales/index.ts';
import { Plan } from '../src/books/rosetta/learn/plan.ts';
import { WORD, type Piece } from '../src/books/rosetta/learn/morph.ts';
import { known } from '../src/books/rosetta/learn/fsrs.ts';
import { isName, questions, room, scored, Shelf, walk, type Step } from '../src/books/rosetta/learn/tales.ts';
import { lay } from '../src/books/rosetta/learn/reader.ts';
import { seeded } from '../src/books/rosetta/learn/task.ts';
import { rosettaBook } from '../src/books/rosetta/page.ts';
import { Grid } from '../src/core/pterm.ts';
import { find, forget } from '../src/core/widgets.ts';
import { Store, memoryLocal } from '../src/store/store.ts';
import type { Host } from '../src/shell/book.ts';

/*
 * A story belongs to a unit, and promises to use no root, affix or ending that is first met later. The course's own
 * parser takes every word of it apart (questions, answers, titles and speakers too) and holds it to that.
 */

const plan = new Plan(ESPERANTO, COURSE), lex = plan.lex;
const unitOf = (t: Tale) => COURSE.units.findIndex((u) => u.id === t.unit);
/** Everything in a story that is in Esperanto, and where it is. */
const texts = (t: Tale): [string, string][] => [
	['title', t.title], ...(t.who ?? []).map((w): [string, string] => ['who', w]), ...t.lines.map((l, i): [string, string] => [`line ${i + 1}`, l[0]]),
	...t.asks.flatMap((a, i): [string, string][] => ('say' in a ? [[`question ${i + 1}`, a.say]] : a.en ? [a.ask, ...a.opts].map((x): [string, string] => [`question ${i + 1}`, x]) : []))
];
const words = (text: string) => text.match(WORD) ?? [];
const cut = (ps: Piece[]) => { let n = ps.length; while (n > 0 && ps[n - 1].k === 'end') n--; return { stem: ps.slice(0, n).map((p) => p.id).join(), ends: ps.slice(n).map((p) => p.m) }; };

test('two to a unit, a story and a dialogue, in the order of the course', () => {
	assert.deepEqual(TALES.map((t) => t.unit), COURSE.units.flatMap((u) => [u.id, u.id]));
	assert.equal(new Set(TALES.map((t) => t.id)).size, TALES.length);
	for (const u of COURSE.units) assert.deepEqual(TALES.filter((t) => t.unit === u.id).map((t) => !!t.who), [false, true], u.id);
	for (const t of TALES) {
		assert.ok(t.lines.length >= 10 && t.lines.length <= 16, `${t.id}: ${t.lines.length} lines`);
		assert.ok(t.asks.length >= 4, `${t.id}: ${t.asks.length} questions`);
		for (const [, , by] of t.lines) assert.ok(t.who ? by !== undefined && by < t.who.length : by === undefined, `${t.id}: who says it`);
		if (t.who) t.who.forEach((_, i) => assert.ok(t.lines.some((l) => l[2] === i), `${t.id}: ${t.who![i]} says nothing`));
	}
});

test('no story uses a root, affix or ending before its unit', () => {
	const bad: string[] = [];
	for (const t of TALES) for (const [at, text] of texts(t)) for (const w of words(text)) {
		if (isName(t, w)) continue;
		const r = lex.read(w), n = unitOf(t);
		for (const p of r.pieces) if (!p.sure || !plan.home.has(p.id) || plan.home.get(p.id)! > n) bad.push(`${t.id}, ${at}: ${w} (${p.id}, unit ${(plan.home.get(p.id) ?? NaN) + 1})`);
	}
	assert.deepEqual(bad, []);
});

test('a word the course never shows is explained, and nothing else is', () => {
	for (const t of TALES) {
		const made = new Map(Object.keys(t.built ?? {}).map((w) => [cut(lex.read(w).pieces).stem, w])), used = new Set<string>();
		for (const [at, text] of texts(t)) for (const w of words(text)) {
			if (isName(t, w)) continue;
			const r = lex.read(w), key = cut(r.pieces).stem;
			if (made.has(key)) used.add(made.get(key)!);
			else assert.ok(!r.guess, `${t.id}, ${at}: "${w}" is made from parts (${r.pieces.map((p) => p.m).join('-')}) and not explained`);
		}
		assert.deepEqual(Object.keys(t.built ?? {}).filter((w) => !used.has(w)), [], `${t.id}: explained but not used`);
	}
});

test('names are not words, and are all used', () => {
	for (const t of TALES) for (const n of t.names ?? []) {
		assert.match(n, /^\p{Lu}/u);
		assert.ok(!lex.read(n).sure, `${n} can be read as a word`);
		assert.ok(texts(t).some(([, x]) => words(x).some((w) => w === n || w === n + 'n')), `${t.id}: ${n}`);
	}
});

test('every story leans on its own unit, and together they use most of what is taught', () => {
	const all = new Set<string>();
	for (const t of TALES) {
		const ids = new Set(texts(t).flatMap(([, x]) => words(x)).filter((w) => !isName(t, w)).flatMap((w) => lex.read(w).pieces.map((p) => p.id)));
		const own = plan.stages[unitOf(t)].ids.filter((id) => ids.has(id));
		assert.ok(own.length >= 4, `${t.id}: only ${own.join(' ')}`);
		ids.forEach((id) => all.add(id));
	}
	assert.ok(plan.ids.filter((id) => all.has(id)).length / plan.ids.length > 0.75, `${plan.ids.filter((id) => all.has(id)).length} of ${plan.ids.length}`);
});

test('describing words agree, and -n stays away where it cannot be', () => {
	const NEVER = ['al', 'de', 'el', 'da', 'kun', 'por', 'pri', 'per', 'pro', 'ĉe', 'ĝis', 'dum', 'malgraŭ', 'laŭ', 'sen', 'krom', 'je'];
	const bad: string[] = [];
	for (const t of TALES) for (const [at, text] of texts(t)) for (const clause of text.split(/[,;:.?!"]/)) {
		const ws = words(clause), ends = ws.map((w) => (isName(t, w) ? (w.endsWith('n') ? ['o', 'n'] : ['o']) : cut(lex.read(w).pieces).ends));
		ws.forEach((w, i) => {
			const [a, b] = [ends[i], ends[i + 1] ?? []];
			if (a[0] === 'a' && b[0] === 'o' && a.slice(1).join() !== b.slice(1).join()) bad.push(`${t.id}, ${at}: ${w} ${ws[i + 1]}`);
			if (!NEVER.includes(w.toLowerCase()) || (w === 'por' && ends.slice(i + 1).some((e) => e[0] === 'i'))) return;
			let j = i + 1;
			while (j < ws.length - 1 && (['la', 'ĉi'].includes(ws[j]) || (ends[j][0] === 'a' && ends[j + 1][0] === 'o'))) j++;
			if (ends[j]?.includes('n')) bad.push(`${t.id}, ${at}: ${w} ... ${ws[j]}`);
		});
	}
	assert.deepEqual(bad, []);
});

test('sia is not used before it is taught, nor lia in its place', () => {
	// until unit 21 a story has to go round "his own": no "he ... his thing-n" with he the doer
	for (const t of TALES) if (unitOf(t) < 20) for (const [at, text] of texts(t)) for (const clause of text.split(/[;:.?!"]/)) assert.doesNotMatch(clause, /\b(li|ŝi|ĝi|ili)\b.*\b(lia|ŝia|ĝia|ilia)j?n\b/i, `${t.id}, ${at}: "${text}"`);
});

test('texts are written out properly', () => {
	for (const t of TALES) {
		for (const x of [t.title, t.en, ...t.lines.flatMap((l) => [l[0], l[1]]), ...t.asks.flatMap((a) => ('say' in a ? [a.say, a.en] : [a.ask, ...a.opts]))]) {
			assert.equal(x, x.normalize('NFC').trim());
			assert.ok(x && /^["]?\p{Lu}/u.test(x), `${t.id}: ${x}`);
			assert.doesNotMatch(x, / {2}|[<>“”‘’—–]/, `${t.id}: ${x}`);
			assert.equal((x.match(/"/g) ?? []).length % 2, 0, `${t.id}: ${x}`);
		}
		for (const l of t.lines) for (const x of [l[0], l[1]]) assert.match(x, /[.!?:]"?$/, `${t.id}: ${x}`);
		for (const [, x] of texts(t)) assert.doesNotMatch(x, /[qwxy]/i, `${t.id}: ${x}`);
		for (const a of t.asks) {
			assert.ok(a.at >= 1 && a.at <= t.lines.length, `${t.id}: line ${a.at}`);
			if ('say' in a) assert.ok(a.en, t.id);
			else { assert.equal(a.opts.length, 3, `${t.id}: ${a.ask}`); assert.equal(new Set(a.opts).size, 3, `${t.id}: ${a.ask}`); }
		}
	}
});

// ---------------------------------------------------------------- the reader

const shelf = new Shelf(plan, TALES), told = (id: string) => shelf.all.find((t) => t.tale.id === id)!;

test('every word of every story has something to say when tapped', () => {
	for (const t of shelf.all) for (const l of t.lines) for (const w of words(l.eo)) {
		const v = shelf.sense(t, w);
		assert.ok(v.en, `${t.tale.id}: ${w}`);
		assert.equal(v.pieces.map((p) => p.m).join(''), w.toLowerCase() === w || !v.name ? w.toLowerCase() : w, w);
	}
	const t = told('longa-vorto');
	assert.deepEqual([shelf.sense(t, 'neĝhundon').en, shelf.sense(t, 'neĝhundon').of, shelf.sense(t, 'neĝhundon').made], ['snow dog', 'neĝhundo', true]);
	assert.deepEqual([shelf.sense(t, 'okulojn').en, shelf.sense(t, 'okulojn').of], ['eye', 'okulo']);
	assert.equal(shelf.sense(told('petro-vendas'), 'Petro').en, 'a name');
	assert.deepEqual(shelf.sense(told('petro-vendas'), 'Nigran').pieces.map((p) => p.m), ['nigr', 'a', 'n']);
});

test('a story is ready when its parts are met, and the next is near where he has got to', () => {
	const m = plan.take([0, 1, 2, 3, 4, 5, 6, 7], {}, '2026-01-01'), none = () => undefined;
	assert.equal(shelf.next({}, none), undefined);
	assert.equal(shelf.next(plan.take([0], {}, '2026-01-01'), none, 1)!.tale.id, 'birdo');
	assert.equal(shelf.next(m, none, 8)!.at, 6);
	assert.equal(shelf.next(m, (id) => (told(id).at >= 6 ? { read: 'x' } : undefined), 8)!.at, 0);
	assert.ok(shelf.ahead(told('kial'), m).length > 0);
	// met all the way: every story is ready
	const all = Object.fromEntries(plan.ids.map((id) => [id, known(5, '2026-01-01')]));
	for (const t of shelf.all) assert.deepEqual(shelf.ahead(t, all), []);
});

test('questions: the right answer is among them, and a line to hear comes only with a voice', () => {
	for (const t of shelf.all) for (const voice of [true, false]) {
		const qs = questions(t, seeded(7), voice);
		assert.equal(qs.some((q) => q.kind === 'hear'), voice, t.tale.id);
		assert.equal(qs.filter((q) => q.kind === 'who').length, t.who.length ? 1 : 0, t.tale.id);
		for (const q of qs) {
			assert.ok(q.options.includes(q.right) && new Set(q.options).size === q.options.length, q.text);
			assert.ok(t.lines[q.at], q.text);
			if (q.kind === 'who') assert.equal(q.right, t.who[t.tale.lines[q.at][2]!]);
			if (q.kind === 'hear') assert.equal(t.lines[q.at].eo, q.right);
		}
	}
	assert.deepEqual(scored(scored({}, 5, 6, 'a'), 3, 6, 'b'), { best: [5, 6], day: 'b', times: 2 });
});

test('walking a text aloud: every line in turn, room after each, and a stop at his own', async () => {
	const log: string[] = [];
	const go = (mine?: (i: number) => boolean, from = 0) => new Promise<boolean>((done) => {
		const s: Step = { say: async (i) => { log.push(`say ${i}`); return 1; }, wait: async (n) => { log.push(`wait ${n}`); }, show: (i, d) => { if (d === 'wait' && mine?.(i)) { log.push(`mine ${i}`); done(false); } }, end: done };
		walk(3, from, s, (_, secs) => secs * 2, mine);
	});
	assert.equal(await go(), true);
	assert.deepEqual(log.splice(0), ['say 0', 'wait 2', 'say 1', 'wait 2', 'say 2', 'wait 2']);
	assert.equal(await go((i) => i === 1), false);
	assert.deepEqual(log.splice(0), ['say 0', 'wait 2', 'mine 1']);
	assert.equal(await go((i) => i === 1, 2), true);
	assert.ok(room(plan, 'La kato dormas.', 1) > 1.5 && room(plan, 'La kato dormas.', 0) > 1);
});

test('text is laid out inside its column', () => {
	for (const t of shelf.all) for (const l of t.lines) for (const w of [30, 44]) for (const p of lay(l.eo, w, 7)) assert.ok(p.x + p.t.length <= w, `${p.t} at ${p.x}`);
	assert.deepEqual(lay('La kato dormas', 9, 3).map((p) => [p.t, p.x, p.y]), [['La', 3, 0], ['kato', 0, 1], ['dormas', 0, 2]]);
});

async function open(cols = 36, rows = 36) {
	const store = new Store(memoryLocal(), () => 1000);
	await store.open(['lessons', 'rosetta']);
	const book = rosettaBook(), g = new Grid();
	let typing: string | null = null;
	const h: Host = { store, today: () => new Date(2026, 0, 5), go() {}, redraw() {}, ask(v) { typing = v; }, typing: () => typing, finish() { typing = null; }, retype() {}, keys() {}, hold() {} };
	const draw = () => { g.resize(cols, rows); forget(g); book.draw(g, h); return g; };
	draw();
	const tap = (label: string) => { const at = find(g, label); assert.ok(at, `no "${label}"`); const hit = g.hitAt(at.x, at.y); assert.ok(hit, `"${label}" does nothing`); hit(); draw(); };
	return { store, book, g, draw, tap, has: (label: string) => !!find(g, label) };
}

test('a story from the shelf: a word taken apart, the questions, and the score kept', async () => {
	for (const [cols, rows] of [[36, 36], [36, 32], [45, 40], [80, 25]]) {
		const b = await open(cols, rows);
		b.tap('Esperanto'); b.tap('Read');
		assert.ok(b.has('Kato kaj birdo'));
		b.tap('Kato kaj birdo');
		b.tap('dormas');
		assert.ok(b.has('sleeps') && b.has('now'));
		b.tap('dormas');
		for (let n = 0; n < 4 && !b.has('Questions'); n++) b.tap(' > ');
		b.tap('Questions');
		for (let n = 0; n < 9; n++) {
			const q = (b.book.asking() as { q: { right: string; options: string[]; at: number } | null }).q;
			if (!q) break;
			b.tap(n ? q.right : q.options.find((o) => o !== q.right)!);
			assert.ok(b.has(n ? 'Right' : 'Not quite'));
			b.tap('Next');
		}
		const kept = b.store.get('rosetta', 'eo:tale:birdo') as { read: string; best: number[] };
		assert.deepEqual([kept.read, kept.best], ['2026-01-05', [3, 4]]);
		assert.equal((b.store.get('rosetta', 'eo:day:2026-01-05') as { n: number }).n, 4);
		assert.ok(b.has('You looked up') && b.has('Next story'));
		// what is kept of a story is no part's memory: nothing counts as met
		b.tap('< Stories');
		assert.ok(b.has('0 of 480 met'));
		assert.ok(b.has('3/4'));
	}
});

test('every story opens in every way at every size', async () => {
	for (const [cols, rows] of [[36, 32], [80, 25]]) {
		const b = await open(cols, rows);
		b.tap('Esperanto'); b.tap('Read');
		for (const t of TALES) {
			for (let n = 0; n < 20 && !b.has(t.title); n++) b.tap(' > ');
			b.tap(t.title);
			for (const w of ['Listen', 'Speak', 'Echo', 'Check', 'Read']) b.tap(w);
			if (t.who) { b.tap('Speak'); for (const w of t.who.slice(0, 2)) b.tap(`Be ${w}`); }
			b.tap('< Stories');
		}
	}
});

test('his own part: the walk stops at it, his line in English first', async () => {
	const b = await open();
	b.tap('Esperanto'); b.tap('Read'); b.tap('La hundo flugas!'); b.tap('Speak'); b.tap('Be Infano'); b.tap('Start');
	await new Promise((r) => setTimeout(r, 5));
	b.draw();
	assert.ok(b.has('Infano (you)') && b.has('Look, a dog!') && !b.has('Jen hundo!'));
	b.tap('Show');
	assert.ok(b.has('Record yourself') && b.has('Go on'));
	b.tap('< Stories');
});

test('practising a story asks its sentences, and those count', async () => {
	const b = await open(36, 36);
	b.store.putAll('rosetta', Object.fromEntries(plan.stages[0].ids.map((id) => [`eo:${id}`, known(1, '2026-01-01')])));
	b.tap('Esperanto');
	b.tap('Read a story');
	b.tap('Check');
	for (let n = 0; n < 9; n++) { const q = (b.book.asking() as { q: { right: string } | null }).q; if (!q) break; b.tap(q.right); b.tap('Next'); }
	b.tap('Practise');
	const q = b.book.asking() as { kind: string; of: number };
	assert.ok(['write', 'read', 'hear'].includes(q.kind) && q.of >= 3, JSON.stringify(q));
});
