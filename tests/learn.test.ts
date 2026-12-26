import { test } from 'node:test';
import assert from 'node:assert/strict';
import { known, later, recall, review, type Mem } from '../src/books/rosetta/learn/fsrs.ts';
import { Lexicon } from '../src/books/rosetta/learn/morph.ts';
import { checkEnglish, checkText, checkWord, distance, faults } from '../src/books/rosetta/learn/check.ts';
import { Plan, fromCards, learnt, streak, type Memory } from '../src/books/rosetta/learn/plan.ts';
import * as T from '../src/books/rosetta/learn/task.ts';
import { PACE } from '../src/books/rosetta/learn/run.ts';
import { ESPERANTO, xSystem } from '../src/books/rosetta/eo/tongue.ts';
import { COURSE } from '../src/books/rosetta/eo/course.ts';
import { FIXTURE } from './fixture/course.ts';
import { COURSES, rosettaBook, standing } from '../src/books/rosetta/page.ts';
import { Grid } from '../src/core/pterm.ts';
import { find, forget } from '../src/core/widgets.ts';
import { Store, memoryLocal } from '../src/store/store.ts';
import type { Host } from '../src/shell/book.ts';

const lex = new Lexicon(ESPERANTO, FIXTURE);
const parts = (w: string) => lex.read(w).pieces.map((p) => p.m).join('|');

test('fsrs: the numbers are those of the reference scheduler (py-fsrs, FSRS-6 default weights)', () => {
	const run = (seq: [1 | 2 | 3 | 4, number][]) => {
		let m: Mem | undefined, day = '2026-01-01';
		return seq.map(([g, gap]) => { day = later(day, gap); m = review(m, g, day); return [m[0], m[1]]; });
	};
	const near = (a: number[][], b: number[][]) => a.forEach((x, i) => x.forEach((v, j) => assert.ok(Math.abs(v - b[i][j]) <= Math.max(0.03, b[i][j] * 0.01), `step ${i}: ${v} for ${b[i][j]}`)));
	near(run([[3, 0], [3, 2], [3, 10], [1, 45], [3, 1], [2, 5], [4, 9]]), [[2.307, 2.118], [10.964, 2.111], [43.932, 2.104], [2.881, 7.39], [4.91, 7.378], [9.388, 8.244], [26.825, 7.643]]);
	near(run([[1, 0], [3, 0], [2, 1], [3, 4]]), [[0.212, 6.413], [0.247, 6.402], [1.314, 7.597], [5.902, 7.584]]);
	const m = known(10, '2026-01-01');
	assert.ok(Math.abs(recall(m, '2026-01-11') - 0.9) < 0.001);
	assert.equal(review(undefined, 1, '2026-01-01')[3], '2026-01-02');
});

test('esperanto: the x-system, syllables and stress', () => {
	assert.equal(xSystem('cxu Sxi sercxas gxin, anta^u? Laux'), 'ĉu Ŝi serĉas ĝin, anta^u? Laŭ');
	assert.equal(xSystem('anstataux'), 'anstataŭ');
	const s = (w: string) => { const { parts, stress } = ESPERANTO.syllables(w); return parts.map((p, i) => (i === stress ? p.toUpperCase() : p)).join('-'); };
	assert.equal(s('esperanto'), 'es-pe-RAN-to');
	assert.equal(s('familio'), 'fa-mi-LI-o');
	assert.equal(s('mia'), 'MI-a');
	assert.equal(s('ankoraŭ'), 'an-KO-raŭ');
	assert.equal(s('patro'), 'PA-tro');
	assert.equal(s('la'), 'LA');
});

test('morph: course words as the course splits them, others by the cheapest cut', () => {
	assert.equal(parts('hundojn'), 'hund|o|j|n');
	assert.equal(parts('malsanulejon'), 'mal|san|ul|ej|o|n');
	assert.equal(parts('kolego'), 'koleg|o');
	assert.equal(parts('lernantoj'), 'lern|ant|o|j');
	assert.equal(parts('mian'), 'mi|a|n');
	assert.equal(parts('min'), 'mi|n');
	assert.equal(parts('kiam'), 'ki|am');
	assert.equal(parts('ĉiujn'), 'ĉi|u|j|n');
	assert.equal(parts('nenien'), 'neni|e|n');
	assert.equal(parts('laŭ'), 'laŭ');
	assert.equal(parts('urbodomo'), 'urb|o|dom|o');
	assert.equal(parts('ejo'), 'ej|o');
	assert.equal(lex.read('ejo').pieces[0].id, 's:ej');
	assert.equal(lex.read('malbona').sure, true);
	assert.deepEqual([parts('blovas'), lex.read('blovas').sure], ['blov|as', false]);
	assert.deepEqual(lex.ids('Mi vidas la hundon.'), ['r:mi', 'r:vid', 'e:as', 'r:la', 'r:hund', 'e:o', 'e:n']);
});

