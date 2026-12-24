import { test } from 'node:test';
import assert from 'node:assert/strict';
import { known, later, recall, review, type Mem } from '../src/books/rosetta/learn/fsrs.ts';
import { Lexicon } from '../src/books/rosetta/learn/morph.ts';
import { checkEnglish, checkText, checkWord, distance, faults } from '../src/books/rosetta/learn/check.ts';
import { Plan, fromCards, learnt, streak, type Memory } from '../src/books/rosetta/learn/plan.ts';
import * as T from '../src/books/rosetta/learn/task.ts';
import { ESPERANTO, xSystem } from '../src/books/rosetta/eo/tongue.ts';
import { FIXTURE } from './fixture/course.ts';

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