test('check: a word says whether its root, an affix or its ending was wrong', () => {
	const f = (want: string, got: string) => { const c = checkWord(lex, want, got); return { ok: c.ok, close: c.close, ...faults(c.marks), n: c.notes[0] ?? '' }; };
	assert.deepEqual(f('hundojn', 'hundojn'), { ok: true, close: false, root: [], affix: [], ending: [], n: '' });
	assert.deepEqual(f('hundojn', 'hundoj').ending, ['e:n']);
	assert.deepEqual(f('hundojn', 'hundon').ending, ['e:j']);
	assert.deepEqual(f('hundojn', 'katojn'), { ok: false, close: false, root: ['r:hund'], affix: [], ending: [], n: 'kat is "cat". The root here is hund, "dog".' });
	assert.deepEqual([f('hundo', 'hundon').ending, f('hundo', 'hundon').root], [['e:n'], []]);
	assert.match(f('vidis', 'vidas').n, /-as is now, -is is past/);
	assert.deepEqual(f('vidis', 'vidas').root, []);
	assert.deepEqual([f('bona', 'bono').ending, f('bona', 'bon').ending], [['e:a'], ['e:a']]);
	assert.deepEqual([f('malsana', 'sana').affix, f('malsana', 'sana').root], [['p:mal'], []]);
	assert.deepEqual([f('lernejo', 'lernulo').affix, f('lernejo', 'lernulo').root, f('lernejo', 'lernulo').ending], [['s:ej'], [], []]);
	assert.equal(f('sana', 'malsana').ok, false);
	// slips let through, and pointed out
	const hat = f('ŝatas', 'satas'); assert.ok(hat.ok && hat.close && /ŝ, not s/.test(hat.n));
	const typo = f('parolas', 'parrolas'); assert.ok(typo.ok && typo.close);
	assert.equal(f('ŝatas', 'sxatas').close, false);
	// an unknown root still has its ending judged
	assert.deepEqual([f('hundojn', 'cxevalojn').root, f('hundojn', 'cxevalojn').ending], [['r:hund'], []]);
	// table words: each half by itself
	assert.deepEqual([f('kiam', 'tiam').root, f('kiam', 'tiam').ending], [['t:ki-'], []]);
	assert.deepEqual([f('kiam', 'kiom').root, f('kiam', 'kiom').ending], [[], ['t:-am']]);
	assert.match(f('kiam', 'kiom').n, /-am is when, -om is how much/);
	assert.deepEqual(f('kiujn', 'kiuj').ending, ['e:n']);
	assert.equal(f('mi', 'vi').root[0], 'r:mi');
});

test('check: sentences: order is free with an object, small words stay put, words are matched up', () => {
	const c = (got: string, want = ['Mi vidas la hundojn.']) => checkText(lex, want, got);
	assert.ok(c('mi vidas la hundojn').ok);
	assert.ok(c('La hundojn mi vidas').ok);
	assert.match(c('La hundojn mi vidas').notes[0], /order is free/);
	assert.equal(c('hundojn la mi vidas').ok, false);
	assert.deepEqual(faults(c('Mi vidas la hundoj').marks), { root: [], affix: [], ending: ['e:n'] });
	assert.deepEqual(faults(c('Mi vidis la hundojn').marks), { root: [], affix: [], ending: ['e:as'] });
	assert.match(c('Mi vidas hundojn').notes.join(), /"la" is missing/);
	assert.match(c('Mi vidas la bonajn hundojn').notes.join(), /"bonajn" is not needed/);
	assert.ok(c('mi amas vin', ['Vi min amas.', 'Mi amas vin.']).ok);
	assert.equal(c('').ok, false);
	assert.equal(distance('hundo', 'hudno'), 1);
});

test('check: English answers forgive articles, contractions and -ing, not sense', () => {
	const e = (got: string, ...wants: string[]) => checkEnglish(wants, got);
	assert.ok(e("I'm reading a book", 'I am reading a book.').ok);
	assert.ok(e('I read a book', 'I am reading a book.').ok);
	assert.ok(e('Do you speak Esperanto', 'Are you speaking Esperanto?').ok);
	assert.ok(e('she does not eat', "She doesn't eat.").ok);
	assert.ok(e('the hosue is big', 'The house is big.').close);
	assert.equal(e('the cat is big', 'The dog is big.').ok, false);
	assert.deepEqual(e('the cat is big', 'The dog is big.').lost, ['dog']);
	assert.equal(e('the big is dog', 'The dog is big.').ok, false);
});

test('plan: parts are taught once, where first needed; due and current follow the memory', () => {
	const plan = new Plan(ESPERANTO, FIXTURE), day = '2026-01-10';
	assert.deepEqual(plan.stages[0].ids.slice(0, 3), ['r:hund', 'e:o', 'r:kat']);
	assert.ok(plan.stages[2].ids.includes('t:ki-') && plan.stages[2].ids.includes('t:-am'));
	assert.equal(new Set(plan.ids).size, plan.ids.length);
	assert.equal(plan.current({}), 0);
	const m = plan.take([0], {}, day);
	assert.deepEqual([plan.current(m), plan.due(m, day).length, plan.due(m, later(day, 9)).length], [1, 0, plan.stages[0].ids.length]);
	const up = learnt(m, [{ id: 'r:hund', ok: true }, { id: 'e:o', ok: false }], 'made', later(day, 3));
	assert.ok(up['r:hund'][0] > m['r:hund'][0] && up['e:o'][0] < m['e:o'][0]);
	assert.equal(up['e:o'][5], 1);
	// right again the same day changes nothing
	assert.deepEqual(learnt(up, [{ id: 'r:hund', ok: true }], 'made', later(day, 3)), {});
	assert.equal(streak(new Set(['2026-01-08', '2026-01-09']), day), 2);
	assert.equal(streak(new Set(['2026-01-08']), day), 0);
	const old = fromCards(plan, [{ id: 'a', t: 'hundo' }, { id: 'b', t: 'kato' }], { a: [3, '2026-01-12', ''], b: [0, '2026-01-10', ''] }, day);
	assert.deepEqual(old['r:hund'].slice(0, 4), [7, 5, '2026-01-05', '2026-01-12']);
	assert.equal(old['r:kat'], undefined);
});

/** Goes through a sitting giving right answers (or wrong ones where told), as the app does. */
const rightAnswer = (t: T.Task): string => {
	switch (t.kind) {
		case 'choose': return t.right;
		case 'apart': return t.cuts.join(',');
		case 'gap': return t.word.slice(t.stem.length);
		case 'read': return t.line.en;
		default: return T.answerOf(t);
	}
};
test('sittings: every question can be answered right, and three weeks of them teach the course', () => {
	const plan = new Plan(ESPERANTO, FIXTURE);
	let memory: Memory = {}, day = '2026-01-01';
	const kinds = new Set<string>();
	for (let d = 0; d < 21; d++, day = later(day, 1)) {
		const k: T.Maker = { plan, memory, today: day, rng: T.seeded(d + 1), can: { voice: true, mic: true }, fresh: new Set(), used: new Map() };
		const q = T.sitting(k, { size: 18, fresh: 4 });
		assert.ok(q.length >= 5 && q.length <= 34, `day ${d}: ${q.length} questions`);
		for (const t of q) {
			kinds.add(t.kind + ('options' in t && t.options && t.kind !== 'choose' ? ' chosen' : 'tiles' in t && t.tiles && t.kind !== 'build' ? ' tiles' : ''));
			const r = T.mark(plan, t, rightAnswer(t));
			assert.ok(r.ok, `${t.kind} ${JSON.stringify(t)}: ${r.notes.join(' ')}`);
			if (t.kind === 'choose') assert.equal(new Set(t.options).size, t.options.length);
			if (t.kind === 'gap' && t.options) assert.ok(t.options.includes(t.word.slice(t.stem.length)));
			memory = { ...memory, ...learnt(memory, r.marks.filter((x) => plan.home.has(x.id)), r.how, day) };
			const e = T.easier(k, t);
			if (e) assert.ok(T.mark(plan, e, rightAnswer(e)).ok, `easier ${e.kind}`);
		}
	}
	assert.deepEqual(plan.ids.filter((id) => !memory[id]), []);
	for (const kind of ['meet', 'choose', 'build', 'word', 'gap', 'write tiles', 'write', 'form', 'table', 'say', 'hear']) assert.ok(kinds.has(kind), `no ${kind} in three weeks: ${[...kinds].join(', ')}`);
	const k: T.Maker = { plan, memory, today: day, rng: T.seeded(9), can: { voice: false, mic: false }, fresh: new Set(), used: new Map() };
	for (const what of ['verbs', 'nouns', 'table', 'affixes', 'weak'] as const) for (const t of T.drill(k, what)) assert.ok(T.mark(plan, t, rightAnswer(t)).ok, `${what}: ${t.kind}`);
	assert.ok(T.trial(k, 2).length >= 5);
});

test('marking: only the wrong part goes back', () => {
	const plan = new Plan(ESPERANTO, FIXTURE);
	const line = plan.lines[2];
	const wrong = T.mark(plan, { kind: 'write', ids: [], line, tiles: null }, 'Mi vidas la hundoj');
	assert.deepEqual(wrong.marks.filter((m) => !m.ok).map((m) => m.id), ['e:n']);
	const gap = T.mark(plan, { kind: 'gap', ids: ['e:n'], line, at: 3, stem: 'hund', word: 'hundojn', options: null }, 'on');
	assert.deepEqual([gap.ok, gap.marks.filter((m) => !m.ok).map((m) => m.id)], [false, ['e:j']]);
	assert.ok(T.mark(plan, { kind: 'gap', ids: ['e:n'], line, at: 3, stem: 'hund', word: 'hundojn', options: null }, 'hundojn').ok);
	const k: T.Maker = { plan, memory: plan.take([0, 1], {}, '2026-01-01'), today: '2026-01-01', rng: T.seeded(3), can: { voice: false, mic: false }, fresh: new Set(), used: new Map() };
	const first = T.taskFor({ ...k, memory: { ...k.memory, 'e:n': [1, 5, '2026-01-01', '2026-01-02', 1, 0] } }, 'e:n');
	assert.ok(first && first.ids.includes('e:n'));
	const read = T.mark(plan, { kind: 'read', ids: [], line, tiles: null }, 'I see the cats');
	assert.deepEqual(read.marks, [{ id: 'r:hund', ok: false }]);
	const form = T.mark(plan, { kind: 'form', ids: ['e:is'], en: 'to see', who: { w: 'mi', en: 'I' }, cue: 'yesterday', tense: 'is', word: 'vidis', options: null }, 'vidas');
	assert.deepEqual(form.marks.filter((m) => !m.ok).map((m) => m.id), ['e:is']);
	const apart = T.mark(plan, { kind: 'apart', ids: [], word: 'malsanulejo', en: '', cuts: [3, 6, 8, 10] }, '3,6,10');
	assert.deepEqual(apart.marks.filter((m) => !m.ok).map((m) => m.id), ['s:ul', 's:ej']);
});

// ---------------------------------------------------------------- the course itself, and the pages

test('the real course: every word reads as it is written, every sentence and accepted answer is accepted', () => {
	const plan = new Plan(ESPERANTO, COURSE);
	for (const l of plan.lines) {
		for (const a of [l.eo, ...l.alt]) assert.ok(checkText(plan.lex, [l.eo, ...l.alt], a).ok, a);
		for (const a of [l.en, ...l.altEn]) assert.ok(checkEnglish([l.en, ...l.altEn], a).ok, a);
	}
	for (const w of plan.words) { const r = plan.lex.read(w.w); assert.equal(r.pieces.map((p) => p.m).join(''), w.w.toLowerCase()); assert.ok(r.sure, w.w); }
	// words the course does not list are cut by its parts
	assert.deepEqual(['skribotablo', 'maldormanta', 'relegebla', 'ĉiutage'].map((w) => plan.lex.read(w).pieces.map((p) => p.m).join('|')), ['skrib|o|tabl|o', 'mal|dorm|ant|a', 're|leg|ebl|a', 'ĉi|u|tag|e']);
	let memory: Memory = {}, day = '2026-01-01';
	for (let d = 0; d < 60; d++, day = later(day, 1)) {
		const k: T.Maker = { plan, memory, today: day, rng: T.seeded(d + 7), can: { voice: d % 2 === 0, mic: false }, fresh: new Set(), used: new Map() };
		for (const t of T.sitting(k, { size: 20, fresh: 4 })) {
			const r = T.mark(plan, t, rightAnswer(t));
			assert.ok(r.ok, `${JSON.stringify(t)}: ${r.notes.join(' ')}`);
			memory = { ...memory, ...learnt(memory, r.marks.filter((x) => plan.home.has(x.id)), r.how, day) };
		}
	}
	assert.ok(Object.keys(memory).length > 150, `${Object.keys(memory).length} parts met in 60 days`);
	assert.ok(plan.due(memory, day).length < 60);
});

test('not knowing a sentence sends back what it was asked for, not every word in it', () => {
	const plan = new Plan(ESPERANTO, COURSE), line = plan.lines.find((l) => l.eo.split(' ').length > 3)!, id = line.ids.find((x) => x[0] === 'r')!;
	assert.deepEqual(T.mark(plan, { kind: 'write', ids: [id], line, tiles: null }, '').marks, [{ id, ok: false }]);
});

PACE.settle = 0;
/** The book on a page, tapped by the words on it. */
async function open(names: Record<string, unknown> = {}) {
	const store = new Store(memoryLocal()), day = { now: new Date(2026, 0, 5, 9) };
	await store.open(['rosetta', 'lessons']);
	for (const [k, v] of Object.entries(names)) { const [col, id] = k.split('/'); store.put(col, id, v); }
	const book = rosettaBook(), g = new Grid();
	let done: ((v: string | null) => void) | null = null, typed = '';
	const h: Host = { store, today: () => day.now, go() {}, redraw() {}, ask: (v, f) => { typed = v; done = f; }, typing: () => (done ? typed : null), finish: (ok) => { const f = done; done = null; f?.(ok ? typed : null); }, retype: (v) => { typed = v; } };
	const draw = (cols = 36, rows = 36) => { g.resize(cols, rows); forget(g); book.draw(g, h); return g; };
	const tap = (label: string) => { draw(); const at = find(g, label); assert.ok(at, `"${label}" is on the page:\n${g.toText()}`); g.hitAt(at.x, at.y)?.(); draw(); };
	return { store, book, g, h, draw, tap, day, type: (v: string) => { typed = v; h.finish(true); draw(); } };
}

test('the course on the page: a first sitting is kept part by part, and every room draws at every size', async () => {
	const b = await open();
	b.tap('Esperanto');
	b.tap('Begin');
	for (let n = 0; n < 60; n++) {
		const q = b.book.asking() as { task: T.Task } | null;
		if (!q) break;
		const t = q.task;
		for (const [c, r] of [[36, 28], [45, 50], [80, 25], [160, 50]]) b.draw(c, r);
		if (t.kind === 'meet' || t.kind === 'tell') { b.tap('Next'); continue; }
		b.tap("Don't know");
		b.tap('Next');
		assert.ok(n < 59, 'a sitting ends');
	}
	b.tap('Done');
	const kept = Object.keys(b.store.all('rosetta'));
	assert.ok(kept.includes('eo:day:2026-01-05') && kept.filter((k) => /^eo:[rpset]:/.test(k)).length >= 4, kept.join(' '));
	assert.equal(standing(b.h, COURSES.find((c) => c.id === 'esperanto')!)!.wait, 0);
	b.day.now = new Date(2026, 0, 7, 9);
	assert.ok(standing(b.h, COURSES.find((c) => c.id === 'esperanto')!)!.wait! >= 4);
	for (const room of ['Path', 'Drill', 'Words', 'Talk', 'Say a line', 'Today']) { b.tap(room); for (const [c, r] of [[36, 28], [45, 50], [80, 25], [160, 50]]) b.draw(c, r); }
});

test('the older cards stay, and what they taught is carried over', async () => {
	const deck = { a: [3, '2026-01-04', '2025-12-01'], b: [0, '2026-01-05', '2025-12-01'] };
	const b = await open({ 'lessons/eo': { name: 'Esperanto', words: [{ id: 'a', t: 'hundo', en: 'dog' }, { id: 'b', t: 'kato', en: 'cat' }], lessons: [] }, 'rosetta/cards:eo': deck });
	// until the course is begun the cards stand for it, as they did
	assert.deepEqual(standing(b.h, COURSES.find((c) => c.id === 'esperanto')!), { wait: 2, met: 2, total: 2 });
	b.tap('Esperanto');
	b.tap('Start');
	assert.deepEqual(b.store.get('rosetta', 'cards:eo'), deck);
	assert.equal(b.store.get<number[]>('rosetta', 'eo:r:hund')?.[0], 7);
	assert.equal(b.store.get('rosetta', 'eo:r:kat'), undefined);
	b.tap('< Stop');
	b.tap('Old cards');
	assert.match(b.draw().toText(), /waiting/);
});

test('"I was right" takes the marks back', async () => {
	const b = await open();
	b.tap('Esperanto');
	b.tap('Path'); b.tap('To do, do!, would do'); b.tap('Start here');
	b.tap('Drill'); b.tap('Drill Verb endings');
	const form = () => (b.book.asking() as { task: Extract<T.Task, { kind: 'form' }> }).task;
	for (let n = 0; n < 10 && form().options; n++) { b.tap("Don't know"); b.tap('Next'); }
	const id = `eo:e:${form().tense}`, before = b.store.get<number[]>('rosetta', id)!;
	b.type(`${form().word.slice(0, -form().tense.length)}xyz`);
	assert.ok(b.store.get<number[]>('rosetta', id)![0] < before[0]);
	b.tap('I was right');
	assert.ok(b.store.get<number[]>('rosetta', id)![0] >= before[0]);
	assert.match(b.draw().toText(), /Counted right/);
});

test('cutting a word: a tap falls to the nearest join, on the page', async () => {
	const b = await open(), g = b.g;
	b.tap('Esperanto'); b.tap('Path');
	b.draw(160, 50);
	const unit = 'Tools and stuff: -il, -aĵ, -uj, -ing, -ar, -er';
	let at = find(b.draw(160, 50), unit);
	if (!at) { const next = find(g, ' > ')!; g.hitAt(next.x, next.y)?.(); at = find(b.draw(160, 50), unit); }
	g.hitAt(at!.x, at!.y)?.();
	b.draw(160, 50);
	at = find(g, 'Start here')!;
	g.hitAt(at.x, at.y)?.();
	b.tap('Drill');
	for (let tries = 0; tries < 30; tries++) {
		b.tap('Drill Word building');
		for (let n = 0; n < 60; n++) {
			const q = b.book.asking() as { task: T.Task } | null;
			if (!q) break;
			if (q.task.kind === 'apart') {
				b.draw();
				const t = q.task, word = find(g, t.word)!, k = Math.min(3, Math.floor(32 / t.word.length));
				for (const c of t.cuts) g.hitAt(word.x + c * k, word.y)?.();
				b.tap('Check');
				assert.ok(find(b.draw(), 'Next'));
				assert.equal((b.book.asking() as { ok: boolean }).ok, true, JSON.stringify(t));
				return;
			}
			b.tap("Don't know");
			b.tap('Next');
		}
		b.tap('Done');
		b.tap('Drill');
	}
	assert.fail('no word to cut came up');
});

test('the order: phrases move, but not out of their clause, and a describing word keeps its thing', () => {
	const plan = new Plan(ESPERANTO, COURSE), ok = (want: string, got: string) => checkText(plan.lex, [want], got).ok;
	const drinks = 'La kato trinkas lakton, sed la hundo trinkas akvon.';
	assert.ok(ok(drinks, 'lakton la kato trinkas, sed akvon trinkas la hundo'));
	assert.ok(!ok(drinks, 'la kato trinkas akvon, sed la hundo trinkas lakton'));
	assert.ok(!ok('Ĉu vi trinkas varman lakton aŭ malvarman teon?', 'ĉu vi trinkas malvarman lakton aŭ varman teon?'));
	assert.ok(!ok('Ŝi ne amas min, sed mi amas ŝin.', 'ŝi amas min, sed mi ne amas ŝin'));
	assert.ok(!ok('La malnova domo estas malalta.', 'malnova la domo estas malalta'));
	assert.ok(!ok('Ŝi estas tiel alta kiel mia patro.', 'ŝi kiel tiel alta estas mia patro'));
	assert.ok(!ok('Hundo estas besto.', 'besto estas hundo'));
	// no -n is needed for it: one thing named, and the rest says how or where
	assert.ok(ok('La hundo kuras rapide.', 'rapide kuras la hundo'));
	assert.ok(ok('Mi loĝas en malgranda urbo.', 'en urbo malgranda mi loĝas'));
	assert.ok(ok('Prahomoj loĝis en ĉi tiu arbaro.', 'en tiu ĉi arbaro loĝis prahomoj'));
	assert.ok(ok('Tiuj vortoj estas similaj, sed ne samaj.', 'similaj estas tiuj vortoj, sed ne samaj'));
});

test('a hat left off is a slip, unless it makes another word', () => {
	const l = new Plan(ESPERANTO, COURSE).lex;
	assert.ok(checkWord(l, 'manĝas', 'mangas').ok && checkWord(l, 'ĉi', 'ci').ok);
	const c = checkWord(l, 'malfermiĝis', 'malfermigis');
	assert.ok(!c.ok);
	assert.deepEqual(faults(c.marks), { root: [], affix: ['s:iĝ'], ending: [] });
	assert.ok(!checkWord(l, 'ŝia', 'sia').ok && !checkWord(l, 'sian', 'ŝian').ok);
});

test('in English, one letter out is no slip if it is another word or another time', () => {
	const plan = new Plan(ESPERANTO, COURSE), ok = (want: string, got: string) => checkEnglish([want], got, plan.english).ok;
	assert.ok(ok('The horse is big.', 'the hoorse is big'));
	assert.ok(!ok('The horse is big.', 'the house is big'));
	assert.ok(!ok('The bird sings.', 'the bird sang'));
	assert.ok(!ok('I drink tea.', 'I drank tea'));
});

test('a word that says the same is right with its -j and -n too, and nobody rains', () => {
	const plan = new Plan(ESPERANTO, COURSE);
	assert.ok(T.mark(plan, { kind: 'word', ids: [], en: 'cheap', tags: ['plural', 'object'], word: 'malkarajn' }, 'malmultekostajn').ok);
	assert.ok(!T.mark(plan, { kind: 'word', ids: [], en: 'cheap', tags: ['plural', 'object'], word: 'malkarajn' }, 'malmultekostaj').ok);
	const memory = Object.fromEntries(plan.ids.map((id) => [id, known(9, '2026-01-01')]));
	const k: T.Maker = { plan, memory, today: '2026-01-05', rng: T.seeded(3), can: { voice: false, mic: false }, fresh: new Set(), used: new Map() };
	const t = T.formTask(k, 'e:is', plan.words.find((w) => w.w === 'pluvas')) as Extract<T.Task, { kind: 'form' }>;
	assert.deepEqual([t.who, t.word], [null, 'pluvis']);
});

test('the explanation comes a paragraph at a time, each once', async () => {
	const plan = new Plan(ESPERANTO, COURSE), told: Record<string, number> = {}, seen: string[] = [];
	let memory: Memory = {}, day = '2026-01-05';
	for (let d = 0; d < 12; d++, day = later(day, 1)) for (const t of T.sitting({ plan, memory, today: day, rng: T.seeded(d), can: { voice: false, mic: false }, fresh: new Set(), used: new Map(), told }, { size: 20, fresh: 4 })) {
		if (t.kind === 'tell') { seen.push(t.text); told[plan.stages[t.unit].unit.id] = t.at + 1; continue; }
		const r = T.mark(plan, t, rightAnswer(t));
		memory = { ...memory, ...learnt(memory, r.marks.filter((x) => plan.home.has(x.id)), r.how, day) };
	}
	assert.deepEqual(seen.slice(0, 9), [...COURSE.units[0].explain, ...COURSE.units[1].explain].slice(0, 9));
	const b = await open();
	b.tap('Esperanto'); b.tap('Begin'); b.tap('Next');
	assert.deepEqual(b.store.get('rosetta', 'eo:told'), { things: 1 });
});

test('a trial passed counts, whichever way its last page is left', async () => {
	const b = await open();
	b.tap('Esperanto'); b.tap('Path'); b.tap('A thing and what it does'); b.tap('Test me');
	for (let n = 0; n < 30; n++) {
		const q = b.book.asking() as { task: T.Task } | null;
		if (!q) break;
		const t = q.task;
		if (t.kind === 'form' && t.options) b.tap(t.word); else if (t.kind === 'gap' && t.options) b.tap(`-${t.word.slice(t.stem.length)}`); else b.type(rightAnswer(t));
		b.tap('Next');
	}
	b.draw();
	const met = Object.keys(b.store.all('rosetta')).filter((k) => /^eo:[rpset]:/.test(k)).length;
	assert.equal(met, new Plan(ESPERANTO, COURSE).stages[0].ids.length);
});
